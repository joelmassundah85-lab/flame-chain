# FLAME CHAIN

FLAME CHAIN is an Android-first cryptocurrency wallet prototype.

## Planned features

- Multi-coin wallet support
- Bitcoin, Ethereum, USDT and XRP support
- Additional cryptocurrency network support
- Secure wallet creation and recovery
- Public blockchain address and transaction scanning
- Verified mining-service integration
- Secure cryptocurrency transfers
- Fire-inspired interface

## Important development status

This project is currently a prototype.

Real wallet connections, blockchain transfers, public scanning
and live mining are not yet fully implemented.

The application must never create simulated coins or display
simulated rewards as real earnings.

Mining must remain unavailable until a genuine mining pool
or verified mining service is connected.

Only confirmed and verifiable rewards may be displayed as earnings.

## Security

- Never send recovery phrases or private keys to a server.
- Never expose wallet secrets to an administrator.
- Use secure local storage for wallet secrets.
- Require transaction confirmation before sending funds.
- Verify the blockchain network before every transaction.

## Technology

- React Native
- Expo
- TypeScript
- ethers.js
- Expo SecureStore
