
import * as SecureStore from 'expo-secure-store';
import {
  Wallet,
  JsonRpcProvider,
  Contract,
  formatEther,
  formatUnits,
  parseEther,
  parseUnits,
  isAddress,
} from 'ethers';

const provider = new JsonRpcProvider(
  'https://ethereum-rpc.publicnode.com'
);

const STORAGE_KEY = 'flame_chain_wallet_v1';

const USDT_ADDRESS =
  '0xdAC17F958D2ee523a2206206994597C13D831ec7';

const ABI = [
  'function balanceOf(address) view returns (uint256)',
  'function transfer(address,uint256) returns (bool)',
  'function decimals() view returns (uint8)',
];

export async function createWallet() {
  const existing = await SecureStore.getItemAsync(STORAGE_KEY);

  if (existing) {
    throw new Error('Wallet already exists.');
  }

  const wallet = Wallet.createRandom();

  if (!wallet.mnemonic?.phrase) {
    throw new Error('Wallet generation failed.');
  }

  await SecureStore.setItemAsync(
    STORAGE_KEY,
    wallet.mnemonic.phrase,
    {
      keychainAccessible:
        SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    }
  );

  return {
    address: wallet.address,
    recoveryPhrase: wallet.mnemonic.phrase,
  };
}

export async function getWallet() {
  const phrase = await SecureStore.getItemAsync(STORAGE_KEY);

  if (!phrase) return null;

  return Wallet.fromPhrase(phrase).connect(provider);
}

export async function getBalances() {
  const wallet = await getWallet();

  if (!wallet) {
    throw new Error('Create a wallet first.');
  }

  const usdt = new Contract(
    USDT_ADDRESS,
    ABI,
    provider
  );

  const [ethBalance, usdtBalance] = await Promise.all([
    provider.getBalance(wallet.address),
    usdt.balanceOf(wallet.address),
  ]);

  return {
    address: wallet.address,
    ETH: formatEther(ethBalance),
    USDT: formatUnits(usdtBalance, 6),
  };
}

export async function sendCrypto(
  asset: 'ETH' | 'USDT',
  recipient: string,
  amount: string
) {
  const wallet = await getWallet();

  if (!wallet) throw new Error('Wallet not found.');

  if (!isAddress(recipient)) {
    throw new Error('Invalid recipient address.');
  }

  if (!/^\d+(\.\d{1,6})?$/.test(amount) ||
      Number(amount) <= 0) {
    throw new Error('Invalid transfer amount.');
  }

  if (asset === 'ETH') {
    const tx = await wallet.sendTransaction({
      to: recipient,
      value: parseEther(amount),
    });

    await tx.wait(1);
    return tx.hash;
  }

  const token = new Contract(
    USDT_ADDRESS,
    ABI,
    wallet
  );

  const decimals = Number(await token.decimals());

  if (decimals !== 6) {
    throw new Error('Unexpected USDT decimals.');
  }

  const tx = await token.transfer(
    recipient,
    parseUnits(amount, decimals)
  );

  await tx.wait(1);
  return tx.hash;
}
