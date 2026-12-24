import React, { useCallback, useRef } from "react";
import { useFocusEffect } from "expo-router";
import { Animated, Pressable, PressableProps, StyleProp, ViewStyle } from "react-native";

export function FadeIn({ delay = 0, style, children }: { delay?: number; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const value = useRef(new Animated.Value(0)).current;
  // Replays each time the screen is opened
  useFocusEffect(
    useCallback(() => {
      value.setValue(0);
      Animated.timing(value, { toValue: 1, duration: 450, delay, useNativeDriver: true }).start();
    }, [delay, value])
  );
  const translateY = value.interpolate({ inputRange: [0, 1], outputRange: [18, 0] });
  return <Animated.View style={[style, { opacity: value, transform: [{ translateY }] }]}>{children}</Animated.View>;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function PressableScale({ style, children, ...props }: Omit<PressableProps, "style"> & { style?: StyleProp<ViewStyle> }) {
  const scale = useRef(new Animated.Value(1)).current;
  const to = (v: number) => Animated.spring(scale, { toValue: v, useNativeDriver: true }).start();
  return (
    <AnimatedPressable {...props} onPressIn={() => to(0.96)} onPressOut={() => to(1)} style={[style, { transform: [{ scale }] }]}>
      {children}
    </AnimatedPressable>
  );
}