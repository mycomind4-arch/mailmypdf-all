import type { NoticeStepCopy, NoticeStepExtras, ReviewItem } from "../../../shared/step/types";
import {
  buildCp2000Checklist,
  buildCp2000Items,
  runCp2000DraftChecks,
} from "./cp2000-logic";

/**
 * Every factual sentence below traces to docs/workflows/cp2000/seo-brief.md
 * (verified facts V1-V16) and obeys its "do NOT claim" list: no tax advice, no
 * outcome promises, no IRS phone numbers, no fixed processing times, and
 * nothing that says mailing with us extends or satisfies the deadline.
 */
export const cp2000StepCopy: NoticeStepCopy = {
  subtitle:
    "We’ll take it one small step at a time, save your progress as you go, and mail nothing until you approve the exact letter.",
  welcomeHeading: "Let’s get your CP2000 handled, one step at a time",
  whatThisIs: [
    "A CP2000 is a notice from the IRS saying that income or payment information it received from other sources, like an employer or a bank, doesn’t match what was on your tax return. It proposes changes, and those changes could raise, lower, or not change your tax.",
    "It isn’t a bill, but a response may be required. This guided workflow helps you say whether you agree, partly agree, or disagree with each proposed item, gather your records, and prepare a response you can review before anything is mailed.",
  ],
  whatYouNeed: [
    "Your CP2000 notice, every page, including the response form if one came with it",
    "The reply-by date printed on the notice",
    "Records for any item you disagree with, such as a W-2, 1099, bank or brokerage statement, or a copy of your return for that year",
    "A little time to go step by step. You can stop and come back, and your place is saved.",
  ],
  reassurance: [
    "Your work saves automatically. Close this page any time and pick up where you left off.",
    "Nothing is mailed, and you are not charged, until you approve the exact packet.",
    "You see and can edit the final letter before it goes anywhere.",
  ],
  triage: {
    question: "What does the top of your notice say?",
    options: [
      { value: "cp2000", label: "CP2000 (or CP2000A, B, C, D or E)" },
      {
        value: "cp3219a",
        label: "CP3219-A, or it says “Notice of Deficiency”",
        blocker:
          "A CP3219-A is a different notice. It explains your right to challenge the proposed changes in U.S. Tax Court. The IRS says the Tax Court petition deadline is 90 days from the date on that notice (150 days if it was addressed outside the U.S.), that the IRS can’t extend it, and that writing to the IRS doesn’t extend it. This tool prepares replies to a CP2000, so it isn’t the right tool for that notice. Because that deadline is separate and fixed, you may want to talk to a tax professional or the Taxpayer Advocate Service soon.",
      },
      {
        value: "letter2531",
        label: "Letter 2531",
        blocker:
          "Letter 2531 is a different IRS letter. The IRS says it is answered with Form 15114, so this tool isn’t the right fit for it.",
      },
      { value: "other", label: "Something else, or I’m not sure" },
    ],
  },
  deadline: {
    general:
      "The IRS says to reply by the date listed on your notice. As general guidance it says within 30 days of the notice date, or 60 days if you live outside the United States. The date printed on your own notice is the one that counts.",
    moreTime:
      "If you can’t meet that date, call the phone number printed on your notice and ask for more time.",
    dateLabel: "Reply-by date printed on your notice",
    dateHint:
      "Look near the top of page 1 or on the response form. Type it exactly as printed. We never work out a date for you.",
    mailTiming:
      "Mail takes time to travel, and how long varies. A tracked option gives you a record of when your reply was mailed and delivered. Mailing through MailMyPDF does not extend or satisfy your deadline; that is between you and the IRS.",
  },
  notDoing: [
    "We don’t give tax or legal advice, and we can’t tell you whether you owe anything.",
    "MailMyPDF is a document preparation and mailing service. We are not a law firm, CPA firm, enrolled agent, or tax preparer.",
    "We don’t promise any result. The IRS decides what happens after it reads your response.",
  ],
  disclaimer:
    "This is not tax or legal advice and does not create an attorney-client or tax-preparer relationship. If your situation is complicated, consider talking to a tax professional or the Taxpayer Advocate Service.",
  draftingNotes: [
    "Your letter is built from your notice, your answer on each item, and the records you chose to include. Read it closely and change anything that isn’t right.",
    "The IRS says not to file an amended return for the notice year as your response. If you agree and have other income, credits or expenses to report, follow the instructions on your notice, which may involve Form 1040-X.",
  ],
  recipient: {
    sourceHint:
      "We read this address from your notice. The IRS says to reply to the address in the top left corner of page 1 of your notice, so check it against the paper.",
    notFoundHint:
      "We couldn’t read an address from your notice. Copy it from the top left corner of page 1 of your notice.",
    genericWarning:
      "This looks like a general IRS address. Your reply should go to the address printed on your own notice.",
    copiesReminder:
      "Send copies, not originals, and keep your own copy of the letter and every page you include.",
    perPageNote:
      "Check your notice for what to write on each page. For faxed pages the IRS says to write your name, Social Security number and tax year on every page; if you are unsure what to put on mailed pages, follow the instructions on your notice.",
  },
  afterMailing: {
    outcomes: [
      {
        label: "The IRS accepts your explanation",
        text: "It sends a letter confirming that the matter is resolved.",
      },
      {
        label: "The IRS accepts part of it",
        text: "It sends a revised CP2000 showing the changes it still proposes.",
      },
      {
        label: "The IRS can’t accept it, or has no response by the due date",
        text: "It may send a CP3219-A, a statutory notice of deficiency.",
      },
    ],
    ifIrsReplies: [
      "Read every IRS reply in full and note any dates printed on it.",
      "A CP3219-A explains your right to challenge the proposed changes in U.S. Tax Court. The IRS says that petition is due 90 days from the date on the CP3219-A (150 days if it was addressed outside the U.S.), that the IRS can’t extend it, and that responding to the IRS does not pause it. That clock is separate from your CP2000 reply date.",
      "Form 5564 is the form you sign to agree to a CP3219-A. It is not the CP2000 response form.",
      "How long the IRS takes to reply varies, and we can’t predict it. We can’t tell you what to do about a reply. A tax professional or the Taxpayer Advocate Service can help.",
    ],
  },
};

