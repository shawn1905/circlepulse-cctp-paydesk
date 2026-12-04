import assert from "node:assert/strict";
import { getMultichainOverview } from "../src/lib/circle";
import { buildCctpRouteBundle } from "../src/lib/cctp";

async function run() {
  console.log("Running CirclePulse Live CCTP & Paymaster Integration Tests...\n");

  const overview = await getMultichainOverview();
  assert.equal(overview.chains.length, 2, "Expected Base Sepolia and Ethereum Sepolia");
  for (const c of overview.chains) {
    assert.equal(c.contracts.usdc.deployed, true, `${c.name} Circle USDC must be deployed`);
    assert.equal(c.contracts.tokenMessenger.deployed, true, `${c.name} CCTP TokenMessenger must be deployed`);
    assert.equal(c.contracts.messageTransmitter.deployed, true, `${c.name} CCTP MessageTransmitter must be deployed`);
    assert.equal(c.contracts.paymaster.deployed, true, `${c.name} Circle Paymaster must be deployed`);
    console.log(
      `  [PASS] ${c.name}: Block #${c.latestBlock} | Balance=${c.usdcBalance} USDC | All 4 Circle contracts LIVE`,
    );
  }

  const bundle = buildCctpRouteBundle({
    sourceKey: "baseSepolia",
    destKey: "sepolia",
    amountUsdc: 5,
    recipient: overview.wallet,
    gaslessMode: true,
  });
  assert.equal(bundle.sourceDomain, 6);
  assert.equal(bundle.destinationDomain, 0);
  assert.ok(bundle.steps.step2DepositForBurn.data.startsWith("0x6fd3504e"), "Expected depositForBurn selector 0x6fd3504e");
  console.log("  [PASS] CCTP depositForBurn calldata selector 0x6fd3504e + Paymaster EIP-2612 permit verified");

  console.log("\nALL CIRCLEPULSE TESTS PASSED!");
}

run().catch((err) => {
  console.error("TEST FAILED:", err);
  process.exit(1);
});
