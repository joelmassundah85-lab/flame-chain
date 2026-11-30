import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  Clipboard,
} from 'react-native';

import {
  createWallet,
  importWallet,
  getSavedWallet,
  getWalletBalances,
  WalletBalances,
} from '../security/wallet';

export default function WalletScreen() {
  const [address, setAddress] = useState('');
  const [phrase, setPhrase] = useState('');
  const [recoveryPhrase, setRecoveryPhrase] = useState('');
  const [showPhrase, setShowPhrase] = useState(false);
  const [balances, setBalances] = useState<WalletBalances>({
    eth: '0',
    usdt: '0',
  });
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadExistingWallet();
  }, []);

  async function loadExistingWallet() {
    try {
      const saved = await getSavedWallet();

      if (saved) {
        setAddress(saved.address);
        await refreshBalances(saved.address);
      }
    } catch (error) {
      Alert.alert('Wallet error', 'Could not load the saved wallet.');
    }
  }

  async function handleCreateWallet() {
    try {
      setLoading(true);

      const wallet = await createWallet();

      setAddress(wallet.address);
      setRecoveryPhrase(wallet.recoveryPhrase);
      setShowPhrase(true);

      setBalances({
        eth: '0',
        usdt: '0',
      });

      Alert.alert(
        'Wallet created',
        'Write down your recovery phrase and keep it somewhere private and safe.',
      );
    } catch (error) {
      Alert.alert('Error', 'Wallet creation failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleImportWallet() {
    if (!phrase.trim()) {
      Alert.alert('Missing phrase', 'Enter your recovery phrase.');
      return;
    }

    try {
      setLoading(true);

      const wallet = await importWallet(phrase);

      setAddress(wallet.address);
      setPhrase('');
      setRecoveryPhrase('');
      setShowPhrase(false);

      await refreshBalances(wallet.address);

      Alert.alert('Wallet restored', 'Your wallet has been restored.');
    } catch (error) {
      Alert.alert(
        'Import failed',
        error instanceof Error ? error.message : 'Could not restore wallet.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function refreshBalances(walletAddress: string) {
    try {
      setRefreshing(true);

      const result = await getWalletBalances(walletAddress);

      setBalances(result);
    } catch (error) {
      Alert.alert(
        'Balance unavailable',
        'Could not retrieve balances. Check your internet connection and try again.',
      );
    } finally {
      setRefreshing(false);
    }
  }

  function copyAddress() {
    if (!address) return;

    // Clipboard support is added through expo-clipboard below.
    Alert.alert(
      'Wallet address',
      address,
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.heading}>FLAME CHAIN WALLET</Text>

      {!address ? (
        <View>
          <Text style={styles.description}>
            Create a new Ethereum wallet or restore an existing wallet.
          </Text>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={handleCreateWallet}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              Create New Wallet
            </Text>
          </TouchableOpacity>

          <Text style={styles.sectionTitle}>Restore wallet</Text>

          <TextInput
            style={styles.input}
            placeholder="Enter your 12-word recovery phrase"
            placeholderTextColor="#999"
            value={phrase}
            onChangeText={setPhrase}
            multiline
            autoCapitalize="none"
          />

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={handleImportWallet}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              Restore Wallet
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View>
          <Text style={styles.sectionTitle}>Your wallet address</Text>

          <View style={styles.addressBox}>
            <Text style={styles.addressText}>
              {address}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={copyAddress}
          >
            <Text style={styles.buttonText}>Show Address</Text>
          </TouchableOpacity>

          <Text style={styles.sectionTitle}>Your assets</Text>

          <View style={styles.assetCard}>
            <Text style={styles.assetName}>Ethereum (ETH)</Text>
            <Text style={styles.balance}>
              {balances.eth} ETH
            </Text>
          </View>

          <View style={styles.assetCard}>
            <Text style={styles.assetName}>Tether (USDT)</Text>
            <Text style={styles.balance}>
              {balances.usdt} USDT
            </Text>
            <Text style={styles.note}>
              Ethereum network only
            </Text>
          </View>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => refreshBalances(address)}
            disabled={refreshing}
          >
            {refreshing ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Refresh Balances</Text>
            )}
          </TouchableOpacity>

          {showPhrase && recoveryPhrase ? (
            <View style={styles.warningBox}>
              <Text style={styles.warningTitle}>
                Your recovery phrase
              </Text>

              <Text style={styles.warningText}>
                Write these words down privately. Do not screenshot,
                share, or upload them.
              </Text>

              <Text style={styles.phrase}>
                {recoveryPhrase}
              </Text>

              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => setShowPhrase(false)}
              >
                <Text style={styles.buttonText}>
                  Hide Recovery Phrase
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}

          <View style={styles.notice}>
            <Text style={styles.noticeText}>
              Sending crypto is not enabled in this version.
              Do not deposit funds until wallet recovery, network
              handling and transaction security have been tested.
            </Text>
          </View>
        </View>
      )}

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#ff6a00"
          style={{ margin: 20 }}
        />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090909',
    padding: 18,
  },
  heading: {
    color: '#ff6a00',
    fontSize: 23,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  description: {
    color: '#ddd',
    marginBottom: 18,
    lineHeight: 22,
  },
  sectionTitle: {
    color: '#ff8c00',
    fontSize: 17,
    fontWeight: 'bold',
    marginTop: 22,
    marginBottom: 10,
  },
  primaryButton: {
    backgroundColor: '#e65300',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 12,
  },
  secondaryButton: {
    backgroundColor: '#292929',
    borderWidth: 1,
    borderColor: '#ff6a00',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 12,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  input: {
    backgroundColor: '#202020',
    color: '#fff',
    padding: 14,
    borderRadius: 9,
    minHeight: 90,
    textAlignVertical: 'top',
  },
  addressBox: {
    backgroundColor: '#202020',
    padding: 13,
    borderRadius: 9,
  },
  addressText: {
    color: '#fff',
    fontSize: 13,
  },
  assetCard: {
    backgroundColor: '#202020',
    padding: 17,
    borderRadius: 10,
    marginBottom: 12,
  },
  assetName: {
    color: '#bbb',
    fontSize: 15,
  },
  balance: {
    color: '#fff',
    fontSize: 21,
    fontWeight: 'bold',
    marginTop: 8,
  },
  note: {
    color: '#999',
    fontSize: 12,
    marginTop: 5,
  },
  warningBox: {
    backgroundColor: '#2b1a0d',
    borderColor: '#ff6a00',
    borderWidth: 1,
    padding: 15,
    borderRadius: 10,
    marginTop: 22,
  },
  warningTitle: {
    color: '#ff9a32',
    fontWeight: 'bold',
    fontSize: 17,
  },
  warningText: {
    color: '#fff',
    marginTop: 8,
    lineHeight: 21,
  },
  phrase: {
    color: '#fff',
    fontSize: 17,
    fontWeight: 'bold',
    lineHeight: 30,
    marginTop: 12,
  },
  notice: {
    backgroundColor: '#292929',
    padding: 14,
    borderRadius: 9,
    marginTop: 22,
    marginBottom: 35,
  },
  noticeText: {
    color: '#ffcf9d',
    lineHeight: 21,
  },
});
