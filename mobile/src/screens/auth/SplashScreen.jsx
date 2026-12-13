import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../utils/theme';

export default function SplashScreen({ navigation }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      if (navigation?.replace) {
        navigation.replace('Login');
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <View style={styles.container}>
      <Animated.View entering={ZoomIn.duration(500)} style={styles.logoCard}>
        <Ionicons name="construct" size={44} color="#FFFFFF" />
      </Animated.View>
      <Animated.View entering={FadeIn.delay(250).duration(500)} style={styles.textWrap}>
        <Text style={styles.brand}>ServiceHub</Text>
        <Text style={styles.tagline}>Trusted local home pros, live at your door</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  logoCard: {
    width: 88,
    height: 88,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  textWrap: {
    alignItems: 'center',
    marginTop: 20,
  },
  brand: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 14,
    color: '#DBEAFE',
    marginTop: 6,
    fontWeight: '500',
  },
});
