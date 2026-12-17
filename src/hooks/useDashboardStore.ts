import { useCallback, useEffect, useState } from 'react';
import {
  isIncidentOpen,
  type GrafanaSyncLog,
  type IncidentDraft,
  type IncidentRecord,
} from '../domain/incidentSchema';
import {
  supabaseRecordRepository,
  type BulkUpsertIncidentInput,
  type RealtimeConnectionState,
} from '../infrastructure/supabaseRecordRepository';
import { teamOperationsRepository } from '../infrastructure/teamOperationsRepository';
import { useIncidentAnalytics } from './useIncidentAnalytics';
import { useIncidentFilters } from './useIncidentFilters';
import { useIncidentRealtime } from './useIncidentRealtime';

const PAGE_SIZE = 7;

const extractErrorMessage = (err: unknown, fallback: string): string =>
  err instanceof Error && err.message ? err.message : fallback;

const mergeUniqueById = (
  current: IncidentRecord[],
  incoming: IncidentRecord[],
): IncidentRecord[] => {
  const byId = new Map<string, IncidentRecord>();
  incoming.forEach((item) => byId.set(item.id, item));
  current.forEach((item) => {
    if (!byId.has(item.id)) byId.set(item.id, item);
  });
  return Array.from(byId.values());
};

export interface DashboardStoreOptions {
  onIncomingIncident?: (incident: IncidentRecord) => void;
  onIncidentResolved?: (incident: IncidentRecord) => void;
}

