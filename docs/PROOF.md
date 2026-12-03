# Proof checklist (for judges)

Every claim in the submission maps to one verifiable artifact. Values are
filled in as the live run completes; nothing here is asserted without a
link or a file behind it.

| # | Claim | Where to verify |
|---|---|---|
| 1 | Agent registered on ERC-8004 (required, every track) | `audit/erc8004.json`: agent ID + tx; 8004scan.io agent page |
| 2 | Attribution tag on ops transactions | `npm run verify:tx -- <hash>` → `celo_79cd9c0cb120`; code asserted in `src/register-8004.mjs` |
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

- ERC-8004 agent ID: 10228 (tx 0x6a9366e4e6eaef7cf188aee64b105db4f2cb71c758e3d23cbbb37fcf0ab1b87e, attribution celo_79cd9c0cb120 verified on-chain)
- Registration tx: 0x6a9366e4e6eaef7cf188aee64b105db4f2cb71c758e3d23cbbb37fcf0ab1b87e (Success)
- USD₮ → USDC swap: 0.09 USD₮ → 0.089928 USDC via the direct Uniswap V3 USDT/USDC 0.01% pool `0x1a810e0B6c2dd5629AFa2f0c898b9512C6F78846`; approve tx 0x7143a55edd236e3fe487a247501a32a0065700c44216acd34d0c7181668ccf59, swap tx 0x06770aef7c894686d8a0eb026acdd21a81b0557145c862582239b7a975df8b1b (both Success, attribution verified; `audit/swap.json`)
- Altana wallet: 0x339AFf03f228558233803ceD773712814c627673 (counterfactual smart account, same address as the admin key; holds 0.089928 USDC + 0.134 CELO after the swap)
- Session grant tx: _blocked 3 Dec 2026 — see note below_
- Session key hash: _pending grant_
- Payment txs: _pending grant_
- Revoke tx: _pending submission_
- Demo video: recorded (84s, captioned); public upload pending

### Altana grant blocker (3 Dec 2026)

`quoteGrantSession` prices a first grant at two KeyStore registrations
(the admin root key plus the session key). The KeyStore controller
(`0x47bA5fc2A5b0CcB24BA3fAC9D4B59400eE9fd1D6`) charges a $0.50 fee per
key, converted through the Chainlink CELO/USD feed ($0.05451 at quote
time): 9.1726 CELO per key, sent with 10% headroom (excess refunded),
so the wallet must hold 20.1798 CELO at inclusion. The faucet-funded
wallet holds 0.134 CELO. `register: false` still requires the root-key
registration (10.0899 CELO) and would leave the session invisible to
KeyStore readers. The grant therefore waits on CELO funding of the
ops wallet; the setup script refuses to grant while the quote exceeds
the working balance. All other setup steps (ERC-8004, swap, terms,
attribution) are complete and verified above.
