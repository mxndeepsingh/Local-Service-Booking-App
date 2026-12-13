import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Pressable,
  Alert,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api, { getErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import AnimatedButton from '../../components/AnimatedButton';
import { detectCurrentLocation } from '../../utils/location';
import { COLORS, SHADOWS } from '../../utils/theme';

export default function ManageAddressesScreen() {
  const { user } = useAuth();
  const [addresses, setAddresses] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [form, setForm] = useState({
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
  const [saving, setSaving] = useState(false);

  const loadAddresses = async () => {
    const { data } = await api.get('/addresses');
    setAddresses(data.addresses || []);
  };

  useEffect(() => {
    loadAddresses();
  }, []);

  const handleDetect = async () => {
    setDetecting(true);
    try {
      const detected = await detectCurrentLocation();
      setForm((p) => ({
        ...p,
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

  const handleCreate = async () => {
    if (!form.street.trim() || !form.city.trim() || !form.phone.trim()) {
      Alert.alert('Missing fields', 'Enter phone, street, and city.');
      return;
    }
    setSaving(true);
    try {
      await api.post('/addresses', { ...form, isDefault: addresses.length === 0 });
      setForm((p) => ({
        ...p,
        street: '',
        city: '',
        state: '',
        postalCode: '',
        latitude: null,
        longitude: null,
      }));
      setShowForm(false);
      await loadAddresses();
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const setDefault = async (id) => {
    await api.put(`/addresses/${id}`, { isDefault: true });
    await loadAddresses();
  };

  const removeAddress = (id) => {
    Alert.alert('Delete Address', 'Remove this saved address?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await api.delete(`/addresses/${id}`);
          await loadAddresses();
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <AnimatedButton
        title={showForm ? 'Cancel New Address' : '+ Add New Address'}
        variant={showForm ? 'outline' : 'primary'}
        onPress={() => setShowForm((s) => !s)}
      />

      {showForm && (
        <View style={styles.formCard}>
          <Pressable
            onPress={handleDetect}
            disabled={detecting}
            style={styles.detectBtn}
          >
            {detecting ? (
              <ActivityIndicator size="small" color={COLORS.primary} />
            ) : (
              <Ionicons name="locate" size={18} color={COLORS.primary} />
            )}
            <Text style={styles.detectBtnText}>
              {detecting ? 'Detecting GPS location...' : 'Auto-Detect Current Location'}
            </Text>
          </Pressable>

          {form.latitude != null && (
            <View style={styles.gpsBadge}>
              <Ionicons name="checkmark-circle" size={15} color={COLORS.success} />
              <Text style={styles.gpsBadgeText}>
                GPS Pin Ready ({form.latitude.toFixed(4)}, {form.longitude.toFixed(4)})
              </Text>
            </View>
          )}

          <View style={styles.labelTabs}>
            {['Home', 'Work', 'Other'].map((lbl) => (
              <Pressable
                key={lbl}
                onPress={() => setForm((p) => ({ ...p, label: lbl }))}
                style={[styles.lblChip, form.label === lbl && styles.lblChipActive]}
              >
                <Text style={[styles.lblText, form.label === lbl && { color: '#FFF' }]}>
                  {lbl}
                </Text>
              </Pressable>
            ))}
          </View>
          <TextInput
            style={styles.input}
            value={form.phone}
            onChangeText={(v) => setForm((p) => ({ ...p, phone: v }))}
            placeholder="Phone *"
            keyboardType="phone-pad"
          />
          <TextInput
            style={styles.input}
            value={form.street}
            onChangeText={(v) => setForm((p) => ({ ...p, street: v }))}
            placeholder="Street & Apartment *"
          />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              value={form.city}
              onChangeText={(v) => setForm((p) => ({ ...p, city: v }))}
              placeholder="City *"
            />
            <TextInput
              style={[styles.input, { flex: 1 }]}
              value={form.postalCode}
              onChangeText={(v) => setForm((p) => ({ ...p, postalCode: v }))}
              placeholder="Postal Code"
            />
          </View>
          <AnimatedButton title="Save Address" loading={saving} onPress={handleCreate} />
        </View>
      )}

      <View style={{ gap: 12 }}>
        {addresses.map((addr) => (
          <View key={addr._id} style={styles.card}>
            <View style={styles.rowTop}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={styles.tag}>
                  <Text style={styles.tagText}>{addr.label}</Text>
                </View>
                {addr.latitude != null && (
                  <View style={styles.pinTag}>
                    <Ionicons name="navigate" size={10} color={COLORS.success} />
                    <Text style={styles.pinTagText}>GPS</Text>
                  </View>
                )}
              </View>
              {addr.isDefault && <Text style={styles.defBadge}>Default</Text>}
            </View>
            <Text style={styles.addrLine}>
              {addr.street}, {addr.city} {addr.postalCode}
            </Text>
            <Text style={styles.phoneLine}>{addr.phone}</Text>

            <View style={styles.actions}>
              {!addr.isDefault && (
                <Pressable onPress={() => setDefault(addr._id)}>
                  <Text style={styles.actionPrimary}>Set as Default</Text>
                </Pressable>
              )}
              <Pressable onPress={() => removeAddress(addr._id)}>
                <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
              </Pressable>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 16, gap: 16 },
  formCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  detectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 12,
    paddingVertical: 12,
  },
  detectBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.primaryDark },
  gpsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.successLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  gpsBadgeText: { fontSize: 12, fontWeight: '600', color: COLORS.success },
  labelTabs: { flexDirection: 'row', gap: 8, marginTop: 4 },
  lblChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#F1F5F9',
  },
  lblChipActive: { backgroundColor: COLORS.primary },
  lblText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tag: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  tagText: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
  pinTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.successLight,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  pinTagText: { fontSize: 10, fontWeight: '700', color: COLORS.success },
  defBadge: { fontSize: 11, fontWeight: '700', color: COLORS.success },
  addrLine: { fontSize: 14, fontWeight: '600', color: COLORS.text, marginTop: 10 },
  phoneLine: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  actionPrimary: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
});
