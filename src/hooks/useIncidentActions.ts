import type { IncidentDraft, IncidentRecord } from '../domain/incidentSchema';
import { exportIncidentsCsv } from '../infrastructure/csvExporter';
import type { BulkUpsertIncidentInput } from '../infrastructure/supabaseRecordRepository';
import type { ToastVariant } from './useToast';

interface IncidentActionDependencies {
  isAdmin: boolean;
  sortedIncidents: IncidentRecord[];
  createIncident: (draft: IncidentDraft) => Promise<IncidentRecord>;
  updateIncident: (id: string, draft: IncidentDraft) => Promise<IncidentRecord>;
  deleteIncident: (id: string) => Promise<void>;
  claimIncident: (id: string) => Promise<IncidentRecord>;
  releaseIncident: (id: string) => Promise<IncidentRecord>;
  bulkUpsertIncidents: (items: BulkUpsertIncidentInput[]) => Promise<IncidentRecord[]>;
  triggerGrafanaPull: () => Promise<{ recordsSynced: number }>;
  pushToast: (title: string, variant?: ToastVariant, description?: string) => void;
}

export const useIncidentActions = (deps: IncidentActionDependencies) => {
  const submitIncident = async (
    editingIncident: IncidentRecord | null,
    draft: IncidentDraft,
  ): Promise<boolean> => {
    if (!deps.isAdmin) return false;
    try {
      if (editingIncident) {
        const updated = await deps.updateIncident(editingIncident.id, draft);
        deps.pushToast(`Insiden ${updated.code} diperbarui`, 'success', updated.title);
      } else {
        const created = await deps.createIncident(draft);
        deps.pushToast(`Insiden ${created.code} ditambahkan`, 'success', created.title);
      }
      return true;
    } catch (err) {
      deps.pushToast(
        'Operasi gagal',
        'error',
        err instanceof Error ? err.message : 'Gagal menyimpan data ke Supabase.',
      );
      return false;
    }
  };

  const confirmDeleteIncident = async (target: IncidentRecord): Promise<boolean> => {
    if (!deps.isAdmin) return false;
    try {
      await deps.deleteIncident(target.id);
      deps.pushToast(`Insiden ${target.code} dihapus`, 'success', target.title);
      return true;
    } catch (err) {
      deps.pushToast(
        'Penghapusan gagal',
        'error',
        err instanceof Error ? err.message : 'Gagal menghapus data dari Supabase.',
      );
      return false;
    }
  };

  const exportVisibleCsv = () => {
    const result = exportIncidentsCsv(deps.sortedIncidents);
    if (!result.ok) {
      deps.pushToast('Ekspor CSV gagal', 'error', result.errorMessage ?? undefined);
      return;
    }
    deps.pushToast(
      `Berhasil mengekspor ${result.rowCount} insiden`,
      'success',
      `Berkas tersimpan sebagai ${result.filename}`,
    );
  };

  const confirmBulkCsvImport = async (
    items: BulkUpsertIncidentInput[],
    fileName: string,
    skippedRows: number,
  ): Promise<boolean> => {
    if (!deps.isAdmin || items.length === 0) return false;
    try {
      const saved = await deps.bulkUpsertIncidents(items);
      const skipped = skippedRows > 0 ? ` (${skippedRows} baris dilewati)` : '';
      deps.pushToast(
        `Berhasil mengimpor ${saved.length} baris insiden`,
        'success',
        `${fileName}${skipped}`,
      );
      return true;
    } catch (err) {
      deps.pushToast(
        'Impor CSV gagal',
        'error',
        err instanceof Error ? err.message : 'Gagal mengimpor berkas CSV ke Supabase.',
      );
      return false;
    }
  };

  const syncGrafana = async () => {
    if (!deps.isAdmin) return;
    try {
      const result = await deps.triggerGrafanaPull();
      deps.pushToast(
        'Sinkronisasi Grafana selesai',
        'success',
        `${result.recordsSynced} data alert disinkronkan ke database.`,
      );
    } catch (err) {
      deps.pushToast(
        'Sinkronisasi Grafana gagal',
        'error',
        err instanceof Error ? err.message : 'Gagal menarik data dari Grafana.',
      );
    }
  };

  const acknowledgeIncident = async (
    target: IncidentRecord,
    actorName: string,
  ): Promise<IncidentRecord | null> => {
    try {
      const updated = await deps.claimIncident(target.id);
      deps.pushToast(
        `Insiden ${updated.code} diambil alih`,
        'success',
        `Penanggung jawab: ${updated.assignee || actorName} · Status: Investigasi`,
      );
      return updated;
    } catch (err) {
      deps.pushToast(
        'Gagal mengambil alih insiden',
        'error',
        err instanceof Error ? err.message : 'Gagal memperbarui status insiden.',
      );
      return null;
    }
  };

  const releaseClaimedIncident = async (
    target: IncidentRecord,
  ): Promise<IncidentRecord | null> => {
    if (!deps.isAdmin) return null;
    try {
      const updated = await deps.releaseIncident(target.id);
      deps.pushToast(
        `Insiden ${updated.code} dilepas`,
        'success',
        'Status kembali Terbuka dan dapat diklaim anggota tim lain.',
      );
      return updated;
    } catch (err) {
      deps.pushToast(
        'Gagal melepas insiden',
        'error',
        err instanceof Error ? err.message : 'Gagal melepas penanganan insiden.',
      );
      return null;
    }
  };

  return {
    submitIncident,
    confirmDeleteIncident,
    acknowledgeIncident,
    releaseClaimedIncident,
    exportVisibleCsv,
    confirmBulkCsvImport,
    syncGrafana,
  };
};
