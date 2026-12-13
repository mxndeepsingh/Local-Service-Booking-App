import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { ZoomIn, FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import AnimatedButton from '../../components/AnimatedButton';
import { COLORS } from '../../utils/theme';

export default function BookingConfirmationScreen({ route, navigation }) {
  const { booking } = route.params;

  return (
    <View style={styles.container}>
      <Animated.View entering={ZoomIn.duration(400)} style={styles.iconCircle}>
        <Ionicons name="checkmark" size={48} color="#FFFFFF" />
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(150).duration(350)} style={styles.textWrap}>
        <Text style={styles.title}>Booking Confirmed!</Text>
        <Text style={styles.subtitle}>
          Your request <Text style={styles.code}>{booking.bookingCode}</Text> has been sent to our
          dispatch team.
        </Text>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(250).duration(350)} style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.label}>Service</Text>
          <Text style={styles.val}>{booking.serviceId?.name}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Schedule</Text>
          <Text style={styles.val}>
            {booking.scheduledDate} • {booking.scheduledTime}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Payment</Text>
          <Text style={styles.val}>Cash on Completion (${booking.price})</Text>
        </View>
      </Animated.View>

      <View style={styles.actions}>
        <AnimatedButton
          title="Track Live Status"
          onPress={() => navigation.replace('BookingTracking', { bookingId: booking._id })}
        />
        <AnimatedButton
          title="Back to Home"
          variant="outline"
          onPress={() => navigation.popToTop()}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: COLORS.success,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  textWrap: { alignItems: 'center', marginBottom: 24 },
  title: { fontSize: 26, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', marginTop: 6 },
  code: { fontWeight: '800', color: COLORS.primary },
  card: {
    width: '100%',
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
    marginBottom: 24,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  label: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '600' },
  val: { fontSize: 13, color: COLORS.text, fontWeight: '700', flex: 1, textAlign: 'right' },
  actions: { width: '100%', gap: 12 },
});
