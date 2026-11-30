export type Coin = 'BTC' | 'ETH' | 'USDT' | 'XRP';

export type ScanResult = {
  coin: Coin;
  address: string;
  balance: string;
  network: string;
  explorer: string;
};

function validAddress(coin: Coin, address: string): boolean {
  const value = address.trim();

  if (coin === 'BTC') {
    return /^(bc1|[13])[a-zA-HJ-NP-Z0-9]{25,62}$/.test(value);
  }

  if (coin === 'ETH' || coin === 'USDT') {
    return /^0x[a-fA-F0-9]{40}$/.test(value);
  }

  if (coin === 'XRP') {
    return /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/.test(value);
  }

  return false;
}

export async function scanPublicAddress(
  coin: Coin,
  address: string,
): Promise<ScanResult> {
  const cleanAddress = address.trim();

  if (!validAddress(coin, cleanAddress)) {
    throw new Error('The address format does not look valid for this coin.');
  }

  if (coin === 'BTC') {
    const response = await fetch(
      `https://mempool.space/api/address/${cleanAddress}`,
    );

    if (!response.ok) {
      throw new Error('Bitcoin network data is unavailable.');
    }

    const data = await response.json();

    const funded =
      data.chain_stats.funded_txo_sum +
      data.mempool_stats.funded_txo_sum;

    const spent =
      data.chain_stats.spent_txo_sum +
      data.mempool_stats.spent_txo_sum;

    const satoshis = funded - spent;

    return {
      coin,
      address: cleanAddress,
      balance: (satoshis / 100000000).toFixed(8),
      network: 'Bitcoin',
      explorer: `https://mempool.space/address/${cleanAddress}`,
    };
  }

  if (coin === 'ETH' || coin === 'USDT') {
    const response = await fetch(
      `https://ethereum-rpc.publicnode.com`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'eth_getBalance',
          params: [cleanAddress, 'latest'],
        }),
      },
    );

    if (!response.ok) {
      throw new Error('Ethereum network data is unavailable.');
    }

    const data = await response.json();

    if (data.error || !data.result) {
      throw new Error('Could not read the Ethereum balance.');
    }

    const wei = BigInt(data.result);
    const eth = Number(wei) / 1e18;

    return {
      coin,
      address: cleanAddress,
      balance:
        coin === 'ETH'
          ? eth.toFixed(8)
          : 'Use the wallet screen for the Ethereum USDT balance',
      network: 'Ethereum mainnet',
      explorer: `https://etherscan.io/address/${cleanAddress}`,
    };
  }

  const response = await fetch(
    'https://xrplcluster.com/',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        method: 'account_info',
        params: [
          {
            account: cleanAddress,
            ledger_index: 'validated',
          },
        ],
      }),
    },
  );

  if (!response.ok) {
    throw new Error('XRP network data is unavailable.');
  }

  const data = await response.json();

  if (data.result?.error === 'actNotFound') {
    return {
      coin,
      address: cleanAddress,
      balance: '0 XRP',
      network: 'XRP Ledger',
      explorer: `https://livenet.xrpl.org/accounts/${cleanAddress}`,
    };
  }

  if (!data.result?.account_data?.Balance) {
    throw new Error('Could not read the XRP account balance.');
  }

  const drops = Number(data.result.account_data.Balance);

  return {
    coin,
    address: cleanAddress,
    balance: `${(drops / 1000000).toFixed(6)} XRP`,
    network: 'XRP Ledger',
    explorer: `https://livenet.xrpl.org/accounts/${cleanAddress}`,
  };
}