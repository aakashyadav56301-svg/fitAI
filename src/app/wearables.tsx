import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronRight,
  CircleHelp,
  HeartPulse,
  ShieldCheck,
  Watch,
} from "lucide-react-native";
import { useTheme } from "@/constants/themecontext";
import {
  getHealthConnectPermissionSnapshot,
  openHealthConnectSettings,
  requestHealthConnectReadPermissions,
  WEARABLE_READ_PERMISSIONS,
  type HealthConnectPermissionSnapshot,
  type HealthConnectInitializationResult,
  type WearableReadRecordType,
} from "@/features/wearables/services/health-connect";
import {
  clearWearableCache,
  disconnectWearableAccessInFitAI,
  readWearableAccessEnabled,
  readWearableCache,
  reconnectWearableAccessInFitAI,
  writeWearableCache,
} from "@/features/wearables/services/wearable-cache";
import { readWearableHealthData } from "@/features/wearables/services/health-data";
import type { HealthMetric, WearableHealthDataSnapshot } from "@/features/wearables/types";

const METRICS: { type: WearableReadRecordType; label: string }[] = [
  { type: "HeartRate", label: "Heart rate" },
  { type: "OxygenSaturation", label: "Oxygen saturation" },
  { type: "Steps", label: "Steps" },
  { type: "ActiveCaloriesBurned", label: "Active calories" },
  { type: "Distance", label: "Distance" },
  { type: "SleepSession", label: "Sleep" },
  { type: "ExerciseSession", label: "Exercise sessions" },
];

const HEALTH_CONNECT_PLAY_STORE =
  "https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata";

