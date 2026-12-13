import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  ActivityIndicator,
  StyleSheet,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api, { getErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import AnimatedButton from '../../components/AnimatedButton';
import { detectCurrentLocation } from '../../utils/location';
import { COLORS } from '../../utils/theme';

export default function ProfileSetupScreen() {
  const { user, updateUserState } = useAuth();
  const [phone, setPhone] = useState(user?.phone || '');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [coords, setCoords] = useState({ latitude: null, longitude: null });
  const [detecting, setDetecting] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleDetect = async () => {
    setDetecting(true);
    try {
      const detected = await detectCurrentLocation();
      setStreet(detected.street);
      setCity(detected.city);
      setStateName(detected.state);
      setPostalCode(detected.postalCode);
      setCoords({ latitude: detected.latitude, longitude: detected.longitude });
    } catch (err) {
      Alert.alert('Location Unavailable', getErrorMessage(err));
    } finally {
      setDetecting(false);
    }
  };

  const handleComplete = async () => {
    if (!phone.trim() || !street.trim() || !city.trim()) {
      Alert.alert('Required fields', 'Please fill your phone number, street address, and city.');
      return;
    }
    setLoading(true);
    try {
      await api.post('/addresses', {
        label: 'Home',
        fullName: user?.name || 'Customer',
        phone: phone.trim(),
        street: street.trim(),
        city: city.trim(),
        state: stateName.trim(),
        postalCode: postalCode.trim(),
        latitude: coords.latitude,
        longitude: coords.longitude,
        isDefault: true,
      });
      const { data } = await api.put('/auth/profile', {
        phone: phone.trim(),
        isProfileComplete: true,
      });
      await updateUserState(data.user);
    } catch (err) {
      Alert.alert('Setup failed', getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Complete Your Profile</Text>
      <Text style={styles.subtitle}>
        Add your phone number and home location so technicians can arrive right on time.
      </Text>

      <View style={styles.card}>
        <Pressable onPress={handleDetect} disabled={detecting} style={styles.detectBtn}>
          {detecting ? (
            <ActivityIndicator size="small" color={COLORS.primary} />
          ) : (
            <Ionicons name="locate" size={18} color={COLORS.primary} />
          )}
          <Text style={styles.detectText}>
            {detecting ? 'Detecting GPS location...' : 'Auto-Detect Current Location'}
          </Text>
        </Pressable>

        <Text style={styles.label}>Phone Number *</Text>
        <TextInput
          style={styles.input}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholder="+91 98765 43210"
        />

        <Text style={styles.label}>Street Address *</Text>
        <TextInput
          style={styles.input}
          value={street}
          onChangeText={setStreet}
          placeholder="House no., Building, Street"
        />

        <Text style={styles.label}>City *</Text>
        <TextInput style={styles.input} value={city} onChangeText={setCity} placeholder="City" />

        <Text style={styles.label}>Postal Code</Text>
        <TextInput
          style={styles.input}
          value={postalCode}
          onChangeText={setPostalCode}
          keyboardType="number-pad"
          placeholder="560038"
        />

        <AnimatedButton
          title="Save & Continue"
          loading={loading}
          onPress={handleComplete}
          style={{ marginTop: 22 }}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: COLORS.background, padding: 20, justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: '700', color: COLORS.text },
  subtitle: { fontSize: 14, color: COLORS.textSecondary, marginTop: 6, marginBottom: 20 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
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
    marginBottom: 8,
  },
  detectText: { fontSize: 13, fontWeight: '700', color: COLORS.primaryDark },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 6, marginTop: 12 },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    color: COLORS.text,
  },
});
