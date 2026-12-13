import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  Image,
  ScrollView,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../../api/client';
import { useSocket } from '../../context/SocketContext';
import StatusBadge from '../../components/StatusBadge';
import { ServiceListSkeleton } from '../../components/SkeletonLoader';
import { COLORS, SHADOWS, DEFAULT_SERVICE_IMAGE } from '../../utils/theme';

const BOOKING_TABS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'active', label: 'Active' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

export default function BookingsScreen({ navigation }) {
  const [filter, setFilter] = useState('all');
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { bookingEventTick } = useSocket();

  const fetchBookings = useCallback(async () => {
    try {
      const { data } = await api.get(`/bookings?status=${filter}&limit=40`);
      setBookings(data.bookings || []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter]);

  useEffect(() => {
    setLoading(true);
    fetchBookings();
  }, [fetchBookings, bookingEventTick]);

  return (
    <View style={styles.container}>
      <View style={styles.tabsBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}
        >
          {BOOKING_TABS.map((t) => {
            const active = filter === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => setFilter(t.key)}
                style={[styles.tabChip, active && styles.tabChipActive]}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>{t.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <View style={{ padding: 16 }}>
          <ServiceListSkeleton />
        </View>
      ) : (
        <FlatList
          data={bookings}
          keyExtractor={(item) => item._id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchBookings();
              }}
            />
          }
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="calendar-outline" size={38} color="#CBD5E1" />
              <Text style={styles.emptyTitle}>No bookings found</Text>
              <Text style={styles.emptySub}>Your bookings in this category will appear here.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => navigation.navigate('BookingTracking', { bookingId: item._id })}
              style={styles.card}
            >
              <View style={styles.cardTop}>
                <Text style={styles.code}>{item.bookingCode}</Text>
                <StatusBadge status={item.status} />
              </View>

              <View style={styles.midRow}>
                <Image
                  source={{ uri: item.serviceId?.image || DEFAULT_SERVICE_IMAGE }}
                  style={styles.thumb}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.svcName} numberOfLines={2}>
                    {item.serviceId?.name}
                  </Text>
                  <Text style={styles.meta}>
                    {item.scheduledDate} • {item.scheduledTime}
                  </Text>
                </View>
                <Text style={styles.price}>${item.price}</Text>
              </View>

              <View style={styles.cardBottom}>
                <Text style={styles.techText}>
                  {item.serviceBoyId
                    ? `Technician: ${item.serviceBoyId.name}`
                    : 'Awaiting technician assignment'}
                </Text>
                <Text style={styles.trackLink}>Track live →</Text>
              </View>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  tabsBar: {
    backgroundColor: COLORS.card,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tabChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#F1F5F9',
  },
  tabChipActive: { backgroundColor: COLORS.primary },
  tabText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  tabTextActive: { color: '#FFFFFF' },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  code: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  midRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 },
  thumb: { width: 52, height: 52, borderRadius: 12, backgroundColor: '#E2E8F0' },
  svcName: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  meta: { fontSize: 12, color: COLORS.textSecondary, marginTop: 3 },
  price: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  techText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  trackLink: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  emptyBox: { alignItems: 'center', paddingVertical: 64, gap: 6 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  emptySub: { fontSize: 13, color: COLORS.textSecondary },
});