export default function WearablesScreen() {
  const { colors } = useTheme();
  const [snapshot, setSnapshot] = useState<HealthConnectPermissionSnapshot | null>(null);
  const [checking, setChecking] = useState(true);
  const [requesting, setRequesting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [cachedSnapshot, setCachedSnapshot] = useState<WearableHealthDataSnapshot | null>(null);
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(null);
  const [cacheLoading, setCacheLoading] = useState(true);
  const [cacheError, setCacheError] = useState(false);
  const [accessEnabled, setAccessEnabled] = useState(true);
  const [cacheBusy, setCacheBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncMessageError, setSyncMessageError] = useState(false);

  const refreshCache = useCallback(async () => {
    setCacheLoading(true);
    const [cacheResult, accessResult] = await Promise.all([readWearableCache(), readWearableAccessEnabled()]);
    setCacheError(cacheResult.status === "storage-error" || cacheResult.status === "invalid" || accessResult.status !== "loaded");
    if (cacheResult.status === "loaded") {
      setCachedSnapshot(cacheResult.cache?.snapshot ?? null);
      setLastSyncAt(cacheResult.cache?.lastSuccessfulSyncAt ?? null);
    }
    if (accessResult.status === "loaded") setAccessEnabled(accessResult.enabled);
    setCacheLoading(false);
  }, []);

  const refreshPermissions = useCallback(async () => {
    setChecking(true);
    const result = await getHealthConnectPermissionSnapshot();
    setSnapshot(result);
    setChecking(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let focused = true;
      const refresh = async () => {
        setChecking(true);
        const result = await getHealthConnectPermissionSnapshot();
        if (focused) {
          setSnapshot(result);
          setChecking(false);
        }
      };
      void refresh();
      void refreshCache();

      const subscription = AppState.addEventListener("change", (state) => {
        if (state === "active") void refresh();
      });

      return () => {
        focused = false;
        subscription.remove();
      };
    }, [refreshCache])
  );

  const toggleFitAiAccess = async () => {
    setCacheBusy(true);
    const result = accessEnabled ? await disconnectWearableAccessInFitAI() : await reconnectWearableAccessInFitAI();
    if (result === "saved") setAccessEnabled(!accessEnabled);
    else setCacheError(true);
    setCacheBusy(false);
  };

  const clearCache = async () => {
    setCacheBusy(true);
    const result = await clearWearableCache();
    if (result === "cleared") {
      setCachedSnapshot(null);
      setLastSyncAt(null);
      setMessage("FitAI's saved wearable readings were cleared.");
    } else setCacheError(true);
    setCacheBusy(false);
  };

  const syncWearableData = async () => {
    if (cacheBusy || checking || requesting || cacheLoading) return;
    setCacheBusy(true);
    setSyncing(true);
    setSyncMessage(null);
    setSyncMessageError(false);

    try {
      const access = await readWearableAccessEnabled();
      if (access.status !== "loaded") {
        setSyncMessageError(true);
        setSyncMessage("FitAI could not verify its local wearable access setting. No Health Connect data was read.");
        return;
      }
      setAccessEnabled(access.enabled);
      if (!access.enabled) {
        setSyncMessage("Wearable access is paused in FitAI. Resume access before syncing.");
        return;
      }

      const nextSnapshot = await readWearableHealthData();
      if (nextSnapshot.providerStatus !== "ready") {
        setSyncMessageError(true);
        setSyncMessage("Health Connect is unavailable or needs attention. No new readings were saved.");
        return;
      }
      const hasReadableMetric = Object.values(nextSnapshot.metricStatus).some((item) => item.status !== "permission-not-granted");
      if (!hasReadableMetric) {
        setSyncMessage("No Health Connect read permissions are granted. Grant access before syncing.");
        return;
      }

      const syncedAt = new Date().toISOString();
      const writeResult = await writeWearableCache(nextSnapshot, syncedAt);
      if (writeResult !== "saved") {
        setSyncMessageError(true);
        setSyncMessage("Health Connect was read, but FitAI could not save the new readings. Your previous saved data remains available.");
        return;
      }

      setCachedSnapshot(nextSnapshot);
      setLastSyncAt(syncedAt);
      setCacheError(false);
      const failed = Object.values(nextSnapshot.metricStatus).filter((item) => item.status === "read-failed" || item.status === "provider-unavailable").length;
      const denied = Object.values(nextSnapshot.metricStatus).filter((item) => item.status === "permission-not-granted").length;
      const details = [
        failed > 0 ? `${failed} metric ${failed === 1 ? "read" : "reads"} failed` : "",
        denied > 0 ? `${denied} ${denied === 1 ? "permission" : "permissions"} not granted` : "",
      ].filter(Boolean).join("; ");
      setSyncMessage(details ? `Sync saved with partial data: ${details}.` : "Wearable data synchronized and saved on this device.");
      setSyncMessageError(failed > 0);
    } catch {
      setSyncMessageError(true);
      setSyncMessage("FitAI could not complete the Health Connect read. Your previously saved data was kept.");
    } finally {
      setSyncing(false);
      setCacheBusy(false);
    }
  };

  const requestPermissions = async () => {
    setRequesting(true);
    setMessage(null);
    const result = await requestHealthConnectReadPermissions();
    setSnapshot(result);
    setRequesting(false);

    if (result.initialization.status !== "ready") {
      setMessage(initializationMessage(result.initialization));
      return;
    }
    if (result.granted.length === WEARABLE_READ_PERMISSIONS.length) {
      setMessage("Health data permissions are ready in FitAI.");
    } else if (result.granted.length > 0) {
      setMessage(`Access granted for ${result.granted.length} of ${WEARABLE_READ_PERMISSIONS.length} data types. You can change this any time in Health Connect settings.`);
    } else {
      setMessage("No data permissions were granted. You can try again or manage access in Health Connect settings.");
    }
  };

  const openSettings = async () => {
    const opened = await openHealthConnectSettings();
    if (!opened) setMessage("Health Connect settings could not be opened. Open them from your Android device settings.");
  };

  const installOrUpdateHealthConnect = async () => {
    try {
      await Linking.openURL(HEALTH_CONNECT_PLAY_STORE);
    } catch {
      setMessage("Open the Play Store and install or update Health Connect, then return here.");
    }
  };

  const status = snapshot?.initialization.status;
  const grantedCount = snapshot?.granted.length ?? 0;
  const allGranted = grantedCount === WEARABLE_READ_PERMISSIONS.length;
  const ready = status === "ready";
  const statusLabel = !ready
    ? status === "unavailable" || status === "provider-update-required"
      ? "Health Connect needs attention"
      : status === "unsupported-platform"
        ? "Android only"
        : "Checking availability"
    : allGranted
      ? "Access connected"
      : grantedCount > 0
        ? "Partially connected"
        : "Not connected";
  const SyncIcon = syncMessageError ? AlertCircle : Check;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          style={[styles.back, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <ArrowLeft color={colors.text} size={21} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Wearables</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.hero, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.heroIcon, { backgroundColor: colors.orange + "1A" }]}>
            <Watch color={colors.orange} size={28} />
          </View>
          <Text style={[styles.title, { color: colors.text }]}>Your wearable data, in one place</Text>
          <Text style={[styles.body, { color: colors.secondary }]}>
            Pair your band or watch with its official companion app first. FitAI can then read the health data that app shares through Android Health Connect.
          </Text>
          <View style={[styles.statusRow, { backgroundColor: colors.cardLight }]}>
            <View style={[styles.statusDot, { backgroundColor: ready ? (allGranted ? colors.green : colors.orange) : colors.secondary }]} />
            <Text style={[styles.statusText, { color: colors.text }]}>{statusLabel}</Text>
            {checking && <ActivityIndicator size="small" color={colors.orange} />}
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.cardHeading}>
            <View style={[styles.smallIcon, { backgroundColor: colors.orange + "1A" }]}><Activity color={colors.orange} size={19} /></View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Wearable dashboard</Text>
              <Text style={[styles.caption, { color: colors.secondary }]}>Saved on this device · Health Connect</Text>
            </View>
          </View>
          <Text style={[styles.caption, { color: colors.secondary, marginBottom: 10 }]}>Last synchronized: {lastSyncAt ? formatDate(lastSyncAt) : "Not yet synchronized"}</Text>
          <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled: cacheBusy || checking || requesting || cacheLoading, busy: syncing }} disabled={cacheBusy || checking || requesting || cacheLoading} onPress={syncWearableData} style={[styles.primaryButton, { backgroundColor: colors.orange, opacity: cacheBusy || checking || requesting || cacheLoading ? 0.6 : 1 }]}>
            {syncing ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Text style={styles.primaryLabel}>Sync now</Text>}{!syncing && <ChevronRight color="#FFFFFF" size={18} />}
          </TouchableOpacity>
          {syncMessage && <View style={[styles.notice, { backgroundColor: syncMessageError ? colors.orange + "12" : colors.green + "12" }]}><SyncIcon color={syncMessageError ? colors.orange : colors.green} size={17} /><Text style={[styles.noticeText, { color: colors.text }]}>{syncMessage}</Text></View>}

          {cacheLoading ? <View style={styles.centerState}><ActivityIndicator color={colors.orange} /><Text style={[styles.caption, { color: colors.secondary }]}>Loading saved readings…</Text></View> : cacheError ? (
            <View style={[styles.notice, { backgroundColor: colors.danger + "12" }]}><AlertCircle color={colors.danger} size={18} /><Text style={[styles.noticeText, { color: colors.text }]}>FitAI could not read its saved wearable data. Try reopening this screen.</Text></View>
          ) : checking ? <View style={styles.centerState}><ActivityIndicator color={colors.orange} /><Text style={[styles.caption, { color: colors.secondary }]}>Checking Health Connect access…</Text></View> : !ready ? (
            <View style={[styles.notice, { backgroundColor: colors.orange + "12" }]}><AlertCircle color={colors.orange} size={18} /><Text style={[styles.noticeText, { color: colors.text }]}>Health Connect is unavailable. Check its installation or update status above.</Text></View>
          ) : !accessEnabled ? (
            <View style={[styles.notice, { backgroundColor: colors.cardLight }]}><CircleHelp color={colors.secondary} size={18} /><Text style={[styles.noticeText, { color: colors.text }]}>Wearable access is paused in FitAI. Your Health Connect permissions are unchanged.</Text></View>
          ) : grantedCount === 0 ? (
            <View style={[styles.notice, { backgroundColor: colors.orange + "12" }]}><AlertCircle color={colors.orange} size={18} /><Text style={[styles.noticeText, { color: colors.text }]}>Health Connect read permissions have not been granted. Connect or review access below to load readings.</Text></View>
          ) : cachedSnapshot ? (
            <>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Today · {cachedSnapshot.today.localDate}</Text>
              <View style={styles.metricGrid}>
                {todayMetrics(cachedSnapshot).map((item) => <View key={item.label} style={[styles.metricTile, { backgroundColor: colors.cardLight }]}><Text style={[styles.metricValue, { color: colors.text }]}>{item.value}</Text><Text style={[styles.metricLabel, { color: colors.secondary }]}>{item.label}</Text></View>)}
              </View>
              {cachedSnapshot.recentHistory.length > 0 && <>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent readings</Text>
                {cachedSnapshot.recentHistory.slice(0, 8).map((metric) => <HistoryRow key={`${metric.type}-${metric.id}`} metric={metric} colors={colors} />)}
              </>}
            </>
          ) : <View style={[styles.notice, { backgroundColor: colors.cardLight }]}><CircleHelp color={colors.secondary} size={18} /><Text style={[styles.noticeText, { color: colors.text }]}>No saved readings yet. Connect Health Connect and sync to see data here.</Text></View>}

          <View style={[styles.manageRow, { borderTopColor: colors.border }]}>
            <TouchableOpacity disabled={cacheBusy} onPress={toggleFitAiAccess} style={styles.manageButton}><Text style={[styles.manageText, { color: colors.orange }]}>{accessEnabled ? "Pause in FitAI" : "Resume in FitAI"}</Text></TouchableOpacity>
            <TouchableOpacity disabled={cacheBusy || cacheLoading || !cachedSnapshot} onPress={clearCache} style={styles.manageButton}><Text style={[styles.manageText, { color: cachedSnapshot ? colors.danger : colors.secondary }]}>Clear saved data</Text></TouchableOpacity>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.cardHeading}>
            <View style={[styles.smallIcon, { backgroundColor: colors.green + "1A" }]}>
              <ShieldCheck color={colors.green} size={19} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Health Connect permissions</Text>
              <Text style={[styles.caption, { color: colors.secondary }]}>
                {ready
                  ? `${grantedCount} of ${WEARABLE_READ_PERMISSIONS.length} read permissions granted`
                  : "Checking provider and current access"}
              </Text>
            </View>
          </View>

          {METRICS.map((metric) => {
            const granted = snapshot?.granted.includes(metric.type) ?? false;
            return (
              <View key={metric.type} style={[styles.permissionRow, { borderTopColor: colors.border }]}>
                <Text style={[styles.permissionLabel, { color: colors.text }]}>{metric.label}</Text>
                <View style={[styles.permissionBadge, { backgroundColor: granted ? colors.green + "1A" : colors.cardLight }]}>
                  {granted ? <Check size={13} color={colors.green} /> : <Text style={{ color: colors.secondary, fontSize: 11 }}>Not allowed</Text>}
                  {granted && <Text style={{ color: colors.green, fontSize: 11, fontWeight: "700" }}>Allowed</Text>}
                </View>
              </View>
            );
          })}

          {!ready && status && status !== "unsupported-platform" && (
            <View style={[styles.notice, { backgroundColor: colors.orange + "12" }]}>
              <AlertCircle color={colors.orange} size={18} />
              <Text style={[styles.noticeText, { color: colors.text }]}>
                {status === "unavailable"
                  ? "Health Connect is not available on this device. Install it from Google Play, then return to FitAI."
                  : status === "provider-update-required"
                    ? "Health Connect needs an update before FitAI can connect."
                    : status === "initialization-failed"
                      ? "FitAI could not initialize Health Connect. Check that it is installed and up to date, then retry."
                      : "Health Connect is available on Android devices only."}
              </Text>
            </View>
          )}

          {status === "unsupported-platform" && (
            <View style={[styles.notice, { backgroundColor: colors.cardLight }]}>
              <CircleHelp color={colors.secondary} size={18} />
              <Text style={[styles.noticeText, { color: colors.text }]}>
                Wearable integration is available in FitAI on Android only.
              </Text>
            </View>
          )}

          {message && (
            <View style={[styles.notice, { backgroundColor: colors.cardLight }]}>
              <CircleHelp color={colors.orange} size={18} />
              <Text style={[styles.noticeText, { color: colors.text }]}>{message}</Text>
            </View>
          )}

          {ready && !allGranted ? (
            <PrimaryButton
              label={grantedCount > 0 ? "Review permissions" : "Connect wearable"}
              loading={requesting}
              disabled={checking}
              onPress={requestPermissions}
              colors={colors}
            />
          ) : !ready && status !== "unsupported-platform" ? (
            <PrimaryButton
              label={status === "initialization-failed" ? "Try again" : status === "provider-update-required" ? "Update Health Connect" : "Get Health Connect"}
              loading={requesting}
              disabled={checking || requesting}
              onPress={status === "initialization-failed" ? refreshPermissions : installOrUpdateHealthConnect}
              colors={colors}
            />
          ) : null}

          {ready && (
            <TouchableOpacity
              accessibilityRole="button"
              onPress={openSettings}
              style={[styles.settingsButton, { borderColor: colors.border }]}
            >
              <Text style={[styles.settingsText, { color: colors.text }]}>Manage access in Health Connect</Text>
              <ChevronRight color={colors.secondary} size={18} />
            </TouchableOpacity>
          )}
        </View>

        <View style={[styles.infoCard, { backgroundColor: colors.cardLight }]}>
          <View style={[styles.smallIcon, { backgroundColor: colors.orange + "1A" }]}>
            <HeartPulse color={colors.orange} size={18} />
          </View>
          <View style={{ flex: 1, gap: 5 }}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Where the data comes from</Text>
            <Text style={[styles.bodySmall, { color: colors.secondary }]}>
              Health Connect is a shared data store, not a wearable pairing tool. FitAI cannot tell which device is paired. Available data depends on the wearable, its companion app, Android version, and what that app writes to Health Connect.
            </Text>
            <Text style={[styles.bodySmall, { color: colors.secondary }]}>
              If access is granted but no readings appear, sync your wearable in its companion app and check that it shares those data types with Health Connect. Some devices or metrics may not be supported.
            </Text>
          </View>
        </View>

        <View style={styles.footerNote}>
          <Activity color={colors.secondary} size={15} />
          <Text style={[styles.footerText, { color: colors.secondary }]}>
            FitAI requests read access only. Your wearable continues syncing through its companion app.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString() : "Unavailable";
}

