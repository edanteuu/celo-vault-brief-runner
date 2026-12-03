# Vault Brief Runner

**An AI agent that pays its own way over x402 on Celo mainnet from a non-custodial Altana smart wallet, under a session key its owner granted — to do a real job for a real person.**

Built for **Agents Open for Business** (Loops House), track **Altana Smart Agentic Wallets** ($750 + 25,000 XP / $250 + 10,000 XP).

- Live proof page: https://edanteuu.github.io/celo-vault-brief-runner/
- ERC-8004 agent: see `audit/erc8004.json` (registered on Celo mainnet)
- Attribution code: `celo_79cd9c0cb120` (assigned by Loops House at enrollment, asserted in code; repo-derived code tagged alongside)

## The named user and the real job

**Ditya Prayudi**, a solo indie builder in Bandung, Indonesia, runs several
hackathon and bounty entries in parallel. Every morning he has to answer one
question before he starts work: *given today's deadlines, competitor movement,
and what the prize is actually worth in rupiah, what do I ship today?*

Vault Brief Runner does that job end to end:

1. **Confirms the registration state** on Loops House (project registered for
   Agents Open for Business, event LIVE, submission deadline Mon 7 Dec
   16:00 WIB) — the record written at sign-up, re-checked against the public
   hackathon page.
2. **Buys three small data calls over x402 on Celo mainnet**, paid from the
   owner's **Altana smart wallet** under a session key:
   - a batched Celo RPC read of the ERC-8004 Identity Registry (competitor
     registrations on-chain),
   - a Reddit search for public discussion of the hackathon,
   - one paid LLM inference call that turns the signals into priorities.
3. **Delivers the brief**: deadline countdown, the $750 first prize converted
   to rupiah at a live rate, the signals, the paid summary, every payment
   with its Celoscan proof link, and a checklist for the day.

The brief is used for real on 4, 5 and 6 Dec 2026 to decide submit timing and
content before the **Mon 7 Dec 2026, 16:00 WIB** deadline.

## The session key: authority the owner can prove and revoke

The wallet owner granted the agent a session key with scoped, expiring,
revocable authority — never the admin key:

| Control | Granted on the Altana wallet | Agent policy mirror (`src/policy.mjs`) |
|---|---|---|
| Spend cap | 0.03 USDC/day (account-enforced for `execute`; SDK-checked before signing x402) | 0.03 USD/day, refused locally |
| Per-call cap | Bounded by the daily cap + working balance | 0.01 USD per call |
| Contract allowlist | `execute` may call USDC + Permit2 only | 3 Buy gateway routes only |
| Expiry | Mon 7 Dec 2026 16:00 WIB (the deadline) | — |
| Kill switch | `revokeSession` — one transaction, immediate | — |

The wallet holds only its working balance (faucet USDC + a little CELO for
gas), so even a compromised session key can only ever touch that. Every run
also attempts one deliberately over-cap, off-allowlist call (LinkedIn company
posts, 0.023 USD). The policy refuses it **before any payment request
exists** — no signature, no funds moved — and the refusal is written to the
audit log. Calls above 0.005 USDC are flagged in the log as proceeding under
the session terms the owner approved once.

## Payments (x402 on Celo mainnet, paid in USDC)

Payments settle from the Altana wallet via `fetchWithX402`: the session key
signs an ERC-1271 authorization (Circle USDC verifies smart-wallet
signatures), the Buy gateway's facilitator settles on Celo mainnet, and the
settlement tx is linked in the brief.

| Call | Route | Price | Why |
|---|---|---|---|
| ERC-8004 registry snapshot | `gateway.usebuy.ai/chainstack/celo` | 0.01 USD | Competitor registrations, read on-chain |
| Reddit competitor scan | `gateway.usebuy.ai/v1/social/reddit/posts/search` | 0.005 USD | Public discussion signals |
| Brief summary inference | `gateway.usebuy.ai/cencori/v1/chat/completions` | 0.01 USD | The agent buys its own thinking |
| LinkedIn company posts | `gateway.usebuy.ai/v1/social/linkedin/company/posts` | 0.023 USD | **Refused by policy** (guardrail proof) |

Total planned spend per run: **0.025 USDC**, three runs = 0.075 USDC, funded
by swapping the hackathon USD₮ faucet (0.10 USD₮) to USDC. Gas for the
ERC-8004 registration, the swap, and the session grant comes from the CELO
faucet (0.25 CELO). **Builder capital spent: $0.**

## Proof

| Item | Evidence |
|---|---|
| ERC-8004 registration | `audit/erc8004.json` — agent ID, tx hash, Celoscan link |
| Attribution tag | `npm run verify:tx -- <hash>` decodes `celo_79cd9c0cb120` from the tx |
| Session grant | Grant tx + terms in `docs/PROOF.md` (cap, allowlist, expiry, key hash) |
| x402 payments | `audit/proof.json` + the proof page (tx hash per payment) |
| Registration check | `audit/loops-registration.json` + dated briefs in `briefs/` |
| Refused over-cap call | Audit log entry `payment_refused`, no tx exists |

## Run it

```bash
npm install
npm test            # policy + brief tests (13 checks)
npm run demo:dry    # full run with simulated payments, writes a sample brief
```

One-time Altana setup (wallet owner approves the session terms first; see
`docs/ALTANA-SESSION.md`):

```bash
npm run altana:check     # read-only: wallet address, balances, terms
npm run altana:setup     # grant the session key, persist it (600, never committed)
npm run altana:test-pay  # one 0.005 USDC Reddit call end to end
npm run demo:live        # the real run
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
                    sign-up record)     │  wallet (Celo)   │
                                        │  session key:    │
                                        │  cap · allowlist │
                                        │  expiry · revoke │
                                        └────────┬─────────┘
                                                 ▼
                                          Buy gateway ──► Celo mainnet
                                          (RPC, search,   settlement
                                           inference)     + Celoscan proof

   ERC-8004 Identity Registry: agent identity, x402Support=true
   ERC-8021 attribution: celo_79cd9c0cb120 on every ops transaction
```

## Repo map

- `src/policy.mjs` — spending policy mirror (caps, allowlist, flag threshold)
- `src/agent.mjs` — the run: registration check → paid calls → brief → audit
- `src/altana.mjs` — session terms + x402 payment from the session key
- `src/setup-altana.mjs` — one-time wallet/session setup + test payment
- `src/brief.mjs` — pure brief builder
- `src/register-8004.mjs` — ERC-8004 registration with attribution tag
- `src/verify.mjs` — decode a tx's attribution codes
- `agent.json` — ERC-8004 registration file
- `docs/ALTANA-SESSION.md` — session grant terms + setup sequence
- `docs/DEMO-SCRIPT.md` — 2-minute demo video script
- `docs/PROOF.md` — proof checklist for judges
- `test/` — `node --test` suite

## License

MIT © 2026 Ditya Prayudi
