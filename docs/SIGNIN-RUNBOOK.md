# Agent Vault sign-in runbook

How the sign-in half of the job is executed. The sign-in runs through the
hosted Agent Vault MCP server (`https://mcp.agentvault.io/mcp`) by the
connected agent (Meta Muse). The agent only ever handles mock tokens such
as `av_login_1_password_…`; the real password is typed by the Agent Vault
proxy at the moment of the fill and never reaches the agent, this repo, or
any log.

## Owner setup (once, ~5 minutes)

1. Create an Agent Vault account at https://app.agentvault.io (Free plan is
   enough; no card is needed for a sign-in-only job).
2. Add the Loops House login under **Vault → Logins** (the owner types the
   password into the Agent Vault dashboard; it is encrypted and never shown
   back).
3. Set up the agent wallet under **Vault → Wallet**: tick
   *I understand and accept these terms*, click **Set up wallet**.
4. Give the wallet an agent card with the limits this project uses:
   per-payment **0.01**, approval amount **0.005**, merchants limited to
   `sellers.usebuy.ai`. (Setup creates a Default agent card on the wallet
   when the account has none; edit its limits to these values.)
5. Connect the agent: on **Overview → Connect another agent**, pick
   **Meta Muse** and follow the one-line setup. Then ask the agent to call
   `get_token_catalog`, open **Vault → Connected apps → Choose access**,
   grant the Loops House login and the agent wallet (**Pay from the agent
   wallet**), and save.
6. Fund the wallet: send the faucet USD₮ (0.10) to the wallet address shown
   under **Wallet → Receive**. No CELO is needed for wallet payments.

## Sign-in sequence (each run)

1. `get_token_catalog` — confirm the Loops House login tokens and the
   `av_wallet_…` handle are granted. If `walletNote` appears, stop and tell
   the owner exactly what it says.
2. Open a browser session through the Agent Vault proxy and navigate to
   `https://www.loops.house/agents-open-for-business`.
3. Go to the sign-in form and fill it with the login mock tokens. The proxy
   swaps in the real values at fill time. If the site shows a CAPTCHA or a
   code prompt, hand the live page to the owner — the agent never solves
   one — then continue.
4. Confirm the signed-in state (account menu / registration state visible),
   read the hackathon deadline and registration status, and take no
   screenshots after any credential fill.
5. Record the result in `audit/signin-result.json`:
   `{ "summary": "...", "site": "loops.house", "at": "<ISO time>" }`.
   `src/agent.mjs --live` reads this file before buying anything.
6. Close the session.

## Payments (each run, after sign-in)

For each planned call, `src/agent.mjs` checks `src/policy.mjs` first.
Allowed calls are paid with the MCP `pay_request` tool (or
`POST /v1/wallet/pay` via `src/agent-vault.mjs`): wallet handle as `card`,
the Buy gateway URL, the JSON body, `maxAmount` at the policy cap, token
USD₮, and a stable idempotency key per call per day.

- First payment to a new seller asks the owner to approve the seller
  (**Your agent wants to pay**). Nothing is paid until the owner approves;
  the agent then calls again and the payment completes once.
- Calls above 0.005 USD ask for amount approval the same way.
- A refusal (`Refused: …` in **Wallet → Activity**) means a control stopped
  it. Do not retry with a new key; fix the limit or drop the call.

## What never happens

- The agent never sees, stores, or logs a password, card number, or wallet
  key. Screenshots after a fill are refused by Agent Vault by design.
- No payment is retried under a fresh idempotency key after an uncertain
  outcome; the same key is checked first.
- The owner can stop everything at any time with **Pause all agents**
  (kill switch) or by revoking the connection under **Connected apps**.