function todayMetrics(snapshot: WearableHealthDataSnapshot): { label: string; value: string }[] {
  const day = snapshot.today;
  const result: { label: string; value: string }[] = [];
  if (day.heartRateAverageBpm !== null) result.push({ label: "Avg heart rate", value: `${Math.round(day.heartRateAverageBpm)} bpm` });
  if (day.spo2LatestPercent !== null) result.push({ label: "Latest SpO₂", value: `${day.spo2LatestPercent.toFixed(1)}%` });
  if (day.steps !== null) result.push({ label: "Steps", value: Math.round(day.steps).toLocaleString() });
  if (day.activeCaloriesKcal !== null) result.push({ label: "Active calories", value: `${Math.round(day.activeCaloriesKcal)} kcal` });
  if (day.distanceMeters !== null) result.push({ label: "Distance", value: day.distanceMeters >= 1000 ? `${(day.distanceMeters / 1000).toFixed(2)} km` : `${Math.round(day.distanceMeters)} m` });
  if (day.sleepSessionDurationMinutes !== null) result.push({ label: "Sleep session", value: formatDuration(day.sleepSessionDurationMinutes) });
  if (day.exerciseSessionCount !== null) result.push({ label: "Exercise sessions", value: String(day.exerciseSessionCount) });
  return result;
}

