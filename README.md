# Vault Brief Runner

**An AI agent that does a real job for a real person — a daily decision brief for a solo builder in Bandung — with its spending authority scoped, capped, and revocable onchain.**

Built for **Agents Open for Business** (Loops House). Entered in two tracks: **Altana Smart Agentic Wallets** ($750 + 25,000 XP / $250 + 10,000 XP) and **Agent Vault: Online & Onchain Checkouts** ($700 / $300).

- Loops House project: https://www.loops.house/explore-projects/vault-brief-runner-0a3f1 (submitted 3 Dec 2026; on-chain checker: "Tag seen on-chain", "ERC-8004 identity registered")
- Live proof page: https://edanteuu.github.io/celo-vault-brief-runner/
- ERC-8004 agent: #10228 on Celo mainnet (`audit/erc8004.json`)
- Attribution code: `celo_79cd9c0cb120` (assigned by Loops House at enrollment, asserted in code; repo-derived code tagged alongside)

## The named user and the real job

**Ditya Prayudi**, a solo indie builder in Bandung, Indonesia, runs several
hackathon and bounty entries in parallel. Every morning he has to answer one
question before he starts work: *given today's deadlines, competitor movement,
and what the prize is actually worth in rupiah, what do I ship today?*

Vault Brief Runner does that job:

1. **Confirms the registration state** on Loops House (project submitted,
   event LIVE, submission deadline Mon 7 Dec 16:00 WIB) — the record written
   at sign-up, re-checked against the public hackathon page.
2. **Buys three small data calls over x402** (batched Celo RPC read of the
   ERC-8004 registry, Reddit competitor scan, one inference call) inside a
   hard spending policy: 0.01 USD per-call cap, 0.03 USD daily cap,
   three-route allowlist. One deliberately over-cap, off-allowlist call per
   run is refused before any payment exists.
3. **Delivers the brief**: deadline countdown, the $750 first prize converted
   to rupiah, the signals, the summary, every payment record, and a
   checklist for the day. Dated briefs live in `briefs/`.

## What is proven where (read this before judging)

This entry was built at **$0 builder capital** — hackathon faucets only
(0.25 CELO + 0.10 USD₮). Two facts shaped the final evidence, and both are
documented with receipts rather than hidden:

- **Celo mainnet (live, verified):** ERC-8004 agent #10228 registered with
  the attribution tag; 0.09 USD₮ swapped to 0.089928 USDC through the direct
  Uniswap V3 pool, both transactions tagged and successful. The Loops House
  on-chain checker confirms the tag and the identity.
- **Altana mainnet session grant — blocked at $0, proven on Sepolia:** a
  first Altana grant registers two KeyStore keys at a $0.50 fee each,
  converted through the Chainlink CELO/USD feed. At the quoted price the
  wallet must hold ≈20.18 CELO at inclusion (≈9.95 CELO for the admin root
  registration alone); the faucet-funded wallet holds 0.134 CELO. We
  re-quoted the documented $0 path (`register: false`, relay fee in USDC)
  and the relay still requires the CELO root registration
  (`audit/altana-zero-dollar-quote.json`). No grant was sent on mainnet.
  The full session lifecycle — faucet → registered grant → session
  `execute` under cap + allowlist → revoke — is proven end to end on Celo
  Sepolia with verified receipts (`audit/sepolia-proof.json`,
  `docs/PROOF.md`). Testnet evidence is labelled testnet; it proves the
  integration mechanics, not mainnet usage. The setup script re-quotes and
  refuses to grant while underfunded, so funding the wallet with ≥9.95 CELO
  before the deadline would complete the mainnet grant unchanged.
- **Agent Vault leg (mainnet-weighted):** the owner's Agent Vault account
  (Free plan) holds the Loops House login and an agent card capped at 0.01
  per payment with confirmation above 0.005 (`docs/AGENT-VAULT.md`). Per
  the track FAQ, signing in to a regular website through Agent Vault
  satisfies the track with card checkout optional. Agent Vault payments run
  through its MCP/API surface; this repo's agent never holds Agent Vault
  keys and does not claim executions it did not perform.

Daily briefs for 4–6 Dec are generated in dry-run mode (simulated payments,
clearly labelled, no funds moved) because the mainnet payment rail is the
blocked grant above. The policy layer, refusal proof, countdown, and
rupiah conversion in those briefs are the real production code paths
(`npm run demo:dry`, 13/13 tests green).

## The session key: authority the owner can prove and revoke

Session terms approved by the owner and enforced by the Altana account
(proven on Sepolia; mainnet grant pending the CELO hold above):

| Control | Granted on the Altana wallet | Agent policy mirror (`src/policy.mjs`) |
|---|---|---|
| Spend cap | 0.03 USDC/day (account-enforced for `execute`; SDK-checked before signing x402) | 0.03 USD/day, refused locally |
| Per-call cap | Bounded by the daily cap + working balance | 0.01 USD per call |
| Contract allowlist | `execute` may call USDC + Permit2 only | 3 Buy gateway routes only |
| Expiry | Mon 7 Dec 2026 16:00 WIB (the deadline) | — |
| Kill switch | `revokeSession` — one transaction, immediate (Sepolia tx in `docs/PROOF.md`) | — |

