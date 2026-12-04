import { encodeFunctionData, pad, parseUnits } from "viem";
import { CIRCLE_CONFIG, type ChainKey } from "./circle";

const ERC20_APPROVE_ABI = [
  {
    name: "approve",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "value", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
] as const;

const CCTP_DEPOSIT_FOR_BURN_ABI = [
  {
    name: "depositForBurn",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "amount", type: "uint256" },
      { name: "destinationDomain", type: "uint32" },
      { name: "mintRecipient", type: "bytes32" },
      { name: "burnToken", type: "address" },
    ],
    outputs: [{ name: "_nonce", type: "uint64" }],
  },
] as const;

export interface CctpRouteBundle {
  routeId: string;
  sourceChain: string;
  sourceChainId: number;
  sourceDomain: number;
  destinationChain: string;
  destinationChainId: number;
  destinationDomain: number;
  amountUsdc: string;
  amountAtomic: string;
  recipient: `0x${string}`;
  recipientBytes32: `0x${string}`;
  gaslessMode: boolean;
  steps: {
    step1ApproveUsdc: {
      to: `0x${string}`;
      data: `0x${string}`;
      description: string;
    };
    step2DepositForBurn: {
      to: `0x${string}`;
      data: `0x${string}`;
      description: string;
    };
    step3IrisAttestation: {
      endpointTemplate: string;
      description: string;
    };
    step4ReceiveMessage: {
      to: `0x${string}`;
      description: string;
    };
  };
  paymasterEip2612Permit: {
    paymasterAddress: `0x${string}`;
    verifyingContract: `0x${string}`;
    chainId: number;
    domainName: "USDC";
    domainVersion: "2";
    maxGasFeeUsdc: string;
    deadlineUnix: number;
  };
  generatedAt: string;
}

export function buildCctpRouteBundle(input: {
  sourceKey: ChainKey;
  destKey: ChainKey;
  amountUsdc: number;
  recipient: `0x${string}`;
  gaslessMode: boolean;
}): CctpRouteBundle {
  if (input.sourceKey === input.destKey) {
    throw new Error("Source and destination chains must be different for CCTP burn-and-mint.");
  }
  if (!Number.isFinite(input.amountUsdc) || input.amountUsdc <= 0) {
    throw new Error("Amount USDC must be a positive number.");
  }

  const src = CIRCLE_CONFIG.chains[input.sourceKey];
  const dst = CIRCLE_CONFIG.chains[input.destKey];
  const amountAtomic = parseUnits(input.amountUsdc.toFixed(6), 6);
  const recipientBytes32 = pad(input.recipient, { size: 32 });

  const approveData = encodeFunctionData({
    abi: ERC20_APPROVE_ABI,
    functionName: "approve",
    args: [src.tokenMessenger, amountAtomic],
  });

  const burnData = encodeFunctionData({
    abi: CCTP_DEPOSIT_FOR_BURN_ABI,
    functionName: "depositForBurn",
    args: [amountAtomic, dst.cctpDomain, recipientBytes32, src.usdc],
  });

  return {
    routeId: `cctp-${Date.now().toString(36)}`,
    sourceChain: src.name,
    sourceChainId: src.chainId,
    sourceDomain: src.cctpDomain,
    destinationChain: dst.name,
    destinationChainId: dst.chainId,
    destinationDomain: dst.cctpDomain,
    amountUsdc: input.amountUsdc.toFixed(2),
    amountAtomic: amountAtomic.toString(),
    recipient: input.recipient,
    recipientBytes32,
    gaslessMode: input.gaslessMode,
    steps: {
      step1ApproveUsdc: {
        to: src.usdc,
        data: approveData,
        description: `Approve Circle TokenMessenger (${src.tokenMessenger}) to burn ${input.amountUsdc.toFixed(2)} native USDC on ${src.name}`,
      },
      step2DepositForBurn: {
        to: src.tokenMessenger,
        data: burnData,
        description: `Call CCTP depositForBurn -> Domain ${dst.cctpDomain} (${dst.name}) with 0% bridge slippage`,
      },
      step3IrisAttestation: {
        endpointTemplate: `${CIRCLE_CONFIG.irisSandboxBase}/{messageHash}`,
        description: "Poll Circle Iris Attestation API until status === 'complete' and signed attestation bytes are returned",
      },
      step4ReceiveMessage: {
        to: dst.messageTransmitter,
        description: `Call MessageTransmitter.receiveMessage(messageBytes, attestation) on ${dst.name} to mint native USDC 1:1`,
      },
    },
    paymasterEip2612Permit: {
      paymasterAddress: src.paymaster,
      verifyingContract: src.usdc,
      chainId: src.chainId,
      domainName: "USDC",
      domainVersion: "2",
      maxGasFeeUsdc: "0.25",
      deadlineUnix: Math.floor(Date.now() / 1000) + 3600,
    },
    generatedAt: new Date().toISOString(),
  };
}
