import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Modal,
  TextInput,
  Alert,
  Linking,
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import api, { getErrorMessage } from '../../api/client';
import { useSocket } from '../../context/SocketContext';
import StatusBadge from '../../components/StatusBadge';
import AnimatedButton from '../../components/AnimatedButton';
import { COLORS } from '../../utils/theme';

const TRACKING_STEPS = [
  { key: 'pending', title: 'Booking Placed', desc: 'Your request is received' },
  { key: 'confirmed', title: 'Confirmed', desc: 'Approved by ServiceHub team' },
  { key: 'assigned', title: 'Service Boy Assigned', desc: 'Waiting for admin assignment' },
  { key: 'accepted', title: 'Accepted', desc: 'Technician confirmed your slot' },
  { key: 'on_the_way', title: 'On The Way', desc: 'Technician is traveling to you' },
  { key: 'in_progress', title: 'Work Started', desc: 'Service is currently underway' },
  { key: 'completed', title: 'Completed', desc: 'Job completed & cash settled' },
];

export default function BookingTrackingScreen({ route }) {
  const { bookingId } = route.params;
  const { lastUpdatedBooking, bookingEventTick, connected } = useSocket();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const [reviewOpen, setReviewOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [isComplaint, setIsComplaint] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);

  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = withRepeat(withTiming(1.35, { duration: 900 }), -1, true);
  }, [pulse]);
  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  const loadBooking = useCallback(async () => {
    try {
      const { data } = await api.get(`/bookings/${bookingId}`);
      setBooking(data.booking);
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [bookingId]);

  useEffect(() => {
    loadBooking();
  }, [loadBooking, bookingEventTick]);

  // Instant update without refetch if Socket.IO pushed this exact booking
  useEffect(() => {
    if (lastUpdatedBooking && lastUpdatedBooking._id === bookingId) {
      setBooking(lastUpdatedBooking);
    }
  }, [lastUpdatedBooking, bookingId]);

  const handleCancel = () => {
    Alert.alert('Cancel Booking', 'Are you sure you want to cancel this booking?', [
      { text: 'Keep Booking', style: 'cancel' },
      {
        text: 'Yes, Cancel',
        style: 'destructive',
        onPress: async () => {
          setCancelling(true);
          try {
            const { data } = await api.put(`/bookings/${bookingId}/status`, {
              status: 'cancelled',
              reason: 'Cancelled by customer',
            });
            setBooking(data.booking);
          } catch (err) {
            Alert.alert('Cannot cancel', getErrorMessage(err));
          } finally {
            setCancelling(false);
          }
        },
      },
    ]);
  };

  const handleSubmitReview = async () => {
    setSubmittingReview(true);
    try {
      await api.post('/reviews', {
        bookingId: booking._id,
        rating,
        comment,
        isComplaint,
      });
      setBooking((prev) => ({ ...prev, isReviewed: true }));
      setReviewOpen(false);
      Alert.alert('Submitted', isComplaint ? 'Complaint logged with support.' : 'Thanks for rating!');
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!booking) {
    return (
      <View style={styles.center}>
        <Text style={{ color: COLORS.textSecondary, marginBottom: 12 }}>
          Unable to load booking details.
        </Text>
        <AnimatedButton title="Retry" onPress={loadBooking} />
      </View>
    );
  }

  const currentIdx = TRACKING_STEPS.findIndex((s) => s.key === booking.status);
  const canCancel = ['pending', 'confirmed', 'assigned', 'accepted'].includes(booking.status);
  const historyMap = new Map(
    (booking.statusHistory || []).map((h) => [h.status, h.timestamp])
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadBooking();
          }}
        />
      }
    >
      {/* Live Socket Status Pill */}
      <View style={styles.liveRow}>
        <View style={styles.livePill}>
          <View
            style={[
              styles.liveDot,
              { backgroundColor: connected ? COLORS.success : COLORS.warning },
            ]}
          />
          <Text style={styles.liveText}>
            {connected ? 'Live Tracking Connected' : 'Reconnecting...'}
          </Text>
        </View>
        <StatusBadge status={booking.status} />
      </View>

      {/* Summary Card */}
      <View style={styles.card}>
        <Text style={styles.code}>{booking.bookingCode}</Text>
        <Text style={styles.svcName}>{booking.serviceId?.name}</Text>
        <Text style={styles.meta}>
          {booking.scheduledDate} at {booking.scheduledTime} • Cash ${booking.price} (
          {booking.paymentStatus})
        </Text>
        <Text style={styles.addr}>{booking.address?.fullAddress}</Text>
        {booking.instructions ? (
          <Text style={styles.instr}>Note: {booking.instructions}</Text>
        ) : null}
      </View>

      {/* Assigned Service Boy Card — shown ONLY after Admin assigns a worker */}
      {booking.serviceBoyId ? (
        <View style={styles.techCard}>
          <View style={styles.techAvatar}>
            <Ionicons name="person" size={22} color={COLORS.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.techLabel}>Assigned Technician</Text>
            <Text style={styles.techName}>{booking.serviceBoyId.name}</Text>
            <Text style={styles.techSub}>
              ★ {booking.serviceBoyId.rating} • {booking.serviceBoyId.completedJobs} jobs done
            </Text>
          </View>
          {booking.serviceBoyId.phone ? (
            <Pressable
              onPress={() => Linking.openURL(`tel:${booking.serviceBoyId.phone}`)}
              style={styles.callBtn}
            >
              <Ionicons name="call" size={18} color="#FFF" />
            </Pressable>
          ) : null}
        </View>
      ) : ['pending', 'confirmed'].includes(booking.status) ? (
        <View style={styles.awaitingCard}>
          <Ionicons name="time-outline" size={20} color={COLORS.warning} />
          <View style={{ flex: 1 }}>
            <Text style={styles.awaitingTitle}>Awaiting Technician Assignment</Text>
            <Text style={styles.awaitingSub}>
              You will see your assigned technician here automatically as soon as Admin dispatches one.
            </Text>
          </View>
        </View>
      ) : null}

      {/* Live Timeline */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Live Service Progress</Text>
        {booking.status === 'cancelled' || booking.status === 'rejected' ? (
          <View style={styles.terminatedBox}>
            <Ionicons name="alert-circle" size={20} color={COLORS.danger} />
            <Text style={styles.terminatedText}>
              Booking was {booking.status}.{' '}
              {booking.rejectionReason || booking.cancellationReason || ''}
            </Text>
          </View>
        ) : (
          <View style={{ marginTop: 12 }}>
            {TRACKING_STEPS.map((step, idx) => {
              const completed = idx <= currentIdx;
              const isCurrent = idx === currentIdx;
              return (
                <View key={step.key} style={styles.stepRow}>
                  <View style={styles.stepIndicatorCol}>
                    <View
                      style={[
                        styles.stepCircle,
                        completed ? styles.stepCircleDone : styles.stepCircleTodo,
                      ]}
                    >
                      {isCurrent && booking.status !== 'completed' ? (
                        <Animated.View style={[styles.pulseDot, pulseStyle]} />
                      ) : completed ? (
                        <Ionicons name="checkmark" size={13} color="#FFF" />
                      ) : null}
                    </View>
                    {idx < TRACKING_STEPS.length - 1 && (
                      <View
                        style={[
                          styles.stepLine,
                          { backgroundColor: idx < currentIdx ? COLORS.primary : '#E2E8F0' },
                        ]}
                      />
                    )}
                  </View>
                  <View style={styles.stepTextCol}>
                    <Text
                      style={[
                        styles.stepTitle,
                        completed ? { color: COLORS.text } : { color: '#94A3B8' },
                      ]}
                    >
                      {step.title}
                    </Text>
                    <Text style={styles.stepDesc}>
                      {step.key === 'assigned' && booking.serviceBoyId
                        ? `${booking.serviceBoyId.name} assigned`
                        : step.desc}
                      {historyMap.get(step.key)
                        ? ` • ${new Date(historyMap.get(step.key)).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}`
                        : ''}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>

      {canCancel && (
        <AnimatedButton
          title="Cancel Booking"
          variant="danger"
          loading={cancelling}
          onPress={handleCancel}
        />
      )}

      {booking.status === 'completed' && !booking.isReviewed && (
        <AnimatedButton
          title="Rate Service or Report Issue"
          onPress={() => setReviewOpen(true)}
        />
      )}

      {/* Review Modal */}
      <Modal visible={reviewOpen} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Rate Your Experience</Text>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Pressable key={star} onPress={() => setRating(star)}>
                  <Ionicons
                    name={star <= rating ? 'star' : 'star-outline'}
                    size={32}
                    color="#F59E0B"
                  />
                </Pressable>
              ))}
            </View>

            <TextInput
              style={styles.reviewInput}
              value={comment}
              onChangeText={setComment}
              placeholder="Share feedback on punctuality & work quality..."
              multiline
              numberOfLines={3}
            />

            <Pressable
              onPress={() => setIsComplaint((c) => !c)}
              style={styles.complaintCheck}
            >
              <Ionicons
                name={isComplaint ? 'checkbox' : 'square-outline'}
                size={20}
                color={isComplaint ? COLORS.danger : COLORS.textSecondary}
              />
              <Text style={styles.complaintText}>Flag as a complaint for admin support</Text>
            </Pressable>

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <AnimatedButton
                title="Cancel"
                variant="outline"
                onPress={() => setReviewOpen(false)}
                style={{ flex: 1 }}
              />
              <AnimatedButton
                title="Submit"
                loading={submittingReview}
                onPress={handleSubmitReview}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 16, gap: 14, paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  liveRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  livePill: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveDot: { width: 8, height: 8, borderRadius: 4 },
  liveText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  code: { fontSize: 12, fontWeight: '800', color: COLORS.primary },
  svcName: { fontSize: 18, fontWeight: '800', color: COLORS.text, marginTop: 4 },
  meta: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4 },
  addr: { fontSize: 13, color: COLORS.text, marginTop: 8, fontWeight: '500' },
  instr: {
    marginTop: 8,
    fontSize: 12,
    color: '#92400E',
    backgroundColor: '#FEF3C7',
    padding: 8,
    borderRadius: 8,
  },
  techCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  techAvatar: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  techLabel: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
  techName: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  techSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  awaitingCard: {
    backgroundColor: COLORS.warningLight,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#FDE68A',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  awaitingTitle: { fontSize: 13, fontWeight: '700', color: '#92400E' },
  awaitingSub: { fontSize: 12, color: '#B45309', marginTop: 2 },
  callBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  stepRow: { flexDirection: 'row', minHeight: 54 },
  stepIndicatorCol: { alignItems: 'center', width: 28 },
  stepCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleDone: { backgroundColor: COLORS.primary },
  stepCircleTodo: { backgroundColor: '#E2E8F0' },
  pulseDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFF' },
  stepLine: { width: 2, flex: 1, marginVertical: 2 },
  stepTextCol: { flex: 1, paddingLeft: 10, paddingBottom: 14 },
  stepTitle: { fontSize: 14, fontWeight: '700' },
  stepDesc: { fontSize: 12, color: COLORS.textSecondary, marginTop: 1 },
  terminatedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerLight,
    padding: 12,
    borderRadius: 12,
    marginTop: 10,
  },
  terminatedText: { fontSize: 13, fontWeight: '600', color: COLORS.danger, flex: 1 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { backgroundColor: '#FFF', borderRadius: 20, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text, textAlign: 'center' },
  starsRow: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginVertical: 16 },
  reviewInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 12,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  complaintCheck: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  complaintText: { fontSize: 13, color: COLORS.text, fontWeight: '600' },
});
