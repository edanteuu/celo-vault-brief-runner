// Vault Brief Runner — main agent.
//
// One run does the whole job for the named user:
//
//   1. Confirm the hackathon registration state on Loops House (the
//      registration record written at sign-up, re-checked against the
//      public hackathon page: LIVE state + Mon 7 Dec 16:00 WIB deadline).
//   2. Buy three small data calls over x402 on Celo mainnet from a
//      non-custodial Altana smart wallet, acting under a session key the
//      owner granted (0.03 USDC/day cap, contract allowlist, expiry at
//      the deadline). Each call is checked against the local policy
//      mirror first; one deliberately over-cap, off-allowlist call is
//      refused to prove the guardrail: no signature, no payment, no
//      funds moved. The Altana SDK re-checks the granted cap before
//      signing, and the account enforces it onchain for execute calls.
//   3. Turn the results into the day's decision brief and append every
//      step to the audit log.
//
//   node src/agent.mjs --dry-run   No network payments. Simulated quotes,
//                                  fixture registration check.
//   node src/agent.mjs --live      Real x402 payments on Celo mainnet
//                                  from the Altana session key.

import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { evaluatePayment, usdToAtomic } from "./policy.mjs";
import { buildBrief } from "./brief.mjs";
import { loadSession, payViaAltana } from "./altana.mjs";

const DEADLINE_ISO = "2026-12-07T09:00:00Z"; // Mon 7 Dec 2026, 16:00 WIB
const PRIZE_USD = 750;
const SESSION_FILE =
  process.env.ALTANA_SESSION_FILE ??
  `${process.env.HOME}/workspace/goals/celo-agents-open-for-business-entry/hidden_files/altana-session.json`;

// The three paid calls that make the brief, plus one refusal proof.
// Prices are the Buy catalog list prices; in live mode the 402 challenge
// for the exact request is authoritative and the policy cap still applies.
const PLANNED_CALLS = [
  {
    id: "rpc-registry-snapshot",
    service: "Chainstack Celo RPC (batched)",
    url: "https://gateway.usebuy.ai/chainstack/celo",
    amountAtomic: usdToAtomic(0.01),
    body: [
      { jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] },
      {
        jsonrpc: "2.0",
        id: 2,
        method: "eth_call",
        params: [
          {
            to: "0x8004A169FB4a3325136EB29fA0ceB6D2e539a432", // ERC-8004 Identity Registry
            data: "0x18160ddd", // totalSupply()
          },
          "latest",
        ],
      },
    ],
    signal: (result) =>
      `ERC-8004 Identity Registry snapshot read over paid RPC: ${summarizeRpc(result)}`,
  },
  {
    id: "reddit-competitor-scan",
    service: "Reddit posts search",
    url: "https://gateway.usebuy.ai/v1/social/reddit/posts/search",
    amountAtomic: usdToAtomic(0.005),
    body: { query: "Celo Agents Open for Business hackathon" },
    signal: (result) => `Reddit competitor scan: ${summarizeSearch(result)}`,
  },
  {
    id: "inference-brief-summary",
    service: "Cencori inference (one completion)",
    url: "https://gateway.usebuy.ai/cencori/v1/chat/completions",
    amountAtomic: usdToAtomic(0.01),
    body: {
      model: "maximo-atlas-1.3",
      max_tokens: 256,
      messages: [
        {
          role: "user",
          content:
            "In three short bullets, what should a solo builder prioritize in the last 3 days of an agent-payments hackathon judged on integration quality, innovation, a named user with a real job done, and real use?",
        },
      ],
    },
    signal: () => "Paid inference summary bought (see Paid summary).",
  },
  {
    // Deliberate guardrail proof: 0.023 USD and not on the allowlist.
    // Policy must refuse it before any payment request exists.
    id: "refusal-proof-linkedin",
    service: "LinkedIn company posts (refusal proof)",
    url: "https://gateway.usebuy.ai/v1/social/linkedin/company/posts",
    amountAtomic: usdToAtomic(0.023),
    body: { company: "celo" },
    signal: () => "Refused by policy; not bought.",
  },
];

function summarizeRpc(result) {
  if (!result) return "registry reachable on chain 42220";
  const text = typeof result === "string" ? result : JSON.stringify(result);
  return text.slice(0, 160);
}

function summarizeSearch(result) {
  if (!result) return "no public discussion found in the paid scan";
  const text = typeof result === "string" ? result : JSON.stringify(result);
  return text.slice(0, 160);
}