function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainder = Math.round(minutes % 60);
  return hours ? `${hours}h ${remainder}m` : `${remainder}m`;
}

function historyLabel(metric: HealthMetric): string {
  switch (metric.type) {
    case "heart_rate": return `${Math.round(metric.value)} bpm · heart rate`;
    case "spo2": return `${metric.value.toFixed(1)}% · oxygen saturation`;
    case "steps": return `${Math.round(metric.value).toLocaleString()} steps`;
    case "active_calories": return `${Math.round(metric.value)} kcal · active calories`;
    case "distance": return `${metric.value >= 1000 ? `${(metric.value / 1000).toFixed(2)} km` : `${Math.round(metric.value)} m`} · distance`;
    case "sleep": return `${formatDuration(metric.value)} · sleep session`;
    case "exercise": return `${metric.value || "Exercise"} · ${formatDuration(metric.durationSeconds / 60)}`;
  }
}

function HistoryRow({ metric, colors }: { metric: HealthMetric; colors: ReturnType<typeof useTheme>["colors"] }) {
  return <View style={[styles.historyRow, { borderTopColor: colors.border }]}><View style={{ flex: 1 }}><Text style={[styles.historyTitle, { color: colors.text }]}>{historyLabel(metric)}</Text><Text style={[styles.caption, { color: colors.secondary }]}>{formatDate(metric.startTime)}</Text></View></View>;
}

