
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';

import {
  createWallet,
  getBalances,
  sendCrypto,
} from '../security/wallet';

export default function WalletScreen() {
  const [address, setAddress] = useState('');
  const [phrase, setPhrase] = useState('');
  const [balances, setBalances] = useState<any>(null);
  const [asset, setAsset] = useState<'ETH' | 'USDT'>('ETH');
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);

  const create = async () => {
    try {
      setBusy(true);
      const result = await createWallet();
      setAddress(result.address);
      setPhrase(result.recoveryPhrase);
    } catch (e: any) {
      Alert.alert('Wallet', e.message);
    } finally {
      setBusy(false);
    }
  };

  const refresh = async () => {
    try {
      setBusy(true);
      const data = await getBalances();
      setAddress(data.address);
      setBalances(data);
    } catch (e: any) {
      Alert.alert('Balance error', e.message);
    } finally {
      setBusy(false);
    }
  };

  const transfer = async () => {
    Alert.alert(
      'Confirm transfer',
      `Send ${amount} ${asset} to ${recipient}? This is an irreversible mainnet transaction.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          style: 'destructive',
          onPress: async () => {
            try {
              setBusy(true);
              const hash = await sendCrypto(
                asset,
                recipient,
                amount
              );

              Alert.alert('Confirmed', hash);
              setRecipient('');
              setAmount('');
              await refresh();
            } catch (e: any) {
              Alert.alert('Transfer failed', e.message);
            } finally {
              setBusy(false);
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>FLAME WALLET</Text>

      {!address ? (
        <TouchableOpacity
          style={styles.button}
          onPress={create}
          disabled={busy}
        >
          <Text style={styles.buttonText}>
            CREATE WALLET
          </Text>
        </TouchableOpacity>
      ) : (
        <>
          <Text style={styles.label}>WALLET ADDRESS</Text>
          <Text selectable style={styles.value}>
            {address}
          </Text>

          {!!phrase && (
            <View style={styles.warning}>
              <Text style={styles.warningText}>
                BACK UP YOUR 12-WORD RECOVERY PHRASE.
                Anyone who obtains it can control your funds.
                Keep it offline and never share it.
              </Text>
              <Text selectable style={styles.value}>
                {phrase}
              </Text>
              <TouchableOpacity
                onPress={() => setPhrase('')}
              >
                <Text style={styles.label}>
                  HIDE RECOVERY PHRASE
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <TouchableOpacity
            style={styles.button}
            onPress={refresh}
            disabled={busy}
          >
            <Text style={styles.buttonText}>
              REFRESH BALANCES
            </Text>
          </TouchableOpacity>

          {balances && (
            <View style={styles.card}>
              <Text style={styles.value}>
                ETH: {balances.ETH}
              </Text>
              <Text style={styles.value}>
                USDT: {balances.USDT}
              </Text>
            </View>
          )}

          <Text style={styles.title}>SEND CRYPTO</Text>

          <View style={styles.row}>
            {(['ETH', 'USDT'] as const).map(item => (
              <TouchableOpacity
                key={item}
                style={styles.button}
                onPress={() => setAsset(item)}
              >
                <Text style={styles.buttonText}>
                  {item}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TextInput
            style={styles.input}
            placeholder="Recipient address"
            placeholderTextColor="#aaa"
            value={recipient}
            onChangeText={setRecipient}
            autoCapitalize="none"
          />

          <TextInput
            style={styles.input}
            placeholder="Amount"
            placeholderTextColor="#aaa"
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
          />

          <TouchableOpacity
            style={styles.button}
            onPress={transfer}
            disabled={busy}
          >
            <Text style={styles.buttonText}>
              REVIEW AND SEND
            </Text>
          </TouchableOpacity>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#100805',
    padding: 20,
  },
  title: {
    color: '#FF6A00',
    fontSize: 24,
    fontWeight: 'bold',
    marginVertical: 20,
  },
  label: {
    color: '#FF9A45',
    marginVertical: 12,
  },
  value: {
    color: '#fff',
    fontSize: 13,
    marginVertical: 8,
  },
  button: {
    backgroundColor: '#E85B08',
    padding: 15,
    borderRadius: 10,
    marginVertical: 8,
  },
  buttonText: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  input: {
    backgroundColor: '#261209',
    borderColor: '#66300F',
    borderWidth: 1,
    color: '#fff',
    padding: 14,
    borderRadius: 10,
    marginVertical: 8,
  },
  card: {
    backgroundColor: '#261209',
    padding: 18,
    borderRadius: 12,
    marginVertical: 12,
  },
  warning: {
    backgroundColor: '#3A1A0A',
    padding: 15,
    borderRadius: 12,
    marginVertical: 12,
  },
  warningText: {
    color: '#FF9A45',
    lineHeight: 20,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
});
