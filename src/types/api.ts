export type Role = "super_admin" | "temple_admin";

export interface AuthUser {
  id: number;
  username: string;
  display_name: string;
  role: Role;
  temple_slugs: string[];
  permissions: string[];
}

export interface DashboardUserItem {
  id: number;
  username: string;
  display_name: string;
  role: Role;
  temple_slugs: string[];
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface HealthStatus {
  status: string;
  database: string;
  database_readonly: boolean;
  schema_name: string;
  error: string | null;
  optional_services: Record<
    string,
    {
      reachable?: boolean;
      configured?: boolean;
      status_code?: number;
      error?: string;
      details?: Record<string, unknown> | null;
    }
  >;
}

export interface OutcomeCount {
  outcome: string;
  count: number;
}

export interface ChannelCount {
  channel: string;
  count: number;
}

export interface DailyCallPoint {
  date: string;
  call_count: number;
  avg_duration_seconds: number;
  total_duration_seconds: number;
  booked_count: number;
  enquiry_count: number;
}

export interface BookingStatusCount {
  status: string;
  count: number;
}

export interface QueueCount {
  queue: string;
  count: number;
}

export interface CandidateStatusCount {
  status: string;
  count: number;
}

export interface OverviewResponse {
  days: number | null;
  total_calls: number;
  calls_today: number;
  calls_with_transcript: number;
  consented_calls: number;
  consent_rate_pct: number;
  total_duration_seconds: number;
  avg_duration_seconds: number;
  min_duration_seconds: number | null;
  max_duration_seconds: number | null;
  total_turns: number;
  avg_turn_count: number;
  outcomes: OutcomeCount[];
  channels: ChannelCount[];
  daily_series: DailyCallPoint[];
  total_temples: number;
  active_temples: number;
  total_poojas: number;
  active_poojas: number;
  total_bookings: number;
  bookings_revenue_paise: number;
  bookings_by_status: BookingStatusCount[];
  total_candidates: number;
  candidates_by_status: CandidateStatusCount[];
  candidates_by_queue: QueueCount[];
}

export interface TranscriptTurn {
  index: number;
  speaker: string;
  text: string;
}

export interface LinkedBookingSummary {
  id: number;
  reference: string;
  status: string;
  booking_date: string;
  price_paise: number;
  price_rupees: string;
  devotee_name: string | null;
  attendance: string | null;
  temple_name: string | null;
  pooja_name: string | null;
}

export interface CallLogItem {
  id: number;
  call_id: string;
  room_name: string | null;
  channel: string;
  caller_phone: string | null;
  outcome: string;
  duration_seconds: number | null;
  turn_count: number | null;
  has_transcript: boolean;
  transcript_preview: string | null;
  parsed_turn_count: number;
  improvement_consent: boolean;
  booking_id: number | null;
  booking_reference: string | null;
  booking_status: string | null;
  retention_until: string;
  created_at: string;
}

export interface CallFilteredStats {
  total_matching: number;
  total_duration_seconds: number;
  avg_duration_seconds: number;
  avg_turn_count: number;
  with_transcript_count: number;
  consented_count: number;
}

export interface CallLogListResponse {
  items: CallLogItem[];
  total: number;
  limit: number;
  offset: number;
  stats: CallFilteredStats;
}

export interface LinkedCandidateSummary {
  id: number;
  temple_slug: string;
  queue: string;
  improvement_type: string;
  status: string;
  risk: string;
  frequency: number;
}

export interface CallLogDetailResponse {
  id: number;
  call_id: string;
  room_name: string | null;
  channel: string;
  caller_phone: string | null;
  outcome: string;
  duration_seconds: number | null;
  turn_count: number | null;
  transcript: string | null;
  turns: TranscriptTurn[];
  improvement_consent: boolean;
  room_consent_recorded_at: string | null;
  booking_id: number | null;
  booking: LinkedBookingSummary | null;
  improvement_candidates: LinkedCandidateSummary[];
  retention_until: string;
  created_at: string;
}

export interface PoojaItem {
  id: number;
  temple_id: number;
  name: string;
  name_te: string | null;
  price_paise: number;
  price_rupees: string;
  duration_minutes: number;
  description: string;
  description_te: string | null;
  active: boolean;
  created_at: string;
  booking_count: number;
}

export interface TempleItem {
  id: number;
  slug: string;
  name: string;
  name_te: string | null;
  district: string | null;
  state: string;
  phone: string | null;
  active: boolean;
  created_at: string;
  total_poojas: number;
  active_poojas: number;
  booking_count: number;
}

export interface TempleDetailResponse extends TempleItem {
  poojas: PoojaItem[];
}

export interface TempleListResponse {
  items: TempleItem[];
  total: number;
}

export interface BookingItem {
  id: number;
  reference: string;
  caller_phone: string;
  temple_id: number;
  temple_name: string;
  temple_name_te: string | null;
  pooja_id: number;
  pooja_name: string;
  pooja_name_te: string | null;
  booking_date: string;
  status: string;
  price_paise: number;
  price_rupees: string;
  devotee_name: string | null;
  gotram: string | null;
  nakshatram: string | null;
  postal_address: string | null;
  attendance: string | null;
  notes: string | null;
  call_id: string | null;
  retention_until: string;
  created_at: string;
  updated_at: string;
}

export interface BookingListResponse {
  items: BookingItem[];
  total: number;
  limit: number;
  offset: number;
}

export interface ReviewerItem {
  id: number;
  name: string;
  role: string;
  active: boolean;
  created_at: string;
}

export interface ImprovementEventItem {
  id: number;
  actor: string;
  actor_role: string;
  action: string;
  from_status: string | null;
  to_status: string;
  comment: string | null;
  snapshot: Record<string, unknown> | null;
  created_at: string;
}

export interface CandidateItem {
  id: number;
  temple_slug: string;
  queue: string;
  improvement_type: string;
  secondary_types: string[];
  status: string;
  risk: string;
  dedup_key: string;
  frequency: number;
  evidence: Record<string, unknown>;
  proposal: Record<string, unknown>;
  approved_content: Record<string, unknown> | null;
  source_call_ids: string[];
  decided_by: number | null;
  decided_by_name: string | null;
  decided_by_role: string | null;
  decided_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CandidateDetailResponse extends CandidateItem {
  events: ImprovementEventItem[];
}

export interface CandidateListResponse {
  items: CandidateItem[];
  total: number;
  limit: number;
  offset: number;
}
