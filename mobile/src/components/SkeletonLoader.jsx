import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

export function SkeletonBox({ height = 80, style }) {
  const opacity = useSharedValue(0.45);

  useEffect(() => {
    opacity.value = withRepeat(withTiming(0.9, { duration: 750 }), -1, true);
  }, [opacity]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return <Animated.View style={[styles.box, { height }, animStyle, style]} />;
}

export function ServiceListSkeleton() {
  return (
    <View style={{ gap: 12 }}>
      <SkeletonBox height={110} />
      <SkeletonBox height={110} />
      <SkeletonBox height={110} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: '#E2E8F0',
    borderRadius: 16,
    width: '100%',
  },
});