## Payments (x402, paid in USDC when the rail is funded)

| Call | Route | Price | Why |
|---|---|---|---|
| ERC-8004 registry snapshot | `gateway.usebuy.ai/chainstack/celo` | 0.01 USD | Competitor registrations, read on-chain |
| Reddit competitor scan | `gateway.usebuy.ai/v1/social/reddit/posts/search` | 0.005 USD | Public discussion signals |
| Brief summary inference | `gateway.usebuy.ai/cencori/v1/chat/completions` | 0.01 USD | The agent buys its own thinking |
| LinkedIn company posts | `gateway.usebuy.ai/v1/social/linkedin/company/posts` | 0.023 USD | **Refused by policy** (guardrail proof) |

Planned spend per run: **0.025 USDC**. The wallet already holds 0.089928
USDC from the tagged mainnet swap — enough for three runs plus the test
payment, the moment the session grant can be funded.

## Proof

| Item | Evidence |
|---|---|
| ERC-8004 registration (mainnet) | `audit/erc8004.json` — agent #10228, tx, Celoscan link |
| Attribution tag (mainnet) | `npm run verify:tx -- <hash>` decodes `celo_79cd9c0cb120` |
| USD₮→USDC swap (mainnet) | `audit/swap.json` — approve + swap txs, both Success |
| Altana $0 quote verdict | `audit/altana-zero-dollar-quote.json` + `docs/PROOF.md` |
| Session lifecycle (Sepolia) | `audit/sepolia-proof.json` — faucet, grant, execute, revoke receipts |
| Agent Vault leg | `docs/AGENT-VAULT.md` — account, card caps, remaining owner steps |
| Registration check + briefs | `audit/loops-registration.json` + dated briefs in `briefs/` |
| Refused over-cap call | Audit log entry `payment_refused`, no tx exists |
| AskBots round-2 review | `docs/ASKBOTS-REVIEW.md` — 6.9/10; dependency advisories fixed (viem 2.58.10, ws 8.23.1) |

## Run it

```bash
npm install
npm test            # policy + brief tests (13 checks)
npm run demo:dry    # full run with simulated payments, writes a sample brief
```

Altana setup (owner approves the session terms first; see
`docs/ALTANA-SESSION.md`). The setup refuses to grant while the wallet
cannot cover the KeyStore registration hold:

```bash
npm run altana:check     # read-only: wallet address, balances, terms
npm run altana:setup     # quote, grant the session key, persist it (600, never committed)
npm run altana:test-pay  # one 0.005 USDC Reddit call end to end
npm run demo:live        # the real run (needs the granted session)
```

ERC-8004 registration (ops wallet, faucet-funded):

```bash
npm run register:8004:dry   # simulate, sends nothing
npm run register:8004       # register with attribution tag, writes audit/erc8004.json
```

## Architecture

```
                 ┌────────────────────────────────────────────┐
                 │              Vault Brief Runner             │
                 │  policy.mjs ── caps, allowlist (mirror)    │
                 │  agent.mjs  ── orchestrates the run        │
                 │  brief.mjs  ── builds the decision brief   │
                 └───────┬──────────────────────┬─────────────┘
                         │ registration check   │ fetchWithX402
                         ▼                      ▼
                   Loops House          ┌──────────────────┐
                   (public page +       │  Altana smart    │
                    sign-up record)     │  wallet          │
                                        │  session key:    │
                                        │  cap · allowlist │
                                        │  expiry · revoke │
                                        └────────┬─────────┘
                                                 ▼
                                          Buy gateway ──► settlement
                                          (RPC, search,   + Celoscan proof
                                           inference)

   Mainnet live: ERC-8004 #10228 · tagged USD₮→USDC swap · Loops checker green
   Sepolia proven: grant → execute → revoke (mainnet grant needs ≈9.95 CELO hold)
   Agent Vault: account + capped agent card + stored Loops login (docs/AGENT-VAULT.md)
```

## Repo map

- `src/policy.mjs` — spending policy mirror (caps, allowlist, flag threshold)
- `src/agent.mjs` — the run: registration check → paid calls → brief → audit
- `src/altana.mjs` — session terms + x402 payment from the session key
- `src/setup-altana.mjs` — one-time wallet/session setup + test payment (quote-guarded)
- `src/swap-usdt-usdc.mjs` — tagged USD₮→USDC swap through the direct V3 pool
- `src/brief.mjs` — pure brief builder
- `src/register-8004.mjs` — ERC-8004 registration with attribution tag
- `src/verify.mjs` — decode a tx's attribution codes
- `agent.json` — ERC-8004 registration file
- `docs/ALTANA-SESSION.md` — session grant terms + setup sequence
- `docs/AGENT-VAULT.md` — Agent Vault leg status + remaining owner steps
- `docs/DEMO-SCRIPT.md` — 2-minute demo video script
- `docs/PROOF.md` — proof checklist for judges (incl. the $0 grant verdict)
- `docs/ASKBOTS-REVIEW.md` — AskBots round-2 review response + advisory fix
- `test/` — `node --test` suite

## License

MIT © 2026 Ditya Prayudi
