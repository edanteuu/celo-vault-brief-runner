// Altana session-key payment rail for Vault Brief Runner.
//
// The agent pays Buy gateway routes from a non-custodial Altana smart
// wallet, acting under a session key the wallet owner granted with:
//   - a daily spend cap (USDC 0.03/day),
//   - a contract allowlist for execute calls,
//   - an expiry at the hackathon deadline,
//   - one-transaction revocation.
// The session key never holds the admin key. x402 payments sign an
// ERC-1271 authorization from the session key; the SDK checks the spend
// cap before signing and throws spend_limit_exceeded over the limit.
//
// Session material (session private key + granted terms) lives ONLY in
// the goal's hidden_files/altana-session.json (mode 600). It is never
// committed and never printed.

import { readFile } from "node:fs/promises";
import {
  createClient,
  CELO,
  signerFromPrivateKey,
  deserializeSession,
  PERMIT2_ADDRESS,
} from "@altananetwork/sdk";

export const APP_CODES = ["celo_79cd9c0cb120", "celo_c3eeb499a7a7"]; // Loops House code + repo code (ERC-8021)

export function altanaClient() {
  // appCode tags every SDK transaction with our ERC-8021 codes after
  // "altana". agentIdentity is off: this wallet already holds ERC-8004
  // agent #10228, and the SDK's automatic registration would mint a
  // duplicate identity for the same address.
  return createClient({ chains: [CELO], appCode: APP_CODES, agentIdentity: false });
}

export const CELO_USDC = "0xcebA9300f2b948710d2653dD7B07f33A8B32118C";
export const CELO_USDT = "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e";
export const SESSION_EXPIRY_ISO = "2026-12-07T09:00:00Z"; // Mon 7 Dec, 16:00 WIB
export const DAILY_CAP_ATOMIC = 30_000n; // 0.03 USDC/day

export function sessionTerms() {
  return {
    permissions: {
      spend: [{ token: CELO_USDC, limit: DAILY_CAP_ATOMIC, period: "day" }],
      calls: [{ to: CELO_USDC }, { to: PERMIT2_ADDRESS }],
    },
    expiry: Math.floor(Date.parse(SESSION_EXPIRY_ISO) / 1000),
    x402Tokens: [CELO_USDC],
  };
}

export async function loadSession(sessionFile) {
  const raw = JSON.parse(await readFile(sessionFile, "utf8"));
  const client = altanaClient();
  const session = deserializeSession(raw.serialized, signerFromPrivateKey(raw.sessionPrivateKey));
  return { client, session, walletAddress: session.walletAddress };
}

function settlementTxHash(response) {
  const header =
    response.headers.get("x-payment-response") ??
    response.headers.get("payment-response");
  if (!header) return null;
  try {
    const decoded = JSON.parse(Buffer.from(header, "base64").toString("utf8"));
    return decoded.transaction ?? decoded.txHash ?? null;
  } catch {
    return null;
  }
}

/**
 * Pay one Buy gateway route from the Altana wallet under the session key.
 * The caller (agent.mjs) has already applied the local policy layer;
 * the SDK re-checks the onchain-granted spend cap before signing.
 */
export async function payViaAltana({ client, session, url, body }) {
  const response = await client.fetchWithX402({
    session,
    url,
    init: {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    },
    chainId: 42220,
    preferRail: "eip3009",
  });
  const text = await response.text();
  let result = text;
  try {
    result = JSON.parse(text);
  } catch {
    // keep raw text
  }
  return {
    status: response.status,
    result,
    txHash: settlementTxHash(response),
    rail: "altana-session-x402",
  };
}
