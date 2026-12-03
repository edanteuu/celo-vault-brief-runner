# Proof checklist (for judges)

Every claim in the submission maps to one verifiable artifact. Values are
filled in as the live run completes; nothing here is asserted without a
link or a file behind it.

| # | Claim | Where to verify |
|---|---|---|
| 1 | Agent registered on ERC-8004 (required, every track) | `audit/erc8004.json`: agent ID + tx; 8004scan.io agent page |
| 2 | Attribution tag on ops transactions | `npm run verify:tx -- <hash>` → `celo_c3eeb499a7a7`; code asserted in `src/register-8004.mjs` |
| 3 | Agent acts from a non-custodial Altana smart wallet | Wallet address below; Celoscan shows the account + Keystore registration |
| 4 | Session key granted by the owner with cap + allowlist + expiry | Grant tx below; terms in `docs/ALTANA-SESSION.md`; `getKey` on the account with the key hash |
| 5 | x402 payments settled on Celo mainnet | `audit/proof.json`: one Celoscan tx per paid call, all Success |
| 6 | Payments came from the Altana wallet under the session key | Tx sender = wallet address on Celoscan; ERC-1271 authorization verified by USDC/Permit2 |
| 7 | Spending stayed inside the granted cap | Per-run total 0.025 USDC ≤ 0.03 USDC/day cap; `src/policy.mjs` mirrors the terms |
| 8 | Over-cap, off-allowlist call refused, no funds moved | Audit step `payment_refused`; no tx exists for that call |
| 9 | Session revocable in one transaction | Revoke tx below (demonstrated at submission) |
| 10 | Named user, real job, real use | Ditya Prayudi; briefs dated 4–6 Dec 2026 in `briefs/`, used to choose submit timing/content |
| 11 | $0 builder capital | Faucet claims only: 0.25 CELO + 0.10 USD₮ (hackathon faucets), USD₮ swapped to USDC onchain |
| 12 | Code written during the hackathon (from 20 Nov) | Repo commit history starts 3 Dec 2026 |
| 13 | Followed @Celo and @CeloDevs on X | @URSAprotocol following list |

## Live values

- ERC-8004 agent ID: _pending registration_
- Registration tx: _pending_
- Altana wallet: _pending setup_
- Session grant tx: _pending_
- Session key hash: _pending_
- Payment txs: _pending live run_
- Revoke tx: _pending submission_
- Demo video: _pending recording_
