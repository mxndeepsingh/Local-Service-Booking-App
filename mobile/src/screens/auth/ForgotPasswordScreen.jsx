import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert, ScrollView } from 'react-native';
import api, { getErrorMessage } from '../../api/client';
import AnimatedButton from '../../components/AnimatedButton';
import { COLORS } from '../../utils/theme';

export default function ForgotPasswordScreen({ navigation }) {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const requestCode = async () => {
    if (!email.trim()) {
      Alert.alert('Email required', 'Enter your registered email address.');
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: email.trim() });
      if (data.devCode) {
        setCode(data.devCode);
        Alert.alert('Verification Code Sent', `Dev verification code: ${data.devCode}`);
      } else {
        Alert.alert('Check Email', data.message);
      }
      setStep(2);
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async () => {
    if (!code.trim() || newPassword.length < 6) {
      Alert.alert('Invalid input', 'Enter the 6-digit code and a password of at least 6 chars.');
      return;
    }
    setLoading(true);
    try {
      await api.post('/auth/reset-password', {
        email: email.trim(),
        code: code.trim(),
        newPassword,
      });
      Alert.alert('Password Reset', 'Your password has been updated. Please sign in.');
      navigation.navigate('Login');
    } catch (err) {
      Alert.alert('Reset failed', getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Reset Password</Text>
      <Text style={styles.subtitle}>
        {step === 1
          ? 'Enter your email address to generate a 6-digit verification code.'
          : 'Enter the verification code and choose your new password.'}
      </Text>

      <View style={styles.card}>
        <Text style={styles.label}>Email Address</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          editable={step === 1}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="you@example.com"
        />

        {step === 2 && (
          <>
            <Text style={styles.label}>Verification Code</Text>
            <TextInput
              style={styles.input}
              value={code}
              onChangeText={setCode}
              keyboardType="number-pad"
              placeholder="6-digit code"
            />
            <Text style={styles.label}>New Password</Text>
            <TextInput
              style={styles.input}
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              placeholder="Minimum 6 characters"
            />
          </>
        )}

        <AnimatedButton
          title={step === 1 ? 'Send Verification Code' : 'Update Password'}
          loading={loading}
          onPress={step === 1 ? requestCode : resetPassword}
          style={{ marginTop: 20 }}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: COLORS.background, padding: 20, justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 14, color: COLORS.textSecondary, marginTop: 6, marginBottom: 20 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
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
