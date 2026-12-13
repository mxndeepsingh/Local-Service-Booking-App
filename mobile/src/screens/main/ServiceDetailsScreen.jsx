import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, Image, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import api from '../../api/client';
import AnimatedButton from '../../components/AnimatedButton';
import { COLORS, SHADOWS, DEFAULT_SERVICE_IMAGE } from '../../utils/theme';

export default function ServiceDetailsScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const { serviceId } = route.params;
  const [service, setService] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get(`/services/${serviceId}`),
      api.get(`/reviews?serviceId=${serviceId}&limit=5`),
    ])
      .then(([svcRes, revRes]) => {
        setService(svcRes.data.service);
        setReviews(revRes.data.reviews || []);
      })
      .finally(() => setLoading(false));
  }, [serviceId]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!service) {
    return (
      <View style={styles.center}>
        <Text style={{ color: COLORS.textSecondary }}>Service not found.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: 110 + insets.bottom }}>
        <View style={styles.heroWrap}>
          <Image
            source={{ uri: service.image || DEFAULT_SERVICE_IMAGE }}
            style={styles.heroImage}
          />
          <Pressable
            onPress={() => navigation.goBack()}
            style={[styles.backCircle, { top: Math.max(insets.top + 8, 16) }]}
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={20} color={COLORS.text} />
          </Pressable>
        </View>

        <View style={styles.body}>
          <View style={styles.topBadges}>
            <View style={styles.catBadge}>
              <Text style={styles.catBadgeText}>{service.categoryId?.name}</Text>
            </View>
            <View style={styles.ratingBadge}>
              <Ionicons name="star" size={14} color="#F59E0B" />
              <Text style={styles.ratingText}>
                {service.rating} ({service.reviewCount} reviews)
              </Text>
            </View>
          </View>

          <Text style={styles.title}>{service.name}</Text>

          <View style={styles.metaRow}>
            <View style={styles.metaBox}>
              <Text style={styles.metaLabel}>Price</Text>
              <Text style={styles.metaValue}>${service.price}</Text>
            </View>
            <View style={styles.metaBox}>
              <Text style={styles.metaLabel}>Duration</Text>
              <Text style={styles.metaValue}>{service.durationMinutes} mins</Text>
            </View>
            <View style={styles.metaBox}>
              <Text style={styles.metaLabel}>Payment</Text>
              <Text style={styles.metaValue}>Cash</Text>
            </View>
          </View>

          {/* Trust Warranty Strip */}
          <View style={styles.trustStrip}>
            <View style={styles.trustItem}>
              <Ionicons name="shield-checkmark" size={16} color={COLORS.success} />
              <Text style={styles.trustText}>Verified Pro</Text>
            </View>
            <View style={styles.trustItem}>
              <Ionicons name="ribbon" size={16} color={COLORS.primary} />
              <Text style={styles.trustText}>30-Day Warranty</Text>
            </View>
            <View style={styles.trustItem}>
              <Ionicons name="cash-outline" size={16} color={COLORS.text} />
              <Text style={styles.trustText}>Pay Later</Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>About This Service</Text>
          <Text style={styles.description}>{service.description}</Text>

          {(service.features || []).length > 0 && (
            <>
              <Text style={styles.sectionTitle}>What&apos;s Included</Text>
              <View style={styles.featuresCard}>
                {service.features.map((feat, idx) => (
                  <View key={idx} style={styles.featureRow}>
                    <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
                    <Text style={styles.featureText}>{feat}</Text>
                  </View>
                ))}
              </View>
            </>
          )}

          {reviews.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Customer Reviews</Text>
              <View style={{ gap: 10 }}>
                {reviews.map((r) => (
                  <View key={r._id} style={styles.reviewCard}>
                    <View style={styles.reviewHead}>
                      <Text style={styles.reviewAuthor}>{r.customerId?.name}</Text>
                      <Text style={styles.reviewStars}>★ {r.rating}.0</Text>
                    </View>
                    <Text style={styles.reviewBody}>{r.comment}</Text>
                  </View>
                ))}
              </View>
            </>
          )}
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <View>
          <Text style={styles.bottomLabel}>Total Estimate</Text>
          <Text style={styles.bottomPrice}>${service.price}</Text>
        </View>
        <AnimatedButton
          title="Book Now"
          onPress={() => navigation.navigate('BookService', { service })}
          style={{ flex: 1, marginLeft: 16 }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  heroWrap: { position: 'relative' },
  heroImage: { width: '100%', height: 265, backgroundColor: '#E2E8F0' },
  backCircle: {
    position: 'absolute',
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.md,
  },
  body: { padding: 18 },
  topBadges: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  catBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  catBadgeText: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
  ratingBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ratingText: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.text, marginTop: 10, letterSpacing: -0.3 },
  metaRow: { flexDirection: 'row', gap: 10, marginTop: 16, marginBottom: 12 },
  metaBox: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  metaLabel: { fontSize: 11, color: COLORS.textSecondary, fontWeight: '600' },
  metaValue: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginTop: 3 },
  trustStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  trustItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  trustText: { fontSize: 11, fontWeight: '600', color: COLORS.text },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginTop: 16, marginBottom: 8 },
  description: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 22 },
  featuresCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  featureText: { fontSize: 13, fontWeight: '600', color: COLORS.text },
  reviewCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  reviewHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  reviewAuthor: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  reviewStars: { fontSize: 12, fontWeight: '700', color: '#D97706' },
  reviewBody: { fontSize: 12, color: COLORS.textSecondary },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: 16,
    paddingTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    ...SHADOWS.md,
  },
  bottomLabel: { fontSize: 11, color: COLORS.textSecondary, fontWeight: '600' },
  bottomPrice: { fontSize: 20, fontWeight: '800', color: COLORS.text },
});
