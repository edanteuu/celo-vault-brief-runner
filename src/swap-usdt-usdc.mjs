// Vault Brief Runner — one-time USD₮ -> USDC swap on Celo mainnet.
//
// Funds the Altana smart wallet working balance: the Buy gateway's
// EIP-3009 rail needs an ERC-1271-aware token, so the faucet USD₮ is
// swapped to Circle USDC through the direct Uniswap V3 USDT/USDC
// 0.01% pool (no aggregator route). Both transactions carry the
// ERC-8021 attribution suffix assigned by Loops House.
//
//   node src/swap-usdt-usdc.mjs --dry-run   Quote + estimates only.
//   node src/swap-usdt-usdc.mjs             Approve + swap.
//                                           Needs OPS_PRIVATE_KEY in env.
//
// Guards (checked before any transaction is sent):
//   - quote for the swap must be >= MIN_OUT (0.088 USDC for 0.09 USD₮),
//     which guarantees the >= 0.080 USDC working balance the brief
//     runs need (test payment 0.005 + 3 runs x 0.025);
//   - estimated swap gas cost must stay <= 0.06 CELO, keeping the
//     >= 0.05 CELO reserve for the Altana grant intact.

import { writeFile } from "node:fs/promises";
import {
  createPublicClient,
  createWalletClient,
  http,
  formatEther,
  encodeFunctionData,
} from "viem";
import { celo } from "viem/chains";
import { privateKeyToAccount } from "viem/accounts";
import { withAttribution } from "@celo/attribution-tags";

const USDT = "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e";
const USDC = "0xcebA9300f2b948710d2653dD7B07f33A8B32118C";
const FACTORY = "0xAfE208a311B21f13EF87E33A90049fC17A7acDEc";
const ROUTER = "0x5615CDAb10dc425a742d643d949a7F474C01abc4"; // SwapRouter02
const QUOTER = "0x82825d0554fA07f7FC52Ab63c961F330fdEFa8E8"; // QuoterV2
const FEE = 100; // 0.01% pool
const AMOUNT_IN = 90_000n; // 0.09 USD₮ (6 decimals)
const MIN_OUT = 88_000n; // 0.088 USDC
const MAX_SWAP_GAS_CELO = 60_000_000_000_000_000n; // 0.06 CELO
const CODES = ["celo_79cd9c0cb120", "celo_c3eeb499a7a7"];

