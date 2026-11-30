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
  const [showPhrase, setShowPhrase] = useState(false);
  const [loadingBalances, setLoadingBalances] = useState(false);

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
      'A new Ethereum wallet and recovery phrase will be created on this device. Keep the phrase private and write it down safely.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Create wallet',
          onPress: async () => {
            try {
              setLoading(true);
              const newWallet = await createWallet();
              setWallet(newWallet);
              setShowPhrase(true);
              await refreshBalances(newWallet.address);
            } catch (error) {
              Alert.alert(
                'Could not create wallet',
                error instanceof Error
                  ? error.message
                  : 'Please try again.',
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
          Your wallet information stays on this device.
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
                Only send assets supported by this wallet and network to this
                address. Sending Bitcoin or XRP here will not work.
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
                <Text style={styles.buttonText}>Refresh balances</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Recovery phrase</Text>
              <Text style={styles.warning}>
                Anyone who obtains this phrase may be able to control your
                wallet. Never share it with anyone, including FLAME CHAIN
                administrators. Do not take screenshots or store it online.
              </Text>

              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => setShowPhrase(!showPhrase)}
              >
                <Text style={styles.buttonText}>
                  {showPhrase ? 'Hide recovery phrase' : 'Show recovery phrase'}
                </Text>
              </TouchableOpacity>

              {showPhrase && (
                <Text selectable style={styles.phrase}>
                  {wallet.mnemonic}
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
                <Text style={styles.buttonText}>Send crypto — unavailable</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        <Text style={styles.footer}>
          FLAME CHAIN does not mine cryptocurrency in the background or
          generate guaranteed earnings.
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
