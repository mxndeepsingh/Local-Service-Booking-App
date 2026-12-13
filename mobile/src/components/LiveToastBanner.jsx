import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useSocket } from '../context/SocketContext';
import { COLORS } from '../utils/theme';

export default function LiveToastBanner() {
  const { liveToast, dismissLiveToast } = useSocket();
  const insets = useSafeAreaInsets();

  if (!liveToast) return null;

  return (
    <Animated.View
      entering={FadeInUp.duration(240)}
      exiting={FadeOutUp.duration(200)}
      style={[styles.container, { top: Math.max(insets.top + 8, 16) }]}
    >
      <View style={styles.iconWrap}>
        <Ionicons name="notifications" size={18} color={COLORS.primary} />
      </View>
      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={1}>
          {liveToast.title}
        </Text>
        <Text style={styles.msg} numberOfLines={2}>
          {liveToast.message}
        </Text>
      </View>
      <Pressable onPress={dismissLiveToast} hitSlop={10}>
        <Ionicons name="close" size={18} color={COLORS.textSecondary} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 999,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 8,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  msg: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});
