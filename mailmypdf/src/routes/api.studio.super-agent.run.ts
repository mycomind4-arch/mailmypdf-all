import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { studioAccessError } from "@/studio/access";
import { findStudioProject, resolveProjectRoot } from "@/studio/domain/studio-project";
import { getProviderAvailability, runSuperAgent } from "@mailmypdf/dev-agent-swarm";

const bodySchema = z.object({
  verticalId: z.string().trim().min(1).max(100),
  workflowId: z.string().trim().min(1).max(100),
  instructions: z.string().trim().min(1).max(8000),
  provider: z.enum(["claude", "codex"]).optional(),
  model: z.string().trim().min(1).max(120).regex(/^[A-Za-z0-9._:-]+$/).optional(),
  requestedRoles: z.array(z.string().trim().min(1).max(80)).max(6).optional(),
  budget: z.object({
    maxConcurrentAgents: z.number().int().min(1).max(4).optional(),
    timeoutMs: z.number().int().min(60_000).max(15 * 60_000).optional(),
  }).optional(),
});

export const Route = createFileRoute("/api/studio/super-agent/run")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const accessError = await studioAccessError(request);
        if (accessError) return accessError;
        const parsed = bodySchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return Response.json({ error: "A valid Super Agent objective is required." }, { status: 400 });

        const provider = parsed.data.provider ?? "codex";
        const availability = await getProviderAvailability();
        if (!availability[provider]) return Response.json({ error: `The "${provider}" CLI is not installed on this machine.` }, { status: 400 });

        const project = findStudioProject("mailmypdf");
        if (!project) return Response.json({ error: "Studio's root project is not registered." }, { status: 500 });
        const repoRoot = await resolveProjectRoot(project);
        try {
          const result = await runSuperAgent({ ...parsed.data, provider, repoRoot, requestedRoles: undefined });
          return Response.json({
            runId: result.runId,
            worktreeDir: result.worktreeDir,
            specialists: result.specialists.map(({ role, result: specialist }) => ({
              role,
              exitCode: specialist.exitCode,
              report: (specialist.stdout || specialist.stderr).slice(-4000),
            })),
            supervisor: {
              exitCode: result.supervisor.exitCode,
              report: (result.supervisor.stdout || result.supervisor.stderr).slice(-8000),
            },
          });
        } catch (error) {
          return Response.json({ error: error instanceof Error ? error.message : "The Super Agent could not complete." }, { status: 500 });
        }
      },
    },
  },
});
