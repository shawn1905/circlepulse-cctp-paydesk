"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowRightLeft,
  CheckCircle2,
  Coins,
  ExternalLink,
  Fuel,
  RefreshCw,
  Send,
  ShieldCheck,
  Wallet,
} from "lucide-react";

interface ChainSnap {
  key: "sepolia" | "baseSepolia";
  name: string;
  chainId: number;
  cctpDomain: number;
  latestBlock: string;
  ethBalance: string;
  usdcBalance: string;
  usdcPermitNonce: string;
  explorer: string;
  contracts: Record<string, { address: string; deployed: boolean }>;
}

interface Overview {
  wallet: string;
  totalUsdc: string;
  chains: ChainSnap[];
  irisSandboxBase: string;
  checkedAt: string;
}

interface RouteBundle {
  routeId: string;
  sourceChain: string;
  sourceDomain: number;
  destinationChain: string;
  destinationDomain: number;
  amountUsdc: string;
  recipient: string;
  recipientBytes32: string;
  gaslessMode: boolean;
  steps: {
    step1ApproveUsdc: { to: string; data: string; description: string };
    step2DepositForBurn: { to: string; data: string; description: string };
    step3IrisAttestation: { endpointTemplate: string; description: string };
    step4ReceiveMessage: { to: string; description: string };
  };
  paymasterEip2612Permit: {
    paymasterAddress: string;
    verifyingContract: string;
    chainId: number;
    maxGasFeeUsdc: string;
    deadlineUnix: number;
  };
}

