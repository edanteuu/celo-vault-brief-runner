# Proof checklist (for judges)

Every claim in the submission maps to one verifiable artifact. Values are
filled in as the live run completes; nothing here is asserted without a
link or a file behind it.

| # | Claim | Where to verify |
|---|---|---|
| 1 | Agent registered on ERC-8004 (required, every track) | `audit/erc8004.json`: agent ID + tx; 8004scan.io agent page |
| 2 | Attribution tag on ops transactions | `npm run verify:tx -- <hash>` → `celo_c3eeb499a7a7`; code asserted in `src/register-8004.mjs` |
| 3 | Agent signed in to a regular website via Agent Vault | `docs/SIGNIN-RUNBOOK.md`; dated briefs quote the signed-in state; Agent Vault Activity |
| 4 | x402 payments settled on Celo mainnet | `audit/proof.json`: one Celoscan tx per paid call, all Success |
| 5 | Payments came from the Agent Vault wallet | Wallet address in `audit/proof.json`; tx sender matches on Celoscan |
| 6 | Spending stayed inside owner caps | `src/policy.mjs` + agent card limits; per-run total 0.025 USD₮ |
| 7 | Over-cap call refused, no funds moved | Audit step `payment_refused`; no tx exists for that call |
| 8 | Owner approval flow exercised | Wallet → Activity shows the approval-gated payments as Paid after approval |
| 9 | Named user, real job, real use | Ditya Prayudi; briefs dated 4–6 Dec 2026 in `briefs/`, used to choose submit timing/content |
| 10 | $0 builder capital | Faucet claims only: 0.25 CELO + 0.10 USD₮ (hackathon faucets); no card charged |
| 11 | Code written during the hackathon (from 20 Nov) | Repo commit history starts 3 Dec 2026 |
| 12 | Followed @Celo and @CeloDevs on X | @URSAprotocol following list |

## Live values

- ERC-8004 agent ID: _pending registration_
- Registration tx: _pending_
- Agent Vault wallet: _pending setup_
- Payment txs: _pending live run_
- Demo video: _pending recording_