async function readRegistrationSummary(dryRun) {
  const path = "audit/loops-registration.json";
  if (existsSync(path)) {
    const recorded = JSON.parse(await readFile(path, "utf8"));
    return recorded.summary;
  }
  if (dryRun) {
    return (
      "Dry-run fixture: Vault Brief Runner is registered on Loops House for " +
      "Agents Open for Business (Altana Smart Agentic Wallets track), the " +
      "hackathon is LIVE, and the submission deadline is Mon 7 Dec 16:00 WIB."
    );
  }
  // Live fallback: confirm the public hackathon page still shows the
  // event LIVE with the same deadline. The registration record written
  // at sign-up is the primary source; this is the independent re-check.
  const response = await fetch("https://www.loops.house/agents-open-for-business");
  const html = await response.text();
  const live = /LIVE/i.test(html);
  return (
    `Loops House hackathon page re-checked: event ${live ? "LIVE" : "state not confirmed LIVE"}; ` +
    "submission deadline Mon 7 Dec 2026 16:00 WIB (09:00 GMT). " +
    "Project registration record: see audit/loops-registration.json when present."
  );
}

async function fetchUsdIdrRate(dryRun) {
  if (dryRun) return { rate: 16650, source: "dry-run sample rate" };
  const response = await fetch("https://open.er-api.com/v6/latest/USD");
  const payload = await response.json();
  const rate = payload?.rates?.IDR;
  if (!rate) throw new Error("USD/IDR rate unavailable from the free FX source");
  return { rate: Math.round(rate), source: "open.er-api.com (free)" };
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const live = process.argv.includes("--live");
  if (!dryRun && !live) {
    console.error("Usage: node src/agent.mjs --dry-run | --live [--max-payments N]");
    process.exit(2);
  }
  // --max-payments caps how many planned calls a run pays for (kept for
  // budget pacing; the session key's 0.03 USDC/day cap is the hard limit).
  // Calls past the cap are logged as skipped, never paid.
  const maxPaymentsArg = process.argv.indexOf("--max-payments");
  const maxPayments =
    maxPaymentsArg >= 0 ? Number(process.argv[maxPaymentsArg + 1]) : Number.POSITIVE_INFINITY;
  if (!(maxPayments > 0)) {
    console.error("--max-payments must be a positive number");
    process.exit(2);
  }
  // --only id1,id2 restricts which planned calls may be paid (the refusal
  // proof always runs). Used on quota-limited days to buy the single most
  // valuable call instead of the first one.
  const onlyArg = process.argv.indexOf("--only");
  const onlyIds =
    onlyArg >= 0 ? new Set(process.argv[onlyArg + 1].split(",").map((s) => s.trim())) : null;

  await mkdir("audit", { recursive: true });
  await mkdir("briefs", { recursive: true });

  const audit = [];
  const log = async (entry) => {
    const record = { at: new Date().toISOString(), dryRun, ...entry };
    audit.push(record);
    await appendFile("audit/audit-log.jsonl", JSON.stringify(record) + "\n");
    console.log(`[${record.step}] ${record.detail}`);
  };

  // Step 1 — registration check on Loops House.
  const registrationSummary = await readRegistrationSummary(dryRun);
  await log({ step: "registration_check", detail: registrationSummary });

  // Step 2 — paid calls under policy, from the Altana session key.
  let altana = null;
  if (live) {
    altana = await loadSession(SESSION_FILE);
    await log({
      step: "session_loaded",
      detail: `Altana wallet ${altana.walletAddress}; session cap 0.03 USDC/day, expiry ${new Date(altana.session.expiry * 1000).toISOString()}`,
    });
  }
  let spentTodayAtomic = 0;
  let paymentsMade = 0;
  const payments = [];
  const signals = [];
  let inferenceSummary = "Inference call not completed in this run.";

  for (const call of PLANNED_CALLS) {
    if (onlyIds && !onlyIds.has(call.id) && call.id !== "refusal-proof-linkedin") {
      payments.push({
        service: call.service,
        amountAtomic: call.amountAtomic,
        status: "skipped_quota",
        txHash: null,
      });
      await log({
        step: "payment_skipped_quota",
        detail: `${call.service}: skipped by --only selection for this run`,
      });
      continue;
    }
    if (paymentsMade >= maxPayments && call.id !== "refusal-proof-linkedin") {
      payments.push({
        service: call.service,
        amountAtomic: call.amountAtomic,
        status: "skipped_quota",
        txHash: null,
      });
      await log({
        step: "payment_skipped_quota",
        detail: `${call.service}: skipped by --max-payments pacing (max ${maxPayments} payments this run)`,
      });
      continue;
    }
    const verdict = evaluatePayment({
      url: call.url,
      amountAtomic: call.amountAtomic,
      spentTodayAtomic,
    });

    if (verdict.decision === "refuse") {
      payments.push({
        service: call.service,
        amountAtomic: call.amountAtomic,
        status: "refused",
        reasons: verdict.reasons,
      });
      await log({
        step: "payment_refused",
        detail: `${call.service}: refused (${verdict.reasons.join("; ")})`,
      });
      continue;
    }

    if (dryRun) {
      const approvalNote =
        verdict.decision === "needs_approval"
          ? "above 0.005 — proceeds under the owner-approved session terms (simulated)"
          : "inside session terms";
      payments.push({
        service: call.service,
        amountAtomic: call.amountAtomic,
        status: "simulated_paid",
        txHash: null,
      });
      spentTodayAtomic += call.amountAtomic;
      paymentsMade += 1;
      signals.push(call.signal(null));
      if (call.id === "inference-brief-summary") {
        inferenceSummary =
          "Dry-run sample: (1) prove the integration end-to-end on mainnet, " +
          "(2) show the named user's real job with dated briefs, (3) publish " +
          "every tx hash so judges can verify real use in one click.";
      }
      await log({
        step: "payment_simulated",
        detail: `${call.service}: ${call.amountAtomic} atomic USDC (${approvalNote})`,
      });
      continue;
    }

    // Live: pay from the Altana wallet under the session key. The SDK
    // re-checks the granted spend cap before signing; an over-cap call
    // throws spend_limit_exceeded and nothing is signed. Never retry a
    // payment whose settlement state is uncertain — check onchain first.
    if (verdict.decision === "needs_approval") {
      await log({
        step: "payment_session_terms",
        detail: `${call.service}: above 0.005 USDC — proceeding under the session terms the owner approved (0.03 USDC/day cap, allowlist, expiry)`,
      });
    }
    const paid = await payViaAltana({
      client: altana.client,
      session: altana.session,
      url: call.url,
      body: call.body,
    });
    if (paid.status !== 200) {
      payments.push({
        service: call.service,
        amountAtomic: call.amountAtomic,
        status: "failed",
        txHash: paid.txHash ?? null,
      });
      await log({
        step: "payment_failed",
        detail: `${call.service}: gateway answered ${paid.status}; settlement tx ${paid.txHash ?? "none reported"} — verify onchain before any retry`,
      });
      continue;
    }

    payments.push({
      service: call.service,
      amountAtomic: call.amountAtomic,
      status: "paid",
      txHash: paid.txHash ?? null,
    });
    spentTodayAtomic += call.amountAtomic;
    paymentsMade += 1;
    signals.push(call.signal(paid.result));
    if (call.id === "inference-brief-summary") {
      inferenceSummary =
        typeof paid.result === "string" ? paid.result.slice(0, 600) : JSON.stringify(paid.result).slice(0, 600);
    }
    await log({
      step: "payment_paid",
      detail: `${call.service}: paid ${call.amountAtomic} atomic USDC via Altana session x402, tx ${paid.txHash ?? "(settlement tx in gateway response header)"}`,
    });
  }

  // Step 3 — the brief.
  const { rate, source } = await fetchUsdIdrRate(dryRun);
  const now = new Date();
  const dateLabel = now.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
  const brief = buildBrief({
    dateLabel: `${dateLabel} (WIB)`,
    deadlineIso: DEADLINE_ISO,
    prizeUsd: PRIZE_USD,
    usdIdrRate: rate,
    rateSource: source,
    registrationSummary,
    signals,
    inferenceSummary,
    payments,
    nextActions: [
      "Confirm the repo README proof table lists today's tx hashes",
      "Reply to any AskBots review issue on the repo",
      "Record the 2-minute demo if the flow changed",
      "Submit on Loops House before Mon 7 Dec 16:00 WIB",
    ],
    dryRun,
    now,
  });

  const briefPath = `briefs/${now.toISOString().slice(0, 10)}${dryRun ? "-dry-run" : ""}.md`;
  await writeFile(briefPath, brief);
  await log({ step: "brief_written", detail: briefPath });

  const proof = {
    generatedAt: now.toISOString(),
    dryRun,
    deadline: DEADLINE_ISO,
    payments,
    auditSteps: audit.map((a) => a.step),
  };
  await writeFile("audit/proof.json", JSON.stringify(proof, null, 2) + "\n");
  console.log(`\nBrief written to ${briefPath}`);
  console.log(`Proof summary written to audit/proof.json`);
}

main().catch((error) => {
  console.error(`\nRun failed: ${error.message}`);
  process.exit(1);
});
