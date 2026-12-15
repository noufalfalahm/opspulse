import {
  INCIDENT_SERVICES,
  type IncidentService,
  type TimeRangeFilter,
} from '../../domain/incidentSchema';

interface GlobalFilterControlsProps {
  timeRange: TimeRangeFilter;
  serviceFilter: IncidentService | 'all';
  onTimeRangeChange: (range: TimeRangeFilter) => void;
  onServiceChange: (service: IncidentService | 'all') => void;
}

const TIME_RANGE_OPTIONS: Array<{ value: TimeRangeFilter; label: string }> = [
  { value: '7d', label: '7 Hari Terakhir' },
  { value: '30d', label: '30 Hari Terakhir' },
  { value: 'all', label: 'Semua Waktu' },
];

export const GlobalFilterControls = ({
  timeRange,
  serviceFilter,
  onTimeRangeChange,
  onServiceChange,
}: GlobalFilterControlsProps) => (
  <>
    <div
      role="group"
      aria-label="Filter rentang waktu"
      className="inline-flex rounded-[6px] border p-0.5"
      style={{
        backgroundColor: 'var(--bg-elevated)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {TIME_RANGE_OPTIONS.map((option) => {
        const active = timeRange === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onTimeRangeChange(option.value)}
            aria-pressed={active}
            className="min-h-[36px] rounded-[5px] px-2.5 py-1 text-xs font-medium sm:min-h-[30px]"
            style={{
              backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
              color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
            }}
          >
            {option.label}
          </button>
        );
      })}
    </div>

    <select
      value={serviceFilter}
      onChange={(event) => onServiceChange(event.target.value as IncidentService | 'all')}
      aria-label="Filter layanan global"
      className="min-h-[40px] rounded-[6px] border px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-hover)] sm:min-h-[34px]"
      style={{
        backgroundColor: 'var(--bg-elevated)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <option value="all">Semua layanan</option>
      {INCIDENT_SERVICES.map((service) => (
        <option key={service} value={service}>
          {service}
        </option>
      ))}
    </select>
  </>
);
