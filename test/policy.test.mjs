import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluatePayment, usdToAtomic, POLICY } from "../src/policy.mjs";

const RPC = "https://gateway.usebuy.ai/chainstack/celo";
const REDDIT = "https://gateway.usebuy.ai/v1/social/reddit/posts/search";
const LINKEDIN = "https://gateway.usebuy.ai/v1/social/linkedin/company/posts";

test("a 0.005 USD allowlisted call is allowed without approval", () => {
  const verdict = evaluatePayment({ url: REDDIT, amountAtomic: usdToAtomic(0.005), spentTodayAtomic: 0 });
  assert.equal(verdict.decision, "allow");
});

test("a 0.01 USD allowlisted call needs owner approval", () => {
  const verdict = evaluatePayment({ url: RPC, amountAtomic: usdToAtomic(0.01), spentTodayAtomic: 0 });
  assert.equal(verdict.decision, "needs_approval");
});

test("an over-cap call is refused even on an allowlisted host", () => {
  const verdict = evaluatePayment({ url: RPC, amountAtomic: usdToAtomic(0.011), spentTodayAtomic: 0 });
  assert.equal(verdict.decision, "refuse");
  assert.match(verdict.reasons.join(" "), /per-call cap/);
});

test("a call off the allowlist is refused", () => {
  const verdict = evaluatePayment({ url: LINKEDIN, amountAtomic: usdToAtomic(0.005), spentTodayAtomic: 0 });
  assert.equal(verdict.decision, "refuse");
  assert.match(verdict.reasons.join(" "), /allowlist/);
});

test("the daily cap refuses a call that would cross it", () => {
  const verdict = evaluatePayment({
    url: REDDIT,
    amountAtomic: usdToAtomic(0.005),
    spentTodayAtomic: POLICY.dailyCapAtomic - usdToAtomic(0.004),
  });
  assert.equal(verdict.decision, "refuse");
  assert.match(verdict.reasons.join(" "), /daily cap/);
});

test("a full planned run fits inside the daily cap", () => {
  const planned = [usdToAtomic(0.01), usdToAtomic(0.005), usdToAtomic(0.01)];
  let spent = 0;
  for (const amountAtomic of planned) {
    const verdict = evaluatePayment({ url: RPC, amountAtomic, spentTodayAtomic: spent });
    assert.notEqual(verdict.decision, "refuse");
    spent += amountAtomic;
  }
  assert.equal(spent, usdToAtomic(0.025));
  assert.ok(spent <= POLICY.dailyCapAtomic);
});

test("non-positive and non-integer amounts are refused", () => {
  for (const amountAtomic of [0, -5, 1.5, Number.NaN]) {
    const verdict = evaluatePayment({ url: RPC, amountAtomic, spentTodayAtomic: 0 });
    assert.equal(verdict.decision, "refuse");
  }
});

test("plain http is refused", () => {
  const verdict = evaluatePayment({
    url: "http://gateway.usebuy.ai/chainstack/celo",
    amountAtomic: usdToAtomic(0.005),
    spentTodayAtomic: 0,
  });
  assert.equal(verdict.decision, "refuse");
});
