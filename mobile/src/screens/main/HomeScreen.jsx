import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Pressable,
  Image,
  RefreshControl,
  Modal,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import api, { getErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import StatusBadge from '../../components/StatusBadge';
import { ServiceListSkeleton } from '../../components/SkeletonLoader';
import { detectCurrentLocation } from '../../utils/location';
import {
  COLORS,
  SHADOWS,
  CATEGORY_ICON_MAP,
  DEFAULT_SERVICE_IMAGE,
} from '../../utils/theme';

const PROMO_BANNERS = [
  {
    id: '1',
    badge: 'SEASONAL CARE',
    title: 'Split AC Jet-Pump Tune-Up',
    subtitle: 'Deep coil wash & cooling check • From $69',
    cta: 'Explore AC Care',
    bg: '#0F172A',
    accent: '#60A5FA',
  },
  {
    id: '2',
    badge: 'TRUSTED HOME PROS',
    title: 'Full 2BHK Deep Sanitization',
    subtitle: 'Eco-safe hospital-grade clean • Pay after job',
    cta: 'Book Cleaning',
    bg: '#1E3A8A',
    accent: '#93C5FD',
  },
];

export default function HomeScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { unreadCount, bookingEventTick } = useSocket();

  const [searchQuery, setSearchQuery] = useState('');
  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [recentBookings, setRecentBookings] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [activeLocation, setActiveLocation] = useState(null);
  const [locationSheetOpen, setLocationSheetOpen] = useState(false);
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadHomeData = useCallback(async () => {
    try {
      const [catRes, svcRes, bookRes, addrRes] = await Promise.all([
        api.get('/categories?activeOnly=true'),
        api.get('/services?activeOnly=true'),
        api.get('/bookings?limit=4'),
        api.get('/addresses'),
      ]);
      setCategories(catRes.data.categories || []);
      setServices(svcRes.data.services || []);
      setRecentBookings(bookRes.data.bookings || []);

      const addrList = addrRes.data.addresses || [];
      setAddresses(addrList);
      const def = addrList.find((a) => a.isDefault) || addrList[0] || null;
      setActiveLocation((prev) => {
        if (prev?.isAutoDetected) return prev;
        if (def) {
          return {
            _id: def._id,
            label: def.label,
            street: def.street,
            city: def.city,
            formatted: `${def.street}, ${def.city}`,
            isAutoDetected: false,
          };
        }
        return null;
      });
    } catch {
      // Retain existing state if offline
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadHomeData();
  }, [loadHomeData, bookingEventTick]);

  const handleAutoDetectOnHome = async () => {
    setDetectingLocation(true);
    try {
      const detected = await detectCurrentLocation();
      setActiveLocation({
        ...detected,
        isAutoDetected: true,
      });

      // Optionally save as default address if user has no saved addresses yet
      if (addresses.length === 0) {
        try {
          const { data } = await api.post('/addresses', {
            label: 'Home',
            fullName: user?.name || 'Customer',
            phone: user?.phone || '9999999999',
            street: detected.street,
            city: detected.city,
            state: detected.state,
            postalCode: detected.postalCode,
            landmark: detected.landmark,
            latitude: detected.latitude,
            longitude: detected.longitude,
            isDefault: true,
          });
          setAddresses([data.address]);
        } catch {
          // Non-blocking if phone missing on profile
        }
      }

      setLocationSheetOpen(false);
    } catch (err) {
      Alert.alert('Location Unavailable', getErrorMessage(err));
    } finally {
      setDetectingLocation(false);
    }
  };

  const popularServices = services.filter((s) => s.isPopular);
  const recommendedServices = services.filter((s) => s.isRecommended);
  const liveBooking = recentBookings.find((b) =>
    ['assigned', 'accepted', 'on_the_way', 'in_progress'].includes(b.status)
  );

  const handleSearchSubmit = () => {
    navigation.navigate('ServicesTab', { initialSearch: searchQuery });
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(insets.top + 10, 18) },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadHomeData();
            }}
            tintColor={COLORS.primary}
          />
        }
      >
        {/* Header with Interactive GPS Location Selector */}
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => setLocationSheetOpen(true)}
            style={styles.locationTrigger}
          >
            <View style={styles.locationPinBox}>
              <Ionicons
                name={activeLocation?.isAutoDetected ? 'navigate' : 'location'}
                size={16}
                color={COLORS.primary}
              />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.locationTopLine}>
                <Text style={styles.locationLabel}>
                  {activeLocation ? activeLocation.label : 'Set Service Location'}
                </Text>
                {activeLocation?.isAutoDetected && (
                  <View style={styles.gpsBadge}>
                    <Text style={styles.gpsBadgeText}>GPS</Text>
                  </View>
                )}
                <Ionicons name="chevron-down" size={14} color={COLORS.textSecondary} />
              </View>
              <Text style={styles.locationText} numberOfLines={1}>
                {activeLocation
                  ? activeLocation.formatted
                  : `Hi ${user?.name?.split(' ')[0] || 'there'}, tap to auto-detect location`}
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate('Notifications')}
            style={styles.notifBtn}
          >
            <Ionicons name="notifications-outline" size={20} color={COLORS.text} />
            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
              </View>
            )}
          </Pressable>
        </View>

        {/* Live Active Booking Banner */}
        {liveBooking && (
          <Pressable
            onPress={() => navigation.navigate('BookingTracking', { bookingId: liveBooking._id })}
            style={styles.liveBanner}
          >
            <View style={styles.liveIconBox}>
              <View style={styles.livePulseDot} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.liveTitle} numberOfLines={1}>
                {liveBooking.serviceId?.name}
              </Text>
              <Text style={styles.liveSub} numberOfLines={1}>
                {liveBooking.serviceBoyId
                  ? `${liveBooking.serviceBoyId.name} • Tap for live tracking`
                  : 'Tap to view live tracking'}
              </Text>
            </View>
            <StatusBadge status={liveBooking.status} />
          </Pressable>
        )}

        {/* Search Bar */}
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={COLORS.textSecondary} />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearchSubmit}
            returnKeyType="search"
            placeholder="Search electrician, AC repair, cleaning..."
            placeholderTextColor={COLORS.muted}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={handleSearchSubmit} style={styles.searchGoBtn}>
              <Ionicons name="arrow-forward" size={15} color="#FFF" />
            </Pressable>
          )}
        </View>

        {/* Promotional Banners */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.bannerList}
        >
          {PROMO_BANNERS.map((banner, idx) => (
            <Animated.View key={banner.id} entering={FadeInDown.delay(idx * 70).duration(280)}>
              <Pressable
                onPress={() => navigation.navigate('ServicesTab')}
                style={[styles.bannerCard, { backgroundColor: banner.bg }]}
              >
                <Text style={[styles.bannerBadge, { color: banner.accent }]}>{banner.badge}</Text>
                <Text style={styles.bannerTitle}>{banner.title}</Text>
                <Text style={styles.bannerSub}>{banner.subtitle}</Text>
                <View style={styles.bannerCtaRow}>
                  <Text style={styles.bannerCta}>{banner.cta}</Text>
                  <Ionicons name="arrow-forward" size={13} color="#FFFFFF" />
                </View>
              </Pressable>
            </Animated.View>
          ))}
        </ScrollView>

        {/* Service Categories */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Services</Text>
          <Pressable onPress={() => navigation.navigate('ServicesTab')}>
            <Text style={styles.seeAll}>Browse all</Text>
          </Pressable>
        </View>

        <View style={styles.categoryGrid}>
          {categories.map((cat, idx) => (
            <Animated.View
              key={cat._id}
              entering={FadeInDown.delay(idx * 30).duration(250)}
              style={styles.catItemWrap}
            >
              <Pressable
                onPress={() =>
                  navigation.navigate('ServicesTab', { categoryId: cat._id, categoryName: cat.name })
                }
                style={styles.catCard}
              >
                <View
                  style={[
                    styles.catIconBox,
                    { backgroundColor: `${cat.color || COLORS.primary}14` },
                  ]}
                >
                  <Ionicons
                    name={CATEGORY_ICON_MAP[cat.icon] || 'construct-outline'}
                    size={20}
                    color={cat.color || COLORS.primary}
                  />
                </View>
                <Text style={styles.catName} numberOfLines={2}>
                  {cat.name}
                </Text>
              </Pressable>
            </Animated.View>
          ))}
        </View>

        {/* Most Booked */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Most Booked</Text>
          <Pressable onPress={() => navigation.navigate('ServicesTab')}>
            <Text style={styles.seeAll}>See all</Text>
          </Pressable>
        </View>

        {loading ? (
          <ServiceListSkeleton />
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 14, paddingBottom: 6 }}
          >
            {popularServices.map((svc) => (
              <Pressable
                key={svc._id}
                onPress={() => navigation.navigate('ServiceDetails', { serviceId: svc._id })}
                style={styles.svcCardHorizontal}
              >
                <View>
                  <Image
                    source={{ uri: svc.image || DEFAULT_SERVICE_IMAGE }}
                    style={styles.svcImage}
                  />
                  <View style={styles.durationOverlay}>
                    <Ionicons name="time-outline" size={11} color="#FFF" />
                    <Text style={styles.durationOverlayText}>{svc.durationMinutes}m</Text>
                  </View>
                </View>
                <View style={styles.svcBody}>
                  <Text style={styles.svcCat}>{svc.categoryId?.name}</Text>
                  <Text style={styles.svcName} numberOfLines={2}>
                    {svc.name}
                  </Text>
                  <View style={styles.svcFooter}>
                    <Text style={styles.svcPrice}>${svc.price}</Text>
                    <View style={styles.ratingPill}>
                      <Ionicons name="star" size={12} color="#F59E0B" />
                      <Text style={styles.ratingText}>{svc.rating}</Text>
                    </View>
                  </View>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        )}

        {/* Recommended */}
        <View style={[styles.sectionHeader, { marginTop: 22 }]}>
          <Text style={styles.sectionTitle}>Recommended For Your Home</Text>
        </View>

        <View style={{ gap: 10 }}>
          {recommendedServices.slice(0, 4).map((svc) => (
            <Pressable
              key={svc._id}
              onPress={() => navigation.navigate('ServiceDetails', { serviceId: svc._id })}
              style={styles.recRow}
            >
              <Image
                source={{ uri: svc.image || DEFAULT_SERVICE_IMAGE }}
                style={styles.recImage}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.svcCat}>{svc.categoryId?.name}</Text>
                <Text style={styles.recName} numberOfLines={1}>
                  {svc.name}
                </Text>
                <Text style={styles.recMeta}>
                  {svc.durationMinutes} mins • ★ {svc.rating}
                </Text>
              </View>
              <View style={styles.recPriceWrap}>
                <Text style={styles.svcPrice}>${svc.price}</Text>
                <View style={styles.bookPill}>
                  <Text style={styles.bookTiny}>Book</Text>
                </View>
              </View>
            </Pressable>
          ))}
        </View>

        {/* Recent Bookings */}
        {recentBookings.length > 0 && (
          <>
            <View style={[styles.sectionHeader, { marginTop: 24 }]}>
              <Text style={styles.sectionTitle}>Recent Bookings</Text>
              <Pressable onPress={() => navigation.navigate('BookingsTab')}>
                <Text style={styles.seeAll}>History</Text>
              </Pressable>
            </View>
            <View style={{ gap: 10 }}>
              {recentBookings.slice(0, 2).map((b) => (
                <Pressable
                  key={b._id}
                  onPress={() => navigation.navigate('BookingTracking', { bookingId: b._id })}
                  style={styles.bookingRow}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.bookingCode}>{b.bookingCode}</Text>
                    <Text style={styles.bookingService} numberOfLines={1}>
                      {b.serviceId?.name}
                    </Text>
                    <Text style={styles.bookingMeta}>
                      {b.scheduledDate} • {b.scheduledTime}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 6 }}>
                    <StatusBadge status={b.status} />
                    <Text style={styles.trackHint}>Track →</Text>
                  </View>
                </Pressable>
              ))}
            </View>
          </>
        )}
      </ScrollView>

      {/* Location Picker & Auto-Detect Modal Sheet */}
      <Modal
        visible={locationSheetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setLocationSheetOpen(false)}
      >
        <Pressable style={styles.sheetOverlay} onPress={() => setLocationSheetOpen(false)}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[styles.sheetCard, { paddingBottom: Math.max(insets.bottom + 16, 24) }]}
          >
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Select Service Location</Text>
            <Text style={styles.sheetSub}>
              Use GPS to auto-detect your address or choose a saved location
            </Text>

            <Pressable
              onPress={handleAutoDetectOnHome}
              disabled={detectingLocation}
              style={styles.detectBtn}
            >
              {detectingLocation ? (
                <ActivityIndicator color={COLORS.primary} size="small" />
              ) : (
                <Ionicons name="locate" size={20} color={COLORS.primary} />
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.detectTitle}>
                  {detectingLocation ? 'Detecting your GPS location...' : 'Auto-Detect Current Location'}
                </Text>
                <Text style={styles.detectSub}>Uses device GPS &amp; reverse geocoding</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={COLORS.primary} />
            </Pressable>

            {addresses.length > 0 && (
              <View style={{ marginTop: 14, gap: 8 }}>
                <Text style={styles.savedHeading}>SAVED ADDRESSES</Text>
                {addresses.map((addr) => {
                  const selected = !activeLocation?.isAutoDetected && activeLocation?._id === addr._id;
                  return (
                    <Pressable
                      key={addr._id}
                      onPress={() => {
                        setActiveLocation({
                          _id: addr._id,
                          label: addr.label,
                          street: addr.street,
                          city: addr.city,
                          formatted: `${addr.street}, ${addr.city}`,
                          isAutoDetected: false,
                        });
                        setLocationSheetOpen(false);
                      }}
                      style={[styles.savedRow, selected && styles.savedRowActive]}
                    >
                      <Ionicons
                        name={addr.label === 'Work' ? 'briefcase-outline' : 'home-outline'}
                        size={18}
                        color={selected ? COLORS.primary : COLORS.textSecondary}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.savedLabel}>{addr.label}</Text>
                        <Text style={styles.savedAddr} numberOfLines={1}>
                          {addr.street}, {addr.city}
                        </Text>
                      </View>
                      {selected && (
                        <Ionicons name="checkmark-circle" size={18} color={COLORS.primary} />
                      )}
                    </Pressable>
                  );
                })}
              </View>
            )}

            <Pressable
              onPress={() => {
                setLocationSheetOpen(false);
                navigation.navigate('ManageAddresses');
              }}
              style={styles.manageLink}
            >
              <Ionicons name="add-circle-outline" size={17} color={COLORS.primary} />
              <Text style={styles.manageLinkText}>Manage Saved Addresses</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingHorizontal: 18, paddingBottom: 32 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 },
  locationTrigger: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  locationPinBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationTopLine: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  locationLabel: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  gpsBadge: {
    backgroundColor: COLORS.successLight,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
  gpsBadgeText: { fontSize: 9, fontWeight: '800', color: COLORS.success },
  locationText: { fontSize: 12, color: COLORS.textSecondary, marginTop: 1 },
  notifBtn: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.sm,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { color: '#FFF', fontSize: 10, fontWeight: '800' },
  liveBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    marginBottom: 14,
    ...SHADOWS.sm,
  },
  liveIconBox: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: COLORS.successLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  livePulseDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: COLORS.success },
  liveTitle: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  liveSub: { fontSize: 11, color: COLORS.textSecondary, marginTop: 1 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    minHeight: 48,
    gap: 10,
    marginBottom: 16,
    ...SHADOWS.sm,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.text },
  searchGoBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerList: { gap: 12, marginBottom: 22 },
  bannerCard: {
    width: 278,
    borderRadius: 18,
    padding: 18,
    ...SHADOWS.md,
  },
  bannerBadge: { fontSize: 10, fontWeight: '700', letterSpacing: 0.8, marginBottom: 6 },
  bannerTitle: { fontSize: 17, fontWeight: '700', color: '#FFFFFF' },
  bannerSub: { fontSize: 12, color: '#CBD5E1', marginTop: 4 },
  bannerCtaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  bannerCta: { fontSize: 11, fontWeight: '700', color: '#FFFFFF' },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, letterSpacing: -0.2 },
  seeAll: { fontSize: 13, fontWeight: '600', color: COLORS.primary },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
    marginBottom: 20,
  },
  catItemWrap: { width: '25%', padding: 4 },
  catCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 5,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    minHeight: 88,
  },
  catIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  catName: { fontSize: 11, fontWeight: '600', color: COLORS.text, textAlign: 'center' },
  svcCardHorizontal: {
    width: 222,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    ...SHADOWS.sm,
  },
  svcImage: { width: '100%', height: 124, backgroundColor: '#E2E8F0' },
  durationOverlay: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(15,23,42,0.78)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  durationOverlayText: { color: '#FFF', fontSize: 10, fontWeight: '700' },
  svcBody: { padding: 12 },
  svcCat: { fontSize: 10, fontWeight: '700', color: COLORS.primary, textTransform: 'uppercase' },
  svcName: { fontSize: 14, fontWeight: '700', color: COLORS.text, marginTop: 3, minHeight: 36 },
  svcFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  svcPrice: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  ratingPill: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  ratingText: { fontSize: 12, fontWeight: '600', color: COLORS.text },
  recRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.card,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  recImage: { width: 64, height: 64, borderRadius: 12, backgroundColor: '#E2E8F0' },
  recName: { fontSize: 14, fontWeight: '700', color: COLORS.text, marginTop: 2 },
  recMeta: { fontSize: 12, color: COLORS.textSecondary, marginTop: 3 },
  recPriceWrap: { alignItems: 'flex-end', gap: 5 },
  bookPill: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 8,
  },
  bookTiny: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
  bookingRow: {
    backgroundColor: COLORS.card,
    borderRadius: 15,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bookingCode: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
  bookingService: { fontSize: 14, fontWeight: '700', color: COLORS.text, marginTop: 2 },
  bookingMeta: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  trackHint: { fontSize: 11, fontWeight: '600', color: COLORS.primary },
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  sheetSub: { fontSize: 13, color: COLORS.textSecondary, marginTop: 3, marginBottom: 16 },
  detectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 14,
    padding: 14,
  },
  detectTitle: { fontSize: 14, fontWeight: '700', color: COLORS.primaryDark },
  detectSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 1 },
  savedHeading: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.muted,
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  savedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  savedRowActive: { borderColor: COLORS.primary, backgroundColor: '#F8FAFF' },
  savedLabel: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  savedAddr: { fontSize: 12, color: COLORS.textSecondary, marginTop: 1 },
  manageLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 16,
    paddingVertical: 10,
  },
  manageLinkText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
});
