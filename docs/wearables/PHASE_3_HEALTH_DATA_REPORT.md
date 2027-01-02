# FitAI Wearables — Phase 3 Health Data Report

**Phase:** Phase 3 — Read and normalize Health Connect data  
**Date:** 2027-01-02  
**Objective:** Read the approved records, normalize their timestamps and units, preserve provider metadata, and expose accurate daily and recent-history results.

## Metrics supported

- Heart rate: individual samples in BPM and a separately labeled Health Connect daily average/minimum/maximum/sample count.
- Oxygen saturation: individual samples in percent. No continuous monitoring is inferred.
- Steps: individual interval records and Health Connect's daily total.
- Active calories: interval records and daily total in kilocalories.
- Distance: interval records and daily total in meters.
- Sleep: sleep sessions, numeric stage codes when present, session duration, and asleep-stage duration only when all stages are known and valid.
- Exercise: individual exercise sessions with the Health Connect numeric exercise type and duration.

## Health Connect record types and APIs used

- Record reads: `HeartRate`, `OxygenSaturation`, `Steps`, `ActiveCaloriesBurned`, `Distance`, `SleepSession`, and `ExerciseSession`.
- Daily aggregates: `HeartRate`, `Steps`, `ActiveCaloriesBurned`, and `Distance`.
- The implementation uses the installed `react-native-health-connect@5.2.0` `readRecords` and `aggregateRecord` APIs, including paged record reads and aggregate `dataOrigins`.
- Reads are attempted only for permissions found in the actual current Health Connect grant state. A record type with no grant is reported as `permission-not-granted` and is not queried.

## Data-reading implementation

- Added `readWearableHealthData()` in `src/features/wearables/services/health-data.ts`.
- It returns a current local-calendar-day summary and a default 14-day recent-history window. The history window can be set from 1 to 30 days. Start/end bounds are built at local midnight, then passed to Health Connect as ISO timestamps; the resolved IANA time-zone name and local date are included in the result.
- Heart-rate samples remain individual sample metrics. Daily aggregate values are kept in separate average/minimum/maximum/count summary fields.
- The daily SpO₂ value is the latest individual sample in the local day. Exercise count uses sessions whose start time falls in the local day. Sleep history includes sessions overlapping the local day; the summary selects the most recently ended overlapping session instead of summing potentially conflicting sources.
- Steps, active calories, distance, and heart-rate daily summary values use Health Connect aggregates, which expose the contributing data origins. Detailed history remains record-level.
- `readRecords` pagination follows `pageToken` with a large page size so high-volume sample records can be read across the requested range.

## Normalization, source, and timestamp handling

- Heart rate: BPM, one normalized metric per sample.
- SpO₂: percent, one normalized metric per record.
- Steps: count.
- Active calories: `energy.inKilocalories` as kcal.
- Distance: `distance.inMeters` as meters.
- Sleep: full session interval in minutes; stage-derived asleep minutes are separate and only computed for fully classified, valid, non-overlapping stage intervals. Numeric Health Connect stage codes are preserved without guessing unknown codes.
- Exercise: session interval, duration in seconds, numeric exercise type, and supplied title when present.
- All event times are parsed and normalized to ISO timestamps. Invalid timestamps, reversed/zero-length interval records, non-finite or negative quantities, invalid SpO₂ values, out-of-session sleep stages, and invalid heart-rate samples are skipped.
- `source.id` preserves `metadata.dataOrigin` only when supplied. `lastModifiedAt`, `recordingMethod`, and device metadata are preserved when Health Connect provides them. No source name is synthesized.
- Exact duplicate metrics are removed by type, data origin, timestamp interval, and normalized value; samples without a source origin fall back to Health Connect record-derived IDs. Different data origins remain separate in record history.
- Empty or denied metrics use `null` values and explicit `metricStatus` states instead of displaying unavailable data as zero. Per-metric history read failures are separately reported in `historyReadFailures`.

## Files created

- `src/features/wearables/types.ts`
- `src/features/wearables/services/health-data.ts`
- `docs/wearables/PHASE_3_HEALTH_DATA_REPORT.md`

## Files modified

- None outside the files created above. Phase 2 permission and screen files were not modified in this phase.

## Dependencies and configuration

- No dependency or Android configuration changes.
- The service uses the Phase 1 `react-native-health-connect@5.2.0` package and the Phase 2 permission helpers.

## Tests and results

- Focused TypeScript check covering the Wearables route, normalized types, permission service, and data service — **PASS**. A temporary TypeScript project file limited the check to these sources and was removed after the check.
- ESLint on the same Wearables files — **PASS**, no warnings or errors.
- Full-project TypeScript check — **BLOCKED** by the existing syntax error in untouched `src/components/camera-preview.tsx` at lines 51–52 (`TS1005 ')' expected`, `TS1128 Declaration or statement expected`).
- Health Connect record reads, real data normalization, duplicate scenarios, empty ranges, source overlap, and timezone behavior on a physical device — **NOT TESTED**; no Android device is attached. No Health Connect data fixtures or readings were fabricated.

## Known limitations

- Runtime behavior must be verified with a physical Android device and real Health Connect records.
- Data available depends on actual companion-app writes and granted permissions. In particular, SpO₂ may be occasional samples or unavailable.
- Aggregated daily values use Health Connect's aggregation behavior and retain contributing data-origin IDs; record history retains individual origin metadata.
- Sleep session duration is the entire reported session interval and can include awake time. Asleep-stage minutes are null if stages are absent, invalid, overlapping, or include unknown classifications.
- The service is not connected to the UI yet. Displaying metric cards/history is planned for Phase 5; local caching is planned for Phase 4.
- Full-project TypeScript checking remains blocked by the unrelated existing camera source parse error.

## What We Achieved in This Phase

- Implemented actual paged reads for all seven approved record types and Health Connect daily aggregates for supported summary values.
- Added normalized metric and daily summary models with local date/time-zone handling, unit normalization, source metadata, deduplication, and per-metric empty/permission/failure states.
- Kept individual heart-rate and SpO₂ samples distinct from summaries and prevented unavailable values from appearing as zero.
- Confirmed the new Wearables sources pass focused TypeScript and ESLint checks against the installed library declarations.

## What Remains

- Cache normalized records and sync metadata locally, keep all wearable data on-device, and implement cache clearing (Phase 4).
- Display actual values, history, status, and empty/error states in FitAI UI and add navigation entry (Phase 5).
- Add automatic foreground and manual synchronization (Phase 6).
- Verify real permission/data scenarios and existing feature regressions on a physical device (Phase 7).

## Next Phase Objective

**Phase 4 — Local device storage:** cache normalized Health Connect records and last successful sync time in the existing local storage system, deduplicate cache writes, provide a cache-clear action, and confirm that readings are never uploaded. Phase 4 begins only after approval.
