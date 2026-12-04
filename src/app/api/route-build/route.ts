import { NextRequest, NextResponse } from "next/server";
import { buildCctpRouteBundle } from "@/lib/cctp";
import { CIRCLE_CONFIG, type ChainKey } from "@/lib/circle";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      sourceKey?: ChainKey;
      destKey?: ChainKey;
      amountUsdc?: number;
      recipient?: string;
      gaslessMode?: boolean;
    };

    const sourceKey: ChainKey = body.sourceKey === "sepolia" ? "sepolia" : "baseSepolia";
    const destKey: ChainKey = body.destKey === "baseSepolia" ? "baseSepolia" : "sepolia";
    const recipient =
      body.recipient && /^0x[0-9a-fA-F]{40}$/.test(body.recipient)
        ? (body.recipient as `0x${string}`)
        : CIRCLE_CONFIG.treasuryWallet;

    const bundle = buildCctpRouteBundle({
      sourceKey,
      destKey,
      amountUsdc: Number(body.amountUsdc ?? 5),
      recipient,
      gaslessMode: Boolean(body.gaslessMode ?? true),
    });

    return NextResponse.json({ ok: true, bundle });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 400 },
    );
  }
}
