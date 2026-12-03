// Vault Brief Runner — spending policy.
//
// This module is the agent-side mirror of the session key the wallet owner
// granted on the Altana smart wallet (daily spend cap, contract allowlist,
// expiry — enforced by the account onchain for execute calls and by the
// Altana SDK before it signs an x402 authorization). The agent evaluates
// every planned payment here BEFORE paying, so an over-cap or
// off-allowlist call is refused locally and never reaches the wallet; the
// session key then enforces the same limits a second time at payment
// time, so a compromised agent still cannot spend past them.
//
// All money is handled in atomic 6-decimal units (1 USD = 1_000_000), the
// same units the x402 402 challenge quotes, to avoid float drift.

export const POLICY = Object.freeze({
  // Hard ceiling for a single paid call: 0.01 USD.
  perCallCapAtomic: 10_000,
  // Hard ceiling for all paid calls in one run day: 0.03 USD.
  dailyCapAtomic: 30_000,
  // Calls above 0.005 USD are flagged so the run log shows they proceeded
  // under the session terms the owner approved once (cap + allowlist +
  // expiry), rather than silently.
  approvalAboveAtomic: 5_000,
  // The Altana wallet pays in USDC on Celo mainnet (swapped from the
  // hackathon USD₮ faucet; Circle USDC verifies ERC-1271 smart-wallet
  // signatures, which the session-key x402 rail needs).
  token: "USDC",
  network: "celo",
  chainId: 42220,
  // Only these Buy gateway routes may ever be paid. Everything else is
  // refused before any signature or payment request exists.
  allowlist: Object.freeze([
    { host: "gateway.usebuy.ai", pathPrefix: "/chainstack/celo" },
    { host: "gateway.usebuy.ai", pathPrefix: "/v1/social/reddit/posts/search" },
    { host: "gateway.usebuy.ai", pathPrefix: "/cencori/v1/chat/completions" },
  ]),
});

export function usdToAtomic(usd) {
  return Math.round(Number(usd) * 1_000_000);
}

export function atomicToUsd(atomic) {
  return (Number(atomic) / 1_000_000).toFixed(6).replace(/0+$/, "").replace(/\.$/, ".0");
}

function isAllowlisted(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:") return false;
  return POLICY.allowlist.some(
    (rule) => parsed.hostname === rule.host && parsed.pathname.startsWith(rule.pathPrefix),
  );
}

/**
 * Evaluate one planned payment.
 *
 * @param {object} input
 * @param {string} input.url            Full request URL the agent wants to pay for.
 * @param {number} input.amountAtomic   Quoted price in atomic 6-decimal units.
 * @param {number} input.spentTodayAtomic  Atomic units already paid in this run day.
 * @returns {{decision: "allow"|"needs_approval"|"refuse", reasons: string[]}}
 */
export function evaluatePayment({ url, amountAtomic, spentTodayAtomic }) {
  const reasons = [];

  if (!Number.isInteger(amountAtomic) || amountAtomic <= 0) {
    return { decision: "refuse", reasons: ["amount is not a positive integer of atomic units"] };
  }
  if (!isAllowlisted(url)) {
    reasons.push("route is not on the allowlist");
  }
  if (amountAtomic > POLICY.perCallCapAtomic) {
    reasons.push(
      `amount ${atomicToUsd(amountAtomic)} USD exceeds the per-call cap ${atomicToUsd(POLICY.perCallCapAtomic)} USD`,
    );
  }
  if (spentTodayAtomic + amountAtomic > POLICY.dailyCapAtomic) {
    reasons.push(
      `daily total would reach ${atomicToUsd(spentTodayAtomic + amountAtomic)} USD, above the daily cap ${atomicToUsd(POLICY.dailyCapAtomic)} USD`,
    );
  }
  if (reasons.length > 0) {
    return { decision: "refuse", reasons };
  }
  if (amountAtomic > POLICY.approvalAboveAtomic) {
    return {
      decision: "needs_approval",
      reasons: [
        `amount ${atomicToUsd(amountAtomic)} USD is above the approval threshold ${atomicToUsd(POLICY.approvalAboveAtomic)} USD`,
      ],
    };
  }
  return { decision: "allow", reasons: ["within caps and on the allowlist"] };
}
