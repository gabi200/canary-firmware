/**
 * React Query hooks & TypeScript contracts for Canary's AI, ML, signal-processing,
 * graph spread, live evacuation, rescue priority, replay, and Demo Director APIs.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "../auth/AuthContext";
import { config } from "../config";
import { getLang, useT } from "../i18n";
import { api } from "./client";

/* ---------- Ask the Hub (Grounded Q&A) ---------- */
export interface AskCitation {
  kind: string;
  id: string;
  label: string;
  detail: string;
}

export interface AskHubResponse {
  answer: string;
  intent: string;
  source: "deterministic" | "llm";
  verified: boolean;
  citations: AskCitation[];
  suggested_questions: string[];
}

export function useAskHub() {
  const { token, buildingId } = useAuth();
  return useMutation({
    mutationFn: (payload: { question: string; incident_id?: string | null }) =>
      api.post<AskHubResponse>(`/api/v1/buildings/${buildingId}/ask`, token, payload),
  });
}

/* ---------- Streaming Fact-Checked Brief (SSE) ---------- */
export interface BriefStreamDone {
  type: "done";
  incident_id: string;
  text: string;
  source: "llm" | "template";
  model: string | null;
  node: string;
  verified: boolean;
  fallback_reason: string | null;
  generated_ts: string;
}

export async function streamIncidentBrief(
  incidentId: string,
  token: string | null,
  signal?: AbortSignal,
): Promise<BriefStreamDone> {
  const headers: Record<string, string> = {
    Accept: "text/event-stream",
    "Accept-Language": getLang(),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${config.apiBase}/api/v1/incidents/${incidentId}/brief/stream`, {
    headers,
    signal,
  });
  if (!res.ok || !res.body) {
    throw new Error(`HTTP ${res.status} ${res.statusText}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let donePayload: BriefStreamDone | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const raw = trimmed.slice(5).trim();
      if (!raw) continue;
      try {
        const evt = JSON.parse(raw);
        if (evt.type === "done") {
          donePayload = evt as BriefStreamDone;
        }
      } catch {
        /* ignore malformed chunk */
      }
    }
  }
  if (!donePayload) {
    throw new Error("Brief stream ended before completion");
  }
  return donePayload;
}

/* ---------- Active Learning & Rules vs RF vs GBT ---------- */
export interface MlFeedbackRecord {
  id: string;
  building_id: string;
  incident_id: string | null;
  assessment_id: number | null;
  zone_id: string | null;
  rules_label: string | null;
  rf_label: string | null;
  gbt_label: string | null;
  operator_label: string;
  operator_note: string;
  created_by: string;
  created_ts: string | null;
}

export interface MlAssessmentComparison {
  id: number;
  incident_id: string;
  zone_id: string | null;
  node_id: string;
  ts: string | null;
  rules_label: string;
  rules_confidence: number | null;
  rf_label: string | null;
  rf_confidence: number | null;
  gbt_label: string | null;
  gbt_confidence: number | null;
}

export interface MlSummaryResponse {
  building_id: string;
  models: { rules: string | null; rf: string | null; gbt: string | null };
  valid_labels: string[];
  stats: {
    total_feedback: number;
    rules_accuracy: number | null;
    rf_accuracy: number | null;
    gbt_accuracy: number | null;
    rules_vs_ml_agreement: number | null;
    label_distribution: Record<string, number>;
    recent_feedback: MlFeedbackRecord[];
  };
  recent_assessments: MlAssessmentComparison[];
}

export function useMlSummary() {
  const { token, buildingId } = useAuth();
  return useQuery({
    queryKey: ["ml-summary", buildingId],
    queryFn: () => api.get<MlSummaryResponse>(`/api/v1/buildings/${buildingId}/ml/summary`, token),
    refetchInterval: 20_000,
  });
}

export function useSubmitMlFeedback() {
  const { token, buildingId } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      assessment_id: number;
      operator_label: string;
      operator_note?: string;
    }) => api.post<MlFeedbackRecord>(`/api/v1/buildings/${buildingId}/ml/feedback`, token, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["ml-summary", buildingId] });
    },
  });
}

/* ---------- Daily Comfort, Mould Risk & MQ5 Compensation ---------- */
export interface ZoneComfortItem {
  zone_id: string;
  label: string;
  temperature_c: number | null;
  humidity_pct: number | null;
  dew_point_c: number | null;
  dew_spread_c: number | null;
  mould_risk: "low" | "moderate" | "high" | "unknown";
  pm2_5: number | null;
  co_ppm: number | null;
  iaq_score: number | null;
  iaq_grade: "excellent" | "good" | "fair" | "poor" | "unknown";
  advice: string;
  data_source: "live" | "readings" | "no_data";
}

export interface Mq5CompItem {
  device_id: string;
  zone_id: string;
  raw_adc: number;
  expected_adc: number;
  compensated_residual: number;
  drift_explained_pct: number;
  sample_count: number;
  calibrated: boolean;
}

export interface ComfortDigestResponse {
  building_id: string;
  average_iaq: number | null;
  high_mould_zones: string[];
  zones: ZoneComfortItem[];
  mq5_compensation: Mq5CompItem[];
}

