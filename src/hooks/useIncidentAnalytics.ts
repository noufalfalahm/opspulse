import { useMemo } from 'react';
import type {
  IncidentRecord,
  IncidentService,
  IncidentStatusFilter,
  SortDirection,
  SortField,
  TimeRangeFilter,
} from '../domain/incidentSchema';
import {
  aggregateByPriority,
  aggregateByService,
  aggregateByStatus,
  aggregateIncidentTimeSeries,
} from '../domain/chartSeriesAggregator';
import { computeKpiMetrics } from '../domain/kpiAggregator';
import {
  filterIncidentsByGlobal,
  filterIncidentsByTable,
  filterIncidentsForPreviousPeriod,
  paginateIncidents,
  sortIncidents,
} from '../domain/recordQueryEngine';

interface AnalyticsInput {
  records: IncidentRecord[];
  timeRange: TimeRangeFilter;
  serviceFilter: IncidentService | 'all';
  statusFilter: IncidentStatusFilter;
  searchQuery: string;
  sortField: SortField;
  sortDirection: SortDirection;
  currentPage: number;
  pageSize: number;
}

export const useIncidentAnalytics = (input: AnalyticsInput) => {
  const {
    records,
    timeRange,
    serviceFilter,
    statusFilter,
    searchQuery,
    sortField,
    sortDirection,
    currentPage,
    pageSize,
  } = input;

  const globalFiltered = useMemo(
    () => filterIncidentsByGlobal(records, { timeRange, service: serviceFilter }),
    [records, timeRange, serviceFilter],
  );

  const previousPeriodRecords = useMemo(
    () => filterIncidentsForPreviousPeriod(records, { timeRange, service: serviceFilter }),
    [records, timeRange, serviceFilter],
  );

  const sortedIncidents = useMemo(() => {
    const narrowed = filterIncidentsByTable(globalFiltered, searchQuery, statusFilter);
    return sortIncidents(narrowed, sortField, sortDirection);
  }, [globalFiltered, searchQuery, statusFilter, sortField, sortDirection]);

  const pagination = useMemo(
    () => paginateIncidents(sortedIncidents, currentPage, pageSize),
    [sortedIncidents, currentPage, pageSize],
  );

  const kpiMetrics = useMemo(
    () => computeKpiMetrics(globalFiltered, previousPeriodRecords, timeRange),
    [globalFiltered, previousPeriodRecords, timeRange],
  );

  const timeSeries = useMemo(() => aggregateIncidentTimeSeries(globalFiltered), [globalFiltered]);
  const serviceBreakdown = useMemo(() => aggregateByService(globalFiltered), [globalFiltered]);
  const priorityBreakdown = useMemo(() => aggregateByPriority(globalFiltered), [globalFiltered]);
  const statusBreakdown = useMemo(() => aggregateByStatus(globalFiltered), [globalFiltered]);

  return {
    globalFiltered,
    sortedIncidents,
    pagination,
    kpiMetrics,
    timeSeries,
    serviceBreakdown,
    priorityBreakdown,
    statusBreakdown,
  };
};
