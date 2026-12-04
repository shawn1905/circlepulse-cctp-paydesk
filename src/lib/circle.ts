import { createPublicClient, http } from "viem";
import { baseSepolia, sepolia } from "viem/chains";

export const CIRCLE_CONFIG = {
  treasuryWallet: "0xA86c87D80305fD9C25C00cD9DA343a91fbd1f021" as `0x${string}`,
  irisSandboxBase: "https://iris-api-sandbox.circle.com/v1/attestations",
  chains: {
    sepolia: {
      key: "sepolia" as const,
      name: "Ethereum Sepolia",
      chainId: 11155111,
      cctpDomain: 0,
      rpc: "https://ethereum-sepolia-rpc.publicnode.com",
      explorer: "https://sepolia.etherscan.io",
      usdc: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238" as `0x${string}`,
      tokenMessenger: "0x9f3B8679c73C2Fef8b59B4f3444d4e156fb70AA5" as `0x${string}`,
      messageTransmitter: "0x7865fAfC2db2093669d92c0F33AeEF291086BEFD" as `0x${string}`,
      paymaster: "0x31BE08D380A21fc740883c0BC434FcFc88740b58" as `0x${string}`,
    },
    baseSepolia: {
      key: "baseSepolia" as const,
      name: "Base Sepolia",
      chainId: 84532,
      cctpDomain: 6,
      rpc: "https://sepolia.base.org",
      explorer: "https://sepolia.basescan.org",
      usdc: "0x036CbD53842c5426634e7929541eC2318f3dCF7e" as `0x${string}`,
      tokenMessenger: "0x9f3B8679c73C2Fef8b59B4f3444d4e156fb70AA5" as `0x${string}`,
      messageTransmitter: "0x7865fAfC2db2093669d92c0F33AeEF291086BEFD" as `0x${string}`,
      paymaster: "0x31BE08D380A21fc740883c0BC434FcFc88740b58" as `0x${string}`,
    },
  },
} as const;

export type ChainKey = keyof typeof CIRCLE_CONFIG.chains;

const ERC20_ABI = [
  {
    name: "balanceOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "nonces",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "owner", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;

export interface ChainSnapshot {
  key: ChainKey;
  name: string;
  chainId: number;
  cctpDomain: number;
  latestBlock: string;
  ethBalance: string;
  usdcBalance: string;
  usdcPermitNonce: string;
  contracts: {
    usdc: { address: string; deployed: boolean };
    tokenMessenger: { address: string; deployed: boolean };
    messageTransmitter: { address: string; deployed: boolean };
    paymaster: { address: string; deployed: boolean };
  };
  explorer: string;
}

async function readChainSnapshot(key: ChainKey, wallet: `0x${string}`): Promise<ChainSnapshot> {
  const cfg = CIRCLE_CONFIG.chains[key];
  const client = createPublicClient({
    chain: key === "sepolia" ? sepolia : baseSepolia,
    transport: http(cfg.rpc, { timeout: 10_000 }),
  });

  const [blockNum, ethWei, usdcRaw, permitNonce, usdcCode, tmCode, mtCode, pmCode] = await Promise.all([
    client.getBlockNumber().catch(() => 0n),
    client.getBalance({ address: wallet }).catch(() => 0n),
    client
      .readContract({ address: cfg.usdc, abi: ERC20_ABI, functionName: "balanceOf", args: [wallet] })
      .catch(() => 0n),
    client
      .readContract({ address: cfg.usdc, abi: ERC20_ABI, functionName: "nonces", args: [wallet] })
      .catch(() => 0n),
    client.getCode({ address: cfg.usdc }).catch(() => undefined),
    client.getCode({ address: cfg.tokenMessenger }).catch(() => undefined),
    client.getCode({ address: cfg.messageTransmitter }).catch(() => undefined),
    client.getCode({ address: cfg.paymaster }).catch(() => undefined),
  ]);

  const ok = (c: string | undefined) => Boolean(c && c !== "0x");

  return {
    key,
    name: cfg.name,
    chainId: cfg.chainId,
    cctpDomain: cfg.cctpDomain,
    latestBlock: blockNum.toString(),
    ethBalance: (Number(ethWei) / 1e18).toFixed(6),
    usdcBalance: (Number(usdcRaw) / 1e6).toFixed(2),
    usdcPermitNonce: permitNonce.toString(),
    contracts: {
      usdc: { address: cfg.usdc, deployed: ok(usdcCode) },
      tokenMessenger: { address: cfg.tokenMessenger, deployed: ok(tmCode) },
      messageTransmitter: { address: cfg.messageTransmitter, deployed: ok(mtCode) },
      paymaster: { address: cfg.paymaster, deployed: ok(pmCode) },
    },
    explorer: cfg.explorer,
  };
}

export async function getMultichainOverview(wallet: `0x${string}` = CIRCLE_CONFIG.treasuryWallet) {
  const [sepoliaSnap, baseSepoliaSnap] = await Promise.all([
    readChainSnapshot("sepolia", wallet),
    readChainSnapshot("baseSepolia", wallet),
  ]);

  const totalUsdc = (Number(sepoliaSnap.usdcBalance) + Number(baseSepoliaSnap.usdcBalance)).toFixed(2);
  return {
    wallet,
    totalUsdc,
    chains: [baseSepoliaSnap, sepoliaSnap],
    irisSandboxBase: CIRCLE_CONFIG.irisSandboxBase,
    checkedAt: new Date().toISOString(),
  };
}