export function useComfortDigest() {
  const { token, buildingId } = useAuth();
  const { lang } = useT();
  return useQuery({
    queryKey: ["comfort", buildingId, lang],
    queryFn: () => api.get<ComfortDigestResponse>(`/api/v1/buildings/${buildingId}/comfort`, token),
    refetchInterval: 30_000,
  });
}

/* ---------- Graph Bayesian Spread, Live Evacuation & Rescue Priority ---------- */
export interface SpreadPosterior {
  zone_id: string;
  label: string;
  probability: number;
}

export interface SpreadForecastItem {
  zone_id: string;
  label: string;
  current_state: "compromised" | "clear";
  eta_seconds: number | null;
  risk: "compromised" | "imminent" | "watch" | "clear";
  from_zone_id: string | null;
}

export interface BuildingSpreadResponse {
  building_id: string;
  incident_id: string | null;
  hazard_type: string | null;
  speed_mps: number;
  localization: {
    source_zone_id: string | null;
    source_label: string | null;
    confidence: number;
    uncertainty_radius_m: number;
    n_contributors: number;
    posteriors: SpreadPosterior[];
  } | null;
  forecast: SpreadForecastItem[];
}

export function useBuildingSpread(enabled = true) {
  const { token, buildingId } = useAuth();
  return useQuery({
    queryKey: ["spread", buildingId],
    enabled,
    queryFn: () => api.get<BuildingSpreadResponse>(`/api/v1/buildings/${buildingId}/spread`, token),
    refetchInterval: 8_000,
  });
}

export interface LiveEvacuationRoute {
  room_id: string;
  room_label: string;
  people: number;
  exit_id: string | null;
  exit_label: string | null;
  path: string[];
  path_ids: string[];
  length_m: number | null;
  stranded: boolean;
  uses_at_risk_zone: boolean;
}

export interface LiveEvacuationBottleneck {
  edge_id: string;
  label: string;
  people: number;
  capacity_ppm: number;
  minutes_to_clear: number;
  congested: boolean;
}

export interface LiveEvacuationResponse {
  building_id: string;
  incident_id: string | null;
  routing_status: "available" | "unavailable";
  graph_id: string | null;
  graph_label: string | null;
  advisory_label: string;
  blocked_zones: string[];
  at_risk_zones: string[];
  unmapped_hazard_zones: string[];
  stranded_people: number | null;
  routes: LiveEvacuationRoute[];
  bottlenecks: LiveEvacuationBottleneck[];
}

export function useLiveEvacuation(enabled = true) {
  const { token, buildingId } = useAuth();
  return useQuery({
    queryKey: ["live-evacuation", buildingId],
    enabled,
    queryFn: () => api.get<LiveEvacuationResponse>(`/api/v1/buildings/${buildingId}/live-evacuation`, token),
    refetchInterval: 8_000,
  });
}

export interface RescuePriorityItem {
  rank: number;
  zone_id: string | null;
  label: string;
  priority_score: number;
  urgency: "critical" | "high" | "medium" | "low";
  reasons: string[];
  offline_after_presence: boolean;
  unaccounted: number;
  occupancy_estimate: number | null;
  needs_help: number;
  last_presence_age_s: number | null;
  hazard_level: string;
}

export interface RescuePriorityResponse {
  building_id: string;
  incident_id: string | null;
  priorities: RescuePriorityItem[];
}

export function useRescuePriority(enabled = true) {
  const { token, buildingId } = useAuth();
  return useQuery({
    queryKey: ["rescue-priority", buildingId],
    enabled,
    queryFn: () => api.get<RescuePriorityResponse>(`/api/v1/buildings/${buildingId}/rescue-priority`, token),
    refetchInterval: 6_000,
  });
}

/* ---------- Incident Replay Scrubber ---------- */
export interface ReplayFrame {
  index: number;
  ts: string;
  elapsed_s: number;
  incident_state: string;
  event_reason: string | null;
  zone_levels: Record<string, string>;
  sensor_values: Record<string, number>;
  source_zone_id: string | null;
  confidence: number;
  uncertainty_radius_m: number;
}

export interface IncidentReplayResponse {
  incident_id: string;
  building_id: string;
  hazard_type: string;
  frame_count: number;
  frames: ReplayFrame[];
}

export function useIncidentReplay(incidentId: string | null) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["incident-replay", incidentId],
    enabled: !!incidentId,
    queryFn: () => api.get<IncidentReplayResponse>(`/api/v1/incidents/${incidentId}/replay`, token),
    refetchInterval: 15_000,
  });
}

/* ---------- Demo Director ---------- */
export interface DemoScenario {
  id: string;
  title_en: string;
  title_ro: string;
  title_de: string;
  summary_en: string;
  summary_ro: string;
  summary_de: string;
  severity: "normal" | "warning" | "alarm" | "evacuation";
}

export function useDemoScenarios(enabled: boolean) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["demo-scenarios"],
    enabled,
    queryFn: () => api.get<{ building_id: string; scenarios: DemoScenario[] }>("/api/v1/demo/scenarios", token),
  });
}

export function useRunDemoScenario() {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (scenarioId: string) =>
      api.post<{ ok: boolean; scenario_id: string; mode?: "simulator" | "script" }>(`/api/v1/demo/scenarios/${scenarioId}`, token),
    onSuccess: () => {
      void qc.invalidateQueries();
    },
  });
}
