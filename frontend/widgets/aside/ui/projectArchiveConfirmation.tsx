'use client';

import { Button } from '@dashboard/ui';
import { Archive, Trash2 } from 'lucide-react';

export const ProjectArchiveConfirmation = ({
  name,
  action = 'archive',
  busy = false,
  onConfirm,
  onCancel,
}: {
  name: string;
  action?: 'archive' | 'delete';
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) => (
  <div
    role="group"
    aria-label={action === 'delete' ? 'Confirm deletion' : 'Confirm archiving'}
    className="w-full min-w-0 space-y-4 p-1 motion-safe:animate-in motion-safe:duration-200 motion-safe:fade-in-0">
    <div className="flex items-start gap-3">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-destructive/10 text-destructive">
        {action === 'delete' ? (
          <Trash2 className="size-5" aria-hidden="true" />
        ) : (
          <Archive className="size-5" aria-hidden="true" />
        )}
      </div>
      <div className="min-w-0 space-y-1">
        <h3 className="text-sm font-semibold text-foreground">
          {action === 'delete'
            ? 'Permanently delete project?'
            : 'Move to archive?'}
        </h3>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {action === 'delete'
            ? `Project “${name}”, its tasks and other data will be permanently deleted.`
            : `Project “${name}” can be restored within 30 days. After that, its tasks and messages will be deleted.`}
        </p>
      </div>
    </div>
    <div className="flex justify-end gap-2 border-t border-border pt-3">
      <Button
        type="button"
        variant="outline"
        className="rounded-sm"
        disabled={busy}
        onClick={onCancel}>
        Cancel
      </Button>
      <Button
        type="button"
        variant="destructive"
        className="rounded-sm"
        disabled={busy}
        onClick={onConfirm}>
        {busy
          ? action === 'delete'
            ? 'Deleting…'
            : 'Archiving…'
          : action === 'delete'
            ? 'Delete permanently'
            : 'Archive'}
      </Button>
    </div>
  </div>
);
