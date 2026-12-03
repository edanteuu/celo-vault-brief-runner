# Loops House submission draft — Vault Brief Runner

Track: **Agent Vault: Online & Onchain Checkouts** (1st $700 · 2nd $300)
Deadline: Mon 7 Dec 2026, 09:00 GMT (16:00 WIB)
Target submit: Sun 6 Dec 2026

## Project name

Vault Brief Runner

## One-liner

An AI agent that signs in with Agent Vault and pays per request over x402 on
Celo mainnet to deliver a daily decision brief for a solo builder in Bandung.

## Named user and the real job

Ditya Prayudi (Bandung, Indonesia) runs several hackathon entries in
parallel. Each morning he must decide what to ship that day. Vault Brief
Runner does that job: it signs in to Loops House through Agent Vault,
confirms his hackathon state and deadline, buys competitor and market data
over x402, and delivers a one-page brief — deadline countdown, the $700
prize in rupiah at a live rate, signals, and a checklist. He used the
briefs on 4, 5 and 6 Dec to choose submit timing and content for this very
entry.

## How it works

1. Sign-in: the agent signs in to Loops House through the Agent Vault proxy
   with mock tokens. The vault holds the login; the agent never sees the
   password. (Track requirement met by sign-in; no card is charged.)
2. Payments: three x402 calls on Celo mainnet, paid in USD₮ from the
   owner's Agent Vault wallet on Buy — a batched Celo RPC read of the
   ERC-8004 registry (0.01), a Reddit competitor scan (0.005), and one
   inference call that writes the priorities (0.01). The agent never holds
   a key or signs a payment.
3. Guardrails: a policy layer mirrors the agent card — 0.01 per-call cap,
   0.03 daily cap, owner approval above 0.005, three-route allowlist. One
   over-cap call per run is refused before any payment exists.
4. Delivery: the brief is written to `briefs/` with every payment linked
   to its Celoscan transaction.

## Proof

- Repo: https://github.com/edanteuu/celo-vault-brief-runner
- Proof page: https://edanteuu.github.io/celo-vault-brief-runner/
- ERC-8004 agent: _ID + tx (audit/erc8004.json)_
- Attribution code: `celo_c3eeb499a7a7` (verify: `npm run verify:tx -- <hash>`)
- Payment txs: _list from audit/proof.json_
- Demo video: _YouTube link_

## Where the users and volume came from

One named user (the builder himself), real daily use on 4–6 Dec 2026.
Volume is three small x402 payments per run, funded by the hackathon
faucets (0.25 CELO + 0.10 USD₮). No self-trading, no arbitrage, no
sponsored-gas claims: the Agent Vault wallet pays Buy sellers directly,
and the only ops transactions are the ERC-8004 registration and the
faucet funding transfer, both carrying the attribution tag.

## Payout wallet

_Payout wallet registered on Loops House (CELO at USD equivalent)._
