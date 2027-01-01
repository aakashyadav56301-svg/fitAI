import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AppState,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import {
  PoseCameraView,
  requestCameraPermission,
  type PoseFailure,
} from "@yosefsabag/mediapipe-pose";
import { ArrowLeft, Camera, Settings } from "lucide-react-native";
import { useTheme } from "@/constants/themecontext";
import { usePoseDetection } from "@/features/posture-detection/hooks/usePoseDetection";
import { LiveSkeleton } from "@/features/posture-detection/components/LiveSkeleton";
import { ReferenceSkeleton } from "@/features/posture-detection/components/ReferenceSkeleton";
import {
  SQUAT_REFERENCE,
  SQUAT_REFERENCE_PHASES,
  type SquatReferencePhase,
} from "@/features/posture-detection/data/squatReference";
import { useSquatAnalysis } from "@/features/posture-detection/hooks/useSquatAnalysis";
import { useRepCounter } from "@/features/posture-detection/hooks/useRepCounter";
import { useWorkoutSession, type WorkoutSessionSummary } from "@/features/posture-detection/hooks/useWorkoutSession";
import { WorkoutControls } from "@/features/posture-detection/components/WorkoutControls";
import {
  savePostureWorkoutSummary,
  syncPendingPostureWorkouts,
  type PostureWorkoutSaveResult,
} from "@/features/posture-detection/services/postureWorkoutService";

type Permission = "unknown" | "granted" | "denied";

const failureMessage: Record<PoseFailure["reason"], string> = {
  cameraPermission: "Camera access is blocked. Allow it in your device settings to continue.",
  modelLoad: "The pose camera could not initialize its on-device model.",
  cameraRuntime: "The camera stopped unexpectedly. Try reopening this screen.",
  cameraConfiguration: "This device could not configure the camera.",
  inferenceRuntime: "The camera is open, but pose detection encountered an error.",
  nativeViewInitialization: "The camera view could not start on this device.",
  unreadableEvent: "The camera returned an unreadable event. Try reopening this screen.",
};

