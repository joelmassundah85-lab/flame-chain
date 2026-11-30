import * as SecureStore from 'expo-secure-store';
import {
  Wallet,
  JsonRpcProvider,
  formatEther,
  Contract,
  isAddress,
} from 'ethers';

const MNEMONIC_KEY = 'flame_chain_wallet_phrase';

const ETH_RPC = 'https://ethereum-rpc.publicnode.com';

const USDT_CONTRACT = '0xdAC17F958D2ee523a2206206994597C13D831ec7';

const ERC20_ABI = [
  'function balanceOf(address owner) view returns (uint256)',
  'function decimals() view returns (uint8)',
];

const provider = new JsonRpcProvider(ETH_RPC);

export type WalletInfo = {
  address: string;
};

export type WalletBalances = {
  eth: string;
  usdt: string;
};

export async function createWallet(): Promise<{
  address: string;
  recoveryPhrase: string;
}> {
  const wallet = Wallet.createRandom();

  if (!wallet.mnemonic) {
    throw new Error('Could not create a recovery phrase.');
  }

  await SecureStore.setItemAsync(
    MNEMONIC_KEY,
    wallet.mnemonic.phrase,
  );

  return {
    address: wallet.address,
    recoveryPhrase: wallet.mnemonic.phrase,
  };
}

export async function importWallet(
  recoveryPhrase: string,
): Promise<WalletInfo> {
  const phrase = recoveryPhrase.trim().toLowerCase();

  let wallet: Wallet;

  try {
    wallet = Wallet.fromPhrase(phrase);
  } catch {
    throw new Error('Invalid recovery phrase. Check all 12 words.');
  }

  await SecureStore.setItemAsync(MNEMONIC_KEY, phrase);

  return {
    address: wallet.address,
  };
}

export async function getSavedWallet(): Promise<WalletInfo | null> {
  const phrase = await SecureStore.getItemAsync(MNEMONIC_KEY);

  if (!phrase) {
    return null;
  }

  try {
    const wallet = Wallet.fromPhrase(phrase);

    return {
      address: wallet.address,
    };
  } catch {
    throw new Error('The saved wallet phrase could not be opened.');
  }
}

export async function getWalletBalances(
  address: string,
): Promise<WalletBalances> {
  if (!isAddress(address)) {
    throw new Error('Invalid Ethereum wallet address.');
  }

  const usdt = new Contract(
    USDT_CONTRACT,
    ERC20_ABI,
    provider,
  );

  const [ethBalance, usdtBalance, decimals] = await Promise.all([
    provider.getBalance(address),
    usdt.balanceOf(address),
    usdt.decimals(),
  ]);

  return {
    eth: formatEther(ethBalance),
    usdt: (Number(usdtBalance) / 10 ** Number(decimals)).toFixed(6),
  };
}

export async function getWalletRecoveryPhrase(): Promise<string | null> {
  return SecureStore.getItemAsync(MNEMONIC_KEY);
}

export async function deleteWalletFromThisDevice(): Promise<void> {
  await SecureStore.deleteItemAsync(MNEMONIC_KEY);
}