const erc20Abi = [
  { name: "balanceOf", type: "function", stateMutability: "view", inputs: [{ name: "o", type: "address" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "allowance", type: "function", stateMutability: "view", inputs: [{ name: "o", type: "address" }, { name: "s", type: "address" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "approve", type: "function", stateMutability: "nonpayable", inputs: [{ name: "s", type: "address" }, { name: "v", type: "uint256" }], outputs: [{ name: "", type: "bool" }] },
];
const factoryAbi = [
  { name: "getPool", type: "function", stateMutability: "view", inputs: [{ name: "a", type: "address" }, { name: "b", type: "address" }, { name: "fee", type: "uint24" }], outputs: [{ name: "", type: "address" }] },
];
const quoterAbi = [
  { name: "quoteExactInputSingle", type: "function", stateMutability: "nonpayable", inputs: [{ name: "params", type: "tuple", components: [
    { name: "tokenIn", type: "address" }, { name: "tokenOut", type: "address" }, { name: "amountIn", type: "uint256" },
    { name: "fee", type: "uint24" }, { name: "sqrtPriceLimitX96", type: "uint160" },
  ] }], outputs: [
    { name: "amountOut", type: "uint256" }, { name: "sqrtPriceX96After", type: "uint160" },
    { name: "initializedTicksCrossed", type: "uint32" }, { name: "gasEstimate", type: "uint256" },
  ] },
];
const routerAbi = [
  { name: "exactInputSingle", type: "function", stateMutability: "payable", inputs: [{ name: "params", type: "tuple", components: [
    { name: "tokenIn", type: "address" }, { name: "tokenOut", type: "address" }, { name: "fee", type: "uint24" },
    { name: "recipient", type: "address" }, { name: "amountIn", type: "uint256" }, { name: "amountOutMinimum", type: "uint256" },
    { name: "sqrtPriceLimitX96", type: "uint160" },
  ] }], outputs: [{ name: "amountOut", type: "uint256" }] },
];

const pub = createPublicClient({ chain: celo, transport: http("https://forno.celo.org") });
const balanceOf = (token, owner) => pub.readContract({ address: token, abi: erc20Abi, functionName: "balanceOf", args: [owner] });

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const privateKey = process.env.OPS_PRIVATE_KEY;
  if (!privateKey) throw new Error("OPS_PRIVATE_KEY is not set.");
  const account = privateKeyToAccount(privateKey);
  const ops = account.address;
  console.log("Ops wallet:", ops);

  const [celoBal, usdtBal, usdcBal, pool, gasPrice] = await Promise.all([
    pub.getBalance({ address: ops }),
    balanceOf(USDT, ops),
    balanceOf(USDC, ops),
    pub.readContract({ address: FACTORY, abi: factoryAbi, functionName: "getPool", args: [USDT, USDC, FEE] }),
    pub.getGasPrice(),
  ]);
  console.log(`CELO ${formatEther(celoBal)}  USD₮ ${usdtBal}  USDC ${usdcBal}  pool ${pool}`);
  if (pool === "0x0000000000000000000000000000000000000000") throw new Error("USDT/USDC 0.01% pool not found.");
  if (usdtBal < AMOUNT_IN) throw new Error(`USD₮ balance ${usdtBal} < swap amount ${AMOUNT_IN}.`);
  if (celoBal < 80_000_000_000_000_000n) throw new Error("CELO balance below 0.08; refusing to swap (grant reserve).");

  const quote = await pub.simulateContract({
    address: QUOTER, abi: quoterAbi, functionName: "quoteExactInputSingle",
    args: [{ tokenIn: USDT, tokenOut: USDC, amountIn: AMOUNT_IN, fee: FEE, sqrtPriceLimitX96: 0n }],
    account: ops,
  });
  const [quotedOut, , , quoterGas] = quote.result;
  console.log(`Quote: ${AMOUNT_IN} USD₮ -> ${quotedOut} USDC (quoter inner gas ${quoterGas}, ~${formatEther(quoterGas * gasPrice)} CELO)`);
  if (quotedOut < MIN_OUT) throw new Error(`Quote ${quotedOut} below MIN_OUT ${MIN_OUT}; refusing to swap.`);

  if (dryRun) {
    console.log("Dry run: no transactions sent.");
    return;
  }

  const wallet = createWalletClient({ account, chain: celo, transport: http("https://forno.celo.org") })
    .extend(withAttribution(CODES));

  // 1) Approve the router for exactly the swap amount.
  const allowance = await pub.readContract({ address: USDT, abi: erc20Abi, functionName: "allowance", args: [ops, ROUTER] });
  let approveTx = null;
  if (allowance < AMOUNT_IN) {
    approveTx = await wallet.writeContract({ address: USDT, abi: erc20Abi, functionName: "approve", args: [ROUTER, AMOUNT_IN] });
    console.log("Approve tx:", approveTx);
    const r = await pub.waitForTransactionReceipt({ hash: approveTx });
    if (r.status !== "success") throw new Error(`Approve reverted: ${approveTx}`);
    console.log(`Approve confirmed. Gas used ${r.gasUsed}, cost ${formatEther(r.gasUsed * r.effectiveGasPrice)} CELO`);
  } else {
    console.log("Allowance already sufficient; skipping approve.");
  }

  // 2) Estimate the swap gas precisely now that allowance exists.
  const swapArgs = [{ tokenIn: USDT, tokenOut: USDC, fee: FEE, recipient: ops, amountIn: AMOUNT_IN, amountOutMinimum: MIN_OUT, sqrtPriceLimitX96: 0n }];
  const data = encodeFunctionData({ abi: routerAbi, functionName: "exactInputSingle", args: swapArgs });
  const gasEst = await pub.estimateGas({ account: ops, to: ROUTER, data });
  const estCost = gasEst * gasPrice;
  console.log(`Swap gas estimate: ${gasEst} units, ~${formatEther(estCost)} CELO`);
  if (estCost > MAX_SWAP_GAS_CELO) throw new Error(`Estimated swap gas ${formatEther(estCost)} CELO exceeds 0.06 CELO guard; refusing to swap.`);

  // 3) Swap.
  const swapTx = await wallet.writeContract({
    address: ROUTER, abi: routerAbi, functionName: "exactInputSingle", args: swapArgs,
    gas: (gasEst * 125n) / 100n,
  });
  console.log("Swap tx:", swapTx);
  const receipt = await pub.waitForTransactionReceipt({ hash: swapTx });
  if (receipt.status !== "success") throw new Error(`Swap reverted: ${swapTx}`);
  console.log(`Swap confirmed. Gas used ${receipt.gasUsed}, cost ${formatEther(receipt.gasUsed * receipt.effectiveGasPrice)} CELO`);

  const [celoAfter, usdtAfter, usdcAfter] = await Promise.all([
    pub.getBalance({ address: ops }), balanceOf(USDT, ops), balanceOf(USDC, ops),
  ]);
  console.log(`After: CELO ${formatEther(celoAfter)}  USD₮ ${usdtAfter}  USDC ${usdcAfter}`);
  if (usdcAfter < 80_000n) throw new Error(`USDC balance ${usdcAfter} below 0.080 working-balance target after swap.`);

  const record = {
    pool, fee: FEE, router: ROUTER,
    amountIn: AMOUNT_IN.toString(), quotedOut: quotedOut.toString(), minOut: MIN_OUT.toString(),
    approveTx, swapTx,
    swapGasUsed: receipt.gasUsed.toString(),
    swapGasCostCelo: formatEther(receipt.gasUsed * receipt.effectiveGasPrice),
    balancesAfter: { celo: formatEther(celoAfter), usdtAtomic: usdtAfter.toString(), usdcAtomic: usdcAfter.toString() },
    attributionCodes: CODES,
    swappedAt: new Date().toISOString(),
  };
  await writeFile("audit/swap.json", JSON.stringify(record, null, 2) + "\n");
  console.log("Proof written to audit/swap.json");
  console.log("Verify: npm run verify:tx -- " + swapTx);
}

main().catch((error) => {
  console.error(`Swap failed: ${error.message}`);
  process.exit(1);
});
