import type { IncidentDraft, IncidentRecord } from '../../domain/incidentSchema';
import type { ToastItem } from '../../hooks/useToast';
import type { BulkUpsertIncidentInput } from '../../infrastructure/supabaseRecordRepository';
import { ToastContainer } from '../feedback/ToastContainer';
import { ConfirmDialog } from './ConfirmDialog';
import { CsvImportModal } from './CsvImportModal';
import { IncidentDetailDrawer } from './IncidentDetailDrawer';
import { IncidentFormModal } from './IncidentFormModal';

interface AppModalLayerProps {
  isAdmin: boolean;
  actorName: string;
  isFormOpen: boolean;
  isCsvImportOpen: boolean;
  editingIncident: IncidentRecord | null;
  inspectedIncident: IncidentRecord | null;
  pendingDelete: IncidentRecord | null;
  isMutating: boolean;
  toasts: ToastItem[];
  onCloseForm: () => void;
  onSubmitForm: (draft: IncidentDraft) => Promise<void>;
  onCloseCsvImport: () => void;
  onConfirmCsvImport: (
    items: BulkUpsertIncidentInput[],
    fileName: string,
    skippedRows: number,
  ) => Promise<boolean>;
  onCloseDetail: () => void;
  onAcknowledgeFromDetail: (incident: IncidentRecord) => Promise<void>;
  onReleaseFromDetail: (incident: IncidentRecord) => Promise<void>;
  onEditFromDetail: (incident: IncidentRecord) => void;
  onDeleteFromDetail: (incident: IncidentRecord) => void;
  onConfirmDelete: () => void;
  onCancelDelete: () => void;
  onDismissToast: (id: string) => void;
}

export const AppModalLayer = ({
  isAdmin,
  actorName,
  isFormOpen,
  isCsvImportOpen,
  editingIncident,
  inspectedIncident,
  pendingDelete,
  isMutating,
  toasts,
  onCloseForm,
  onSubmitForm,
  onCloseCsvImport,
  onConfirmCsvImport,
  onCloseDetail,
  onAcknowledgeFromDetail,
  onReleaseFromDetail,
  onEditFromDetail,
  onDeleteFromDetail,
  onConfirmDelete,
  onCancelDelete,
  onDismissToast,
}: AppModalLayerProps) => (
  <>
    {isAdmin && (
      <IncidentFormModal
        isOpen={isFormOpen}
        editingIncident={editingIncident}
        isMutating={isMutating}
        onClose={onCloseForm}
        onSubmit={onSubmitForm}
      />
    )}

    {isAdmin && (
      <CsvImportModal
        isOpen={isCsvImportOpen}
        isMutating={isMutating}
        onClose={onCloseCsvImport}
        onConfirmImport={onConfirmCsvImport}
      />
    )}

    <IncidentDetailDrawer
      incident={inspectedIncident}
      canMutate={isAdmin}
      actorName={actorName}
      isMutating={isMutating}
      onClose={onCloseDetail}
      onAcknowledge={onAcknowledgeFromDetail}
      onRelease={onReleaseFromDetail}
      onEdit={onEditFromDetail}
      onDelete={onDeleteFromDetail}
    />

    {isAdmin && (
      <ConfirmDialog
        isOpen={Boolean(pendingDelete)}
        title={pendingDelete ? `Hapus insiden ${pendingDelete.code}?` : 'Hapus insiden?'}
        description={
          pendingDelete
            ? `Catatan "${pendingDelete.title}" akan dihapus permanen dari database Supabase.`
            : ''
        }
        confirmLabel="Hapus insiden"
        isLoading={isMutating}
        onConfirm={onConfirmDelete}
        onCancel={onCancelDelete}
      />
    )}

    <ToastContainer toasts={toasts} onDismiss={onDismissToast} />
  </>
);
