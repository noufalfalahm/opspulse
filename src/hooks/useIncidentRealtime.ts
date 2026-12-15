import { useEffect } from 'react';
import type { IncidentRecord } from '../domain/incidentSchema';
import {
  supabaseRecordRepository,
  type RealtimeConnectionState,
} from '../infrastructure/supabaseRecordRepository';

interface RealtimeHandlers {
  onInsert: (record: IncidentRecord) => void;
  onUpdate: (record: IncidentRecord) => void;
  onDelete: (id: string) => void;
  onStatusChange: (status: RealtimeConnectionState) => void;
}

export const useIncidentRealtime = ({
  onInsert,
  onUpdate,
  onDelete,
  onStatusChange,
}: RealtimeHandlers) => {
  useEffect(() => {
    try {
      return supabaseRecordRepository.subscribeToIncidents({
        onInsert,
        onUpdate,
        onDelete,
        onStatusChange,
      });
    } catch {
      onStatusChange('disconnected');
      return undefined;
    }
  }, [onInsert, onUpdate, onDelete, onStatusChange]);
};
