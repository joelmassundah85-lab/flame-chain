import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Linking,
  Alert,
} from 'react-native';

import WalletScreen from './src/screens/WalletScreen';
import {
  Coin,
  ScanResult,
  scanPublicAddress,
} from './src/services/scanner';

type Tab = 'Home' | 'Wallet' | 'Hunter' | 'Mining';

const COINS: Coin[] = ['BTC', 'ETH', 'USDT', 'XRP'];

export default function App() {
  const [tab, setTab] = useState<Tab>('Home');
  const [coin, setCoin] = useState<Coin>('BTC');
  const [address, setAddress] = useState('');
  const [result, setResult] = useState<ScanResult | null>(null);
  const [scanning, setScanning] = useState(false);

  async function handleScan() {
    if (!address.trim()) {
      Alert.alert('Address required', 'Enter a public wallet address.');
      return;
    }

    try {
      setScanning(true);
      setResult(null);

      const scan = await scanPublicAddress(coin, address);

      setResult(scan);
    } catch (error) {
      Alert.alert(
        'Scan failed',
        error instanceof Error ? error.message : 'Unable to scan this address.',
      );
    } finally {
      setScanning(false);
    }
  }

  function openExplorer() {
    if (result) {
      Linking.openURL(result.explorer);
    }
  }

  function renderHome() {
    return (
      <ScrollView style={styles.page}>
        <Text style={styles.logo}>FLAME CHAIN</Text>
        <Text style={styles.subtitle}>Your multi-coin wallet platform</Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Supported assets</Text>
          <Text style={styles.coinText}>BTC  •  ETH  •  USDT  •  XRP</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Wallet</Text>
          <Text style={styles.bodyText}>
            Create or restore your Ethereum wallet in the Wallet section.
          </Text>
          <TouchableOpacity
            style={styles.button}
            onPress={() => setTab('Wallet')}
          >
            <Text style={styles.buttonText}>Open Wallet</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Wallet Hunter</Text>
          <Text style={styles.bodyText}>
            Check public blockchain balances for supported address formats.
          </Text>
          <TouchableOpacity
            style={styles.button}
            onPress={() => setTab('Hunter')}
          >
            <Text style={styles.buttonText}>Open Scanner</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Mining</Text>
          <Text style={styles.warningText}>
            Mining is not connected. FLAME CHAIN does not create or display
            pretend mining rewards.
          </Text>
        </View>
      </ScrollView>
    );
  }

  function renderHunter() {
    return (
      <ScrollView style={styles.page}>
        <Text style={styles.heading}>WALLET HUNTER</Text>
        <Text style={styles.bodyText}>
          Read public blockchain data for an address you want to check.
        </Text>

        <Text style={styles.label}>Select coin</Text>

        <View style={styles.coinRow}>
          {COINS.map((item) => (
            <TouchableOpacity
              key={item}
              style={[
                styles.coinButton,
                coin === item && styles.selectedCoin,
              ]}
              onPress={() => {
                setCoin(item);
                setResult(null);
              }}
            >
              <Text style={styles.coinButtonText}>{item}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Public wallet address</Text>

        <TextInput
          style={styles.input}
          placeholder="Paste public address here"
          placeholderTextColor="#888"
          value={address}
          onChangeText={setAddress}
          autoCapitalize="none"
          autoCorrect={false}
        />

        <TouchableOpacity
          style={styles.button}
          onPress={handleScan}
          disabled={scanning}
        >
          {scanning ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Scan Public Address</Text>
          )}
        </TouchableOpacity>

        {result ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Scan result</Text>
            <Text style={styles.label}>Asset</Text>
            <Text style={styles.bodyText}>{result.coin}</Text>

            <Text style={styles.label}>Network</Text>
            <Text style={styles.bodyText}>{result.network}</Text>

            <Text style={styles.label}>Balance</Text>
            <Text style={styles.balanceText}>{result.balance}</Text>

            <Text style={styles.label}>Address</Text>
            <Text style={styles.addressText}>{result.address}</Text>

            <TouchableOpacity
              style={styles.button}
              onPress={openExplorer}
            >
              <Text style={styles.buttonText}>View on Blockchain Explorer</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <Text style={styles.warningText}>
          A public balance does not reveal the wallet owner or its recovery
          phrase. Never enter another person's recovery phrase or private key.
        </Text>
      </ScrollView>
    );
  }

  function renderMining() {
    return (
      <View style={styles.page}>
        <Text style={styles.heading}>FLAME MINING</Text>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Mining status</Text>
          <Text style={styles.warningText}>NOT CONNECTED</Text>
          <Text style={styles.bodyText}>
            No mining pool, mining hardware or verified mining provider is
            connected. No rewards are being generated by this app.
          </Text>
        </View>
      </View>
    );
  }

  function renderContent() {
    if (tab === 'Home') return renderHome();
    if (tab === 'Wallet') return <WalletScreen />;
    if (tab === 'Hunter') return renderHunter();
    return renderMining();
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>{renderContent()}</View>

      <View style={styles.navigation}>
        {(['Home', 'Wallet', 'Hunter', 'Mining'] as Tab[]).map((item) => (
          <TouchableOpacity
            key={item}
            style={styles.navItem}
            onPress={() => setTab(item)}
          >
            <Text
              style={[
                styles.navText,
                tab === item && styles.activeNavText,
              ]}
            >
              {item}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090909',
  },
  content: {
    flex: 1,
  },
  page: {
    flex: 1,
    padding: 18,
    backgroundColor: '#090909',
  },
  logo: {
    color: '#ff6a00',
    fontSize: 30,
    fontWeight: 'bold',
    marginTop: 18,
  },
  subtitle: {
    color: '#aaa',
    marginBottom: 20,
  },
  heading: {
    color: '#ff6a00',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 15,
    marginTop: 10,
  },
  card: {
    backgroundColor: '#1d1d1d',
    padding: 17,
    borderRadius: 12,
    marginBottom: 15,
  },
  cardTitle: {
    color: '#ff8c00',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  coinText: {
    color: '#fff',
    fontSize: 18,
  },
  bodyText: {
    color: '#ddd',
    lineHeight: 22,
    marginBottom: 10,
  },
  warningText: {
    color: '#ffbd80',
    lineHeight: 22,
    marginTop: 12,
    marginBottom: 12,
  },
  button: {
    backgroundColor: '#e65300',
    padding: 14,
    borderRadius: 9,
    alignItems: 'center',
    marginTop: 12,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  label: {
    color: '#ff9a32',
    fontWeight: 'bold',
    marginTop: 17,
    marginBottom: 7,
  },
  input: {
    backgroundColor: '#202020',
    color: '#fff',
    padding: 14,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#444',
  },
  coinRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  coinButton: {
    padding: 12,
    backgroundColor: '#292929',
    borderRadius: 8,
  },
  selectedCoin: {
    backgroundColor: '#a63e00',
    borderWidth: 1,
    borderColor: '#ff8c00',
  },
  coinButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  balanceText: {
    color: '#fff',
    fontSize: 23,
    fontWeight: 'bold',
  },
  addressText: {
    color: '#ccc',
    fontSize: 12,
  },
  navigation: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#171717',
    borderTopWidth: 1,
    borderTopColor: '#333',
    paddingVertical: 15,
  },
  navItem: {
    paddingHorizontal: 5,
  },
  navText: {
    color: '#aaa',
    fontWeight: 'bold',
  },
  activeNavText: {
    color: '#ff6a00',
  },
});