function Cp2000ItemBody({ item }: { item: ReviewItem }) {
  const hasAmounts = Boolean(item.irsAmount || item.userAmount);
  return (
    <div className="wf-notice-item-body">
      <p className="wf-notice-item-summary">{item.summary}</p>
      {hasAmounts && (
        <dl className="wf-notice-amounts" aria-label="Amounts for this item">
          {item.irsAmount && (
            <div>
              <dt>Reported to the IRS</dt>
              <dd>{item.irsAmount}</dd>
            </div>
          )}
          {item.userAmount && (
            <div>
              <dt>On your return</dt>
              <dd>{item.userAmount}</dd>
            </div>
          )}
          {item.difference && (
            <div>
              <dt>Difference</dt>
              <dd>{item.difference}</dd>
            </div>
          )}
        </dl>
      )}
      {item.possibleExplanations.length > 0 && (
        <details className="wf-notice-disclosure">
          <summary>Things worth checking against your records</summary>
          <ul>
            {item.possibleExplanations.map((explanation) => (
              <li key={explanation}>{explanation}</li>
            ))}
          </ul>
          <p className="wf-notice-muted">
            These are possibilities to look into, not conclusions about who is right.
          </p>
        </details>
      )}
      {item.evidenceNeeded.length > 0 && (
        <details className="wf-notice-disclosure">
          <summary>Records that usually back this up</summary>
          <ul>
            {item.evidenceNeeded.map((record) => (
              <li key={record}>{record}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

export const cp2000StepExtras: NoticeStepExtras = {
  copy: cp2000StepCopy,
  buildItems: buildCp2000Items,
  buildChecklist: (analysis) => buildCp2000Checklist(analysis),
  runDraftChecks: runCp2000DraftChecks,
  renderItemBody: (item) => <Cp2000ItemBody item={item} />,
};

export default cp2000StepExtras;
