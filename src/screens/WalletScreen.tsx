
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  createWallet,
  getWallet,
  getWalletBalances,
  getRecoveryPhrase,
  FlameWallet,
  WalletBalances,
} from '../security/wallet';

export default function WalletScreen() {
  const [wallet, setWallet] = useState<FlameWallet | null>(null);
  const [balances, setBalances] = useState<WalletBalances>({
    eth: '0',
    usdt: '0',
  });

  const [loading, setLoading] = useState(false);
  const [loadingBalances, setLoadingBalances] = useState(false);
  const [recoveryPhrase, setRecoveryPhrase] = useState<string | null>(null);

  useEffect(() => {
    loadExistingWallet();
  }, []);

  async function loadExistingWallet() {
    try {
      setLoading(true);
      const savedWallet = await getWallet();

      if (savedWallet) {
        setWallet(savedWallet);
        await refreshBalances(savedWallet.address);
      }
    } catch (error) {
      Alert.alert(
        'Wallet error',
        error instanceof Error ? error.message : 'Could not load wallet.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateWallet() {
    Alert.alert(
      'Create FLAME CHAIN wallet',
      'A new Ethereum wallet will be created on this device. You must safely write down its recovery phrase. Anyone with that phrase can control your wallet.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Create wallet',
          onPress: async () => {
            try {
              setLoading(true);
              const newWallet = await createWallet();
              setWallet(newWallet);
              setRecoveryPhrase(null);
              await refreshBalances(newWallet.address);

              Alert.alert(
                'Wallet created',
                'Your wallet was created. Open Recovery phrase and write the phrase down somewhere private and secure.',
              );
            } catch (error) {
              Alert.alert(
                'Could not create wallet',
                error instanceof Error ? error.message : 'Please try again.',
              );
            } finally {
              setLoading(false);
            }
          },
        },
      ],
    );
  }

  async function refreshBalances(address: string) {
    try {
      setLoadingBalances(true);
      const result = await getWalletBalances(address);
      setBalances(result);
    } catch (error) {
      Alert.alert(
        'Balance unavailable',
        error instanceof Error
          ? error.message
          : 'Could not retrieve balances. Check your internet connection.',
      );
    } finally {
      setLoadingBalances(false);
    }
  }

  function handleRecoveryPhrase() {
    if (recoveryPhrase) {
      setRecoveryPhrase(null);
      return;
    }

    Alert.alert(
      'Protect your recovery phrase',
      'Only reveal it when nobody can see your screen. Never share it, send it online, or take a screenshot.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reveal phrase',
          onPress: async () => {
            try {
              const phrase = await getRecoveryPhrase();

              if (!phrase) {
                Alert.alert(
                  'Phrase unavailable',
                  'No recovery phrase was found on this device.',
                );
                return;
              }

              setRecoveryPhrase(phrase);
            } catch {
              Alert.alert(
                'Error',
                'Could not retrieve your recovery phrase.',
              );
            }
          },
        },
      ],
    );
  }

  function showTransferNotice() {
    Alert.alert(
      'Transfers not enabled',
      'Sending real cryptocurrency is not enabled in this version. Do not deposit funds expecting this feature to work.',
    );
  }

  if (loading && !wallet) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color="#ff6b00" />
        <Text style={styles.loadingText}>Loading wallet...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.heading}>FLAME CHAIN WALLET</Text>
        <Text style={styles.subtitle}>
          Your wallet information is stored on this device.
        </Text>

        {!wallet ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>No wallet found</Text>
            <Text style={styles.description}>
              Create an Ethereum wallet to receive and view ETH and Ethereum
              USDT balances.
            </Text>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleCreateWallet}
              disabled={loading}
            >
              <Text style={styles.buttonText}>
                {loading ? 'Creating...' : 'Create wallet'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Your Ethereum address</Text>
              <Text selectable style={styles.address}>
                {wallet.address}
              </Text>

              <Text style={styles.warning}>
                This wallet currently supports Ethereum ETH and Ethereum
                network USDT. Do not send Bitcoin or XRP to this address.
              </Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Your balances</Text>

              {loadingBalances ? (
                <ActivityIndicator color="#ff6b00" />
              ) : (
                <>
                  <View style={styles.balanceRow}>
                    <Text style={styles.coinName}>Ethereum (ETH)</Text>
                    <Text style={styles.balance}>{balances.eth}</Text>
                  </View>

                  <View style={styles.balanceRow}>
                    <Text style={styles.coinName}>Tether (USDT)</Text>
                    <Text style={styles.balance}>{balances.usdt}</Text>
                  </View>
                </>
              )}

              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => refreshBalances(wallet.address)}
                disabled={loadingBalances}
              >
                <Text style={styles.buttonText}>
                  {loadingBalances ? 'Refreshing...' : 'Refresh balances'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Recovery phrase</Text>
              <Text style={styles.warning}>
                This phrase controls your wallet. Anyone who obtains it may
                take your funds. FLAME CHAIN administrators will never ask
                you to share it.
              </Text>

              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={handleRecoveryPhrase}
              >
                <Text style={styles.buttonText}>
                  {recoveryPhrase ? 'Hide recovery phrase' : 'Show recovery phrase'}
                </Text>
              </TouchableOpacity>

              {recoveryPhrase && (
                <Text selectable style={styles.phrase}>
                  {recoveryPhrase}
                </Text>
              )}
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Transfers</Text>
              <Text style={styles.description}>
                Sending cryptocurrency is not enabled yet.
              </Text>

              <TouchableOpacity
                style={styles.disabledButton}
                onPress={showTransferNotice}
              >
                <Text style={styles.buttonText}>
                  Send crypto — unavailable
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        <Text style={styles.footer}>
          FLAME CHAIN does not display simulated mining earnings or pretend
          that mining is active when no real mining service is connected.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090909',
  },
  content: {
    padding: 18,
    paddingBottom: 40,
  },
  heading: {
    color: '#ff6b00',
    fontSize: 25,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    color: '#bbbbbb',
    textAlign: 'center',
    marginBottom: 22,
  },
  card: {
    backgroundColor: '#191919',
    borderColor: '#713000',
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
  },
  cardTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  description: {
    color: '#cccccc',
    lineHeight: 21,
    marginBottom: 14,
  },
  address: {
    color: '#ff9a45',
    fontSize: 14,
    lineHeight: 22,
  },
  warning: {
    color: '#ffbd80',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 12,
  },
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 13,
    borderBottomColor: '#333333',
    borderBottomWidth: 1,
  },
  coinName: {
    color: '#ffffff',
    fontSize: 15,
  },
  balance: {
    color: '#ff9a45',
    fontWeight: 'bold',
    fontSize: 15,
  },
  primaryButton: {
    backgroundColor: '#e85b00',
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
  },
  secondaryButton: {
    backgroundColor: '#713000',
    borderRadius: 10,
    padding: 13,
    alignItems: 'center',
    marginTop: 15,
  },
  disabledButton: {
    backgroundColor: '#555555',
    borderRadius: 10,
    padding: 13,
    alignItems: 'center',
    marginTop: 10,
  },
  buttonText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  phrase: {
    color: '#ffffff',
    backgroundColor: '#292929',
    padding: 14,
    borderRadius: 8,
    marginTop: 14,
    lineHeight: 25,
  },
  loadingText: {
    color: '#ffffff',
    textAlign: 'center',
    marginTop: 12,
  },
  footer: {
    color: '#888888',
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 8,
  },
});
