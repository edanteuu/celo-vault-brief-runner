# Loops House submission draft — Vault Brief Runner

Track: **Altana Smart Agentic Wallets** (1st $750 + 25,000 XP · 2nd $250 + 10,000 XP)
Deadline: Mon 7 Dec 2026, 09:00 GMT (16:00 WIB)
Target submit: Sun 6 Dec 2026

## Project name

Vault Brief Runner

## One-liner

An AI agent that pays its own way over x402 on Celo mainnet from a
non-custodial Altana smart wallet — under a session key with an onchain
spend cap, contract allowlist, and expiry — to deliver a daily decision
brief for a solo builder in Bandung.

## Named user and the real job

Ditya Prayudi (Bandung, Indonesia) runs several hackathon entries in
parallel. Each morning he must decide what to ship that day. Vault Brief
Runner does that job: it confirms his Agents Open for Business registration
state and deadline on Loops House, buys competitor and market data over
x402, and delivers a one-page brief — deadline countdown, the $750 prize
in rupiah at a live rate, signals, and a checklist. He used the briefs on
4, 5 and 6 Dec to choose submit timing and content for this very entry.

## How it works

1. Session key: the wallet owner granted the agent a session key on his
   Altana smart wallet — 0.03 USDC/day spend cap, `execute` allowlist of
   USDC + Permit2, expiry at the submission deadline, revocable in one
   transaction. The admin key never leaves the owner's side; the wallet
   holds only its working balance.
2. Payments: three x402 calls on Celo mainnet per run, paid in USDC from
   the Altana wallet on Buy — a batched Celo RPC read of the ERC-8004
   registry (0.01), a Reddit competitor scan (0.005), and one inference
   call that writes the priorities (0.01). The session key signs an
   ERC-1271 authorization; the Altana SDK checks the granted cap before
   signing, and the account enforces the cap onchain for execute calls.
3. Guardrails: a local policy layer mirrors the session terms — 0.01
   per-call cap, 0.03 daily cap, three-route allowlist. One over-cap,
   off-allowlist call per run is refused before any payment exists.
4. Delivery: the brief is written to `briefs/` with every payment linked
   to its Celoscan transaction.

## Proof

- Loops House project: https://www.loops.house/explore-projects/vault-brief-runner-0a3f1 (submitted 3 Dec 2026; on-chain checker: "Tag seen on-chain", "ERC-8004 identity registered")
- Repo: https://github.com/edanteuu/celo-vault-brief-runner
- Proof page: https://edanteuu.github.io/celo-vault-brief-runner/
- ERC-8004 agent: #10228 — tx 0x6a9366e4e6eaef7cf188aee64b105db4f2cb71c758e3d23cbbb37fcf0ab1b87e (audit/erc8004.json)
- Altana wallet + session grant tx: _docs/PROOF.md_
- Attribution code: `celo_79cd9c0cb120` (verify: `npm run verify:tx -- <hash>`)
- Payment txs: _list from audit/proof.json_
- Demo video: https://edanteuu.github.io/celo-vault-brief-runner/demo.mp4 (84s captioned walkthrough; YouTube upload pending channel verification/daily-limit reset — live-proof cut replaces this before final submit)

## Where the users and volume came from

One named user (the builder himself), real daily use on 4–6 Dec 2026.
Volume is three small x402 payments per run, funded by the hackathon
faucets (0.25 CELO + 0.10 USD₮ swapped to USDC). No self-trading, no
arbitrage, no sponsored-gas claims: the Altana wallet pays Buy sellers
directly under the session key, and the ops transactions (ERC-8004
registration, stablecoin swap, session grant) all carry the attribution
tag.

## Payout wallet

_Payout wallet registered on Loops House (CELO at USD equivalent)._
