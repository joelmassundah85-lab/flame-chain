
import * as SecureStore from 'expo-secure-store';
import {
  Contract,
  JsonRpcProvider,
  Wallet,
  formatEther,
  formatUnits,
} from 'ethers';

const WALLET_STORAGE_KEY = 'flame_chain_wallet_v1';

const ETHEREUM_RPC = 'https://ethereum-rpc.publicnode.com';

const USDT_CONTRACT_ADDRESS =
  '0xdAC17F958D2ee523a2206206994597C13D831ec7';

const USDT_ABI = [
  'function balanceOf(address owner) view returns (uint256)',
  'function decimals() view returns (uint8)',
];

const provider = new JsonRpcProvider(ETHEREUM_RPC);

export type FlameWallet = {
  address: string;
  mnemonic: string;
};

export type WalletBalances = {
  eth: string;
  usdt: string;
};

export async function createWallet(): Promise<FlameWallet> {
  const existing = await SecureStore.getItemAsync(WALLET_STORAGE_KEY);

  if (existing) {
    throw new Error(
      'A wallet already exists on this device. Load your existing wallet instead.',
    );
  }

  const wallet = Wallet.createRandom();

  if (!wallet.mnemonic) {
    throw new Error('Wallet recovery phrase could not be created.');
  }

  const savedWallet = {
    address: wallet.address,
    mnemonic: wallet.mnemonic.phrase,
  };

  await SecureStore.setItemAsync(
    WALLET_STORAGE_KEY,
    JSON.stringify(savedWallet),
  );

  return savedWallet;
}

export async function getWallet(): Promise<FlameWallet | null> {
  const stored = await SecureStore.getItemAsync(WALLET_STORAGE_KEY);

  if (!stored) {
    return null;
  }

  const savedWallet = JSON.parse(stored) as FlameWallet;

  if (!savedWallet.mnemonic || !savedWallet.address) {
    throw new Error('Saved wallet data is incomplete.');
  }

  return savedWallet;
}

export async function getWalletBalances(
  address: string,
): Promise<WalletBalances> {
  const validAddress = address.trim();

  if (!/^0x[a-fA-F0-9]{40}$/.test(validAddress)) {
    throw new Error('Invalid Ethereum wallet address.');
  }

  const usdt = new Contract(
    USDT_CONTRACT_ADDRESS,
    USDT_ABI,
    provider,
  );

  const [ethBalance, usdtBalance, decimals] = await Promise.all([
    provider.getBalance(validAddress),
    usdt.balanceOf(validAddress),
    usdt.decimals(),
  ]);

  return {
    eth: formatEther(ethBalance),
    usdt: formatUnits(usdtBalance, Number(decimals)),
  };
}

export async function getNetworkStatus(): Promise<boolean> {
  try {
    await provider.getBlockNumber();
    return true;
  } catch {
    return false;
  }
}

/*
 * Mainnet sending is deliberately not implemented here.
 * Do not add real-money transfers until transaction signing,
 * fee handling, address validation, recovery and security testing
 * have been independently reviewed.
 */
export async function sendCrypto(): Promise<never> {
  throw new Error(
    'Transfers are not enabled in this version of FLAME CHAIN.',
  );
}
