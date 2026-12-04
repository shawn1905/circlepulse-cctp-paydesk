import { NextRequest, NextResponse } from "next/server";
import { CIRCLE_CONFIG } from "@/lib/circle";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const hash = (req.nextUrl.searchParams.get("messageHash") || "").trim();
  if (!/^0x[0-9a-fA-F]{64}$/.test(hash)) {
    return NextResponse.json({ ok: false, error: "Provide a valid 0x-prefixed 32-byte messageHash" }, { status: 400 });
  }

  const url = `${CIRCLE_CONFIG.irisSandboxBase}/${hash}`;
  const res = await fetch(url, { headers: { Accept: "application/json" }, cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  return NextResponse.json({
    ok: true,
    irisEndpoint: url,
    httpStatus: res.status,
    attestation: data,
    checkedAt: new Date().toISOString(),
  });
}