export default function CirclePulseDesk() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [sourceKey, setSourceKey] = useState<"baseSepolia" | "sepolia">("baseSepolia");
  const [destKey, setDestKey] = useState<"sepolia" | "baseSepolia">("sepolia");
  const [amountUsdc, setAmountUsdc] = useState(5);
  const [gaslessMode, setGaslessMode] = useState(true);
  const [building, setBuilding] = useState(false);
  const [bundle, setBundle] = useState<RouteBundle | null>(null);
  const [connectedWallet, setConnectedWallet] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const q = connectedWallet ? `?wallet=${connectedWallet}` : "";
      const res = await fetch(`/api/overview${q}`, { cache: "no-store" });
      const data = (await res.json()) as { ok: boolean; overview?: Overview };
      if (data.ok && data.overview) setOverview(data.overview);
    } finally {
      setLoading(false);
    }
  }, [connectedWallet]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  async function handleBuildRoute() {
    setBuilding(true);
    try {
      const res = await fetch("/api/route-build", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceKey,
          destKey,
          amountUsdc,
          recipient: connectedWallet || overview?.wallet,
          gaslessMode,
        }),
      });
      const data = (await res.json()) as { ok: boolean; bundle?: RouteBundle };
      if (data.ok && data.bundle) setBundle(data.bundle);
    } finally {
      setBuilding(false);
    }
  }

  async function handleConnect() {
    const eth = (window as unknown as { ethereum?: { request: (a: { method: string }) => Promise<string[]> } })
      .ethereum;
    if (!eth) return;
    const accs = await eth.request({ method: "eth_requestAccounts" }).catch(() => []);
    if (accs?.[0]) setConnectedWallet(accs[0]);
  }

  function swapDirection() {
    setSourceKey(destKey);
    setDestKey(sourceKey);
  }

  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <header className="mb-8 flex flex-col gap-4 border-b border-slate-800 pb-6 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-medium text-sky-300">
            <Coins className="h-3.5 w-3.5" />
            DoraHacks Circle Developer Bounties · CCTP + USDC Paymaster + Iris Attestation
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white">CirclePulse</h1>
          <p className="mt-1 text-sm text-slate-400">
            Native USDC cross-chain treasury router &amp; ERC-4337 gasless Paymaster checkout desk (0% slippage, zero wrapped tokens).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => void handleConnect()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
          >
            <Wallet className="h-3.5 w-3.5" />
            {connectedWallet ? `${connectedWallet.slice(0, 6)}...${connectedWallet.slice(-4)}` : "Connect Wallet"}
          </button>
          <button
            onClick={() => void loadOverview()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh Live Balances
          </button>
        </div>
      </header>

      {/* Unified Multi-Chain USDC Treasury Summary */}
      <section className="mb-8 grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-sky-500/30 bg-slate-900/80 p-5">
          <div className="text-xs font-medium text-sky-300">Unified Native USDC Treasury</div>
          <div className="mt-2 text-3xl font-bold text-white">
            {overview ? `${overview.totalUsdc} USDC` : "Loading..."}
          </div>
          <div className="mt-1 font-mono text-xs text-slate-400">
            Wallet: {overview ? `${overview.wallet.slice(0, 10)}...${overview.wallet.slice(-6)}` : "..."}
          </div>
        </div>

        {overview?.chains.map((c) => (
          <div key={c.key} className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white">
                {c.name} <span className="text-slate-400">(Domain {c.cctpDomain})</span>
              </span>
              <a
                href={`${c.explorer}/address/${overview.wallet}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-sky-400 hover:underline"
              >
                Explorer <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div className="mt-2 text-2xl font-bold text-emerald-300">{c.usdcBalance} USDC</div>
            <div className="mt-1 flex justify-between font-mono text-xs text-slate-400">
              <span>Gas: {c.ethBalance} ETH</span>
              <span>Block #{c.latestBlock}</span>
            </div>
          </div>
        ))}
      </section>

      {/* Interactive CCTP + Gasless Paymaster Route Builder */}
      <section className="mb-8 rounded-2xl border border-sky-500/30 bg-slate-900/80 p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-white">Native USDC CCTP Burn-and-Mint &amp; Gasless Paymaster Builder</h2>
            <p className="text-xs text-slate-400">
              Encodes real Circle <code className="text-sky-300">TokenMessenger.depositForBurn</code> calldata + ERC-4337
              Circle Paymaster EIP-2612 USDC gas permit (pay gas in USDC, 0 ETH required).
            </p>
          </div>
          <button
            onClick={() => void handleBuildRoute()}
            disabled={building}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {building ? "Encoding CCTP Bundle..." : "Build CCTP + Paymaster Bundle"}
          </button>
        </div>

        <div className="grid gap-3 md:grid-cols-5">
          <div className="rounded-lg border border-slate-700 bg-slate-950 p-3">
            <div className="text-xs text-slate-400">Source Chain</div>
            <div className="mt-1 text-sm font-semibold text-white">
              {sourceKey === "baseSepolia" ? "Base Sepolia (Domain 6)" : "Ethereum Sepolia (Domain 0)"}
            </div>
          </div>
          <div className="flex items-center justify-center">
            <button
              onClick={swapDirection}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-sky-300 hover:border-sky-500"
            >
              <ArrowRightLeft className="h-4 w-4" /> Flip Route
            </button>
          </div>
          <div className="rounded-lg border border-slate-700 bg-slate-950 p-3">
            <div className="text-xs text-slate-400">Destination Chain</div>
            <div className="mt-1 text-sm font-semibold text-white">
              {destKey === "sepolia" ? "Ethereum Sepolia (Domain 0)" : "Base Sepolia (Domain 6)"}
            </div>
          </div>
          <label className="block rounded-lg border border-slate-700 bg-slate-950 p-3">
            <span className="text-xs text-slate-400">Native USDC Amount</span>
            <input
              type="number"
              min={0.1}
              step={1}
              value={amountUsdc}
              onChange={(e) => setAmountUsdc(Number(e.target.value))}
              className="mt-0.5 w-full bg-transparent text-sm font-semibold text-white outline-none"
            />
          </label>
          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-950/30 p-3">
            <input
              type="checkbox"
              checked={gaslessMode}
              onChange={(e) => setGaslessMode(e.target.checked)}
              className="h-4 w-4 accent-emerald-400"
            />
            <div>
              <div className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300">
                <Fuel className="h-3.5 w-3.5" /> Circle Paymaster
              </div>
              <div className="text-[11px] text-slate-400">Gasless (pay in USDC)</div>
            </div>
          </label>
        </div>

        {bundle && (
          <div className="mt-5 space-y-3 rounded-xl border border-emerald-500/30 bg-slate-950/90 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="inline-flex items-center gap-2 font-semibold text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
                CCTP Route Ready: {bundle.amountUsdc} USDC ({bundle.sourceChain} → {bundle.destinationChain})
              </span>
              <span className="font-mono text-xs text-slate-400">Route ID: {bundle.routeId}</span>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3 font-mono text-xs">
                <div className="font-sans font-semibold text-sky-300">Step 1 · ERC-20 Approve USDC</div>
                <div className="mt-1 text-slate-400">to: {bundle.steps.step1ApproveUsdc.to}</div>
                <div className="mt-1 break-all text-sky-200">{bundle.steps.step1ApproveUsdc.data}</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3 font-mono text-xs">
                <div className="font-sans font-semibold text-emerald-300">Step 2 · CCTP depositForBurn</div>
                <div className="mt-1 text-slate-400">to: {bundle.steps.step2DepositForBurn.to}</div>
                <div className="mt-1 break-all text-emerald-200">{bundle.steps.step2DepositForBurn.data}</div>
              </div>
            </div>

            {bundle.gaslessMode && (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-3 font-mono text-xs text-emerald-200">
                <div className="font-sans font-semibold text-emerald-300">
                  Circle Paymaster EIP-2612 USDC Gas Permit (Zero Native ETH Needed)
                </div>
                <div className="mt-1">
                  Paymaster: {bundle.paymasterEip2612Permit.paymasterAddress} · Max Fee: $
                  {bundle.paymasterEip2612Permit.maxGasFeeUsdc} USDC · Verifying USDC:{" "}
                  {bundle.paymasterEip2612Permit.verifyingContract}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Live On-Chain Circle Contract Verification */}
      <section className="grid gap-4 md:grid-cols-2">
        {overview?.chains.map((c) => (
          <div key={c.key} className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
            <h3 className="text-sm font-semibold text-sky-300">
              Verified Circle Contracts — {c.name} (Chain {c.chainId})
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              {Object.entries(c.contracts).map(([label, info]) => (
                <li key={label} className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-slate-300">
                    <CheckCircle2 className={`h-3.5 w-3.5 ${info.deployed ? "text-emerald-400" : "text-rose-400"}`} />
                    {label}
                  </span>
                  <span className="font-mono text-slate-400">
                    {info.address.slice(0, 10)}...{info.address.slice(-6)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </main>
  );
}