export const useDashboardStore = (options?: DashboardStoreOptions) => {
  const onIncomingIncident = options?.onIncomingIncident;
  const onIncidentResolved = options?.onIncidentResolved;
  const [records, setRecords] = useState<IncidentRecord[]>([]);
  const [syncLogs, setSyncLogs] = useState<GrafanaSyncLog[]>([]);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [realtimeStatus, setRealtimeStatus] =
    useState<RealtimeConnectionState>('disconnected');
  const filters = useIncidentFilters();

  const loadAllData = useCallback(async () => {
    setIsInitialLoading(true);
    setError(null);
    try {
      const [fetchedRecords, fetchedLogs] = await Promise.all([
        supabaseRecordRepository.fetchAll(),
        supabaseRecordRepository.fetchSyncLogs(8).catch(() => [] as GrafanaSyncLog[]),
      ]);
      setRecords(fetchedRecords);
      setSyncLogs(fetchedLogs);
    } catch (err) {
      setError(extractErrorMessage(err, 'Gagal memuat data dari Supabase.'));
    } finally {
      setIsInitialLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAllData();
  }, [loadAllData]);

  const handleRealtimeInsert = useCallback(
    (created: IncidentRecord) => {
      setRecords((prev) => {
        const alreadyExists = prev.some((item) => item.id === created.id);
        if (!alreadyExists) onIncomingIncident?.(created);
        return mergeUniqueById(prev, [created]);
      });
    },
    [onIncomingIncident],
  );

  const handleRealtimeUpdate = useCallback(
    (updated: IncidentRecord) =>
      setRecords((prev) => {
        const previous = prev.find((item) => item.id === updated.id);
        if (previous) {
          const wasOpen = isIncidentOpen(previous.status);
          const nowOpen = isIncidentOpen(updated.status);
          if (wasOpen && !nowOpen) onIncidentResolved?.(updated);
          if (!wasOpen && nowOpen) onIncomingIncident?.(updated);
        }
        return previous
          ? prev.map((item) => (item.id === updated.id ? updated : item))
          : [updated, ...prev];
      }),
    [onIncidentResolved, onIncomingIncident],
  );

  const handleRealtimeDelete = useCallback(
    (deletedId: string) => setRecords((prev) => prev.filter((item) => item.id !== deletedId)),
    [],
  );

  useIncidentRealtime({
    onInsert: handleRealtimeInsert,
    onUpdate: handleRealtimeUpdate,
    onDelete: handleRealtimeDelete,
    onStatusChange: setRealtimeStatus,
  });

  const runMutation = useCallback(
    async <T,>(action: () => Promise<T>, fallbackError: string): Promise<T> => {
      setIsMutating(true);
      setError(null);
      try {
        return await action();
      } catch (err) {
        const msg = extractErrorMessage(err, fallbackError);
        setError(msg);
        throw new Error(msg);
      } finally {
        setIsMutating(false);
      }
    },
    [],
  );

  const createIncident = useCallback(
    (draft: IncidentDraft) =>
      runMutation(async () => {
        const created = await supabaseRecordRepository.create(draft);
        setRecords((prev) => mergeUniqueById(prev, [created]));
        return created;
      }, 'Gagal menambahkan insiden baru.'),
    [runMutation],
  );

  const updateIncident = useCallback(
    (id: string, draft: IncidentDraft) =>
      runMutation(async () => {
        const updated = await supabaseRecordRepository.update(id, draft);
        setRecords((prev) => prev.map((item) => (item.id === id ? updated : item)));
        return updated;
      }, 'Gagal memperbarui insiden.'),
    [runMutation],
  );

  const deleteIncident = useCallback(
    (id: string) =>
      runMutation(async () => {
        await supabaseRecordRepository.remove(id);
        setRecords((prev) => prev.filter((item) => item.id !== id));
      }, 'Gagal menghapus insiden.'),
    [runMutation],
  );

  const claimIncident = useCallback(
    (id: string) =>
      runMutation(async () => {
        const updated = await teamOperationsRepository.claimIncident(id);
        setRecords((prev) => prev.map((item) => (item.id === id ? updated : item)));
        return updated;
      }, 'Gagal mengambil alih insiden.'),
    [runMutation],
  );

  const releaseIncident = useCallback(
    (id: string) =>
      runMutation(async () => {
        const updated = await teamOperationsRepository.releaseIncident(id);
        setRecords((prev) => prev.map((item) => (item.id === id ? updated : item)));
        return updated;
      }, 'Gagal melepas insiden.'),
    [runMutation],
  );

  const bulkUpsertIncidents = useCallback(
    (items: BulkUpsertIncidentInput[]) =>
      runMutation(async () => {
        const upserted = await supabaseRecordRepository.bulkUpsert(items);
        setRecords((prev) => mergeUniqueById(prev, upserted));
        return upserted;
      }, 'Gagal mengimpor data CSV ke Supabase.'),
    [runMutation],
  );

  const triggerGrafanaPull = useCallback(
    () =>
      runMutation(async () => {
        const result = await supabaseRecordRepository.triggerGrafanaPullSync();
        const [refreshedRecords, refreshedLogs] = await Promise.all([
          supabaseRecordRepository.fetchAll(),
          supabaseRecordRepository.fetchSyncLogs(8).catch(() => [] as GrafanaSyncLog[]),
        ]);
        setRecords(refreshedRecords);
        setSyncLogs(refreshedLogs);
        return result;
      }, 'Sinkronisasi Grafana gagal.'),
    [runMutation],
  );

  const analytics = useIncidentAnalytics({
    records,
    timeRange: filters.timeRange,
    serviceFilter: filters.serviceFilter,
    statusFilter: filters.statusFilter,
    searchQuery: filters.searchQuery,
    sortField: filters.sortField,
    sortDirection: filters.sortDirection,
    currentPage: filters.currentPage,
    pageSize: PAGE_SIZE,
  });

  return {
    records,
    syncLogs,
    isInitialLoading,
    isMutating,
    error,
    realtimeStatus,
    dismissError: () => setError(null),
    retryFetch: loadAllData,
    ...filters,
    ...analytics,
    createIncident,
    updateIncident,
    deleteIncident,
    claimIncident,
    releaseIncident,
    bulkUpsertIncidents,
    triggerGrafanaPull,
  };
};
