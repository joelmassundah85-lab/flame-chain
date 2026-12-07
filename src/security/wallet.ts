
import 'react-native-get-random-values';

import * as SecureStore from 'expo-secure-store';
import {
  Wallet,
  JsonRpcProvider,
  Contract,
  formatEther,
  formatUnits,
  isAddress,
} from 'ethers';

const STORAGE_KEY = 'flame_chain_wallet_v1';

const RPC_URL = 'https://ethereum-rpc.publicnode.com';

const USDT_ADDRESS =
  '0xdAC17F958D2ee523a2206206994597C13D831ec7';

const USDT_ABI = [
  'function balanceOf(address owner) view returns (uint256)',
  'function decimals() view returns (uint8)',
];

const provider = new JsonRpcProvider(RPC_URL);

export type FlameWallet = {
  address: string;
};

export type WalletBalances = {
  eth: string;
  usdt: string;
};

async function saveSecret(phrase: string): Promise<void> {
  await SecureStore.setItemAsync(STORAGE_KEY, phrase, {
    keychainAccessible:
      SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export async function createWallet(): Promise<FlameWallet> {
  const existing = await SecureStore.getItemAsync(STORAGE_KEY);

  if (existing) {
    throw new Error(
      'A wallet already exists. Load your existing wallet instead.',
    );
  }

  const wallet = Wallet.createRandom();

  if (!wallet.mnemonic?.phrase) {
    throw new Error('Secure recovery phrase generation failed.');
  }

  await saveSecret(wallet.mnemonic.phrase);

  return {
    address: wallet.address,
  };
}

export async function getWallet(): Promise<FlameWallet | null> {
  const phrase = await SecureStore.getItemAsync(STORAGE_KEY);

  if (!phrase) {
    return null;
  }

  const wallet = Wallet.fromPhrase(phrase);

  return {
    address: wallet.address,
  };
}

export async function getRecoveryPhrase(): Promise<string | null> {
  return SecureStore.getItemAsync(STORAGE_KEY);
}

export async function getWalletBalances(
  address: string,
): Promise<WalletBalances> {
  if (!isAddress(address)) {
    throw new Error('Invalid Ethereum address.');
  }

  const token = new Contract(
    USDT_ADDRESS,
    USDT_ABI,
    provider,
  );

  const [ethBalance, usdtBalance, decimals] =
    await Promise.all([
      provider.getBalance(address),
      token.balanceOf(address),
      token.decimals(),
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

export async function sendCrypto(): Promise<never> {
  throw new Error(
    'Transfers are not enabled. Your funds cannot be sent through this version.',
  );
}
