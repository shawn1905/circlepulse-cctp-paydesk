# CirclePulse — Native USDC CCTP Treasury & Gasless Paymaster Desk

> Built for **DoraHacks Circle Developer Bounties (Group 3, $1,500 USDC)**.

## Architecture

```text
[1. Unified Multi-Chain USDC Treasury Inspector (Base Sepolia + Ethereum Sepolia)]
    └─ Live viem RPC checks: native Circle USDC balances, EIP-2612 permit nonces,
       and verified on-chain bytecode for USDC, CCTP TokenMessenger, MessageTransmitter, & Circle Paymaster
         │
         ▼
[2. Circle CCTP Burn-and-Mint Route Builder (0% Slippage, Native 1:1 USDC)]
    └─ Encodes ERC-20 approve() + TokenMessenger.depositForBurn(amount, destDomain, mintRecipient, burnToken)
    └─ Supports Base Sepolia (Domain 6) <-> Ethereum Sepolia (Domain 0)
         │
         ▼
[3. Circle Paymaster ERC-4337 Gasless Mode]
    └─ Generates EIP-2612 USDC Permit parameters targeting Circle Paymaster (0x31BE08D3...)
       so users and autonomous agents pay gas in USDC without holding native ETH
         │
         ▼
[4. Circle Iris Attestation API Inspector]
    └─ Live /api/attestation?messageHash=0x... proxy to https://iris-api-sandbox.circle.com/v1/attestations
```

## Quick Start

```bash
npm install
npm test
npm run dev
```
