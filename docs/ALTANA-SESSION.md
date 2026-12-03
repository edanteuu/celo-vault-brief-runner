# Altana session — grant terms and setup sequence

The agent acts from a non-custodial Altana smart wallet under a session
key the wallet owner granted. This document records the exact terms and
the one-time setup sequence, so any judge can re-derive what the agent
was allowed to do.

## Granted terms (approved by the owner before setup)

- **Spend cap:** 0.03 USDC per day (periods reset at 00:00 UTC). The
  account enforces the cap onchain for `execute` calls; the Altana SDK
  checks the same cap before signing an x402 authorization and throws
  `spend_limit_exceeded` over the limit.
- **Contract allowlist (`execute`):** USDC
  (`0xcebA9300f2b948710d2653dD7B07f33A8B32118C`) and Permit2
  (`0x000000000022D473030F116dDEE9F6B43aC78BA3`) only.
- **x402 tokens:** USDC — granting approves USDC to Permit2 and registers
  both signature checkers (Permit2 and the USDC token) for the session
  key in the same intent.
- **Expiry:** Mon 7 Dec 2026, 16:00 WIB (`2026-12-07T09:00:00Z`) — the
  hackathon submission deadline.
- **Working balance only:** the wallet holds the faucet USDC it spends
  (plus a little CELO for gas). Nothing else is reachable by the
  session key, whatever signs with it.
- **Revocation:** `revokeSession` — one transaction; the account stops
  accepting the key as soon as the revoke confirms. Demonstrated at
  submission time and recorded in `docs/PROOF.md`.

The local policy layer (`src/policy.mjs`) mirrors these terms — 0.01
USDC per-call cap, 0.03 USDC daily cap, three-route Buy allowlist — so
an over-cap or off-allowlist call is refused before any signature
exists, and the session key enforces the same limits again at payment
time.

## Setup sequence (one time, after ERC-8004 registration)

```bash
npm run altana:check     # counterfactual wallet address, balances, terms (read-only)
# fund the wallet: swap faucet USD₮ → USDC, keep CELO for gas/fees
npm run altana:setup     # quote the grant, grant the session, persist it (mode 600)
npm run altana:test-pay  # one 0.005 USDC Reddit call; verify settlement on Celoscan
npm run demo:live        # the real run
```

The session material (session private key + serialized session) is
stored outside the repo with mode 600 and is never committed or printed.
The admin key stays with the wallet owner; the agent process only ever
loads the session key.

Every SDK transaction carries the ERC-8021 codes `altana`,
`celo_79cd9c0cb120` and `celo_c3eeb499a7a7` (client `appCode`), so
grant, payment and revoke transactions are attributable onchain. The
SDK's automatic ERC-8004 registration is disabled (`agentIdentity:
false`): this wallet already holds agent #10228.

### Grant cost note (measured 3 Dec 2026)

A first grant registers two KeyStore keys (admin root + session). The
controller fee is $0.50 per key in CELO (`getRegistrationFeeInWei()`),
9.1726 CELO per key at the $0.05451 feed price, so the wallet must
hold 20.1798 CELO (fee × 110% × 2, excess refunded) at inclusion. The
setup script quotes first and refuses to grant while any quoted
balance is insufficient; relay fees themselves are paid in USDC
(`feeToken`).

## Payment rail notes

- `fetchWithX402` prefers the EIP-3009 rail here: Circle USDC on Celo
  verifies `transferWithAuthorization` through ERC-1271
  (`SignatureChecker`), so the session key's smart-wallet signature
  settles directly. The Permit2 rail is the fallback (`preferRail`).
- The SDK checks the two approvals (Permit2 spender + signature
  checker) before paying and refuses, naming the missing one.
- A payment is signed once and retried once. If the gateway answers
  the retry with another 402, the settlement state is checked onchain
  before any re-payment — never paid twice blind.
