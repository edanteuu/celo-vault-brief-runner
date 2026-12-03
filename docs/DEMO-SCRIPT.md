# Demo video script (2 minutes)

Target: one continuous screen recording, English voiceover, real mainnet
proof on screen. The session key's authority is shown, spent inside, and
revoked on camera.

**0:00–0:15 — The job.**
"This is Ditya, a solo builder in Bandung. Every morning he asks one
question: what do I ship today? My agent, Vault Brief Runner, does that
job — and pays for it itself on Celo mainnet, from a wallet whose keys it
doesn't own."
Show: today's brief, deadline countdown visible.

**0:15–0:45 — The session key.**
Show: the Altana wallet on Celoscan + the session grant tx.
"Ditya granted the agent a session key: 0.03 USDC a day, an allowlist of
contracts it may call, expiry at the deadline — enforced onchain, and
revocable in one transaction. The admin key never left his side, and the
wallet holds only its working balance."
Show: grant terms in `docs/PROOF.md` (cap, allowlist, expiry, key hash).

**0:45–1:30 — The agent pays for its data (x402).**
Run `npm run demo:live`. Narrate each line as it lands:
- Registration check: "First it confirms the Loops House registration
  state and the deadline."
- RPC snapshot at 0.01: "a batched Celo RPC read of the ERC-8004
  registry, paid from the session key over x402."
- Reddit scan at 0.005, inference at 0.01: "each one signed by the
  session key, cap checked before signing."
- The LinkedIn call at 0.023: "refused before any payment exists — over
  the per-call cap and off the allowlist. No signature, no funds moved."
Show: the payment lines with tx hashes in the terminal output.

**1:30–1:50 — Proof anyone can verify.**
Open Celoscan for one payment tx (Success, sender = the Altana wallet),
then the ERC-8004 registration tx, then run `npm run verify:tx` on it:
"celo_c3eeb499a7a7 — the attribution tag proves this transaction came
from this app."
Show: 8004scan agent page. Then revoke the session on camera:
"And when the job ends, one transaction ends the agent's authority."

**1:50–2:00 — The delivered job.**
Show today's brief: prize in rupiah, signals, checklist.
"Ditya read this brief this morning and chose what to ship. Total cost:
two and a half cents, from the hackathon faucet. The agent never held
the admin key — it acted inside the authority Ditya granted, and every
payment stayed inside the cap."
End card: repo URL + proof page URL.
