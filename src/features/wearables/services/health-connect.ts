import { Platform } from "react-native";
import type { Permission } from "react-native-health-connect";

export const WEARABLE_READ_PERMISSIONS = [
  { accessType: "read", recordType: "HeartRate" },
  { accessType: "read", recordType: "OxygenSaturation" },
  { accessType: "read", recordType: "Steps" },
  { accessType: "read", recordType: "ActiveCaloriesBurned" },
  { accessType: "read", recordType: "Distance" },
  { accessType: "read", recordType: "SleepSession" },
  { accessType: "read", recordType: "ExerciseSession" },
] as const satisfies readonly Permission[];

export type WearableReadRecordType = (typeof WEARABLE_READ_PERMISSIONS)[number]["recordType"];

export type HealthConnectInitializationResult =
  | { status: "ready" }
  | { status: "unsupported-platform" }
  | { status: "unavailable" }
  | { status: "provider-update-required" }
  | { status: "initialization-failed" };

/** Checks provider availability and initializes the native client without requesting permissions. */
export async function initializeHealthConnect(): Promise<HealthConnectInitializationResult> {
  if (Platform.OS !== "android") {
    return { status: "unsupported-platform" };
  }

  try {
    const healthConnect = await import("react-native-health-connect");
    const availability = await healthConnect.getSdkStatus();

    if (availability === healthConnect.SdkAvailabilityStatus.SDK_UNAVAILABLE) {
      return { status: "unavailable" };
    }

    if (
      availability ===
      healthConnect.SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED
    ) {
      return { status: "provider-update-required" };
    }

    if (availability !== healthConnect.SdkAvailabilityStatus.SDK_AVAILABLE) {
      return { status: "initialization-failed" };
    }

    const initialized = await healthConnect.initialize();
    return initialized ? { status: "ready" } : { status: "initialization-failed" };
  } catch {
    // Keep native/provider errors out of logs and expose only a safe status to the UI.
    return { status: "initialization-failed" };
  }
}

export interface HealthConnectPermissionSnapshot {
  initialization: HealthConnectInitializationResult;
  granted: WearableReadRecordType[];
}

/** Reads the current Health Connect permission state; it never assumes consent. */
export async function getHealthConnectPermissionSnapshot(): Promise<HealthConnectPermissionSnapshot> {
  const initialization = await initializeHealthConnect();
  if (initialization.status !== "ready") {
    return { initialization, granted: [] };
  }

  try {
    const healthConnect = await import("react-native-health-connect");
    const permissions = await healthConnect.getGrantedPermissions();
    const granted = new Set(
      permissions
        .filter((permission) => permission.accessType === "read")
        .map((permission) => permission.recordType)
    );

    return {
      initialization,
      granted: WEARABLE_READ_PERMISSIONS
        .map((permission) => permission.recordType)
        .filter((recordType) => granted.has(recordType)),
    };
  } catch {
    return { initialization: { status: "initialization-failed" }, granted: [] };
  }
}

/** Requests only the approved read permissions, then re-reads actual granted state. */
export async function requestHealthConnectReadPermissions(): Promise<HealthConnectPermissionSnapshot> {
  const initialization = await initializeHealthConnect();
  if (initialization.status !== "ready") {
    return { initialization, granted: [] };
  }

  try {
    const healthConnect = await import("react-native-health-connect");
    await healthConnect.requestPermission([...WEARABLE_READ_PERMISSIONS]);
    return getHealthConnectPermissionSnapshot();
  } catch {
    return { initialization: { status: "initialization-failed" }, granted: [] };
  }
}

export async function openHealthConnectSettings(): Promise<boolean> {
  if (Platform.OS !== "android") return false;

  try {
    const healthConnect = await import("react-native-health-connect");
    healthConnect.openHealthConnectSettings();
    return true;
  } catch {
    return false;
  }
}