export default function PostureWorkoutScreen() {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const [appActive, setAppActive] = useState(AppState.currentState === "active");
  const [permission, setPermission] = useState<Permission>("unknown");
  const [previewSize, setPreviewSize] = useState({ width: 0, height: 0 });
  const [referenceSelection, setReferenceSelection] = useState<SquatReferencePhase | "auto">("auto");
  const [summary, setSummary] = useState<WorkoutSessionSummary | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "pending" | "local-error">("idle");
  const [saveMessage, setSaveMessage] = useState("");
  const permissionRequest = useRef(false);
  const detection = usePoseDetection({
    enabled: focused && appActive && permission === "granted",
    uiUpdateIntervalMs: 100,
  });
  const { reset, onPoseFrame, onPoseFailure, latestSmoothedFrameRef } = detection;
  const failure = detection.failure;
  const personVisible = detection.snapshot?.hasVisiblePerson ?? false;
  const squat = useSquatAnalysis({
    enabled: focused && appActive && permission === "granted",
    uiUpdateIntervalMs: 100,
  });
  const { analysis: squatAnalysis, onPoseFrame: onSquatPoseFrame, reset: resetSquat } = squat;
  const session = useWorkoutSession();
  const {
    status: sessionStatus,
    elapsedSeconds,
    start: startSession,
    pause: pauseSession,
    resume: resumeSession,
    finish: finishSession,
    recordAnalysis,
  } = session;
  const repCounter = useRepCounter(sessionStatus === "running");
  const { count: repCount, onAnalysis: onRepAnalysis, reset: resetReps, resetCycle: resetRepCycle } = repCounter;
  const referencePhase = referenceSelection === "auto"
    ? (squatAnalysis.phase === "unknown" ? "standing" : squatAnalysis.phase)
    : referenceSelection;

  const handlePoseFrame = useCallback((frame: Parameters<typeof onPoseFrame>[0]) => {
    onPoseFrame(frame);
    const analysis = onSquatPoseFrame(latestSmoothedFrameRef.current ?? frame);
    if (analysis) {
      recordAnalysis(analysis);
      onRepAnalysis(analysis);
    }
  }, [latestSmoothedFrameRef, onPoseFrame, onRepAnalysis, onSquatPoseFrame, recordAnalysis]);

  const handlePoseFailure = useCallback((nextFailure: PoseFailure) => {
    onPoseFailure(nextFailure);
    resetSquat();
  }, [onPoseFailure, resetSquat]);

  const askForCamera = useCallback(async () => {
    if (permissionRequest.current) return;
    permissionRequest.current = true;
    try {
      const result = await requestCameraPermission();
      setPermission(result);
      reset();
      resetSquat();
    } catch {
      setPermission("denied");
      handlePoseFailure({ reason: "cameraPermission" });
    } finally {
      permissionRequest.current = false;
    }
  }, [handlePoseFailure, reset, resetSquat]);

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      if (permission === "unknown") void askForCamera();
      return () => {
        setFocused(false);
        reset();
        resetSquat();
        resetRepCycle();
        pauseSession();
      };
    }, [askForCamera, pauseSession, reset, resetRepCycle, resetSquat, permission]),
  );

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      setAppActive(state === "active");
      if (state !== "active") {
        reset();
        resetSquat();
        resetRepCycle();
      }
    });
    return () => subscription.remove();
  }, [reset, resetRepCycle, resetSquat]);

  useEffect(() => {
    void syncPendingPostureWorkouts().catch(() => undefined);
  }, []);

  const cameraRunning = focused && appActive && permission === "granted" && !failure && sessionStatus !== "paused" && sessionStatus !== "completed";
  const message = failure ? failureMessage[failure.reason] : null;

  const startWorkout = () => {
    setSummary(null);
    setSaveState("idle");
    setSaveMessage("");
    resetReps();
    resetSquat();
    startSession();
  };

  const pauseWorkout = () => {
    resetRepCycle();
    pauseSession();
  };

  const applySaveResult = (result: PostureWorkoutSaveResult) => {
    setSaveState(result.status);
    setSaveMessage(result.status === "saved" ? "Saved to workout history." : result.message);
    if (result.status === "saved") {
      setSummary((current) => current
        ? { ...current, postureAccuracyPercent: result.summary.postureAccuracyPercent }
        : current);
    }
  };

  const endWorkout = () => {
    const completed = finishSession(repCount);
    setSummary(completed);
    setSaveState("saving");
    setSaveMessage("Saving workout summary…");
    void savePostureWorkoutSummary(completed).then(applySaveResult).catch((error: unknown) => {
      setSaveState("local-error");
      setSaveMessage(error instanceof Error ? error.message : "Could not save the summary.");
    });
  };

  const retrySave = () => {
    if (!summary) return;
    setSaveState("saving");
    setSaveMessage("Retrying summary upload…");
    void savePostureWorkoutSummary(summary).then(applySaveResult).catch((error: unknown) => {
      setSaveState("local-error");
      setSaveMessage(error instanceof Error ? error.message : "Could not save the summary.");
    });
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Exit posture camera"
          onPress={() => router.back()}
          style={[styles.iconButton, { backgroundColor: colors.card }]}
        >
          <ArrowLeft color={colors.text} size={21} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={[styles.title, { color: colors.text }]}>Live posture camera</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>Camera stays on your device</Text>
        </View>
      </View>

      <View
        style={[styles.preview, { backgroundColor: "#101419", minHeight: summary ? 180 : 240 }]}
        onLayout={({ nativeEvent }) => {
          const { width, height } = nativeEvent.layout;
          setPreviewSize((current) =>
            current.width === width && current.height === height ? current : { width, height },
          );
        }}
      >
        {permission === "granted" && (
          <PoseCameraView
            style={StyleSheet.absoluteFill}
            isCameraRunning={cameraRunning}
            cameraFacing="front"
            poseModel="lite"
            poseFrameRate={15}
            minPoseDetectionConfidence={0.5}
            minPosePresenceConfidence={0.5}
            minTrackingConfidence={0.5}
            skeletonRendering="hidden"
            onPoseFrame={handlePoseFrame}
            onPoseFailure={handlePoseFailure}
          />
        )}
        {permission === "granted" && !failure && (
          <LiveSkeleton
            frame={detection.snapshot?.frame ?? null}
            width={previewSize.width}
            height={previewSize.height}
            color="#5EF0B5"
          />
        )}

        {(permission !== "granted" || failure) && (
          <View style={styles.overlay}>
            <View style={[styles.cameraIcon, { backgroundColor: colors.orange + "20" }]}>
              <Camera color={colors.orange} size={30} />
            </View>
            <Text style={styles.overlayTitle}>
              {permission === "unknown" ? "Requesting camera access" : "Camera unavailable"}
            </Text>
            <Text style={styles.overlayMessage}>
              {message ??
                (permission === "unknown"
                  ? "Waiting for the Android camera permission prompt."
                  : "Allow camera access to open the live preview.")}
            </Text>
            {permission === "denied" && (
              <View style={styles.actions}>
                <Pressable onPress={() => void askForCamera()} style={[styles.action, { backgroundColor: colors.orange }]}>
                  <Text style={styles.actionText}>Try again</Text>
                </Pressable>
                <Pressable onPress={() => void Linking.openSettings()} style={[styles.action, { backgroundColor: "#303740" }]}>
                  <Settings color="#FFFFFF" size={16} />
                  <Text style={styles.actionText}>Settings</Text>
                </Pressable>
              </View>
            )}
          </View>
        )}

        {permission === "granted" && !failure && (
          <View style={styles.status} pointerEvents="none">
            <View style={[styles.dot, { backgroundColor: personVisible ? "#65D69B" : colors.orange }]} />
            <Text style={styles.statusText}>
              {personVisible
                ? `Pose detected · ${detection.snapshot?.visibleLandmarkCount ?? 0}/33 landmarks`
                : detection.snapshot
                  ? "Move into view so more of your body can be detected"
                  : "Initializing pose detection…"}
            </Text>
          </View>
        )}
      </View>

      <View style={[styles.referenceCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.referenceCopy}>
          <Text style={[styles.referenceEyebrow, { color: colors.orange }]}>SQUAT REFERENCE</Text>
          <Text style={[styles.guidanceTitle, { color: colors.text }]}>{SQUAT_REFERENCE[referencePhase].label}</Text>
          <Text style={[styles.guidanceText, { color: colors.secondary }]}>
            {SQUAT_REFERENCE[referencePhase].guidance}
          </Text>
          <Text style={[styles.formStatus, { color: squatAnalysis.status === "good" ? "#31B879" : squatAnalysis.status === "needs-correction" ? colors.orange : colors.secondary }]}>
            {squatAnalysis.status === "good" ? "Good posture" : squatAnalysis.status === "needs-correction" ? "Adjust your form" : squatAnalysis.status === "ready" ? "Ready" : "Waiting for a clear pose"}
          </Text>
          <Text numberOfLines={2} style={[styles.guidanceText, { color: colors.secondary }]}>
            {squatAnalysis.feedback[0]}
          </Text>
          <View style={styles.phaseButtons}>
            {SQUAT_REFERENCE_PHASES.map((phase) => {
              const selected = referenceSelection === phase;
              return (
                <Pressable
                  key={phase}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => setReferenceSelection(phase)}
                  style={[styles.phaseButton, { backgroundColor: selected ? colors.orange : colors.muted }]}
                >
                  <Text style={[styles.phaseText, { color: selected ? "#FFFFFF" : colors.text }]}>
                    {SQUAT_REFERENCE[phase].label}
                  </Text>
                </Pressable>
              );
            })}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: referenceSelection === "auto" }}
              onPress={() => setReferenceSelection("auto")}
              style={[styles.phaseButton, { backgroundColor: referenceSelection === "auto" ? colors.orange : colors.muted }]}
            >
              <Text style={[styles.phaseText, { color: referenceSelection === "auto" ? "#FFFFFF" : colors.text }]}>Auto</Text>
            </Pressable>
          </View>
        </View>
        <View style={styles.referenceFigure}>
          <ReferenceSkeleton phase={referencePhase} />
        </View>
      </View>

      <WorkoutControls
        status={sessionStatus}
        elapsedSeconds={elapsedSeconds}
        reps={repCount}
        onStart={startWorkout}
        onPause={pauseWorkout}
        onResume={resumeSession}
        onEnd={endWorkout}
      />

      {summary && (
        <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.summaryHeading}>
            <Text style={[styles.summaryTitle, { color: colors.text }]}>Workout complete</Text>
            <Pressable accessibilityRole="button" onPress={() => router.back()}>
              <Text style={[styles.summaryClose, { color: colors.orange }]}>Close</Text>
            </Pressable>
          </View>
          <Text style={[styles.summaryText, { color: colors.secondary }]}>
            {summary.exercise} · {summary.reps} reps · {Math.floor(summary.durationSeconds / 60)}:{String(summary.durationSeconds % 60).padStart(2, "0")}
          </Text>
          <Text style={[styles.summaryText, { color: colors.secondary }]}>
            {summary.postureAccuracyPercent === null
              ? "Posture accuracy unavailable: not enough reliable samples."
              : `Posture accuracy ${summary.postureAccuracyPercent}% · ${summary.correctSamples} good · ${summary.incorrectSamples} corrections`}
          </Text>
          <Text style={[styles.summaryNote, { color: saveState === "saved" ? "#31B879" : colors.secondary }]}>
            {saveState === "saving" ? "Uploading completed statistics…" : saveState === "saved" ? "Saved to your FitAI account." : saveState === "pending" ? "Saved locally and waiting to sync." : saveState === "local-error" ? "Could not sync or store the summary locally." : saveMessage}
          </Text>
          {saveState === "pending" && !!saveMessage && (
            <Text style={[styles.summaryNote, { color: colors.secondary }]} numberOfLines={2}>{saveMessage}</Text>
          )}
          {saveState !== "saved" && saveState !== "saving" && (
            <Pressable accessibilityRole="button" onPress={retrySave} style={[styles.retryButton, { backgroundColor: colors.orange }]}>
              <Text style={styles.actionText}>{saveState === "local-error" ? "Retry save" : "Retry sync"}</Text>
            </Pressable>
          )}
        </View>
      )}

      <View style={[styles.guidance, { backgroundColor: colors.card }]}>
        <Text style={[styles.guidanceTitle, { color: colors.text }]}>Set up your camera</Text>
        <Text style={[styles.guidanceText, { color: colors.secondary }]}>
          Place your phone securely, step back until your full body is in view, and use a well-lit space.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, paddingHorizontal: 16, paddingBottom: 14 },
  header: { minHeight: 66, flexDirection: "row", alignItems: "center", gap: 12 },
  iconButton: { height: 42, width: 42, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  headerText: { flex: 1 },
  title: { fontSize: 18, fontWeight: "900" },
  subtitle: { fontSize: 11, marginTop: 3 },
  preview: { flex: 1, minHeight: 300, borderRadius: 22, overflow: "hidden", position: "relative" },
  overlay: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center", padding: 24 },
  cameraIcon: { height: 60, width: 60, borderRadius: 20, alignItems: "center", justifyContent: "center", marginBottom: 14 },
  overlayTitle: { color: "#FFFFFF", fontSize: 17, fontWeight: "800", textAlign: "center" },
  overlayMessage: { color: "#D1D5DB", fontSize: 12, lineHeight: 18, textAlign: "center", marginTop: 8, maxWidth: 280 },
  actions: { flexDirection: "row", gap: 10, marginTop: 18 },
  action: { minHeight: 42, borderRadius: 13, paddingHorizontal: 15, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 },
  actionText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
  status: { position: "absolute", top: 14, left: 14, flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 9, backgroundColor: "rgba(16,20,25,0.78)" },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { color: "#FFFFFF", fontSize: 11, fontWeight: "700" },
  referenceCard: { minHeight: 178, borderWidth: 1, borderRadius: 18, marginTop: 12, padding: 12, flexDirection: "row", alignItems: "center", gap: 8 },
  referenceCopy: { flex: 1 },
  referenceEyebrow: { fontSize: 9, letterSpacing: 1.2, fontWeight: "900", marginBottom: 4 },
  phaseButtons: { flexDirection: "row", flexWrap: "wrap", gap: 5, marginTop: 9 },
  phaseButton: { minHeight: 28, borderRadius: 10, paddingHorizontal: 8, alignItems: "center", justifyContent: "center" },
  phaseText: { fontSize: 9, fontWeight: "800" },
  formStatus: { fontSize: 10, fontWeight: "900", marginTop: 6 },
  summaryCard: { borderWidth: 1, borderRadius: 16, padding: 13, marginTop: 10 },
  summaryHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  summaryTitle: { fontSize: 14, fontWeight: "900" },
  summaryClose: { fontSize: 11, fontWeight: "800" },
  summaryText: { fontSize: 11, lineHeight: 16, marginTop: 6 },
  summaryNote: { fontSize: 9, lineHeight: 13, marginTop: 5 },
  retryButton: { minHeight: 34, alignSelf: "flex-start", borderRadius: 10, justifyContent: "center", paddingHorizontal: 12, marginTop: 8 },
  referenceFigure: { width: 105, height: 160, borderRadius: 14, backgroundColor: "rgba(255,180,84,0.08)", alignItems: "center", justifyContent: "center" },
  guidance: { padding: 16, borderRadius: 18, marginTop: 14 },
  guidanceTitle: { fontSize: 13, fontWeight: "800" },
  guidanceText: { fontSize: 11, lineHeight: 17, marginTop: 5 },
});
