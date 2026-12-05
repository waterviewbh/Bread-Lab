// components/recipe/PhaseHighlight.tsx
// ─── Animated glow wrapper for the next pending phase card ────────────────────
// Mark the first unfinished phase after the Runner scrolls to it.
import React, { useEffect } from "react";
import { LayoutChangeEvent, Text } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";

interface PhaseHighlightProps {
  children: React.ReactNode;
  // Parent resets the cue after the pulse finishes.
  active: boolean;
  accentColor: string;
  onLayout?: (event: LayoutChangeEvent) => void;
}

export function PhaseHighlight({ children, active, accentColor, onLayout }: PhaseHighlightProps) {
  const glow = useSharedValue(0);
  useEffect(() => {
    if (active) {
      glow.value = withSequence(
        withTiming(1, { duration: 100 }),
        withTiming(0, { duration: 180 }),
        withTiming(1, { duration: 100 }),
        withTiming(0, { duration: 850 })
      );
    }
  }, [active]);

  const animStyle = useAnimatedStyle(() => ({
    borderRadius: 12,
    shadowColor: accentColor,
    shadowOpacity: glow.value * 0.8,
    shadowRadius: glow.value * 18,
    elevation: Math.round(glow.value * 12),
    transform: [{ scale: 1 + glow.value * 0.02 }],
  }), [glow]);
  return <Animated.View onLayout={onLayout} style={animStyle}>
    {active && <Text accessibilityRole="alert" style={{ color: accentColor, fontWeight: 'bold', marginBottom: 4 }}>OPEN PHASE — RETURN HERE</Text>}
    {children}
  </Animated.View>;
}