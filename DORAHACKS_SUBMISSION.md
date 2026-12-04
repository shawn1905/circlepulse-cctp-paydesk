# DoraHacks `Circle Developer Bounties (Group 3)` — Ready-to-Paste Submission Kit (`CirclePulse`)

## Project Name
`CirclePulse`

## Tagline
`Native USDC Cross-Chain Treasury Router & ERC-4337 Gasless Paymaster Desk powered by Circle CCTP.`

## Live Links
- **Live Demo URL (Vercel, Public HTTP 200)**: `https://circlepulse-cctp-paydesk.vercel.app`
- **Public GitHub Repository**: `https://github.com/shawn1905/circlepulse-cctp-paydesk`
- **Live Multi-Chain API**: `https://circlepulse-cctp-paydesk.vercel.app/api/overview`

## Project Description (Copy-Paste)
Multi-chain USDC treasuries and autonomous payment agents suffer from fragmented liquidity across L1/L2s, bridge slippage on wrapped tokens, and native-ETH gas friction on every chain.

**CirclePulse** solves this end-to-end using Circle's core developer stack:
1. **Unified Multi-Chain Native USDC Treasury**: Queries live on-chain balances, EIP-2612 permit nonces, and verified bytecode for Circle USDC, CCTP `TokenMessenger`, `MessageTransmitter`, and `Circle Paymaster` across Base Sepolia (Domain 6) and Ethereum Sepolia (Domain 0).
2. **Zero-Slippage Circle CCTP Burn-and-Mint Route Builder**: Encodes authentic `ERC20.approve` and `TokenMessenger.depositForBurn` (`0x6fd3504e`) calldata with `bytes32`-padded `mintRecipient` for native 1:1 USDC movement between Base Sepolia and Ethereum Sepolia.
3. **Circle Paymaster Gasless Mode (ERC-4337)**: Generates EIP-2612 USDC Permit parameters targeting Circle Paymaster (`0x31BE08D380A21fc740883c0BC434FcFc88740b58`) so users and AI agents pay gas directly in USDC with zero native ETH required.
4. **Live Circle Iris Attestation Inspector**: Proxies `https://iris-api-sandbox.circle.com/v1/attestations/{messageHash}` via `/api/attestation` to track real-time burn attestations prior to `MessageTransmitter.receiveMessage()`.

## Verification
- Automated live RPC integration test suite (`npm test`): verifies all 8 Circle contracts deployed live on Base Sepolia & Ethereum Sepolia + exact `depositForBurn` calldata encoding (`0x6fd3504e`).
- Live Demo Video: `circlepulse-demo.mp4` (1280x720 HD, narrated walkthrough).