function initializationMessage(result: HealthConnectInitializationResult): string {
  switch (result.status) {
    case "unavailable": return "Install Health Connect, then try again.";
    case "provider-update-required": return "Update Health Connect, then try again.";
    case "unsupported-platform": return "Wearable access is available in FitAI on Android only.";
    default: return "Health Connect could not be initialized. Try again.";
  }
}

function PrimaryButton({
  label,
  loading,
  disabled,
  onPress,
  colors,
}: {
  label: string;
  loading: boolean;
  disabled: boolean;
  onPress: () => void;
  colors: ReturnType<typeof useTheme>["colors"];
}) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={[styles.primaryButton, { backgroundColor: colors.orange, opacity: disabled ? 0.6 : 1 }]}
    >
      {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryLabel}>{label}</Text>}
      {!loading && <ChevronRight color="#FFFFFF" size={18} />}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { height: 58, paddingHorizontal: 18, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  back: { width: 44, height: 44, borderRadius: 14, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 20, fontWeight: "900" },
  content: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 34, gap: 14 },
  hero: { borderWidth: 1, borderRadius: 24, padding: 20, gap: 12 },
  heroIcon: { width: 52, height: 52, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 23, lineHeight: 29, fontWeight: "900" },
  body: { fontSize: 13, lineHeight: 19, fontWeight: "500" },
  statusRow: { minHeight: 38, borderRadius: 13, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start" },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 12, fontWeight: "800" },
  card: { borderWidth: 1, borderRadius: 22, padding: 16 },
  cardHeading: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 },
  smallIcon: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  cardTitle: { fontSize: 14, fontWeight: "900" },
  caption: { marginTop: 3, fontSize: 11, fontWeight: "600" },
  permissionRow: { minHeight: 42, borderTopWidth: StyleSheet.hairlineWidth, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  permissionLabel: { fontSize: 12, fontWeight: "700" },
  permissionBadge: { minWidth: 74, minHeight: 24, paddingHorizontal: 8, borderRadius: 9, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4 },
  notice: { marginTop: 12, borderRadius: 13, padding: 12, flexDirection: "row", alignItems: "flex-start", gap: 9 },
  noticeText: { flex: 1, fontSize: 12, lineHeight: 18, fontWeight: "600" },
  primaryButton: { minHeight: 48, borderRadius: 15, marginTop: 14, paddingHorizontal: 15, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  primaryLabel: { color: "#FFFFFF", fontSize: 13, fontWeight: "900" },
  settingsButton: { minHeight: 44, borderTopWidth: StyleSheet.hairlineWidth, marginTop: 10, paddingTop: 10, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  settingsText: { fontSize: 12, fontWeight: "800" },
  infoCard: { borderRadius: 20, padding: 15, flexDirection: "row", alignItems: "flex-start", gap: 10 },
  centerState: { padding: 20, alignItems: "center", gap: 8 },
  sectionTitle: { marginTop: 18, marginBottom: 9, fontSize: 13, fontWeight: "900" },
  metricGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  metricTile: { width: "48%", minHeight: 66, borderRadius: 13, padding: 10, justifyContent: "center", gap: 4 },
  metricValue: { fontSize: 15, fontWeight: "900" },
  metricLabel: { fontSize: 10, fontWeight: "700" },
  historyRow: { minHeight: 46, borderTopWidth: StyleSheet.hairlineWidth, justifyContent: "center", paddingVertical: 7 },
  historyTitle: { fontSize: 12, fontWeight: "800" },
  manageRow: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 14, paddingTop: 10, flexDirection: "row", justifyContent: "space-between", gap: 8 },
  manageButton: { minHeight: 34, justifyContent: "center" },
  manageText: { fontSize: 11, fontWeight: "800" },
  bodySmall: { fontSize: 11, lineHeight: 17, fontWeight: "500" },
  footerNote: { paddingHorizontal: 3, flexDirection: "row", alignItems: "center", gap: 8 },
  footerText: { flex: 1, fontSize: 10, lineHeight: 15, fontWeight: "600" },
});
