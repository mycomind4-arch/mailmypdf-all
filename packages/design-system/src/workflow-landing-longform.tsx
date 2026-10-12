import { ArrowRight, CheckCircle2, Info, TriangleAlert } from "lucide-react"

/**
 * Optional long-form content for public workflow landing pages. Every field is
 * optional and WorkflowLandingPage renders none of this unless
 * `config.longForm` is supplied, so existing workflow pages are unaffected.
 *
 * The ordered `sections` array drives both the page body and the anchored
 * table of contents. Content is plain data (no JSX) so the same config also
 * feeds JSON-LD in @mailmypdf/seo.
 */
export interface LongFormSubsection {
  heading: string
  paragraphs?: ReadonlyArray<string>
  bullets?: ReadonlyArray<string>
  steps?: ReadonlyArray<string>
}

export interface LongFormCallout {
  tone: "info" | "warning"
  title: string
  body: string
}

export interface LongFormDecisionOption {
  label: string
  title: string
  summary: string
  steps: ReadonlyArray<string>
}

export interface LongFormSampleLetter {
  title: string
  description: string
  /** Placeholders only, e.g. [YOUR FULL NAME]. Never real personal data. */
  text: string
}

export interface LongFormSection {
  id: string
  heading: string
  /** Short label used in the table of contents (defaults to heading). */
  tocLabel?: string
  /**
   * prose (default): paragraphs/bullets/subsections/callout/facts.
   * decision | samples | pricing render their dedicated data below.
   * steps renders config.workflowSteps, faq renders config.faqs,
   * sources renders config.sources plus the last-reviewed stamp.
   */
  kind?: "prose" | "decision" | "samples" | "pricing" | "steps" | "faq" | "sources"
  intro?: ReadonlyArray<string>
  bullets?: ReadonlyArray<string>
  callout?: LongFormCallout
  /** Label / value / optional note triples shown as a fact grid. */
  facts?: ReadonlyArray<readonly [string, string, string?]>
  subsections?: ReadonlyArray<LongFormSubsection>
  decisionOptions?: ReadonlyArray<LongFormDecisionOption>
  sampleLetters?: ReadonlyArray<LongFormSampleLetter>
  sampleDisclaimer?: string
  /** Label / price / optional note. Only real, public prices. */
  pricingLines?: ReadonlyArray<readonly [string, string, string?]>
  pricingFootnote?: string
}

export interface WorkflowLongFormContent {
  quickAnswer?: {
    heading: string
    lead: string
    bullets: ReadonlyArray<string>
    note?: string
  }
  /** Compact above-the-fold facts shown beside the quick answer (e.g. the deadline). */
  keyFacts?: {
    heading: string
    facts: ReadonlyArray<readonly [string, string]>
    note?: string
  }
  trustPoints?: ReadonlyArray<readonly [string, string]>
  sections?: ReadonlyArray<LongFormSection>
  /** ISO date (YYYY-MM-DD). Also used as dateModified in JSON-LD. */
  lastReviewed?: { iso: string; label: string; basis: string }
  /** Extra structured-data hints; never ratings or reviews. */
  schema?: {
    articleHeadline?: string
    datePublished?: string
    serviceName?: string
    serviceDescription?: string
    applicationName?: string
  }
}

export function longFormToc(longForm: WorkflowLongFormContent): Array<{ id: string; label: string }> {
  return (longForm.sections ?? []).map((section) => ({ id: section.id, label: section.tocLabel ?? section.heading }))
}

function Paragraphs({ items }: { items?: ReadonlyArray<string> }) {
  return <>{items?.map((text) => <p key={text}>{text}</p>)}</>
}

function Bullets({ items }: { items?: ReadonlyArray<string> }) {
  if (!items?.length) return null
  return <ul className="mmp-lf-list">{items.map((text) => <li key={text}><CheckCircle2 size={16} aria-hidden="true" /><span>{text}</span></li>)}</ul>
}

function Callout({ callout }: { callout?: LongFormCallout }) {
  if (!callout) return null
  const Icon = callout.tone === "warning" ? TriangleAlert : Info
  return <div className={`mmp-lf-callout mmp-lf-callout--${callout.tone}`} role="note">
    <Icon size={20} aria-hidden="true" />
    <div><strong>{callout.title}</strong><p>{callout.body}</p></div>
  </div>
}

