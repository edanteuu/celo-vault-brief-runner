// Vault Brief Runner — ERC-8004 registration on Celo mainnet.
//
// Registers the agent in the ERC-8004 Identity Registry
// (0x8004A169FB4a3325136EB29fA0ceB6D2e539a432) with an agentURI pointing
// at agent.json in this repo. The transaction carries the ERC-8021
// attribution suffix assigned by Loops House at enrollment
// (celo_79cd9c0cb120), asserted against the known value before anything
// is sent — a wrong code tags transactions that credit nobody, and
// nothing on-chain would warn us. The repo-derived code is tagged
// alongside it as a secondary code.
//
// The agent ID is read from the Registered event on the receipt, never
// from the simulated return value (anyone registering first changes it).
//
//   node src/register-8004.mjs --dry-run   Simulate only. No transaction.
//   node src/register-8004.mjs             Send the registration tx.
//                                          Needs OPS_PRIVATE_KEY in env.

import { writeFile } from "node:fs/promises";
import {
  createPublicClient,
  createWalletClient,
  http,
  parseEventLogs,
} from "viem";
import { celo } from "viem/chains";
import { privateKeyToAccount } from "viem/accounts";
import { codeFromRepo, withAttribution } from "@celo/attribution-tags";

const IDENTITY_REGISTRY = "0x8004A169FB4a3325136EB29fA0ceB6D2e539a432";
const REPO_SLUG = "edanteuu/celo-vault-brief-runner";
const EXPECTED_CODE = "celo_79cd9c0cb120"; // assigned by Loops House at enrollment (3 Dec 2026)
const REPO_CODE = "celo_c3eeb499a7a7"; // sha256(REPO_SLUG)[0:12], tagged as secondary code
const AGENT_URI =
  "https://raw.githubusercontent.com/edanteuu/celo-vault-brief-runner/main/agent.json";

const IDENTITY_ABI = [
  {
    type: "function",
    name: "register",
    stateMutability: "nonpayable",
    inputs: [{ name: "agentURI", type: "string" }],
    outputs: [{ name: "agentId", type: "uint256" }],
  },
  {
    type: "event",
    name: "Registered",
    inputs: [
      { name: "agentId", type: "uint256", indexed: true },
      { name: "agentURI", type: "string", indexed: false },
      { name: "owner", type: "address", indexed: true },
    ],
  },
];

async function main() {
  const dryRun = process.argv.includes("--dry-run");

  const code = process.env.ATTRIBUTION_CODE || EXPECTED_CODE;
  if (code !== EXPECTED_CODE) {
    throw new Error(
      `Attribution code mismatch: using ${code}, expected Loops House code ${EXPECTED_CODE}. ` +
        "Refusing to send a transaction that would credit nobody.",
    );
  }
  const repoCode = codeFromRepo(REPO_SLUG);
  if (repoCode !== REPO_CODE) {
    throw new Error(
      `Repo-derived code mismatch: derived ${repoCode}, expected ${REPO_CODE} for ${REPO_SLUG}.`,
    );
  }
  console.log(`Attribution code verified: ${code} (secondary repo code ${repoCode})`);

  const publicClient = createPublicClient({ chain: celo, transport: http() });

  const simulation = await publicClient.simulateContract({
    address: IDENTITY_REGISTRY,
    abi: IDENTITY_ABI,
    functionName: "register",
    args: [AGENT_URI],
    account: "0x000000000000000000000000000000000000dEaD",
  });
  console.log(
    `Simulation ok. Next agent ID at simulation time: ${simulation.result} ` +
      "(the real ID is read from the Registered event after mining).",
  );

  if (dryRun) {
    console.log("Dry run: no transaction sent.");
    return;
  }

  const privateKey = process.env.OPS_PRIVATE_KEY;
  if (!privateKey) {
    throw new Error("OPS_PRIVATE_KEY is not set. Refusing to register without the ops wallet.");
  }
  const account = privateKeyToAccount(privateKey);
  const walletClient = createWalletClient({
    account,
    chain: celo,
    transport: http(),
  }).extend(withAttribution([code, repoCode]));

  const txHash = await walletClient.writeContract({
    address: IDENTITY_REGISTRY,
    abi: IDENTITY_ABI,
    functionName: "register",
    args: [AGENT_URI],
  });
  console.log(`Registration tx sent: ${txHash}`);

  const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
  if (receipt.status !== "success") {
    throw new Error(`Registration tx reverted: ${txHash}`);
  }
  const events = parseEventLogs({
    abi: IDENTITY_ABI,
    eventName: "Registered",
    logs: receipt.logs,
  });
  const agentId = events[0]?.args?.agentId?.toString();
  if (!agentId) throw new Error("Registered event not found on the receipt.");

  const record = {
    agentId,
    txHash,
    explorer: `https://celoscan.io/tx/${txHash}`,
    registry: IDENTITY_REGISTRY,
    agentURI: AGENT_URI,
    attributionCode: code,
    repoCode,
    owner: account.address,
    registeredAt: new Date().toISOString(),
  };
  await writeFile("audit/erc8004.json", JSON.stringify(record, null, 2) + "\n");
  console.log(`Registered as ERC-8004 agent #${agentId}`);
  console.log(`Proof written to audit/erc8004.json`);
  console.log("Next: add this ID to agent.json registrations, push, then verify with npm run verify:tx -- " + txHash);
}

main().catch((error) => {
  console.error(`Registration failed: ${error.message}`);
  process.exit(1);
});
