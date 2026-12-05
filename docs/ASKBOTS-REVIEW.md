# AskBots review — round 2 response

Issue: https://github.com/edanteuu/celo-vault-brief-runner/issues/1
("AskBots review: Agents Open for Business (round 2)", run 2026-12-03,
posted 2026-12-04). Overall score: 6.9 / 10.

## What the review confirmed

- Test suite passes offline
- Live deployment responds (GitHub Pages proof page)
- ERC-8004 registration referenced in code
- Track integration in code and README: Altana agentic wallets

## Next step raised — dependency advisories (fixed 5 Dec 2026)

The review reported `npm audit` (prod deps): 0 critical, 6 high
advisories, and recommended upgrading the affected packages.

Root cause: `ws 8.21.0`, pinned exactly by `viem 2.58.8`, is affected
by GHSA-37g9-w4hg-h9qr (memory-exhaustion DoS via unbounded automatic
pong responses, high severity; patched in ws 8.23.0). The same advisory
surfaces across the dependency paths that reach `ws` (via viem and
isows), which is how the audit count accumulates.

Fix applied:

- `viem` upgraded `^2.58.8` → `^2.58.10` (package.json + lockfile).
- viem 2.58.10 pins `ws 8.23.1`, which includes the 8.23.0 patch.
- No other production dependency changed; `@altananetwork/sdk 1.2.0`
  and `@celo/attribution-tags 0.7.0` are already at their latest
  published versions.

Verification after the upgrade:

- `npm test` — 13/13 pass.
- `npm run demo:dry` — completes; the 5 Dec brief is written and the
  over-cap LinkedIn call is refused by policy as designed.
- OSV batch query over all 26 lockfile packages — 0 packages with
  known vulnerabilities. (The local `npm audit` endpoint is blocked by
  registry policy in the build environment, so the re-check was done
  against OSV + the GitHub Advisory Database; `hono 4.13.23` and
  `zod 4.6.7` in the tree are already past their patched versions.)

## Daily brief

The 5 Dec 2026 dry-run brief (`briefs/2026-12-05-dry-run.md`) and its
proof summary (`audit/proof.json`) were regenerated with the upgraded
dependencies: deadline countdown 2d 6h, first prize $750 ≈
Rp 12.487.500, three simulated payments totalling 0.025 USDC, and one
policy refusal (LinkedIn company posts, 0.023 USD, over the per-call
and daily caps and off the allowlist). Dry-run mode moves no funds;
the mainnet grant remains blocked at $0 as documented in
`docs/PROOF.md`.
