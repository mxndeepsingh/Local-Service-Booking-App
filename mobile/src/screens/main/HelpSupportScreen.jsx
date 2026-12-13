import React from 'react';
import { View, Text, ScrollView, Linking, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AnimatedButton from '../../components/AnimatedButton';
import { COLORS } from '../../utils/theme';

const FAQS = [
  {
    q: 'How does Cash on Service Completion work?',
    a: 'You pay the exact service amount shown at checkout directly to the technician once the job is marked completed.',
  },
  {
    q: 'How do I track my technician in real time?',
    a: 'Open any booking from My Bookings to see live status transitions from Assigned to On The Way, Work Started, and Completed.',
  },
  {
    q: 'Can I cancel or reschedule a booking?',
    a: 'Yes, you can cancel any booking before the technician starts traveling to your location directly from the Live Tracking screen.',
  },
];

export default function HelpSupportScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.banner}>
        <Ionicons name="shield-checkmark" size={32} color={COLORS.primary} />
        <Text style={styles.bannerTitle}>ServiceHub 30-Day Warranty</Text>
        <Text style={styles.bannerSub}>
          Every booking is backed by verified professionals and transparent pricing.
        </Text>
      </View>

      <Text style={styles.heading}>Frequently Asked Questions</Text>
      {FAQS.map((item) => (
        <View key={item.q} style={styles.faqCard}>
          <Text style={styles.q}>{item.q}</Text>
          <Text style={styles.a}>{item.a}</Text>
        </View>
      ))}

      <AnimatedButton
        title="Email Support (support@servicehub.com)"
        onPress={() => Linking.openURL('mailto:support@servicehub.com')}
        style={{ marginTop: 8 }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 16, gap: 14 },
  banner: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  bannerTitle: { fontSize: 17, fontWeight: '800', color: COLORS.text, marginTop: 8 },
  bannerSub: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', marginTop: 4 },
  heading: { fontSize: 16, fontWeight: '800', color: COLORS.text, marginTop: 6 },
  faqCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  q: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  a: { fontSize: 13, color: COLORS.textSecondary, marginTop: 6, lineHeight: 20 },
});
