# Vault Brief Runner

**An AI agent that signs in with Agent Vault and pays its own way over x402 on Celo mainnet — to do a real job for a real person.**

Built for **Agents Open for Business** (Loops House), track **Agent Vault: Online & Onchain Checkouts** ($700 / $300).

- Live proof page: https://edanteuu.github.io/celo-vault-brief-runner/
- ERC-8004 agent: see `audit/erc8004.json` (registered on Celo mainnet)
- Attribution code: `celo_c3eeb499a7a7` (derived from this repo slug, asserted in code)

## The named user and the real job

**Ditya Prayudi**, a solo indie builder in Bandung, Indonesia, runs several
hackathon and bounty entries in parallel. Every morning he has to answer one
question before he starts work: *given today's deadlines, competitor movement,
and what the prize is actually worth in rupiah, what do I ship today?*

Vault Brief Runner does that job end to end:

1. **Signs in** to a regular website (Loops House) through **Agent Vault** —
   the vault holds the login, the agent only ever handles mock tokens, and
   the password is never seen by the agent. It confirms the hackathon
   registration state and the submission deadline.
2. **Buys three small data calls over x402 on Celo mainnet**, paid from the
   owner's **Agent Vault wallet** (the agent never holds a key and never
   signs a payment):
   - a batched Celo RPC read of the ERC-8004 Identity Registry (competitor
     registrations on-chain),
   - a Reddit search for public discussion of the hackathon,
   - one paid LLM inference call that turns the signals into priorities.
3. **Delivers the brief**: deadline countdown, the $700 first prize converted
   to rupiah at a live rate, the signals, the paid summary, every payment
   with its Celoscan proof link, and a checklist for the day.

The brief is used for real on 4, 5 and 6 Dec 2026 to decide submit timing and
content before the **Mon 7 Dec 2026, 16:00 WIB** deadline.

## Why this is a purchase, not a demo payment

The agent takes a purchase from start to finish for its user: it authenticates
as the user on a regular website (Agent Vault sign-in), then pays on-chain
for the data the job needs (x402 on Buy), then delivers the finished product
(the brief). Card checkout is intentionally not used: per the track rules,
signing in through Agent Vault meets the requirement, and the x402 payment
the track asks for is a small per-request stablecoin payment. No real card
is ever charged.

## Safety: the owner stays in control

Two independent layers enforce the same limits:

| Control | Agent policy (`src/policy.mjs`) | Agent Vault agent card |
|---|---|---|
| Per-call cap | 0.01 USD, refused locally | Per-payment limit |
| Daily cap | 0.03 USD per run day | Rolling caps |
| Approval | Calls above 0.005 USD flagged | "Asks you above" → owner approves in dashboard |
| Allowlist | 3 Buy gateway routes only | Merchant rules (`sellers.usebuy.ai`) |
| Kill switch | — | **Pause all agents** on the dashboard |

Every run also attempts one deliberately over-cap, off-allowlist call
(LinkedIn company posts, 0.023 USD). The policy refuses it **before any
payment request exists** — no signature, no funds moved — and the refusal is
written to the audit log. A compromised agent still cannot spend past the
agent card: Agent Vault checks the same limits again at payment time.

## Payments (x402 on Celo mainnet, paid in USD₮)

| Call | Route | Price | Why |
|---|---|---|---|
| ERC-8004 registry snapshot | `gateway.usebuy.ai/chainstack/celo` | 0.01 USD | Competitor registrations, read on-chain |
| Reddit competitor scan | `gateway.usebuy.ai/v1/social/reddit/posts/search` | 0.005 USD | Public discussion signals |
| Brief summary inference | `gateway.usebuy.ai/cencori/v1/chat/completions` | 0.01 USD | The agent buys its own thinking |
| LinkedIn company posts | `gateway.usebuy.ai/v1/social/linkedin/company/posts` | 0.023 USD | **Refused by policy** (guardrail proof) |

Total planned spend per full run: **0.025 USD₮**, funded from the hackathon USD₮
faucet (0.10 USD₮). The Agent Vault Free plan allows 5 payments per rolling
30 days, so the live schedule buys 3 calls on day one, then the single most
valuable call on each following day (`--only`), for 5 paid calls total.
Gas for the ERC-8004 registration and the wallet funding
transfer comes from the CELO faucet (0.25 CELO). **Builder capital spent: $0.**

## Proof

| Item | Evidence |
|---|---|
| ERC-8004 registration | `audit/erc8004.json` — agent ID, tx hash, Celoscan link |
| Attribution tag | `npm run verify:tx -- <hash>` decodes `celo_c3eeb499a7a7` from the tx |
| x402 payments | `audit/proof.json` + the proof page (tx hash per payment) |
| Agent Vault sign-in | `docs/SIGNIN-RUNBOOK.md` + dated briefs in `briefs/` |
| Refused over-cap call | Audit log entry `payment_refused`, no tx exists |

## Run it

```bash
npm install
npm test            # policy + brief tests (13 checks)
npm run demo:dry    # full run with simulated payments, writes a sample brief
```

Live run (needs the owner's Agent Vault setup — see `docs/SIGNIN-RUNBOOK.md`):

```bash
cp .env.example .env   # fill Agent Vault values; never commit .env
npm run demo:live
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
                 │  policy.mjs ── caps, allowlist, approval   │
                 │  agent.mjs  ── orchestrates the run        │
                 │  brief.mjs  ── builds the decision brief   │
                 └───────┬──────────────────────┬─────────────┘
                         │ mock tokens only     │ pay_request
                         ▼                      ▼
                 ┌───────────────┐      ┌──────────────────┐
                 │  Agent Vault  │      │  Agent Vault     │
                 │  proxy browser│      │  wallet (Celo)   │
                 │  sign-in      │      │  x402 payments   │
                 └───────┬───────┘      └────────┬─────────┘
                         ▼                       ▼
                   Loops House            Buy gateway ──► Celo mainnet
                   (regular site)         (RPC, search,   settlement
                                           inference)     + Celoscan proof

   ERC-8004 Identity Registry: agent identity, x402Support=true
   ERC-8021 attribution: celo_c3eeb499a7a7 on every ops transaction
```

## Repo map

- `src/policy.mjs` — spending policy (caps, allowlist, approval threshold)
- `src/agent.mjs` — the run: sign-in → paid calls → brief → audit
- `src/agent-vault.mjs` — Agent Vault wallet payment client (+ Buy CLI dev fallback)
- `src/brief.mjs` — pure brief builder
- `src/register-8004.mjs` — ERC-8004 registration with attribution tag
- `src/verify.mjs` — decode a tx's attribution codes
- `agent.json` — ERC-8004 registration file
- `docs/SIGNIN-RUNBOOK.md` — exact Agent Vault MCP sign-in sequence
- `docs/DEMO-SCRIPT.md` — 2-minute demo video script
- `docs/PROOF.md` — proof checklist for judges
- `test/` — `node --test` suite

## License

MIT © 2026 Ditya Prayudi
