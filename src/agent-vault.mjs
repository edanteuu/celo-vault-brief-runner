// Vault Brief Runner — Agent Vault payment client.
//
// Two supported paths, in priority order:
//
// 1. Agent Vault wallet (primary, what the hackathon track judges).
//    The agent calls Agent Vault's wallet payment endpoint with the
//    wallet handle from the token catalog (`av_wallet_<userId>`).
//    Agent Vault makes the paid x402 request to the Buy gateway itself:
//    the agent never holds the wallet key and never signs a payment.
//    Every agent-card limit, merchant rule and approval amount the owner
//    set applies at payment time. Over MCP the same call is the
//    `pay_request` tool (see docs/SIGNIN-RUNBOOK.md).
//
// 2. Buy CLI fallback (development only).
//    `buy curl --max-amount ...` pays the same gateway route from a
//    dedicated low-balance buy wallet. Used on Celo Sepolia sandbox
//    while developing; mainnet proof runs use path 1.
//
// Nothing in this file ever receives a card number, a password, or a
// private key. Secrets come from the environment and stay there.

import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

/**
 * Pay one Buy gateway route through the Agent Vault wallet.
 *
 * @param {object} input
 * @param {string} input.url             Buy gateway route to pay for.
 * @param {object} input.body            JSON body for the route.
 * @param {number} input.maxAmountAtomic Hard ceiling in atomic units (policy cap).
 * @param {string} input.idempotencyKey  Stable key: a retry with the same key
 *                                       checks the same payment, never pays twice.
 * @returns {Promise<{status: string, txHash?: string, result?: unknown, waitId?: string}>}
 */
export async function payViaAgentVault({ url, body, maxAmountAtomic, idempotencyKey }) {
  const apiKey = process.env.AGENTVAULT_API_KEY;
  const proxyUrl = process.env.AGENTVAULT_PROXY_URL;
  const walletHandle = process.env.AGENTVAULT_WALLET_HANDLE;
  if (!apiKey || !proxyUrl || !walletHandle) {
    throw new Error(
      "Agent Vault wallet payment is not configured. Set AGENTVAULT_API_KEY, " +
        "AGENTVAULT_PROXY_URL and AGENTVAULT_WALLET_HANDLE (see .env.example), " +
        "or run the sign-in + payment sequence through the hosted Agent Vault " +
        "MCP server as documented in docs/SIGNIN-RUNBOOK.md.",
    );
  }

  const response = await fetch(`${proxyUrl.replace(/\/$/, "")}/v1/wallet/pay`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      card: walletHandle,
      url,
      method: "POST",
      body,
      maxAmount: String(maxAmountAtomic),
      token: "USDT",
      idempotencyKey,
    }),
  });

  const payload = await response.json().catch(() => ({}));
  if (payload.status === "pending") {
    // The owner must approve in the Agent Vault dashboard. Nothing has
    // been paid. After approval, call again with the SAME idempotencyKey.
    return { status: "pending_approval", waitId: payload.waitId ?? payload.id };
  }
  if (!response.ok) {
    throw new Error(`Agent Vault wallet payment refused: ${payload.code ?? response.status}`);
  }
  return {
    status: "paid",
    txHash: payload.transaction ?? payload.txHash,
    result: payload.result ?? payload.output,
  };
}

/**
 * Development fallback: pay the same route with the Buy CLI.
 * The CLI refuses before signing when the 402 quote exceeds --max-amount.
 */
export async function payViaBuyCli({ url, body, maxAmountAtomic, sandbox = false }) {
  const maxUsd = (maxAmountAtomic / 1_000_000).toFixed(6);
  const args = [];
  if (sandbox) args.push("--sandbox");
  args.push(
    "--verbose",
    "curl",
    "--max-amount",
    maxUsd,
    "--token",
    "USDT",
    "-X",
    "POST",
    "-H",
    "content-type: application/json",
    "--data",
    JSON.stringify(body),
    url,
  );
  const { stdout, stderr } = await execFileAsync("buy", args, { timeout: 180_000 });
  const txMatch = `${stdout}\n${stderr}`.match(/0x[0-9a-fA-F]{64}/);
  return {
    status: "paid",
    txHash: txMatch ? txMatch[0] : undefined,
    result: stdout.trim(),
  };
}
