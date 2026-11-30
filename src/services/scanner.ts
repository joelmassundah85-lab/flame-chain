
export type ScanCoin = 'BTC' | 'ETH' | 'USDT' | 'XRP';

export type ScanResult = {
  coin: ScanCoin;
  address: string;
  balance: string;
  network: string;
  explorer: string;
};

const ETHEREUM_RPC = 'https://ethereum-rpc.publicnode.com';

const USDT_CONTRACT =
  '0xdAC17F958D2ee523a2206206994597C13D831ec7';

function formatUnitsExact(value: bigint, decimals: number): string {
  const base = 10n ** BigInt(decimals);
  const whole = value / base;
  const remainder = value % base;

  const fraction = remainder
    .toString()
    .padStart(decimals, '0')
    .replace(/0+$/, '');

  return fraction ? `${whole.toString()}.${fraction}` : whole.toString();
}

function validateAddress(address: string, coin: ScanCoin): boolean {
  const value = address.trim();

  switch (coin) {
    case 'BTC':
      return /^(bc1[a-z0-9]{11,87}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/.test(
        value,
      );

    case 'ETH':
    case 'USDT':
      return /^0x[a-fA-F0-9]{40}$/.test(value);

    case 'XRP':
      return /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/.test(value);

    default:
      return false;
  }
}

async function scanBitcoin(address: string): Promise<ScanResult> {
  const response = await fetch(
    `https://blockstream.info/api/address/${encodeURIComponent(address)}`,
  );

  if (!response.ok) {
    throw new Error('Bitcoin network data is unavailable.');
  }

  const data = await response.json();

  const confirmed =
    (data.chain_stats.funded_txo_sum || 0) -
    (data.chain_stats.spent_txo_sum || 0);

  const unconfirmed =
    (data.mempool_stats.funded_txo_sum || 0) -
    (data.mempool_stats.spent_txo_sum || 0);

  const satoshis = confirmed + unconfirmed;

  return {
    coin: 'BTC',
    address,
    balance: `${formatUnitsExact(BigInt(satoshis), 8)} BTC`,
    network: 'Bitcoin mainnet',
    explorer: `https://blockstream.info/address/${address}`,
  };
}

async function scanEthereum(
  address: string,
  coin: 'ETH' | 'USDT',
): Promise<ScanResult> {
  const rpcRequest =
    coin === 'ETH'
      ? {
          jsonrpc: '2.0',
          id: 1,
          method: 'eth_getBalance',
          params: [address, 'latest'],
        }
      : {
          jsonrpc: '2.0',
          id: 1,
          method: 'eth_call',
          params: [
            {
              to: USDT_CONTRACT,
              data:
                '0x70a08231' +
                address.slice(2).toLowerCase().padStart(64, '0'),
            },
            'latest',
          ],
        };

  const response = await fetch(ETHEREUM_RPC, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(rpcRequest),
  });

  if (!response.ok) {
    throw new Error('Ethereum network data is unavailable.');
  }

  const data = await response.json();

  if (data.error || typeof data.result !== 'string') {
    throw new Error('Could not read this Ethereum balance.');
  }

  const rawBalance = BigInt(data.result);

  const balance =
    coin === 'ETH'
      ? `${formatUnitsExact(rawBalance, 18)} ETH`
      : `${formatUnitsExact(rawBalance, 6)} USDT`;

  return {
    coin,
    address,
    balance,
    network: 'Ethereum mainnet',
    explorer: `https://etherscan.io/address/${address}`,
  };
}

async function scanXRP(address: string): Promise<ScanResult> {
  const response = await fetch('https://xrplcluster.com/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      method: 'account_info',
      params: [
        {
          account: address,
          ledger_index: 'validated',
          strict: true,
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error('XRP network data is unavailable.');
  }

  const data = await response.json();

  if (data.result?.error === 'actNotFound') {
    return {
      coin: 'XRP',
      address,
      balance: '0 XRP (account not activated)',
      network: 'XRP Ledger',
      explorer: `https://xrpscan.com/account/${address}`,
    };
  }

  const drops = data.result?.account_data?.Balance;

  if (drops === undefined) {
    throw new Error('Could not read this XRP account.');
  }

  const xrp = formatUnitsExact(BigInt(drops), 6);

  return {
    coin: 'XRP',
    address,
    balance: `${xrp} XRP`,
    network: 'XRP Ledger',
    explorer: `https://xrpscan.com/account/${address}`,
  };
}

export async function scanPublicAddress(
  address: string,
  coin: ScanCoin,
): Promise<ScanResult> {
  const cleanAddress = address.trim();

  if (!validateAddress(cleanAddress, coin)) {
    throw new Error(`The ${coin} address format is invalid.`);
  }

  switch (coin) {
    case 'BTC':
      return scanBitcoin(cleanAddress);

    case 'ETH':
    case 'USDT':
      return scanEthereum(cleanAddress, coin);

    case 'XRP':
      return scanXRP(cleanAddress);

    default:
      throw new Error('This cryptocurrency is not supported.');
  }
}
