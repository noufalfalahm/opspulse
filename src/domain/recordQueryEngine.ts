import { getDaysElapsedSince } from './incidentCalendar';
import {
  isIncidentOpen,
  PRIORITY_WEIGHT,
  STATUS_WEIGHT,
  type IncidentRecord,
  type IncidentService,
  type IncidentStatusFilter,
  type SortDirection,
  type SortField,
  type TimeRangeFilter,
} from './incidentSchema';

export interface GlobalFilterCriteria {
  timeRange: TimeRangeFilter;
  service: IncidentService | 'all';
}

export interface PaginatedResult<T> {
  items: T[];
  totalItems: number;
  totalPages: number;
  currentPage: number;
}

export const isWithinTimeRange = (
  occurredAt: string,
  timeRange: TimeRangeFilter,
  referenceDate = new Date(),
): boolean => {
  if (timeRange === 'all') return true;
  const elapsed = getDaysElapsedSince(occurredAt, referenceDate);
  const maxDays = timeRange === '7d' ? 6 : 29;
  return elapsed >= 0 && elapsed <= maxDays;
};

export const isWithinPreviousPeriod = (
  occurredAt: string,
  timeRange: TimeRangeFilter,
  referenceDate = new Date(),
): boolean => {
  const elapsed = getDaysElapsedSince(occurredAt, referenceDate);
  if (timeRange === '7d') return elapsed >= 7 && elapsed <= 13;
  if (timeRange === '30d') return elapsed >= 30 && elapsed <= 59;
  return elapsed > 30;
};

export const filterIncidentsByGlobal = (
  records: IncidentRecord[],
  criteria: GlobalFilterCriteria,
  referenceDate = new Date(),
): IncidentRecord[] =>
  records.filter((record) => {
    const matchesService =
      criteria.service === 'all' || record.service === criteria.service;
    if (!matchesService) return false;
    return isWithinTimeRange(record.occurredAt, criteria.timeRange, referenceDate);
  });

export const filterIncidentsForPreviousPeriod = (
  records: IncidentRecord[],
  criteria: GlobalFilterCriteria,
  referenceDate = new Date(),
): IncidentRecord[] =>
  records.filter((record) => {
    const matchesService =
      criteria.service === 'all' || record.service === criteria.service;
    if (!matchesService) return false;
    return isWithinPreviousPeriod(record.occurredAt, criteria.timeRange, referenceDate);
  });

export const filterIncidentsByTable = (
  records: IncidentRecord[],
  searchQuery: string,
  status: IncidentStatusFilter,
): IncidentRecord[] => {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return records.filter((record) => {
    if (status === 'active' && !isIncidentOpen(record.status)) return false;
    if (status !== 'all' && status !== 'active' && record.status !== status) return false;
    if (!normalizedQuery) return true;

    const haystack = [
      record.code,
      record.externalId ?? '',
      record.title,
      record.service,
      record.priority,
      record.status,
      record.assignee,
      record.source,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
};

const compareRecordsByField = (
  left: IncidentRecord,
  right: IncidentRecord,
  field: SortField,
): number => {
  if (field === 'durationMinutes') return left.durationMinutes - right.durationMinutes;
  if (field === 'priority') return PRIORITY_WEIGHT[left.priority] - PRIORITY_WEIGHT[right.priority];
  if (field === 'status') return STATUS_WEIGHT[left.status] - STATUS_WEIGHT[right.status];
  return left[field].localeCompare(right[field], 'id');
};

export const sortIncidents = (
  records: IncidentRecord[],
  field: SortField,
  direction: SortDirection,
): IncidentRecord[] => {
  const factor = direction === 'asc' ? 1 : -1;
  return [...records].sort(
    (left, right) => compareRecordsByField(left, right, field) * factor,
  );
};

export const paginateIncidents = (
  records: IncidentRecord[],
  page: number,
  pageSize: number,
): PaginatedResult<IncidentRecord> => {
  const totalItems = records.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (currentPage - 1) * pageSize;

  return {
    items: records.slice(startIndex, startIndex + pageSize),
    totalItems,
    totalPages,
    currentPage,
  };
};
