import { useCallback, useState } from 'react';
import type {
  IncidentService,
  IncidentStatusFilter,
  SortDirection,
  SortField,
  TimeRangeFilter,
} from '../domain/incidentSchema';

export const useIncidentFilters = () => {
  const [timeRange, setTimeRangeState] = useState<TimeRangeFilter>('30d');
  const [serviceFilter, setServiceFilterState] = useState<IncidentService | 'all'>('all');
  const [statusFilter, setStatusFilterState] = useState<IncidentStatusFilter>('all');
  const [searchQuery, setSearchQueryState] = useState('');
  const [sortField, setSortField] = useState<SortField>('occurredAt');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [currentPage, setCurrentPage] = useState(1);

  const setTimeRange = useCallback((next: TimeRangeFilter) => {
    setTimeRangeState(next);
    setCurrentPage(1);
  }, []);

  const setServiceFilter = useCallback((next: IncidentService | 'all') => {
    setServiceFilterState(next);
    setCurrentPage(1);
  }, []);

  const setStatusFilter = useCallback((next: IncidentStatusFilter) => {
    setStatusFilterState(next);
    setCurrentPage(1);
  }, []);

  const setSearchQuery = useCallback((next: string) => {
    setSearchQueryState(next);
    setCurrentPage(1);
  }, []);

  const toggleSort = useCallback(
    (field: SortField) => {
      if (sortField === field) {
        setSortDirection((dir) => (dir === 'asc' ? 'desc' : 'asc'));
      } else {
        setSortField(field);
        setSortDirection(field === 'occurredAt' || field === 'durationMinutes' ? 'desc' : 'asc');
      }
      setCurrentPage(1);
    },
    [sortField],
  );

  const resetFilters = useCallback((defaultRange: TimeRangeFilter = 'all') => {
    setTimeRangeState(defaultRange);
    setServiceFilterState('all');
    setStatusFilterState('all');
    setSearchQueryState('');
    setCurrentPage(1);
  }, []);

  return {
    timeRange,
    serviceFilter,
    statusFilter,
    searchQuery,
    sortField,
    sortDirection,
    currentPage,
    setTimeRange,
    setServiceFilter,
    setStatusFilter,
    setSearchQuery,
    toggleSort,
    setCurrentPage,
    resetFilters,
  };
};
