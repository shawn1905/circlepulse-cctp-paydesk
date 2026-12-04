import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CirclePulse — Native USDC CCTP & Gasless Paymaster Desk",
  description:
    "DoraHacks Circle Developer Bounties (Group 3): Native USDC Burn-and-Mint CCTP Router, Circle Paymaster EIP-2612 Gasless Checkout, and Live Iris Attestation Inspector.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#060B16] text-slate-100 antialiased selection:bg-sky-500/30">
        {children}
      </body>
    </html>
  );
}
