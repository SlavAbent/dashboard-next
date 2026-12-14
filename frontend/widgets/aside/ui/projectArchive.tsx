'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import {
  Drawer,
  DrawerCloseButton,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/shared/components/drawer/drawer';

import { ProjectArchiveConfirmation } from './projectArchiveConfirmation';

type ArchivedProject = { id: string; name: string; archivedAt: string | null };

export const ProjectArchive = ({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  const [projects, setProjects] = useState<ArchivedProject[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    let active = true;
    fetch('/api/v1/projects', { cache: 'no-store' })
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then((items: ArchivedProject[]) => {
        if (active) {
          setProjects(items.filter((item) => item.archivedAt));
          setError('');
        }
      })
      .catch(() => {
        if (active) setError('Failed to load the archive');
      });
    return () => {
      active = false;
    };
  }, [open]);

  const restore = async (id: string) => {
    setBusy(id);
    setError('');
    try {
      const response = await fetch(
        `/api/v1/projects/${encodeURIComponent(id)}/restore`,
        { method: 'POST' }
      );
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(
          body?.error?.code === 'PROJECT_LIMIT'
            ? 'A project can be restored when fewer than five projects are active'
            : 'Failed to restore the project'
        );
      }
      setProjects((items) => items.filter((item) => item.id !== id));
      window.dispatchEvent(new Event('projects:changed'));
      router.refresh();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Failed to restore the project'
      );
    } finally {
      setBusy(null);
    }
  };

  const removePermanently = async (project: ArchivedProject) => {
    setBusy(project.id);
    setError('');
    try {
      const response = await fetch(
        `/api/v1/projects/${encodeURIComponent(project.id)}/permanent`,
        { method: 'DELETE' }
      );
      if (!response.ok) throw new Error('Failed to delete the project');
      setProjects((items) => items.filter((item) => item.id !== project.id));
      setConfirming(null);
      window.dispatchEvent(new Event('projects:changed'));
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to delete the project');
    } finally {
      setBusy(null);
    }
  };

  return (
    <Drawer
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setConfirming(null);
        onOpenChange(nextOpen);
      }}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Project archive</DrawerTitle>
          <DrawerDescription>
            Projects remain in the archive for 30 days.
          </DrawerDescription>
          <DrawerCloseButton />
        </DrawerHeader>
        <div className="min-h-0 flex-1 overflow-y-auto p-6">
          {error && (
            <p role="alert" className="mb-3 text-sm text-destructive">
              {error}
            </p>
          )}
          {projects.length === 0 && !error ? (
            <p className="text-sm text-muted-foreground">
              There are no archived projects yet
            </p>
          ) : (
            <ul className="space-y-2">
              {projects.map((project) => (
                <li
                  key={project.id}
                  className="rounded-sm border border-border p-3">
                  {confirming === project.id ? (
                    <ProjectArchiveConfirmation
                      action="delete"
                      name={project.name}
                      busy={busy !== null}
                      onCancel={() => setConfirming(null)}
                      onConfirm={() => void removePermanently(project)}
                    />
                  ) : (
                    <div className="flex items-center justify-between gap-3">
                      <span className="min-w-0 truncate text-sm">
                        {project.name}
                      </span>
                      <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">
                        <button
                          type="button"
                          className="rounded-sm px-2 py-1 text-xs font-medium hover:bg-muted disabled:opacity-40"
                          disabled={busy !== null}
                          onClick={() => void restore(project.id)}>
                          Restore
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete project ${project.name}`}
                          className="rounded-sm px-2 py-1 text-xs font-medium text-destructive hover:bg-destructive/10 disabled:opacity-40"
                          disabled={busy !== null}
                          onClick={() => setConfirming(project.id)}>
                          Delete
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
};
