import { getIsoDateDaysAgo } from '../domain/incidentCalendar';
import type {
  IncidentRecord,
  IncidentService,
  IncidentStatusFilter,
  SortDirection,
  SortField,
  TimeRangeFilter,
} from '../domain/incidentSchema';
import { mapDbRowToIncident, type IncidentDbRow } from './recordMapper';
import { getSupabaseClient } from './supabaseClient';

export interface ServerPageParams {
  page: number;
  pageSize: number;
  timeRange: TimeRangeFilter;
  service: IncidentService | 'all';
  status: IncidentStatusFilter;
  searchQuery: string;
  sortField: SortField;
  sortDirection: SortDirection;
}

export interface ServerPageResponse {
  items: IncidentRecord[];
  totalItems: number;
  totalPages: number;
}

export interface ServerKpiSnapshot {
  total: number;
  open: number;
  avgMttr: number;
  slaRate: number;
}

const SORT_COLUMN_MAP: Record<SortField, string> = {
  code: 'incident_code',
  title: 'title',
  service: 'category',
  priority: 'priority',
  status: 'status',
  occurredAt: 'occurred_at',
  durationMinutes: 'duration_minutes',
};

export const serverQueryRepository = {
  fetchPaginatedIncidents: async (params: ServerPageParams): Promise<ServerPageResponse> => {
    const supabase = getSupabaseClient();
    const from = Math.max(0, (params.page - 1) * params.pageSize);
    const to = from + params.pageSize - 1;

    let query = supabase.from('incidents').select('*', { count: 'exact' });

    if (params.service !== 'all') query = query.eq('category', params.service);
    if (params.status === 'active') {
      query = query.in('status', ['Terbuka', 'Investigasi']);
    } else if (params.status !== 'all') {
      query = query.eq('status', params.status);
    }
    if (params.timeRange === '7d') query = query.gte('occurred_at', getIsoDateDaysAgo(6));
    if (params.timeRange === '30d') query = query.gte('occurred_at', getIsoDateDaysAgo(29));

    const trimmedSearch = params.searchQuery.trim();
    if (trimmedSearch) {
      query = query.or(
        `title.ilike.%${trimmedSearch}%,incident_code.ilike.%${trimmedSearch}%,assignee.ilike.%${trimmedSearch}%`,
      );
    }

    const { data, count, error } = await query
      .order(SORT_COLUMN_MAP[params.sortField], { ascending: params.sortDirection === 'asc' })
      .range(from, to);

    if (error) throw new Error(`Gagal memuat halaman insiden: ${error.message}`);
    const totalItems = count ?? 0;
    return {
      items: ((data ?? []) as IncidentDbRow[]).map(mapDbRowToIncident),
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / params.pageSize)),
    };
  },

  fetchServerIncidentKpis: async (
    timeRange: TimeRangeFilter,
    service: IncidentService | 'all',
  ): Promise<ServerKpiSnapshot> => {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc('get_incident_kpis', {
      p_time_range: timeRange,
      p_category: service,
    });

    if (error) throw new Error(`Gagal menghitung KPI server: ${error.message}`);
    const row = (data ?? {}) as {
      total?: number;
      open?: number;
      avg_mttr?: number;
      sla_rate?: number;
    };
    return {
      total: Number(row.total ?? 0),
      open: Number(row.open ?? 0),
      avgMttr: Number(row.avg_mttr ?? 0),
      slaRate: Number(row.sla_rate ?? 0),
    };
  },
};
