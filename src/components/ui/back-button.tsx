import React from "react";
import { TouchableOpacity, StyleSheet, ViewStyle } from "react-native";
import { ChevronLeft } from "lucide-react-native";
import { useTheme } from "@/constants/themecontext";

interface BackButtonProps {
  onPress: () => void;
  disabled?: boolean;
  style?: ViewStyle;
}

export function BackButton({ onPress, disabled, style }: BackButtonProps) {
  const { colors } = useTheme();

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Go back"
      style={[
        styles.button,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}
    >
      <ChevronLeft size={22} color={colors.text} strokeWidth={2.5} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1.2,
    alignItems: "center",
    justifyContent: "center",
    elevation: 2,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
});
