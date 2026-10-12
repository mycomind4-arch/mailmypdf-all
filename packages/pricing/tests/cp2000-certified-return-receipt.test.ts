import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  FULFILLMENT_COSTS,
  calculateQuote,
  estimateMargin,
  getDefaultMailClass,
  getMailCost,
  getMailSurcharge,
  getWorkflowPricingProfile,
} from "../src/index.ts";

const cp2000 = { workflowId: "cp2000-response", verticalId: "notice-respond" } as const;

describe("CP2000 certified + return receipt pricing (docs/workflows/cp2000/fulfillment-payments-decision.md)", () => {
  it("keeps the base price and included standard mail unchanged", () => {
    const quote = calculateQuote({ ...cp2000, actualPages: 8, mailClass: "standard" });
    assert.equal(quote.basePriceCents, 6999);
    assert.equal(quote.mailService, "standard");
    assert.equal(quote.mailServiceCost, 0);
    assert.equal(quote.totalCents, 6999);
  });

  it("charges +$14.95 for certified", () => {
    const quote = calculateQuote({ ...cp2000, actualPages: 8, mailClass: "certified" });
    assert.equal(quote.mailService, "certified");
    assert.equal(quote.mailUpgradeCost, 1495);
    assert.equal(quote.totalCents, 6999 + 1495);
  });

  it("charges +$19.95 for certified with electronic return receipt", () => {
    const quote = calculateQuote({ ...cp2000, actualPages: 8, mailClass: "certified_return_receipt" });
    assert.equal(quote.mailService, "certified_return_receipt");
    assert.equal(quote.mailUpgradeCost, 1995);
    assert.equal(quote.mailServiceCost, 1995);
    assert.equal(quote.totalCents, 6999 + 1995);
  });

  it("adds extra-page charges on top of the mail class", () => {
    const quote = calculateQuote({ ...cp2000, actualPages: 10, supportingPages: 2, mailClass: "certified_return_receipt" });
    assert.equal(quote.totalCents, 6999 + 2 * 40 + 2 * 25 + 1995);
  });

  it("is deterministic for the new class", () => {
    const a = calculateQuote({ ...cp2000, actualPages: 9, mailClass: "certified_return_receipt" });
    const b = calculateQuote({ ...cp2000, actualPages: 9, mailClass: "certified_return_receipt" });
    assert.equal(a.totalCents, b.totalCents);
    assert.equal(a.mailServiceCost, b.mailServiceCost);
  });

  it("is only offered by profiles that opt in; others report no mail service so callers can reject it", () => {
    const cp14 = getWorkflowPricingProfile("cp14-response");
    assert.ok(cp14);
    assert.equal(cp14.availableMailServices.includes("certified_return_receipt"), false);
    const quote = calculateQuote({
      workflowId: "cp14-response",
      verticalId: "notice-respond",
      actualPages: 8,
      mailClass: "certified_return_receipt",
    });
    // The quote does not price an unsupported class. Callers that persist the requested class
    // MUST compare it to quote.mailService (case-approval.server.ts does) or it would ship unpaid.
    assert.equal(quote.mailService, "none");
    assert.equal(quote.totalCents, 5999);
  });

  it("CP2000 offers all four classes and defaults to certified + return receipt", () => {
    const profile = getWorkflowPricingProfile("cp2000-response");
    assert.ok(profile);
    assert.deepEqual(
      [...profile.availableMailServices].sort(),
      ["certified", "certified_return_receipt", "registered", "standard"],
    );
    assert.equal(getDefaultMailClass("cp2000-response"), "certified_return_receipt");
    assert.equal(getDefaultMailClass("cp14-response"), "standard");
    assert.equal(getDefaultMailClass("does-not-exist"), "standard");
  });

  it("uses the verified Lob costs", () => {
    assert.equal(FULFILLMENT_COSTS.returnReceiptCostCents, 291);
    assert.equal(FULFILLMENT_COSTS.extraPageCostCents, 10);
    assert.equal(getMailCost("certified"), 695);
    assert.equal(getMailCost("certified_return_receipt"), 695 + 291);
  });

  it("global default surcharge for the new class is cost plus margin (profiles override it)", () => {
    assert.equal(getMailSurcharge("certified_return_receipt"), 695 + 291 + FULFILLMENT_COSTS.mailMarginCents);
  });

  it("keeps a positive margin on certified + return receipt at 8 pages", () => {
    const quote = calculateQuote({ ...cp2000, actualPages: 8, mailClass: "certified_return_receipt" });
    const margin = estimateMargin(quote);
    assert.ok(margin.grossMarginCents > 0);
    assert.ok(margin.grossMarginPercent >= 70, `margin ${margin.grossMarginPercent}%`);
  });
});
