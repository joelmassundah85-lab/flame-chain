import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  SafeAreaView,
} from 'react-native';

type Tab = 'Home' | 'Wallet' | 'Mining';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('Home');

  const renderHome = () => (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.greeting}>Welcome to</Text>
      <Text style={styles.logo}>FLAME CHAIN</Text>
      <Text style={styles.subtitle}>
        Your multi-coin wallet platform
      </Text>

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
          Not connected to a real mining pool or verified mining service.
          No mining earnings are being generated or displayed.
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Your dashboard</Text>

      <InfoCard
        icon="🔐"
        title="Wallet security"
        description="Wallet connection and secure key storage are not yet enabled."
      />

      <InfoCard
        icon="🌍"
        title="Multi-coin support"
        description="Coin and network balances will appear after real blockchain connections are added."
      />

      <InfoCard
        icon="⛏️"
        title="Real mining only"
        description="Only rewards confirmed by a connected mining service may be shown as earnings."
      />
    </ScrollView>
  );

  const renderWallet = () => (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.screenTitle}>My Wallet</Text>
      <Text style={styles.subtitle}>
        Manage your digital assets
      </Text>

      <View style={styles.balanceCard}>
        <Text style={styles.cardLabel}>WALLET STATUS</Text>
        <Text style={styles.balance}>Not connected</Text>
        <Text style={styles.coin}>
          No wallet address or balance is being assumed.
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Wallet features</Text>

      <InfoCard
        icon="💰"
        title="Multi-coin wallet"
        description="Bitcoin, Ethereum, USDT, XRP and other supported assets will be listed when their wallet connections are implemented."
      />

      <InfoCard
        icon="📥"
        title="Receive crypto"
        description="Receiving addresses will only be displayed after a real wallet has been created or securely connected."
      />

      <InfoCard
        icon="💸"
        title="Send crypto"
        description="Transfers are disabled until transaction signing, network selection and security checks are implemented."
      />

      <Text style={styles.noticeText}>
        Never enter or share your recovery phrase with anyone.
        FLAME CHAIN will not ask you to send your private keys to an administrator.
      </Text>
    </ScrollView>
  );

  const renderMining = () => (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.screenTitle}>FLAME Mining</Text>
      <Text style={styles.subtitle}>
        Verified mining information only
      </Text>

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
          Mining will remain unavailable until a genuine mining pool
          or verified mining provider is integrated. Any displayed
          rewards must come from that provider and be independently verifiable.
        </Text>
      </View>
    </ScrollView>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar
        barStyle="light-content"
        backgroundColor="#100805"
      />

      <View style={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={styles.headerLogo}>🔥 FLAME CHAIN</Text>
            <Text style={styles.headerSubtitle}>
              Secure digital assets
            </Text>
          </View>

          <View style={styles.statusBadge}>
            <Text style={styles.statusBadgeText}>PROTOTYPE</Text>
          </View>
        </View>

        <View style={styles.body}>
          {activeTab === 'Home' && renderHome()}
          {activeTab === 'Wallet' && renderWallet()}
          {activeTab === 'Mining' && renderMining()}
        </View>

        <View style={styles.bottomNav}>
          {(['Home', 'Wallet', 'Mining'] as Tab[]).map(tab => (
            <TouchableOpacity
              key={tab}
              style={[
                styles.navItem,
                activeTab === tab && styles.activeNav,
              ]}
              onPress={() => setActiveTab(tab)}
            >
              <Text style={styles.navIcon}>
                {tab === 'Home'
                  ? '⌂'
                  : tab === 'Wallet'
                  ? '▣'
                  : '🔥'}
              </Text>

              <Text
                style={[
                  styles.navText,
                  activeTab === tab && styles.activeNavText,
                ]}
              >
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
  icon,
  title,
  description,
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
  safeArea: {
    flex: 1,
    backgroundColor: '#100805',
  },
  container: {
    flex: 1,
    backgroundColor: '#100805',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#392017',
  },
  headerLogo: {
    color: '#FF6A00',
    fontSize: 20,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    color: '#A88B7C',
    fontSize: 12,
    marginTop: 4,
  },
  statusBadge: {
    backgroundColor: '#301507',
    borderColor: '#FF6A00',
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  statusBadgeText: {
    color: '#FF8C32',
    fontSize: 10,
    fontWeight: 'bold',
  },
  body: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 30,
  },
  greeting: {
    color: '#E0B7A1',
    fontSize: 16,
  },
  logo: {
    color: '#FF6A00',
    fontSize: 30,
    fontWeight: 'bold',
    marginTop: 5,
  },
  subtitle: {
    color: '#A88B7C',
    fontSize: 14,
    marginTop: 6,
    marginBottom: 22,
  },
  screenTitle: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: 'bold',
  },
  balanceCard: {
    backgroundColor: '#261209',
    borderColor: '#66300F',
    borderWidth: 1,
    borderRadius: 22,
    padding: 22,
    marginTop: 22,
  },
  cardLabel: {
    color: '#B99A88',
    fontSize: 12,
    letterSpacing: 1.5,
  },
  balance: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: 'bold',
    marginTop: 10,
  },
  coin: {
    color: '#FF7A1A',
    fontSize: 13,
    marginTop: 8,
    lineHeight: 20,
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: 'bold',
    marginTop: 28,
    marginBottom: 14,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1C100B',
    borderColor: '#392017',
    borderWidth: 1,
    borderRadius: 15,
    padding: 16,
    marginBottom: 12,
  },
  infoIcon: {
    fontSize: 25,
    marginRight: 14,
  },
  infoText: {
    flex: 1,
  },
  infoTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  infoDescription: {
    color: '#A88B7C',
    fontSize: 12,
    marginTop: 5,
    lineHeight: 18,
  },
  noticeCard: {
    backgroundColor: '#301507',
    borderColor: '#9A4818',
    borderWidth: 1,
    borderRadius: 15,
    padding: 17,
    marginTop: 18,
  },
  noticeTitle: {
    color: '#FF9A45',
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  noticeText: {
    color: '#E0C2B1',
    fontSize: 13,
    lineHeight: 21,
    marginTop: 10,
  },
  miningCard: {
    backgroundColor: '#261209',
    borderColor: '#66300F',
    borderWidth: 1,
    borderRadius: 22,
    padding: 25,
    alignItems: 'center',
    marginTop: 10,
  },
  fireIcon: {
    fontSize: 65,
    marginBottom: 15,
  },
  miningStatus: {
    color: '#FF8C32',
    fontSize: 14,
    fontWeight: 'bold',
    letterSpacing: 2,
  },
  miningMessage: {
    color: '#FFFFFF',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 15,
  },
  divider: {
    height: 1,
    alignSelf: 'stretch',
    backgroundColor: '#59301E',
    marginVertical: 20,
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#160B06',
    borderTopWidth: 1,
    borderTopColor: '#392017',
    paddingTop: 10,
    paddingBottom: 12,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    marginHorizontal: 5,
    borderRadius: 12,
  },
  activeNav: {
    backgroundColor: '#3A1A0A',
  },
  navIcon: {
    color: '#A88B7C',
    fontSize: 25,
  },
  navText: {
    color: '#A88B7C',
    fontSize: 12,
    marginTop: 4,
  },
  activeNavText: {
    color: '#FF8C32',
    fontWeight: 'bold',
  },
});
