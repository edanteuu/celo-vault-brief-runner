# Demo video script (2 minutes)

Target: one continuous screen recording, English voiceover, real proof on
screen — mainnet where it exists, Sepolia labelled as Sepolia. The
session key's authority is shown, spent inside, and revoked; the $0
mainnet blocker is stated on camera, not hidden.

**0:00–0:15 — The job.**
"This is Ditya, a solo builder in Bandung. Every morning he asks one
question: what do I ship today? My agent, Vault Brief Runner, does that
job — inside spending authority Ditya scoped onchain, revocable in one
transaction."
Show: today's brief, deadline countdown visible (3d 5h 47m, $750 ≈
Rp12.487.500).

**0:15–0:45 — Mainnet proof.**
Show: Celoscan for the ERC-8004 registration tx (agent #10228, Success),
then `npm run verify:tx`: "celo_79cd9c0cb120 — the attribution tag Loops
House assigned, verified on-chain." Then the tagged USD₮→USDC swap tx.
"Identity and working balance are live on Celo mainnet, funded entirely
by the hackathon faucets. Builder capital: zero."
Show: 8004scan agent page + Loops House checker ("Tag seen on-chain").

**0:45–1:15 — The session key, proven on Sepolia.**
Show: Sepolia Celoscan — grant tx, session execute tx, revoke tx.
"Ditya approved a session key: 0.03 USDC a day, a contract allowlist,
expiry at the deadline. Here is the full lifecycle on Celo Sepolia —
grant, an execute inside the cap, and the one-transaction revoke. On
mainnet the same grant needs a ≈9.95 CELO KeyStore registration hold
the faucet balance can't cover, so we published the quote verdict
instead of faking it."
Show: `docs/PROOF.md` verdict + `audit/altana-zero-dollar-quote.json`.

**1:15–1:45 — The brief run and the guardrail.**
Run `npm run demo:dry`. Narrate each line:
- Registration check: "First it confirms the Loops House registration
  state and the deadline."
- Three simulated payments (0.01 / 0.005 / 0.01): "labelled simulated —
  the payment rail is the blocked grant, and the brief says so."
- The LinkedIn call at 0.023: "refused before any payment exists — over
  the per-call cap and off the allowlist. No signature, no funds moved.
  That refusal is real code, running now."
Show: the brief file written, refusal line in the audit log.

**1:45–2:00 — The delivered job.**
Show today's brief: prize in rupiah, signals, checklist.
"Ditya read this brief this morning and chose what to ship. Everything
you saw is verifiable: mainnet identity and swap, the Sepolia session
lifecycle, and the exact quote that blocks the mainnet grant at zero
capital. Fund the wallet with 9.95 CELO and the same code goes live
unchanged."
End card: repo URL + proof page URL + Loops House project URL.