export function LongFormQuickAnswer({ longForm, startPath, ctaLabel }: { longForm: WorkflowLongFormContent; startPath: string; ctaLabel: string }) {
  const quick = longForm.quickAnswer
  if (!quick) return null
  return <section className="mmp-lf-quick" aria-labelledby="quick-answer">
    <div className="mmp-section__inner mmp-lf-quick__grid">
      <div className="mmp-card mmp-lf-quick__card">
        <div className="mmp-eyebrow">Quick answer</div>
        <h2 id="quick-answer">{quick.heading}</h2>
        <p className="mmp-lf-quick__lead">{quick.lead}</p>
        <Bullets items={quick.bullets} />
        <div className="mmp-lf-quick__actions">
          <a className="mmp-button-primary" href={startPath}>{ctaLabel} <ArrowRight size={16} aria-hidden="true" /></a>
        </div>
        {quick.note ? <p className="mmp-lf-small">{quick.note}</p> : null}
      </div>
      {longForm.keyFacts ? <aside className="mmp-card mmp-lf-facts" aria-label={longForm.keyFacts.heading}>
        <h2>{longForm.keyFacts.heading}</h2>
        <dl>
          {longForm.keyFacts.facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
        {longForm.keyFacts.note ? <p className="mmp-lf-small">{longForm.keyFacts.note}</p> : null}
      </aside> : null}
    </div>
  </section>
}

export function LongFormToc({ longForm }: { longForm: WorkflowLongFormContent }) {
  const items = longFormToc(longForm)
  if (!items.length) return null
  return <nav className="mmp-lf-toc" aria-label="On this page">
    <details className="mmp-lf-toc__details" open>
      <summary>On this page</summary>
      <ol>{items.map((item) => <li key={item.id}><a href={`#${item.id}`}>{item.label}</a></li>)}</ol>
    </details>
  </nav>
}

export interface LongFormBodyProps {
  longForm: WorkflowLongFormContent
  startPath: string
  ctaLabel: string
  faqs?: ReadonlyArray<readonly [string, string]>
  sources?: ReadonlyArray<{ title: string; href: string; publisher?: string }>
  workflowSteps?: ReadonlyArray<readonly [string, string]>
  disclaimer?: string
  title: string
}

export function LongFormBody(props: LongFormBodyProps) {
  const { longForm, startPath, ctaLabel, faqs, sources, workflowSteps, disclaimer, title } = props
  return <div className="mmp-lf-body">
    {(longForm.sections ?? []).map((section) => {
      const kind = section.kind ?? "prose"
      return <section className="mmp-lf-section" id={section.id} key={section.id} aria-labelledby={`${section.id}-h`}>
        <h2 id={`${section.id}-h`}>{section.heading}</h2>
        <Paragraphs items={section.intro} />
        <Callout callout={section.callout} />
        {section.facts?.length ? <dl className="mmp-lf-factgrid">
          {section.facts.map(([label, value, note]) => <div key={label}><dt>{label}</dt><dd>{value}</dd>{note ? <p>{note}</p> : null}</div>)}
        </dl> : null}
        <Bullets items={section.bullets} />
        {section.subsections?.map((sub) => <div className="mmp-lf-sub" key={sub.heading}>
          <h3>{sub.heading}</h3>
          <Paragraphs items={sub.paragraphs} />
          <Bullets items={sub.bullets} />
          {sub.steps?.length ? <ol className="mmp-lf-steps">{sub.steps.map((step) => <li key={step}>{step}</li>)}</ol> : null}
        </div>)}

        {kind === "decision" && section.decisionOptions?.length ? <div className="mmp-lf-decision">
          {section.decisionOptions.map((option) => <article className="mmp-card mmp-lf-decision__card" key={option.label}>
            <span className="mmp-lf-decision__label">{option.label}</span>
            <h3>{option.title}</h3>
            <p>{option.summary}</p>
            <ol className="mmp-lf-steps">{option.steps.map((step) => <li key={step}>{step}</li>)}</ol>
          </article>)}
        </div> : null}

        {kind === "samples" && section.sampleLetters?.length ? <div className="mmp-lf-samples">
          {section.sampleLetters.map((letter, index) => <details className="mmp-card mmp-lf-sample" key={letter.title} open={index === 0}>
            <summary><span>{letter.title}</span><small>{letter.description}</small></summary>
            <pre tabIndex={0}>{letter.text}</pre>
          </details>)}
          {section.sampleDisclaimer ? <p className="mmp-lf-small">{section.sampleDisclaimer}</p> : null}
          <a className="mmp-button-secondary" href={startPath}>Build your own with guided review <ArrowRight size={16} aria-hidden="true" /></a>
        </div> : null}

        {kind === "pricing" && section.pricingLines?.length ? <div className="mmp-card mmp-lf-pricing">
          <table>
            <caption className="mmp-lf-sr">{section.heading}</caption>
            <tbody>
              {section.pricingLines.map(([label, price, note]) => <tr key={label}>
                <th scope="row">{label}{note ? <small>{note}</small> : null}</th>
                <td>{price}</td>
              </tr>)}
            </tbody>
          </table>
          {section.pricingFootnote ? <p className="mmp-lf-small">{section.pricingFootnote}</p> : null}
        </div> : null}

        {kind === "steps" && workflowSteps?.length ? <ol className="mmp-lf-process">
          {workflowSteps.map(([stepTitle, description]) => <li key={stepTitle}><strong>{stepTitle}</strong><span>{description}</span></li>)}
        </ol> : null}

        {kind === "faq" && faqs?.length ? <div className="mmp-seo-faq-list">
          {faqs.map(([q, a]) => <details className="mmp-seo-faq" key={q}><summary>{q}<span aria-hidden="true">+</span></summary><p>{a}</p></details>)}
        </div> : null}

        {kind === "sources" ? <>
          {sources?.length ? <ul className="mmp-lf-sources">
            {sources.map((source) => <li key={source.href}>
              <a href={source.href} rel="noopener noreferrer">{source.title}</a>
              <span>{source.publisher ?? "Source"}</span>
            </li>)}
          </ul> : null}
          {longForm.lastReviewed ? <p className="mmp-lf-reviewed">
            <strong>Last reviewed: <time dateTime={longForm.lastReviewed.iso}>{longForm.lastReviewed.label}</time>.</strong> {longForm.lastReviewed.basis}
          </p> : null}
          {disclaimer ? <p className="mmp-lf-small">{disclaimer}</p> : null}
        </> : null}
      </section>
    })}
    <div className="mmp-lf-endcta mmp-card">
      <div><h2>Ready to prepare your {title}?</h2><p>Upload your notice, review each item, approve the exact packet, and mail it with tracking.</p></div>
      <a className="mmp-button-primary" href={startPath}>{ctaLabel} <ArrowRight size={16} aria-hidden="true" /></a>
    </div>
  </div>
}

export function LongFormStickyCta({ startPath, ctaLabel }: { startPath: string; ctaLabel: string }) {
  return <div className="mmp-lf-sticky">
    <a className="mmp-button-primary" href={startPath}>{ctaLabel} <ArrowRight size={16} aria-hidden="true" /></a>
  </div>
}
