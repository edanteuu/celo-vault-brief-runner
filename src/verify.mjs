// Vault Brief Runner — verify a transaction's attribution tag on-chain.
//
//   npm run verify:tx -- 0x<hash>
//
// Prints the ERC-8021 codes decoded from the transaction calldata and the
// receipt status, so anyone can confirm a proof transaction really came
// from this app.

import { createPublicClient, http } from "viem";
import { celo } from "viem/chains";
import { verifyTx } from "@celo/attribution-tags";

async function main() {
  const hash = process.argv[2];
  if (!hash || !/^0x[0-9a-fA-F]{64}$/.test(hash)) {
    console.error("Usage: npm run verify:tx -- 0x<64-hex transaction hash>");
    process.exit(2);
  }
  const client = createPublicClient({ chain: celo, transport: http() });
  const [attribution, receipt] = await Promise.all([
    verifyTx({ client, hash }),
    client.getTransactionReceipt({ hash }),
  ]);
  console.log(`Tx:        ${hash}`);
  console.log(`Status:    ${receipt.status}`);
  console.log(`Explorer:  https://celoscan.io/tx/${hash}`);
  if (!attribution) {
    console.log("Attribution: NONE FOUND (no ERC-8021 suffix on this tx)");
    process.exit(1);
  }
  console.log(`Attribution codes: ${attribution.codes.join(", ")} (schema ${attribution.schemaId})`);
  if (!attribution.codes.includes("celo_79cd9c0cb120")) {
    console.log("Warning: this tx does not carry the Vault Brief Runner code celo_79cd9c0cb120");
    process.exit(1);
  }
  console.log("Attribution verified for Vault Brief Runner.");
}

main().catch((error) => {
  console.error(`Verification failed: ${error.message}`);
  process.exit(1);
});
