import { formatDurationMinutes, getDaysElapsedSince } from './incidentCalendar';
import {
  isIncidentOpen,
  isIncidentWithinSla,
  type IncidentRecord,
  type TimeRangeFilter,
} from './incidentSchema';

export type {
  PriorityBreakdownPoint,
  ServiceMetricPoint,
  StatusBreakdownPoint,
  TimeSeriesPoint,
} from './chartSeriesAggregator';

export interface KpiMetricSummary {
  id: 'total' | 'open' | 'mttr' | 'sla';
  label: string;
  formattedValue: string;
  rawValue: number;
  trendPercent: number | null;
  trendDisplay: string;
  trendLabel: string;
  isPositiveTrend: boolean;
}

const computeSafePercentDelta = (current: number, previous: number): number | null => {
  if (!Number.isFinite(current) || !Number.isFinite(previous) || previous <= 0) {
    return null;
  }
  const delta = ((current - previous) / previous) * 100;
  return Number.isFinite(delta) ? Number(delta.toFixed(1)) : null;
};

const computeAverageMttr = (records: IncidentRecord[]): number => {
  if (records.length === 0) return 0;
  const totalMinutes = records.reduce((sum, item) => sum + item.durationMinutes, 0);
  const average = totalMinutes / records.length;
  return Number.isFinite(average) ? Math.round(average) : 0;
};

const computeSlaRate = (records: IncidentRecord[]): number => {
  if (records.length === 0) return 0;
  const compliant = records.filter(isIncidentWithinSla).length;
  const rate = (compliant / records.length) * 100;
  return Number.isFinite(rate) ? Number(rate.toFixed(1)) : 0;
};

const getComparisonLabel = (timeRange: TimeRangeFilter, isDatasetEmpty: boolean): string => {
  if (isDatasetEmpty) return 'Belum ada data';
  if (timeRange === '7d') return 'vs 7 hari sebelumnya';
  if (timeRange === '30d') return 'vs 30 hari sebelumnya';
  return 'vs >30 hari lalu';
};

const formatTrendDisplay = (
  trendPercent: number | null,
  currentCompare: number,
  previousCompare: number,
): string => {
  if (trendPercent !== null) {
    return `${trendPercent > 0 ? '+' : ''}${trendPercent}%`;
  }
  if (previousCompare === 0 && currentCompare > 0) return 'Data baru';
  return '—';
};

const buildKpiItem = (
  id: KpiMetricSummary['id'],
  label: string,
  formattedValue: string,
  rawValue: number,
  currentCompare: number,
  previousCompare: number,
  trendLabel: string,
  higherIsBetter: boolean,
): KpiMetricSummary => {
  const trendPercent = computeSafePercentDelta(currentCompare, previousCompare);
  const trendDisplay = formatTrendDisplay(trendPercent, currentCompare, previousCompare);
  const isPositiveTrend =
    trendPercent === null
      ? true
      : higherIsBetter
        ? trendPercent >= 0
        : trendPercent <= 0;

  return {
    id,
    label,
    formattedValue,
    rawValue,
    trendPercent,
    trendDisplay,
    trendLabel,
    isPositiveTrend,
  };
};

export const computeKpiMetrics = (
  activeRecords: IncidentRecord[],
  previousRecords: IncidentRecord[],
  timeRange: TimeRangeFilter,
): KpiMetricSummary[] => {
  const isDatasetEmpty = activeRecords.length === 0;
  const compareSet =
    timeRange === 'all'
      ? activeRecords.filter((item) => getDaysElapsedSince(item.occurredAt) <= 30)
      : activeRecords;
  const label = getComparisonLabel(timeRange, isDatasetEmpty);

  const openActive = activeRecords.filter((item) => isIncidentOpen(item.status)).length;
  const openCompare = compareSet.filter((item) => isIncidentOpen(item.status)).length;
  const openPrev = previousRecords.filter((item) => isIncidentOpen(item.status)).length;
  const mttrActive = computeAverageMttr(activeRecords);
  const slaActive = computeSlaRate(activeRecords);

  return [
    buildKpiItem(
      'total',
      'Total insiden',
      String(activeRecords.length),
      activeRecords.length,
      compareSet.length,
      previousRecords.length,
      label,
      false,
    ),
    buildKpiItem('open', 'Insiden aktif', String(openActive), openActive, openCompare, openPrev, label, false),
    buildKpiItem(
      'mttr',
      'Rata-rata MTTR',
      formatDurationMinutes(mttrActive),
      mttrActive,
      computeAverageMttr(compareSet),
      computeAverageMttr(previousRecords),
      label,
      false,
    ),
    buildKpiItem(
      'sla',
      'Kepatuhan SLA',
      `${slaActive.toFixed(1)}%`,
      slaActive,
      computeSlaRate(compareSet),
      computeSlaRate(previousRecords),
      label,
      true,
    ),
  ];
};
