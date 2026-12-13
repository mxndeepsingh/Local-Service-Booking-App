import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Pressable,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api, { getErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import AnimatedButton from '../../components/AnimatedButton';
import { detectCurrentLocation } from '../../utils/location';
import { COLORS, SHADOWS, formatLocalYMD } from '../../utils/theme';

const getUpcomingDates = () => {
  const list = [];
  for (let i = 0; i < 6; i += 1) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    list.push({
      ymd: formatLocalYMD(d),
      dayName:
        i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNum: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    });
  }
  return list;
};

const TIME_SLOTS = ['09:00 AM', '11:00 AM', '01:30 PM', '03:30 PM', '05:30 PM'];

export default function BookServiceScreen({ route, navigation }) {
  const { service } = route.params;
  const { user } = useAuth();
  const dates = getUpcomingDates();

  const [selectedDate, setSelectedDate] = useState(dates[0].ymd);
  const [selectedTime, setSelectedTime] = useState(TIME_SLOTS[1]);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [addingAddress, setAddingAddress] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    fullName: user?.name || '',
    phone: user?.phone || '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    latitude: null,
    longitude: null,
  });
  const [instructions, setInstructions] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadAddresses = async () => {
    try {
      const { data } = await api.get('/addresses');
      const list = data.addresses || [];
      setAddresses(list);
      const def = list.find((a) => a.isDefault) || list[0];
      if (def) setSelectedAddressId(def._id);
      if (list.length === 0) setAddingAddress(true);
    } catch {
      setAddingAddress(true);
    }
  };

  useEffect(() => {
    loadAddresses();
  }, []);

  const handleAutoDetectAddress = async () => {
    setDetecting(true);
    try {
      const detected = await detectCurrentLocation();
      setAddingAddress(true);
      setNewAddr((prev) => ({
        ...prev,
        street: detected.street,
        city: detected.city,
        state: detected.state,
        postalCode: detected.postalCode,
        latitude: detected.latitude,
        longitude: detected.longitude,
      }));
    } catch (err) {
      Alert.alert('Location Error', getErrorMessage(err));
    } finally {
      setDetecting(false);
    }
  };

  const handleSaveNewAddress = async () => {
    if (!newAddr.street.trim() || !newAddr.city.trim() || !newAddr.phone.trim()) {
      Alert.alert('Missing address fields', 'Enter phone, street, and city.');
      return;
    }
    try {
      const { data } = await api.post('/addresses', { ...newAddr, isDefault: true });
      setAddresses((prev) => [data.address, ...prev]);
      setSelectedAddressId(data.address._id);
      setAddingAddress(false);
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    }
  };

  const handleConfirmBooking = async () => {
    if (!selectedAddressId && !addingAddress) {
      Alert.alert('Select Address', 'Please choose or auto-detect a service address.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        serviceId: service._id,
        scheduledDate: selectedDate,
        scheduledTime: selectedTime,
        instructions: instructions.trim(),
        paymentMethod: 'cash',
      };

      if (selectedAddressId && !addingAddress) {
        payload.addressId = selectedAddressId;
      } else {
        if (!newAddr.street.trim() || !newAddr.city.trim()) {
          Alert.alert('Address required', 'Please enter or auto-detect street and city.');
          setSubmitting(false);
          return;
        }
        payload.address = {
          ...newAddr,
          fullAddress: [newAddr.street, newAddr.city, newAddr.state, newAddr.postalCode]
            .filter(Boolean)
            .join(', '),
        };
      }

      const { data } = await api.post('/bookings', payload);
      navigation.replace('BookingConfirmation', { booking: data.booking });
    } catch (err) {
      Alert.alert('Booking Failed', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Step Progress Strip */}
      <View style={styles.stepsStrip}>
        {['1. Schedule', '2. Location', '3. Confirm'].map((label, idx) => (
          <View key={label} style={styles.stepItem}>
            <View style={[styles.stepBar, idx < 2 ? styles.stepBarDone : styles.stepBarActive]} />
            <Text style={styles.stepLabel}>{label}</Text>
          </View>
        ))}
      </View>

      {/* Service Summary */}
      <View style={styles.summaryCard}>
        <View style={{ flex: 1 }}>
          <Text style={styles.catText}>{service.categoryId?.name}</Text>
          <Text style={styles.svcName}>{service.name}</Text>
          <Text style={styles.svcDuration}>Est. {service.durationMinutes} mins</Text>
        </View>
        <Text style={styles.svcPrice}>${service.price}</Text>
      </View>

      {/* Date Picker */}
      <Text style={styles.sectionTitle}>Select Date</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
        {dates.map((d) => {
          const active = selectedDate === d.ymd;
          return (
            <Pressable
              key={d.ymd}
              onPress={() => setSelectedDate(d.ymd)}
              style={[styles.dateChip, active && styles.chipActive]}
            >
              <Text style={[styles.dateDay, active && styles.textWhite]}>{d.dayName}</Text>
              <Text style={[styles.dateNum, active && styles.textWhite]}>{d.dayNum}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Time Picker */}
      <Text style={styles.sectionTitle}>Select Time Slot</Text>
      <View style={styles.slotGrid}>
        {TIME_SLOTS.map((slot) => {
          const active = selectedTime === slot;
          return (
            <Pressable
              key={slot}
              onPress={() => setSelectedTime(slot)}
              style={[styles.slotChip, active && styles.chipActive]}
            >
              <Text style={[styles.slotText, active && styles.textWhite]}>{slot}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* Address Selector + Auto-Detect Button */}
      <View style={styles.addrHeader}>
        <Text style={styles.sectionTitle}>Service Address</Text>
        <Pressable onPress={() => setAddingAddress((a) => !a)}>
          <Text style={styles.addAddrLink}>
            {addingAddress ? (addresses.length > 0 ? 'Saved Addresses' : '') : '+ Add New'}
          </Text>
        </Pressable>
      </View>

      <Pressable
        onPress={handleAutoDetectAddress}
        disabled={detecting}
        style={styles.gpsBtn}
      >
        {detecting ? (
          <ActivityIndicator size="small" color={COLORS.primary} />
        ) : (
          <Ionicons name="locate" size={18} color={COLORS.primary} />
        )}
        <Text style={styles.gpsBtnText}>
          {detecting ? 'Detecting GPS location...' : 'Auto-Detect Current Location (GPS)'}
        </Text>
      </Pressable>

      {!addingAddress ? (
        <View style={{ gap: 10 }}>
          {addresses.map((addr) => {
            const active = selectedAddressId === addr._id;
            return (
              <Pressable
                key={addr._id}
                onPress={() => setSelectedAddressId(addr._id)}
                style={[styles.addrCard, active && styles.addrCardActive]}
              >
                <Ionicons
                  name={active ? 'radio-button-on' : 'radio-button-off'}
                  size={20}
                  color={active ? COLORS.primary : COLORS.textSecondary}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.addrLabel}>{addr.label}</Text>
                  <Text style={styles.addrText}>
                    {addr.street}, {addr.city} {addr.postalCode}
                  </Text>
                  <Text style={styles.addrPhone}>{addr.phone}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <View style={styles.newAddrBox}>
          {newAddr.latitude != null && (
            <View style={styles.gpsAttached}>
              <Ionicons name="checkmark-circle" size={15} color={COLORS.success} />
              <Text style={styles.gpsAttachedText}>
                GPS Pin Attached ({newAddr.latitude.toFixed(4)}, {newAddr.longitude.toFixed(4)})
              </Text>
            </View>
          )}
          <TextInput
            style={styles.input}
            value={newAddr.phone}
            onChangeText={(v) => setNewAddr((p) => ({ ...p, phone: v }))}
            placeholder="Contact Phone *"
            keyboardType="phone-pad"
          />
          <TextInput
            style={styles.input}
            value={newAddr.street}
            onChangeText={(v) => setNewAddr((p) => ({ ...p, street: v }))}
            placeholder="House No., Street, Area *"
          />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              value={newAddr.city}
              onChangeText={(v) => setNewAddr((p) => ({ ...p, city: v }))}
              placeholder="City *"
            />
            <TextInput
              style={[styles.input, { flex: 1 }]}
              value={newAddr.postalCode}
              onChangeText={(v) => setNewAddr((p) => ({ ...p, postalCode: v }))}
              placeholder="Postal Code"
            />
          </View>
          <AnimatedButton title="Save This Address" variant="outline" onPress={handleSaveNewAddress} />
        </View>
      )}

      {/* Instructions */}
      <Text style={styles.sectionTitle}>Booking Instructions (Optional)</Text>
      <TextInput
        style={styles.textArea}
        value={instructions}
        onChangeText={setInstructions}
        placeholder="Gate code, specific issue details, parking notes..."
        multiline
        numberOfLines={3}
      />

      {/* Payment Mode */}
      <View style={styles.paymentBox}>
        <Ionicons name="cash-outline" size={22} color={COLORS.success} />
        <View style={{ flex: 1 }}>
          <Text style={styles.payTitle}>Cash on Service Completion</Text>
          <Text style={styles.paySub}>Pay ${service.price} directly after the work is done</Text>
        </View>
      </View>

      <AnimatedButton
        title={`Confirm Booking • $${service.price}`}
        loading={submitting}
        onPress={handleConfirmBooking}
        style={{ marginTop: 20 }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 18, paddingBottom: 42 },
  stepsStrip: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  stepItem: { flex: 1 },
  stepBar: { height: 4, borderRadius: 2, marginBottom: 5 },
  stepBarDone: { backgroundColor: COLORS.primary },
  stepBarActive: { backgroundColor: '#93C5FD' },
  stepLabel: { fontSize: 11, fontWeight: '700', color: COLORS.textSecondary },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  catText: { fontSize: 11, fontWeight: '700', color: COLORS.primary, textTransform: 'uppercase' },
  svcName: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginTop: 2 },
  svcDuration: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  svcPrice: { fontSize: 20, fontWeight: '800', color: COLORS.primary },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginTop: 20, marginBottom: 10 },
  dateChip: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    minWidth: 88,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  dateDay: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  dateNum: { fontSize: 13, fontWeight: '700', color: COLORS.text, marginTop: 2 },
  textWhite: { color: '#FFFFFF' },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  slotChip: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  slotText: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  addrHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  addAddrLink: { fontSize: 13, fontWeight: '700', color: COLORS.primary, marginTop: 10 },
  gpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 12,
    paddingVertical: 11,
    marginBottom: 12,
  },
  gpsBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.primaryDark },
  addrCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  addrCardActive: { borderColor: COLORS.primary, backgroundColor: '#F8FAFF' },
  addrLabel: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  addrText: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  addrPhone: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  newAddrBox: {
    backgroundColor: COLORS.card,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  gpsAttached: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.successLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  gpsAttachedText: { fontSize: 12, fontWeight: '600', color: COLORS.success },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 14,
    backgroundColor: '#FFF',
  },
  textArea: {
    minHeight: 84,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 12,
    fontSize: 14,
    backgroundColor: COLORS.card,
    textAlignVertical: 'top',
  },
  paymentBox: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.successLight,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  payTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  paySub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
});
