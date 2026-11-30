
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  StatusBar, SafeAreaView, TextInput, ActivityIndicator, Keyboard,
} from 'react-native';

type Tab = 'Home' | 'Wallet' | 'Hunter' | 'Mining';
type Asset = 'BTC' | 'ETH' | 'USDT' | 'XRP';

type ScanResult = {
  asset: Asset;
  address: string;
  balance: string;
  detail: string;
  transactions: string[];
};

const USDT_ETH_CONTRACT =
  '0xdac17f958d2ee523a2206206994597c13d831ec7';

function validAddress(asset: Asset, address: string) {
  const value = address.trim();

  if (asset === 'BTC') {
    // Basic format check only. Full checksum validation is not implemented.
    return /^(bc1[ac-hj-np-z02-9]{11,71}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/.test(value);
  }

  if (asset === 'ETH' || asset === 'USDT') {
    return /^0x[a-fA-F0-9]{40}$/.test(value);
  }

  return /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/.test(value);
}

function formatUnits(
  rawValue: string | number | bigint,
  decimals: number,
  places: number
) {
  const raw = BigInt(rawValue || 0);
  const negative = raw < 0n;
  const absolute = negative ? -raw : raw;
  const divisor = 10n ** BigInt(decimals);
  const whole = absolute / divisor;

  const fraction = (absolute % divisor)
    .toString()
    .padStart(decimals, '0')
    .slice(0, places)
    .padEnd(places, '0');

  return `${negative ? '-' : ''}${whole.toString()}.${fraction}`;
}

async function scanPublicAddress(
  asset: Asset,
  address: string
): Promise<ScanResult> {

  if (asset === 'BTC') {
    const base = 'https://mempool.space/api';

    const response = await fetch(
      `${base}/address/${encodeURIComponent(address)}`
    );

    if (!response.ok) {
      throw new Error('Bitcoin address lookup failed. Check the address or try again.');
    }

    const data = await response.json();

    const confirmed =
      (data.chain_stats?.funded_txo_sum || 0) -
      (data.chain_stats?.spent_txo_sum || 0);

    const pending =
      (data.mempool_stats?.funded_txo_sum || 0) -
      (data.mempool_stats?.spent_txo_sum || 0);

    const txResponse = await fetch(
      `${base}/address/${encodeURIComponent(address)}/txs`
    );

    const txs = txResponse.ok ? await txResponse.json() : [];

    return {
      asset,
      address,
      balance: `${(confirmed / 1e8).toFixed(8)} BTC`,
      detail: `${txs.length} recent transactions returned. Unconfirmed balance: ${(pending / 1e8).toFixed(8)} BTC.`,
      transactions: (Array.isArray(txs) ? txs : []).slice(0, 5).map((tx: any) =>
        `${String(tx.txid || 'Unknown').slice(0, 18)}... • ${
          tx.status?.confirmed ? 'Confirmed' : 'Unconfirmed'
        }`
      ),
    };
  }

  if (asset === 'ETH' || asset === 'USDT') {
    const base = 'https://eth.blockscout.com/api/v2';

    if (asset === 'ETH') {
      const response = await fetch(
        `${base}/addresses/${encodeURIComponent(address)}`
      );

      if (!response.ok) {
        throw new Error('Ethereum lookup failed. Please try again.');
      }

      const data = await response.json();
      const balance = formatUnits(data.coin_balance || '0', 18, 8);

      const txResponse = await fetch(
        `${base}/addresses/${encodeURIComponent(address)}/transactions`
      );

      const txData = txResponse.ok
        ? await txResponse.json()
        : { items: [] };

      const items = Array.isArray(txData.items) ? txData.items : [];

      return {
        asset,
        address,
        balance: `${balance} ETH`,
        detail: `${items.length} recent transactions returned.`,
        transactions: items.slice(0, 5).map((tx: any) =>
          `${String(tx.hash || 'Unknown').slice(0, 18)}... • ${tx.status || 'Recorded'}`
        ),
      };
    }

    const response = await fetch(
      `${base}/addresses/${encodeURIComponent(address)}/token-balances`
    );

    if (!response.ok) {
      throw new Error('USDT lookup failed. Please try again.');
    }

    const tokens = await response.json();

    const token = (Array.isArray(tokens) ? tokens : []).find((item: any) => {
      const contract = String(
        item.token?.address_hash || item.token?.address || ''
      ).toLowerCase();

      const symbol = String(item.token?.symbol || '').toUpperCase();

      return contract === USDT_ETH_CONTRACT && symbol === 'USDT';
    });

    if (!token) {
      return {
        asset,
        address,
        balance: '0.00 USDT',
        detail: 'No matching Ethereum USDT entry was returned. This does not prove the address has never held USDT.',
        transactions: [],
      };
    }

    const decimals = Number(token.token?.decimals ?? 6);

    if (!Number.isInteger(decimals) || decimals < 0 || decimals > 36) {
      throw new Error('The explorer returned invalid USDT decimal information.');
    }

    const amount = formatUnits(token.value || '0', decimals, 2);

    return {
      asset,
      address,
      balance: `${amount} USDT`,
      detail: 'Ethereum USDT (ERC-20) public balance from Blockscout. Other USDT networks are not included.',
      transactions: [],
    };
  }

  const response = await fetch('https://xrplcluster.com/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      method: 'account_info',
      params: [{
        account: address,
        ledger_index: 'validated',
        strict: true,
      }],
    }),
  });

  if (!response.ok) {
    throw new Error('XRP Ledger service is unavailable. Please try again.');
  }

  const data = await response.json();
  const accountData = data?.result?.account_data;

  if (
    data?.result?.error ||
    !accountData ||
    accountData.Balance == null
  ) {
    throw new Error(
      'XRP Ledger did not return an activated account. Check the address or try again.'
    );
  }

  const drops = BigInt(accountData.Balance);

  return {
    asset,
    address,
    balance: `${formatUnits(drops, 6, 6)} XRP`,
    detail: `Validated XRP Ledger account. Sequence: ${accountData.Sequence ?? 'Unavailable'}.`,
    transactions: [],
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('Home');
  const [asset, setAsset] = useState<Asset>('BTC');
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState('');

  const runScan = async () => {
    if (loading) return;

    Keyboard.dismiss();
    setError('');
    setResult(null);

    if (!validAddress(asset, address)) {
      setError(`That does not look like a valid ${asset} public address.`);
      return;
    }

    setLoading(true);

    try {
      const data = await scanPublicAddress(asset, address.trim());
      setResult(data);
    } catch (e: any) {
      setError(e?.message || 'Public explorer unavailable. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderHome = () => (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.greeting}>Welcome to</Text>
      <Text style={styles.logo}>FLAME CHAIN</Text>
      <Text style={styles.subtitle}>Your multi-coin wallet platform</Text>

      <View style={styles.balanceCard}>
        <Text style={styles.cardLabel}>VERIFIED ASSETS</Text>
        <Text style={styles.balance}>Not connected</Text>
        <Text style={styles.coin}>
          No live wallet balance is available yet.
        </Text>
      </View>

      <View style={styles.noticeCard}>
        <Text style={styles.noticeTitle}>Mining status</Text>
        <Text style={styles.noticeText}>
          No real mining service is connected. No mining earnings are being generated.
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Your dashboard</Text>

      <InfoCard icon="🔐" title="Wallet security"
        description="Secure wallet creation is not yet enabled." />

      <InfoCard icon="🌍" title="Multi-coin support"
        description="BTC, ETH, USDT and XRP public address lookups are available in Wallet Hunter." />

      <InfoCard icon="🔎" title="Wallet Hunter"
        description="Check publicly visible blockchain information." />

      <InfoCard icon="⛏️" title="Real mining only"
        description="Only independently verifiable rewards may be displayed." />
    </ScrollView>
  );

  const renderWallet = () => (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.screenTitle}>My Wallet</Text>
      <Text style={styles.subtitle}>Manage your digital assets</Text>

      <View style={styles.balanceCard}>
        <Text style={styles.cardLabel}>WALLET STATUS</Text>
        <Text style={styles.balance}>Not connected</Text>
        <Text style={styles.coin}>
          No wallet address or balance is being assumed.
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Wallet features</Text>

      <InfoCard icon="💰" title="Multi-coin wallet"
        description="Bitcoin, Ethereum, USDT and XRP wallet connections are planned." />

      <InfoCard icon="📥" title="Receive crypto"
        description="Receiving addresses will appear after secure wallet creation." />

      <InfoCard icon="💸" title="Send crypto"
        description="Transfers remain disabled until secure transaction signing is implemented." />

      <Text style={styles.noticeText}>
        Never share your recovery phrase or private keys with anyone.
      </Text>
    </ScrollView>
  );

  const renderHunter = () => (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.screenTitle}>Wallet Hunter</Text>
      <Text style={styles.subtitle}>Public blockchain address scanner</Text>

      <View style={styles.noticeCard}>
        <Text style={styles.noticeTitle}>Public information only</Text>
        <Text style={styles.noticeText}>
          This scanner checks public blockchain information. It cannot find
          private keys, reveal recovery phrases, identify an owner or give
          access to funds.
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Choose network</Text>

      <View style={styles.assetRow}>
        {(['BTC', 'ETH', 'USDT', 'XRP'] as Asset[]).map(item => (
          <TouchableOpacity
            key={item}
            onPress={() => {
              setAsset(item);
              setResult(null);
              setError('');
            }}
            style={[
              styles.assetButton,
              asset === item && styles.assetSelected,
            ]}
          >
            <Text style={[
              styles.assetText,
              asset === item && styles.assetTextSelected,
            ]}>
              {item}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.fieldLabel}>PUBLIC WALLET ADDRESS</Text>

      <TextInput
        value={address}
        onChangeText={(value) => {
          setAddress(value);
          setResult(null);
          setError('');
        }}
        placeholder={
          asset === 'BTC'
            ? 'Enter Bitcoin address'
            : asset === 'XRP'
            ? 'Enter XRP r-address'
            : 'Enter Ethereum 0x address'
        }
        placeholderTextColor="#8E7568"
        autoCapitalize="none"
        autoCorrect={false}
        style={styles.addressInput}
      />

      <TouchableOpacity
        onPress={runScan}
        disabled={loading}
        style={[styles.scanButton, loading && styles.scanDisabled]}
      >
        {loading
          ? <ActivityIndicator color="#FFFFFF" />
          : <Text style={styles.scanButtonText}>SCAN PUBLIC ADDRESS</Text>}
      </TouchableOpacity>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      {result ? (
        <View style={styles.resultCard}>
          <Text style={styles.cardLabel}>
            PUBLIC EXPLORER RESULT • {result.asset}
          </Text>

          <Text style={styles.resultBalance}>{result.balance}</Text>
          <Text style={styles.resultDetail}>{result.detail}</Text>

          <Text style={styles.fieldLabel}>ADDRESS</Text>
          <Text selectable style={styles.addressValue}>
            {result.address}
          </Text>

          {result.transactions.length > 0 ? (
            <>
              <Text style={styles.fieldLabel}>RECENT TRANSACTIONS</Text>
              {result.transactions.map((tx, index) => (
                <Text key={index} style={styles.txText}>{tx}</Text>
              ))}
            </>
          ) : null}

          <Text style={styles.resultDisclaimer}>
            Explorer information may be delayed or incomplete.
            Verify important information independently.
          </Text>
        </View>
      ) : null}

      <Text style={styles.noticeText}>
        USDT lookup currently covers Ethereum ERC-20 only.
        Other USDT networks are not included in this version.
      </Text>
    </ScrollView>
  );

  const renderMining = () => (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.screenTitle}>FLAME Mining</Text>
      <Text style={styles.subtitle}>Verified mining information only</Text>

      <View style={styles.miningCard}>
        <Text style={styles.fireIcon}>🔥</Text>
        <Text style={styles.miningStatus}>NOT CONNECTED</Text>
        <Text style={styles.miningMessage}>
          No real mining service is connected.
        </Text>
        <View style={styles.divider} />
        <Text style={styles.cardLabel}>VERIFIED REWARDS</Text>
        <Text style={styles.balance}>Unavailable</Text>
        <Text style={styles.coin}>
          No simulated coins or estimated earnings are shown.
        </Text>
      </View>

      <View style={styles.noticeCard}>
        <Text style={styles.noticeTitle}>Mining is disabled</Text>
        <Text style={styles.noticeText}>
          Mining remains unavailable until a genuine mining pool or verified
          provider is integrated.
        </Text>
      </View>
    </ScrollView>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#100805" />

      <View style={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={styles.headerLogo}>🔥 FLAME CHAIN</Text>
            <Text style={styles.headerSubtitle}>Secure digital assets</Text>
          </View>

          <View style={styles.statusBadge}>
            <Text style={styles.statusBadgeText}>PROTOTYPE</Text>
          </View>
        </View>

        <View style={styles.body}>
          {activeTab === 'Home' && renderHome()}
          {activeTab === 'Wallet' && renderWallet()}
          {activeTab === 'Hunter' && renderHunter()}
          {activeTab === 'Mining' && renderMining()}
        </View>

        <View style={styles.bottomNav}>
          {(['Home', 'Wallet', 'Hunter', 'Mining'] as Tab[]).map(tab => (
            <TouchableOpacity
              key={tab}
              style={[
                styles.navItem,
                activeTab === tab && styles.activeNav,
              ]}
              onPress={() => setActiveTab(tab)}
            >
              <Text style={styles.navIcon}>
                {tab === 'Home' ? '⌂' :
                 tab === 'Wallet' ? '▣' :
                 tab === 'Hunter' ? '🔎' : '🔥'}
              </Text>
              <Text style={[
                styles.navText,
                activeTab === tab && styles.activeNavText,
              ]}>
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}

function InfoCard({
  icon, title, description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <View style={styles.infoCard}>
      <Text style={styles.infoIcon}>{icon}</Text>
      <View style={styles.infoText}>
        <Text style={styles.infoTitle}>{title}</Text>
        <Text style={styles.infoDescription}>{description}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#100805' },
  container: { flex: 1, backgroundColor: '#100805' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingHorizontal: 20, paddingVertical: 18,
    borderBottomWidth: 1, borderBottomColor: '#392017',
  },
  headerLogo: { color: '#FF6A00', fontSize: 20, fontWeight: 'bold' },
  headerSubtitle: { color: '#A88B7C', fontSize: 12, marginTop: 4 },
  statusBadge: {
    backgroundColor: '#301507', borderColor: '#FF6A00',
    borderWidth: 1, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7,
  },
  statusBadgeText: { color: '#FF8C32', fontSize: 10, fontWeight: 'bold' },
  body: { flex: 1 },
  content: { padding: 20, paddingBottom: 30 },
  greeting: { color: '#E0B7A1', fontSize: 16 },
  logo: { color: '#FF6A00', fontSize: 30, fontWeight: 'bold', marginTop: 5 },
  subtitle: { color: '#A88B7C', fontSize: 14, marginTop: 6, marginBottom: 22 },
  screenTitle: { color: '#FFFFFF', fontSize: 27, fontWeight: 'bold' },
  balanceCard: {
    backgroundColor: '#261209', borderColor: '#66300F',
    borderWidth: 1, borderRadius: 22, padding: 22, marginTop: 22,
  },
  cardLabel: { color: '#B99A88', fontSize: 12, letterSpacing: 1.2 },
  balance: { color: '#FFFFFF', fontSize: 27, fontWeight: 'bold', marginTop: 10 },
  coin: { color: '#FF7A1A', fontSize: 13, marginTop: 8, lineHeight: 20 },
  sectionTitle: {
    color: '#FFFFFF', fontSize: 19, fontWeight: 'bold',
    marginTop: 28, marginBottom: 14,
  },
  infoCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#1C100B',
    borderColor: '#392017', borderWidth: 1, borderRadius: 15,
    padding: 16, marginBottom: 12,
  },
  infoIcon: { fontSize: 25, marginRight: 14 },
  infoText: { flex: 1 },
  infoTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: 'bold' },
  infoDescription: {
    color: '#A88B7C', fontSize: 12, marginTop: 5, lineHeight: 18,
  },
  noticeCard: {
    backgroundColor: '#301507', borderColor: '#9A4818',
    borderWidth: 1, borderRadius: 15, padding: 17, marginTop: 18,
  },
  noticeTitle: {
    color: '#FF9A45', fontSize: 15, fontWeight: 'bold', marginBottom: 8,
  },
  noticeText: { color: '#E0C2B1', fontSize: 13, lineHeight: 21, marginTop: 10 },
  miningCard: {
    backgroundColor: '#261209', borderColor: '#66300F', borderWidth: 1,
    borderRadius: 22, padding: 25, alignItems: 'center', marginTop: 10,
  },
  fireIcon: { fontSize: 65, marginBottom: 15 },
  miningStatus: { color: '#FF8C32', fontSize: 14, fontWeight: 'bold', letterSpacing: 2 },
  miningMessage: { color: '#FFFFFF', fontSize: 14, textAlign: 'center', marginTop: 15 },
  divider: {
    height: 1, alignSelf: 'stretch', backgroundColor: '#59301E', marginVertical: 20,
  },
  bottomNav: {
    flexDirection: 'row', backgroundColor: '#160B06',
    borderTopWidth: 1, borderTopColor: '#392017',
    paddingTop: 8, paddingBottom: 10,
  },
  navItem: {
    flex: 1, alignItems: 'center', paddingVertical: 7,
    marginHorizontal: 2, borderRadius: 12,
  },
  activeNav: { backgroundColor: '#3A1A0A' },
  navIcon: { color: '#A88B7C', fontSize: 21 },
  navText: { color: '#A88B7C', fontSize: 10, marginTop: 3 },
  activeNavText: { color: '#FF8C32', fontWeight: 'bold' },
  assetRow: { flexDirection: 'row', gap: 8 },
  assetButton: {
    flex: 1, borderWidth: 1, borderColor: '#66300F',
    borderRadius: 10, paddingVertical: 12, alignItems: 'center',
    backgroundColor: '#1C100B',
  },
  assetSelected: { backgroundColor: '#7A3008', borderColor: '#FF8C32' },
  assetText: { color: '#C7A897', fontWeight: 'bold', fontSize: 13 },
  assetTextSelected: { color: '#FFFFFF' },
  fieldLabel: {
    color: '#B99A88', fontSize: 11, letterSpacing: 1.1,
    marginTop: 22, marginBottom: 9,
  },
  addressInput: {
    borderWidth: 1, borderColor: '#66300F', borderRadius: 12,
    padding: 15, color: '#FFFFFF', backgroundColor: '#1C100B', fontSize: 14,
  },
  scanButton: {
    backgroundColor: '#E85B08', borderRadius: 12,
    padding: 16, alignItems: 'center', marginTop: 14,
  },
  scanDisabled: { opacity: 0.6 },
  scanButtonText: { color: '#FFFFFF', fontWeight: 'bold', letterSpacing: 0.8 },
  errorText: { color: '#FF8B80', marginTop: 14, lineHeight: 20 },
  resultCard: {
    backgroundColor: '#261209', borderColor: '#9A4818',
    borderWidth: 1, borderRadius: 18, padding: 18, marginTop: 22,
  },
  resultBalance: { color: '#FFFFFF', fontSize: 28, fontWeight: 'bold', marginTop: 14 },
  resultDetail: { color: '#E0C2B1', fontSize: 13, lineHeight: 20, marginTop: 8 },
  addressValue: { color: '#FF9A45', fontSize: 12, lineHeight: 18 },
  txText: { color: '#E0C2B1', fontSize: 12, marginTop: 8 },
  resultDisclaimer: { color: '#A88B7C', fontSize: 11, lineHeight: 17, marginTop: 18 },
});


