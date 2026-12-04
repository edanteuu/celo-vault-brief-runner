# Proof checklist (for judges)

Every claim in the submission maps to one verifiable artifact. Values are
filled in as the live run completes; nothing here is asserted without a
link or a file behind it.

| # | Claim | Where to verify |
|---|---|---|
| 1 | Agent registered on ERC-8004 (required, every track) | `audit/erc8004.json`: agent ID + tx; 8004scan.io agent page |
| 2 | Attribution tag on ops transactions | `npm run verify:tx -- <hash>` → `celo_79cd9c0cb120`; code asserted in `src/register-8004.mjs` |
| 3 | Agent acts from a non-custodial Altana smart wallet | Wallet address below (same address mainnet + Sepolia); Sepolia Celoscan shows the account + Keystore registration; mainnet account activates with the first grant (blocked at $0, see verdict below) |
| 4 | Session key granted by the owner with cap + allowlist + expiry | Sepolia grant tx below (account + registry legs CONFIRMED); terms in `docs/ALTANA-SESSION.md`. Mainnet grant blocked at $0 — quote verdict below |
| 5 | x402 payments settled on Celo mainnet | **Not claimed.** Mainnet payment rail is the blocked grant; brief payments are labelled simulated (`audit/proof.json`, dry-run). Mainnet settlements that do exist: ERC-8004 registration + USD₮→USDC swap (rows 1–2, Live values) |
| 6 | Payments came from the Altana wallet under the session key | Sepolia: session `execute` tx below (sender = wallet, under cap + allowlist). Mainnet: pending the grant funding in the verdict below |
| 7 | Spending stayed inside the granted cap | Per-run plan 0.025 USDC ≤ 0.03 USDC/day cap; `src/policy.mjs` mirrors the terms; Sepolia execute ran inside the granted cap |
| 8 | Over-cap, off-allowlist call refused, no funds moved | Audit step `payment_refused`; no tx exists for that call |
| 9 | Session revocable in one transaction | Sepolia revoke tx below (account + registry legs CONFIRMED) |
| 10 | Named user, real job, real use | Ditya Prayudi; briefs dated 4–6 Dec 2026 in `briefs/`, used to choose submit timing/content |
| 11 | $0 builder capital | Faucet claims only: 0.25 CELO + 0.10 USD₮ (hackathon faucets), USD₮ swapped to USDC onchain |
| 12 | Code written during the hackathon (from 20 Nov) | Repo commit history starts 3 Dec 2026 |
| 13 | Followed @Celo and @CeloDevs on X | @URSAprotocol following list |

## Live values

- ERC-8004 agent ID: 10228 (tx 0x6a9366e4e6eaef7cf188aee64b105db4f2cb71c758e3d23cbbb37fcf0ab1b87e, attribution celo_79cd9c0cb120 verified on-chain)
- Registration tx: 0x6a9366e4e6eaef7cf188aee64b105db4f2cb71c758e3d23cbbb37fcf0ab1b87e (Success)
- USD₮ → USDC swap: 0.09 USD₮ → 0.089928 USDC via the direct Uniswap V3 USDT/USDC 0.01% pool `0x1a810e0B6c2dd5629AFa2f0c898b9512C6F78846`; approve tx 0x7143a55edd236e3fe487a247501a32a0065700c44216acd34d0c7181668ccf59, swap tx 0x06770aef7c894686d8a0eb026acdd21a81b0557145c862582239b7a975df8b1b (both Success, attribution verified; `audit/swap.json`)
- Altana wallet: 0x339AFf03f228558233803ceD773712814c627673 (counterfactual smart account, same address as the admin key; holds 0.089928 USDC + 0.134 CELO after the swap)
- Session grant tx: _mainnet blocked at $0 — see verdict below; Sepolia grant 0x122f4d26891f9a12da32f0f8bc338b69c2f72b8468c81817927cc64f30f732bc (Success)_
- Session key hash: _recorded in `audit/sepolia-proof.json` (Sepolia session)_
- Payment txs: _mainnet x402 pending grant funding; Sepolia session execute 0xaeed0f2a9feb82a5fedb5544e90cc4a14a99dc9e13f89e5d01379be68f2ac101 (Success); brief payments labelled simulated_
- Revoke tx: _Sepolia 0xca470f82c0b27df84da2891f03c202b9a5201cacf72940ec6d2d7f5bb6a5ec39 (Success)_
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

### $0 quote test — verdict (b) (4 Dec 2026)

We re-ran the quotes with the documented $0 path
(`register: false`, relay fee in USDC) before any grant. Full output:
`audit/altana-zero-dollar-quote.json`.

- `quoteGrantSession(register: false, feeToken: [USDC])`: the single
  account line carries `value: 0`, `needed: 0` and no fee — but the
  relay's reason is explicit: "Not enough CELO for the registration:
  needs about 9.946863 CELO, you have 0.134052 CELO." The quote is
  `complete: false`; the zero balance row reflects the unquoted line,
  not a free grant.
- `quoteExecute` (admin, USDC `transfer(0)`, fee in USDC) throws the
  same shortfall: the wallet's first admin action prepends the
  KeyStore `initialRegisterKey` for the admin root key, and that
  registration fee is CELO-only. `register: false` skips the *session*
  key's registration; it does not skip the admin root registration on
  the first write.
- Comparison `register: true`: value 9.946863 CELO, needs about
  19.893727 CELO held (two keys × 110% headroom).

Verdict: the mainnet session cannot be granted at $0 with the
faucet-funded balance (0.134052 CELO). Shortfall for the root
registration alone: ≈9.81 CELO. No grant was sent. The entry therefore
carries (1) the Sepolia proof pack below as testnet evidence of the
full session lifecycle, clearly labelled testnet, and (2) the Agent
Vault track as the mainnet-weighted leg (`docs/AGENT-VAULT.md`). If
the wallet is funded with ≥9.95 CELO before the deadline, the grant
proceeds unchanged (`npm run altana:setup` re-quotes and refuses
while underfunded).

### Sepolia proof pack (testnet, 4 Dec 2026)

Full session lifecycle on Celo Sepolia (chain 11142220), funded by the
official faucet through an API key minted with ERC-8004 agent #10228.
Raw record: `audit/sepolia-proof.json`. All receipts verified Success
on Sepolia Celoscan:

- Faucet drip (3 S-CELO): 0x9754532bf1daa69f2564405e99169ba1327402192f9ff0bf7ef311d057a02e59
- Registered grant (account + registry legs CONFIRMED): 0x122f4d26891f9a12da32f0f8bc338b69c2f72b8468c81817927cc64f30f732bc
- Session execute (EURm `transfer(0)` under cap + allowlist): 0xaeed0f2a9feb82a5fedb5544e90cc4a14a99dc9e13f89e5d01379be68f2ac101
- Revoke (account + registry legs CONFIRMED): 0xca470f82c0b27df84da2891f03c202b9a5201cacf72940ec6d2d7f5bb6a5ec39

Testnet evidence only — Loops House scores Celo mainnet; this pack
proves the integration mechanics, not mainnet usage.
