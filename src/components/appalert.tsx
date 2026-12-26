import React, { useEffect, useRef, useState } from "react";
import { Alert, AlertButton, Animated, Modal, StyleSheet, Text, View } from "react-native";
import { BellRing } from "lucide-react-native";
import { useTheme } from "@/constants/themecontext";
import { PressableScale } from "@/components/animated";
import { addNotification } from "@/utils/notifications";

type Item = { title: string; message?: string; buttons?: AlertButton[] };
let listener: ((item: Item) => void) | null = null;
const nativeAlert = Alert.alert;

export function showAlert(title: string, message?: string, buttons?: AlertButton[]) {
  addNotification(title, message);
  if (listener) listener({ title, message, buttons });
  else nativeAlert(title, message, buttons);
}

// Every existing Alert.alert call in the app now uses this design
Alert.alert = showAlert;

export function AppAlert() {
  const { colors } = useTheme();
  const [items, setItems] = useState<Item[]>([]);
  const pop = useRef(new Animated.Value(0)).current;
  const current = items[0];

  useEffect(() => {
    listener = (item) => setItems((old) => [...old, item]);
    return () => {
      listener = null;
    };
  }, []);

  useEffect(() => {
    if (!current) return;
    pop.setValue(0);
    Animated.spring(pop, { toValue: 1, friction: 6, useNativeDriver: true }).start();
  }, [current, pop]);

  const press = (button: AlertButton) => {
    setItems((old) => old.slice(1));
    button.onPress?.();
  };
  const buttons = current?.buttons?.length ? current.buttons : [{ text: "OK" }];

  return (
    <Modal visible={!!current} transparent animationType="fade" statusBarTranslucent onRequestClose={() => press({})}>
      <View style={s.backdrop}>
        <Animated.View style={[s.card, { backgroundColor: colors.card, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }] }]}>
          <View style={[s.icon, { backgroundColor: colors.orange + "20" }]}>
            <BellRing color={colors.orange} size={28} />
          </View>
          <Text style={[s.title, { color: colors.text }]}>{current?.title}</Text>
          {current?.message ? <Text style={[s.message, { color: colors.secondary }]}>{current.message}</Text> : null}
          <View style={s.buttons}>
            {buttons.map((b, i) => {
              const soft = b.style === "cancel";
              return (
                <PressableScale key={i} onPress={() => press(b)} style={[s.button, { backgroundColor: soft ? colors.muted : b.style === "destructive" ? colors.danger : colors.orange }]}>
                  <Text style={{ color: soft ? colors.text : "#FFF", fontWeight: "800", textAlign: "center" }}>{b.text ?? "OK"}</Text>
                </PressableScale>
              );
            })}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "#00000080", alignItems: "center", justifyContent: "center", padding: 28 },
  card: { width: "100%", maxWidth: 360, borderRadius: 26, padding: 22, alignItems: "center", elevation: 12 },
  icon: { width: 60, height: 60, borderRadius: 30, alignItems: "center", justifyContent: "center", marginBottom: 14 },
  title: { fontSize: 18, fontWeight: "900", textAlign: "center" },
  message: { textAlign: "center", marginTop: 8, lineHeight: 20 },
  buttons: { flexDirection: "row", gap: 10, marginTop: 20, alignSelf: "stretch" },
  button: { flex: 1, padding: 13, borderRadius: 14 },
});