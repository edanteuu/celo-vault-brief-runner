# Loops House submission — Vault Brief Runner

Tracks: **Altana Smart Agentic Wallets** (1st $750 + 25,000 XP · 2nd $250 + 10,000 XP) and **Agent Vault: Online & Onchain Checkouts** (1st $700 · 2nd $300)
Deadline: Mon 7 Dec 2026, 09:00 GMT (16:00 WIB)
Submitted: 3 Dec 2026 — https://www.loops.house/explore-projects/vault-brief-runner-0a3f1 (final evidence update 6 Dec 2026)

## Project name

Vault Brief Runner

## One-liner

An AI agent that delivers a daily decision brief for a solo builder in
Bandung, with its spending authority scoped by an onchain session key —
cap, contract allowlist, expiry, one-transaction revocation — and every
claim backed by a verifiable artifact.

## Named user and the real job

Ditya Prayudi (Bandung, Indonesia) runs several hackathon entries in
parallel. Each morning he must decide what to ship that day. Vault Brief
Runner does that job: it confirms his Agents Open for Business
registration state and deadline on Loops House, buys competitor and
market data over x402 inside a hard spending policy, and delivers a
one-page brief — deadline countdown, the $750 prize in rupiah, signals,
and a checklist (4 Dec brief: 3d 5h 47m left, $750 ≈ Rp12.487.500).
Dated briefs for 4–6 Dec are in `briefs/`; he used them to choose submit
timing and content for this very entry.

## How it works

1. Session key: the wallet owner approved a session key on his Altana
   smart wallet — 0.03 USDC/day spend cap, `execute` allowlist of USDC +
   Permit2, expiry at the submission deadline, revocable in one
   transaction. The admin key never leaves the owner's side; the wallet
   holds only its working balance.
2. Payments: three x402 calls per run on Buy — a batched Celo RPC read
   of the ERC-8004 registry (0.01), a Reddit competitor scan (0.005),
   and one inference call that writes the priorities (0.01). A local
   policy layer mirrors the session terms (0.01 per-call cap, 0.03 daily
   cap, three-route allowlist); one over-cap, off-allowlist call per run
   is refused before any payment exists.
3. Agent Vault leg: the owner's Agent Vault account (Free plan) holds
   the Loops House login and an agent card capped at 0.01 per payment
   with confirmation above 0.005. Per the track FAQ, signing in to a
   regular website through Agent Vault satisfies the track with card
   checkout optional (`docs/AGENT-VAULT.md`).
4. Delivery: the brief is written to `briefs/` with every payment
   record and its proof link.

## The $0 constraint, stated plainly

Builder capital spent: **$0** — hackathon faucets only (0.25 CELO +
0.10 USD₮). That constraint decided what could be proven where:

- **Mainnet, live and verified:** ERC-8004 agent #10228 (tx
  0x6a9366e4…b87e, attribution `celo_79cd9c0cb120` verified on-chain;
  Loops checker: "Tag seen on-chain", "ERC-8004 identity registered");
  0.09 USD₮ → 0.089928 USDC swap through the direct Uniswap V3 pool
  (approve 0x7143a55e…cf59, swap 0x06770aef…8b1b, both Success, tagged).
- **Altana mainnet grant — blocked at $0:** a first grant registers two
  KeyStore keys at $0.50 each via the Chainlink CELO/USD feed; the
  wallet must hold ≈20.18 CELO at inclusion (≈9.95 CELO for the admin
  root registration alone). The faucet wallet holds 0.134 CELO. The
  documented $0 path (`register: false`, USDC relay fee) was re-quoted
  and still requires the CELO root registration
  (`audit/altana-zero-dollar-quote.json`). No mainnet grant was sent;
  the setup script refuses to grant while underfunded.
- **Sepolia proof pack (testnet, labelled):** the full session
  lifecycle on Celo Sepolia — faucet 0x9754532b…e59, registered grant
  0x122f4d26…2bc, session execute under cap + allowlist 0xaeed0f2a…101,
  revoke 0xca470f82…e39 — all receipts verified Success
  (`audit/sepolia-proof.json`). This proves the integration mechanics,
  not mainnet usage, and is not presented as mainnet traction.
- **Briefs 4–6 Dec** are dry-run productions (simulated payments,
  labelled, no funds moved) because the mainnet payment rail is the
  blocked grant. Policy, refusal proof, countdown, and rupiah
  conversion run the real code paths (13/13 tests green).

If the wallet is funded with ≥9.95 CELO before the deadline, the
mainnet grant and live payments proceed unchanged — the USDC working
balance (0.089928) already covers three runs plus the test payment.

## Proof

- Loops House project: https://www.loops.house/explore-projects/vault-brief-runner-0a3f1 (submitted 3 Dec 2026)
- Repo: https://github.com/edanteuu/celo-vault-brief-runner
- Proof page: https://edanteuu.github.io/celo-vault-brief-runner/
- ERC-8004 agent: #10228 — tx 0x6a9366e4e6eaef7cf188aee64b105db4f2cb71c758e3d23cbbb37fcf0ab1b87e (`audit/erc8004.json`)
- Mainnet swap: `audit/swap.json` (approve + swap txs above)
- Altana $0 verdict: `audit/altana-zero-dollar-quote.json`, `docs/PROOF.md`
- Sepolia lifecycle: `audit/sepolia-proof.json` (four txs above)
- Agent Vault leg: `docs/AGENT-VAULT.md`
- Attribution code: `celo_79cd9c0cb120` (verify: `npm run verify:tx -- <hash>`)
- Demo video: _public YouTube link added at final update, 6 Dec_

## Where the users and volume came from

One named user (the builder himself), real daily use on 4–6 Dec 2026.
No self-trading, no arbitrage, no sponsored-gas claims, no invented
traction: mainnet volume is the ERC-8004 registration and the tagged
stablecoin swap; testnet volume is labelled testnet; brief payments are
labelled simulated until the grant can be funded.

## Payout wallet

0xf6fd14A9B3024D2Fe569420ade41be5A86aF8b53 (registered on Loops House; prizes paid in CELO at USD equivalent).
