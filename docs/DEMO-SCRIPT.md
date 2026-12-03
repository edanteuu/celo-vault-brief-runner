# Demo video script (2 minutes)

Target: one continuous screen recording, English voiceover, real mainnet
proof on screen. No card is charged at any point.

**0:00–0:15 — The job.**
"This is Ditya, a solo builder in Bandung. Every morning he asks one
question: what do I ship today? My agent, Vault Brief Runner, does that
job — and pays for it itself on Celo mainnet."
Show: the brief from today, deadline countdown visible.

**0:15–0:45 — Sign-in without seeing the password.**
Show: Agent Vault dashboard → Connected apps (login + wallet granted),
agent card limits (0.01 per payment, asks above 0.005).
Run the sign-in: the agent opens Loops House through the Agent Vault proxy
and fills the form with mock tokens. Point at the token in the tool call:
"That's all the agent ever holds. The proxy types the real password; the
agent never sees it."
Show: signed-in Loops House page, registration state + deadline.

**0:45–1:30 — The agent pays for its data (x402).**
Run `npm run demo:live`. Narrate each line as it lands:
- Policy check first: "0.01 for a batched Celo RPC read of the ERC-8004
  registry — above the approval threshold, so Agent Vault asks Ditya."
  Show the approval prompt in the dashboard; approve it.
- Reddit scan at 0.005: "under the threshold, pays immediately."
- Inference at 0.01: approval again, approve.
- The LinkedIn call at 0.023: "refused by policy before any payment
  exists. No signature, no funds moved."
Show: Wallet → Activity with the Paid rows and amounts.

**1:30–1:50 — Proof anyone can verify.**
Open Celoscan for one payment tx (Success), then the ERC-8004 registration
tx, then run `npm run verify:tx` on it: "celo_c3eeb499a7a7 — the
attribution tag proves this transaction came from this app."
Show: 8004scan agent page.

**1:50–2:00 — The delivered job.**
Show today's brief: prize in rupiah, signals, checklist.
"Ditya read this brief this morning and chose what to ship. Total cost:
two and a half cents, from the hackathon faucet. The agent never held a
password or a key — Agent Vault held both, and every payment stayed inside
the caps Ditya set."
End card: repo URL + proof page URL.
