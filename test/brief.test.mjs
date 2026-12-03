import { test } from "node:test";
import assert from "node:assert/strict";
import { buildBrief, countdown, formatIdr } from "../src/brief.mjs";
import { codeFromRepo } from "@celo/attribution-tags";

test("countdown to the submission deadline", () => {
  const now = new Date("2026-12-04T00:00:00Z");
  const cd = countdown("2026-12-07T09:00:00Z", now);
  assert.equal(cd.expired, false);
  assert.equal(cd.days, 3);
  assert.equal(cd.hours, 9);
  assert.equal(cd.label, "3d 9h 0m left");
});

test("countdown reports an expired deadline", () => {
  const cd = countdown("2026-12-07T09:00:00Z", new Date("2026-12-08T00:00:00Z"));
  assert.equal(cd.expired, true);
});

test("IDR formatting uses Indonesian grouping", () => {
  assert.match(formatIdr(11_655_000), /11\.655\.000/);
});

test("brief shows prize in rupiah, payments, and refusals", () => {
  const brief = buildBrief({
    dateLabel: "Thursday, 4 Dec 2026 (WIB)",
    deadlineIso: "2026-12-07T09:00:00Z",
    prizeUsd: 750,
    usdIdrRate: 16650,
    rateSource: "test",
    registrationSummary: "Registration confirmed on Loops House.",
    signals: ["Signal one"],
    inferenceSummary: "Summary text.",
    payments: [
      { service: "Chainstack Celo RPC (batched)", amountAtomic: 10_000, status: "paid", txHash: "0x" + "ab".repeat(32) },
      { service: "LinkedIn company posts (refusal proof)", amountAtomic: 23_000, status: "refused", txHash: null },
    ],
    nextActions: ["Submit before the deadline"],
    now: new Date("2026-12-04T00:00:00Z"),
  });
  assert.match(brief, /12\.487\.500/);
  assert.match(brief, /celoscan\.io\/tx\/0xabab/);
  assert.match(brief, /Refused by policy: \*\*1\*\*/);
  assert.match(brief, /Total paid this run: \*\*0\.01 USDC\*\*/);
});

test("repo-derived secondary attribution code matches the slug derivation", () => {
  // Primary tagging code is the Loops House enrollment tag celo_79cd9c0cb120
  // (asserted in src/register-8004.mjs); the repo-derived code rides along.
  assert.equal(codeFromRepo("edanteuu/celo-vault-brief-runner"), "celo_c3eeb499a7a7");
});
