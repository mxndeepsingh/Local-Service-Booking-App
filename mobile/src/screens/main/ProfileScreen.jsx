import React from 'react';
import { View, Text, ScrollView, Pressable, Alert, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { COLORS, SHADOWS } from '../../utils/theme';

export default function ProfileScreen({ navigation }) {
  const { user, logout } = useAuth();
  const { unreadCount, connected } = useSocket();

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: logout },
    ]);
  };

  const menuItems = [
    {
      icon: 'person-outline',
      label: 'Edit Profile',
      sub: 'Update name & phone number',
      onPress: () => navigation.navigate('EditProfile'),
    },
    {
      icon: 'location-outline',
      label: 'Manage Addresses',
      sub: 'Auto-detect GPS & saved addresses',
      onPress: () => navigation.navigate('ManageAddresses'),
    },
    {
      icon: 'receipt-outline',
      label: 'Booking History',
      sub: 'View all past & active bookings',
      onPress: () => navigation.navigate('BookingsTab'),
    },
    {
      icon: 'notifications-outline',
      label: 'Notifications',
      sub: `${unreadCount} unread updates`,
      onPress: () => navigation.navigate('Notifications'),
    },
    {
      icon: 'help-circle-outline',
      label: 'Help & Support',
      sub: 'FAQs, 30-day warranty & contact',
      onPress: () => navigation.navigate('HelpSupport'),
    },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(user?.name || 'U').slice(0, 1).toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <View style={styles.nameRow}>
            <Text style={styles.name}>{user?.name}</Text>
            <View style={[styles.syncPill, connected ? styles.syncOn : styles.syncOff]}>
              <Text style={[styles.syncText, connected ? { color: COLORS.success } : { color: COLORS.warning }]}>
                {connected ? 'Live' : 'Offline'}
              </Text>
            </View>
          </View>
          <Text style={styles.email}>{user?.email}</Text>
          <Text style={styles.phone}>{user?.phone || 'Add your phone number'}</Text>
        </View>
      </View>

      <View style={styles.menuCard}>
        {menuItems.map((item, idx) => (
          <Pressable
            key={item.label}
            onPress={item.onPress}
            style={[styles.menuRow, idx < menuItems.length - 1 && styles.menuDivider]}
          >
            <View style={styles.menuIcon}>
              <Ionicons name={item.icon} size={19} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuLabel}>{item.label}</Text>
              <Text style={styles.menuSub}>{item.sub}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
          </Pressable>
        ))}
      </View>

      <Pressable onPress={handleLogout} style={styles.logoutBtn}>
        <Ionicons name="log-out-outline" size={20} color={COLORS.danger} />
        <Text style={styles.logoutText}>Sign Out</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 16, gap: 16 },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 23, fontWeight: '800', color: '#FFFFFF' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  syncPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  syncOn: { backgroundColor: COLORS.successLight },
  syncOff: { backgroundColor: COLORS.warningLight },
  syncText: { fontSize: 10, fontWeight: '800' },
  email: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  phone: { fontSize: 12, color: COLORS.primary, fontWeight: '600', marginTop: 3 },
  menuCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    ...SHADOWS.sm,
  },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 15 },
  menuDivider: { borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  menuIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  menuSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 1 },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerLight,
    borderRadius: 14,
    paddingVertical: 15,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  logoutText: { fontSize: 15, fontWeight: '700', color: COLORS.danger },
});
