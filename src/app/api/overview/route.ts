import { NextRequest, NextResponse } from "next/server";
import { CIRCLE_CONFIG, getMultichainOverview } from "@/lib/circle";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const walletParam = req.nextUrl.searchParams.get("wallet");
  const wallet =
    walletParam && /^0x[0-9a-fA-F]{40}$/.test(walletParam)
      ? (walletParam as `0x${string}`)
      : CIRCLE_CONFIG.treasuryWallet;

  const overview = await getMultichainOverview(wallet);
  return NextResponse.json({ ok: true, overview });
}
