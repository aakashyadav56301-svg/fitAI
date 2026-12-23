import React from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Pressable,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";
import {
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  Sparkles,
} from "lucide-react-native";
import { useTheme } from "@/constants/themecontext";

export type AlertVariant = "error" | "success" | "warning" | "info";

export interface AppAlertAction {
  text: string;
  onPress?: () => void;
  style?: "default" | "cancel" | "primary";
}

interface AppAlertProps {
  visible: boolean;
  title: string;
  message: string;
  variant?: AlertVariant;
  actions?: AppAlertAction[];
  onClose: () => void;
}

const VARIANT_CONFIG: Record<
  AlertVariant,
  { icon: typeof AlertTriangle; colors: [string, string] }
> = {
  error: { icon: AlertTriangle, colors: ["#FF6B6B", "#E53935"] },
  success: { icon: CheckCircle2, colors: ["#36C98F", "#209B70"] },
  warning: { icon: ShieldAlert, colors: ["#FFB020", "#F07820"] },
  info: { icon: Sparkles, colors: ["#FF974A", "#F4511E"] },
};

export function AppAlert({
  visible,
  title,
  message,
  variant = "info",
  actions,
  onClose,
}: AppAlertProps) {
  const { colors } = useTheme();
  const config = VARIANT_CONFIG[variant];
  const Icon = config.icon;

  const buttons: AppAlertAction[] =
    actions && actions.length > 0
      ? actions
      : [{ text: "Got it", style: "primary" }];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Animated.View entering={FadeIn.duration(180)} style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <Animated.View
          entering={ZoomIn.duration(260).springify().damping(16)}
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <LinearGradient
            colors={config.colors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.iconBadge}
          >
            <Icon size={28} color="#FFFFFF" strokeWidth={2.3} />
          </LinearGradient>

          <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
          <Text style={[styles.message, { color: colors.secondary }]}>
            {message}
          </Text>

          <View
            style={[
              styles.actions,
              buttons.length === 1 && styles.singleAction,
            ]}
          >
            {buttons.map((btn, index) => {
              const isCancel = btn.style === "cancel";
              return (
                <TouchableOpacity
                  key={`${btn.text}-${index}`}
                  activeOpacity={0.85}
                  onPress={() => {
                    onClose();
                    btn.onPress?.();
                  }}
                  style={styles.actionWrap}
                >
                  {isCancel ? (
                    <View
                      style={[
                        styles.cancelBtn,
                        {
                          backgroundColor: colors.background,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[styles.cancelText, { color: colors.text }]}
                      >
                        {btn.text}
                      </Text>
                    </View>
                  ) : (
                    <LinearGradient
                      colors={config.colors}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.primaryBtn}
                    >
                      <Text style={styles.primaryText}>{btn.text}</Text>
                    </LinearGradient>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.52)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 26,
  },
  card: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 26,
    borderWidth: 1,
    paddingHorizontal: 24,
    paddingTop: 26,
    paddingBottom: 22,
    alignItems: "center",
    elevation: 12,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
  },
  iconBadge: {
    width: 62,
    height: 62,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  title: {
    fontSize: 19,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 8,
  },
  message: {
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
    marginBottom: 22,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
  },
  singleAction: {
    justifyContent: "center",
  },
  actionWrap: {
    flex: 1,
  },
  primaryBtn: {
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  cancelBtn: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1.2,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelText: {
    fontSize: 14,
    fontWeight: "700",
  },
});
