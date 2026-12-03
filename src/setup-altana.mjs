// One-time Altana setup for Vault Brief Runner (run after ERC-8004).
//
//   node src/setup-altana.mjs --check     Read-only: balances + terms.
//   node src/setup-altana.mjs --setup     Create wallet, fund check,
//                                         grant session, persist session.
//   node src/setup-altana.mjs --test-pay  One 0.005 USDC Reddit call.
//
// Admin key = ops wallet key (hidden_files/ops-wallet.json). The wallet
// owner approved the session terms in chat before this runs. Funding
// (CELO gas + USDC) is done by the ERC-8004 cron step before --setup;
// this script refuses to grant until the wallet holds both.

import { readFile, writeFile, chmod } from "node:fs/promises";
import { createPublicClient, http, formatEther } from "viem";
import { celo } from "viem/chains";
import {
  signerFromPrivateKey,
  serializeSession,
} from "@altananetwork/sdk";
import { generatePrivateKey } from "viem/accounts";
import { CELO_USDC, sessionTerms, loadSession, payViaAltana, altanaClient } from "./altana.mjs";

const OPS_FILE =
  process.env.OPS_WALLET_FILE ??
  `${process.env.HOME}/workspace/goals/celo-agents-open-for-business-entry/hidden_files/ops-wallet.json`;
const SESSION_FILE =
  process.env.ALTANA_SESSION_FILE ??
  `${process.env.HOME}/workspace/goals/celo-agents-open-for-business-entry/hidden_files/altana-session.json`;

const pub = createPublicClient({ chain: celo, transport: http("https://forno.celo.org") });
const erc20Balance = (token, owner) =>
  pub.readContract({
    address: token,
    abi: [{ name: "balanceOf", type: "function", stateMutability: "view", inputs: [{ name: "o", type: "address" }], outputs: [{ name: "", type: "uint256" }] }],
    functionName: "balanceOf",
    args: [owner],
  });

const mode = process.argv[2] ?? "--check";
const ops = JSON.parse(await readFile(OPS_FILE, "utf8"));
const admin = signerFromPrivateKey(ops.privateKey);
const client = altanaClient();
const wallet = await client.createWallet({ signer: admin });
console.log("Altana wallet (counterfactual):", wallet.address);

const [celoBal, usdcBal] = await Promise.all([
  pub.getBalance({ address: wallet.address }),
  erc20Balance(CELO_USDC, wallet.address),
]);
console.log(`CELO: ${formatEther(celoBal)}  USDC atomic: ${usdcBal}`);

if (mode === "--check") {
  console.log("terms:", JSON.stringify(sessionTerms(), (_, v) => (typeof v === "bigint" ? v.toString() : v)));
  process.exit(0);
}

if (mode === "--setup") {
  if (celoBal < 10n ** 16n) throw new Error("Altana wallet needs >= 0.01 CELO for gas/fees");
  if (usdcBal < 50_000n) throw new Error("Altana wallet needs >= 0.05 USDC working balance");
  const sessionKey = generatePrivateKey();
  const sessionSigner = signerFromPrivateKey(sessionKey);
  const terms = sessionTerms();
  // Quote the grant first. A first grant registers two keys in the
  // KeyStore (the admin root key and the session key); each registration
  // carries a CELO fee the wallet must hold at inclusion. Refuse to
  // grant when any quoted balance is insufficient.
  const quote = await client.quoteGrantSession({
    wallet,
    signer: admin,
    sessionSigner,
    permissions: terms.permissions,
    expiry: terms.expiry,
    x402Tokens: terms.x402Tokens,
    feeToken: [CELO_USDC],
  });
  console.log("grant quote:", JSON.stringify(quote, (_, v) => (typeof v === "bigint" ? v.toString() : v)));
  const short = quote.balances.filter((b) => !b.sufficient);
  if (short.length > 0) {
    const lines = short.map((b) => `${b.symbol} on chain ${b.chainId}: have ${b.balance}, need ${b.needed}`).join("; ");
    throw new Error(`Grant quote exceeds the working balance (${lines}). Refusing to grant; fund the wallet first.`);
  }
  const result = await client.grantSession({
    wallet,
    signer: admin,
    sessionSigner,
    permissions: terms.permissions,
    expiry: terms.expiry,
    x402Tokens: terms.x402Tokens,
    feeToken: [CELO_USDC],
  });
  console.log("grant status:", result.status, "tx:", result.transactionHash ?? "");
  for (const leg of result.legs ?? []) {
    console.log(`leg ${leg.kind} chain ${leg.chainId}: ${leg.status} ${leg.transactionHash ?? ""} ${leg.reason ?? ""}`);
  }
  if (result.status !== "granted") {
    throw new Error("grantSession did not grant; inspect legs above before retrying (re-granting with the same sessionSigner is safe)");
  }
  await writeFile(
    SESSION_FILE,
    JSON.stringify(
      {
        walletAddress: result.walletAddress,
        sessionPrivateKey: sessionKey,
        serialized: serializeSession(result),
        keyId: result.keyId,
        keyHash: result.keyHash,
        grantTx: result.transactionHash ?? null,
      },
      null,
      2,
    ),
  );
  await chmod(SESSION_FILE, 0o600);
  console.log("session persisted (600). wallet:", result.walletAddress);
}

if (mode === "--test-pay") {
  const { client: c, session } = await loadSession(SESSION_FILE);
  const paid = await payViaAltana({
    client: c,
    session,
    url: "https://gateway.usebuy.ai/v1/social/reddit/posts/search",
    body: { query: "Celo Agents Open for Business hackathon" },
  });
  console.log("status:", paid.status, "tx:", paid.txHash);
  console.log(JSON.stringify(paid.result).slice(0, 400));
}
