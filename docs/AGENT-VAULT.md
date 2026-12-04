# Agent Vault leg — status and remaining steps

The entry is registered on two tracks. With the Altana mainnet grant
blocked at $0 (see `docs/PROOF.md`, verdict 4 Dec 2026), the Agent
Vault track carries the mainnet weight: the official FAQ states that
signing in to a regular website through Agent Vault satisfies the
track, with card checkout optional.

## Verified state (4 Dec 2026)

- Agent Vault account (Free plan) created 3 Dec 2026; Loops House
  login stored in the vault.
- Agent Vault wallet: `0x65bab6a40f6978a52cb39bc6f95e28ae148e5f76`
  (onchain check 4 Dec: 0 CELO, 0 USDC, 0 USD₮).
- Agent card: per-payment cap 0.01, confirmation above 0.005,
  weekly/monthly 0.05 (verified on the dashboard after reload).
- Policy mirror in code: `src/policy.mjs` (per-call cap 0.01, daily
  cap 0.03, three-route Buy allowlist, over-cap refusal proof).

## Remaining steps (owner-hand, $0)

1. Activate the hackathon perk "3 months Agent Vault Plus free" only
   if it needs no payment card; if a card is requested, stop — the
   Free plan is sufficient.
2. Fund the Agent Vault wallet from the hackathon USD₮ faucet
   (0.10 USD₮): claim with the owner's MetaMask, then transfer to the
   Agent Vault wallet above. Stop if any step asks the owner to pay.
3. Sign-in demo: sign in to Loops House through Agent Vault (mock
   tokens) and record the session for the demo video.
4. One small Buy payment from the Agent Vault wallet (e.g. Reddit
   search, 0.005) under the agent card caps; keep the session log and
   tx hash for `docs/PROOF.md`.

## Honesty notes

- Agent Vault payments run through its MCP/API surface; this repo's
  agent does not hold Agent Vault keys and never claims to.
- No independent-user traction is claimed: the named user is the
  builder, and the job (daily decision brief) is real use by that
  named user.
