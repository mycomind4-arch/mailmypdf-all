import {
  findUnresolvedPlaceholders,
  type DraftValidationFinding,
  type DraftValidationResult,
} from "@mailmypdf/workflows";
import type { CheckSeverity, DraftCheckFinding, DraftCheckResult } from "./types";

/** Checks produced by the generic letter validator (pass 1). */
const PASS_ONE = [
  /^required_section:/,
  /^reference_number_consistency$/,
  /^decision_date_consistency$/,
  /^deadline_consistency$/,
  /^amount_consistency$/,
  /^unresolved_placeholders$/,
  /^forbidden_phrase:/,
  /^minimum_length$/,
  /^required_fact:/,
];

function passFor(check: string): 1 | 2 {
  return PASS_ONE.some((pattern) => pattern.test(check)) ? 1 : 2;
}

function plain(finding: DraftValidationFinding): { title: string; fix: string } {
  const { check } = finding;
  if (check.startsWith("required_section:")) {
    const section = check.slice("required_section:".length);
    if (/^dear$/i.test(section)) {
      return {
        title: "The letter has no greeting",
        fix: "Add a greeting line at the top, such as “Dear Internal Revenue Service,”.",
      };
    }
    if (/^sincerely$/i.test(section)) {
      return {
        title: "The letter has no closing",
        fix: "End with “Sincerely,” followed by your typed name and a space for your signature.",
      };
    }
    if (/^re:$/i.test(section)) {
      return {
        title: "The letter has no “Re:” line",
        fix: "Add a line near the top that starts with “Re:” and gives your notice number and tax year.",
      };
    }
    return {
      title: `The letter is missing “${section}”`,
      fix: `Add “${section}” where it belongs in the letter.`,
    };
  }
  if (check === "unresolved_placeholders") {
    return {
      title: "Some bracketed placeholders are still in the letter",
      fix: "Replace every [bracketed] placeholder with the real detail, or delete the line.",
    };
  }
  if (check.startsWith("forbidden_phrase:")) {
    const phrase = check.slice("forbidden_phrase:".length);
    return {
      title: `The letter contains wording we don't include (“${phrase}”)`,
      fix: "Reword or remove that sentence. A response letter should state facts and your position, not give tax advice or say what is owed.",
    };
  }
  if (check === "minimum_length") {
    return {
      title: "The letter is very short",
      fix: "Add the facts you want the IRS to have in front of it, or generate the draft again.",
    };
  }
  if (check === "evidence_listed") {
    return {
      title: "Records are included but the letter doesn't mention them",
      fix: "Add a sentence such as “Enclosed are copies of …”, or go back and leave out the records you don't want to send.",
    };
  }
  if (check === "unresolved_issues") {
    return {
      title: "Some proposed items still have no answer from you",
      fix: "Go back to “Each item” and choose agree, partly agree, or disagree for every item.",
    };
  }
  if (check === "requested_action_present") {
    return {
      title: "The letter doesn't clearly say what you are asking for",
      fix: "Add a sentence beginning “Please…” that says what you would like the IRS to do.",
    };
  }
  if (check.startsWith("unsupported_amount:")) {
    const amount = check.slice("unsupported_amount:".length);
    return {
      title: `The amount ${amount} isn't on your notice or in your answers`,
      fix: "Check the number against your records. If it is right, add it to your details so it is on file; otherwise correct the letter.",
    };
  }
  if (check.startsWith("discrepancy_addressed:")) {
    return {
      title: "One proposed difference may not be addressed in the letter",
      fix: "Make sure the letter says what you think about each proposed difference.",
    };
  }
  if (check === "tax_year_present") {
    return {
      title: "The tax year from your notice isn't in the letter",
      fix: "Mention the tax year the notice is about.",
    };
  }
  if (check === "income_source_present") {
    return {
      title: "The income source named on your notice isn't in the letter",
      fix: "If the letter is about that income, name it so it is clear which item you mean.",
    };
  }
  if (check === "reference_number_consistency") {
    return {
      title: "The notice number isn't in the letter",
      fix: "Put the reference number from your notice in the “Re:” line.",
    };
  }
  if (check === "deadline_consistency") {
    return {
      title: "The reply-by date from your notice isn't in the letter",
      fix: "This is optional. Add the date only if you want the letter to refer to it.",
    };
  }
  return { title: finding.detail, fix: "Read the sentence and adjust the letter if needed." };
}

function severityOf(value: DraftValidationFinding["severity"]): CheckSeverity {
  return value;
}

/** Convert one raw validator finding into plain language. */
export function toCheckFinding(finding: DraftValidationFinding): DraftCheckFinding {
  const { title, fix } = plain(finding);
  return {
    id: finding.check,
    passed: finding.passed,
    severity: severityOf(finding.severity),
    pass: passFor(finding.check),
    title,
    detail: finding.detail,
    fix,
  };
}

/** A failed error/block stops the packet; failed warnings are shown but do not. */
export function isBlocking(finding: DraftCheckFinding): boolean {
  return !finding.passed && (finding.severity === "block" || finding.severity === "error");
}

/**
 * Combine the validator output with the server-mirrored placeholder gate
 * (`findUnresolvedPlaceholders`, enforced again server-side at packet and
 * approval). The placeholder gate here can never be weaker than the server's.
 */
export function assembleCheckResult(
  validation: DraftValidationResult | null,
  draft: string,
): DraftCheckResult {
  const placeholders = findUnresolvedPlaceholders(draft);
  const findings: DraftCheckFinding[] = (validation?.findings ?? []).map(toCheckFinding);

  // The server's placeholder gate is broader than the validator's own regex.
  if (placeholders.length > 0 && !findings.some((f) => f.id === "unresolved_placeholders" && !f.passed)) {
    findings.push({
      id: "placeholder-gate",
      passed: false,
      severity: "block",
      pass: "gate",
      title: `Unfilled placeholders: ${placeholders.join(", ")}`,
      detail: `This draft still contains ${placeholders.join(", ")}.`,
      fix: "Replace each placeholder with the real detail. The packet cannot be built or approved until they are gone.",
    });
  }
  if (!draft.trim()) {
    findings.push({
      id: "empty-draft",
      passed: false,
      severity: "block",
      pass: "gate",
      title: "There is no letter yet",
      detail: "The draft is empty.",
      fix: "Go back to the draft step and generate or write your letter.",
    });
  }

  const blocking = findings.filter(isBlocking);
  const warnings = findings.filter(
    (finding) => !finding.passed && !isBlocking(finding) && finding.severity !== "info",
  );
  return {
    findings,
    blocking,
    warnings,
    placeholders,
    passed: blocking.length === 0,
  };
}
