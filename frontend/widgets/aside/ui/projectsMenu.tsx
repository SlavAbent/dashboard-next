'use client';

import { SvgIcon } from '@dashboard/ui';
import { ChevronRight, Ellipsis, Plus } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useAsideStore } from '@/entities/aside/model/aside.store';
import { useBoardStore } from '@/entities/board';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/components/dropdown/ui/dropdownMenu';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/shared/components/popover/popover';

type Project = {
  id: string;
  name: string;
  archivedAt: string | null;
  isOwner: boolean;
};

const fieldClass =
  'h-8 w-full min-w-0 rounded-sm border border-border bg-background px-2 text-xs text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring';
const actionClass =
  'rounded-sm px-2 py-1 text-xs font-medium text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40';

const selectProject = (id: string) => {
  const encodedId = encodeURIComponent(id);
  const selected = document.cookie
    .split('; ')
    .find((part) => part.startsWith('dashboard_project='));
  if (selected === `dashboard_project=${encodedId}`) return false;
  useBoardStore.getState().setBoardData([], [], []);
  document.cookie = `dashboard_project=${encodedId}; Path=/; SameSite=Lax; Max-Age=31536000`;
  return true;
};

export const ProjectsMenu = ({
  onExpandedChange,
}: {
  onExpandedChange?: (expanded: boolean) => void;
}) => {
  const collapsed = useAsideStore((state) => state.collapsed);
  const openAside = useAsideStore((state) => state.open);
  const [expanded, setExpanded] = useState(false);
  const [expandedPath, setExpandedPath] = useState<string | null>(null);
  const [openProjects, setOpenProjects] = useState<string[]>([]);
  const pathname = usePathname();
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [name, setName] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [projectMenu, setProjectMenu] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch('/api/v1/projects', { cache: 'no-store' });
    if (!response.ok) throw new Error('Не удалось загрузить проекты');
    setProjects(await response.json());
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/v1/projects', { cache: 'no-store' })
      .then((response) => {
        if (!response.ok) throw new Error('Failed to load projects');
        return response.json();
      })
      .then((data: Project[]) => {
        if (active) setProjects(data);
      })
      .catch(() => {
        if (active) setError('Не удалось загрузить проекты');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const refresh = () => {
      void load().catch(() => setError('Не удалось загрузить проекты'));
    };
    window.addEventListener('projects:changed', refresh);
    return () => window.removeEventListener('projects:changed', refresh);
  }, [load]);

  const change = async (url: string, method: string, body?: object) => {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(url, {
        method,
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(
          data?.error?.code === 'PROJECT_LIMIT'
            ? 'Можно создать не более пяти активных проектов'
            : 'Не удалось сохранить изменения'
        );
      }
      await load();
      router.refresh();
      setName('');
      setEditing(null);
      setShowForm(false);
      setProjectMenu(null);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Произошла ошибка');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const active = projects.filter((project) => !project.archivedAt);
  const ownedCount = active.filter(
    (project) => project.isOwner !== false
  ).length;
  const isProjectPage =
    pathname === '/projects' || pathname.startsWith('/projects/');
  const isProjectMenuActive =
    isProjectPage || (!collapsed && expanded && expandedPath === pathname);
  const setMenuExpanded = (open: boolean) => {
    setExpanded(open);
    setExpandedPath(open ? pathname : null);
    onExpandedChange?.(open);
  };
  const projectForm = (
    <form
      className="flex w-full min-w-0 flex-col gap-2 p-1"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' && event.key !== 'Tab')
          event.stopPropagation();
      }}
      onSubmit={(event) => {
        event.preventDefault();
        void change(
          editing
            ? `/api/v1/projects/${encodeURIComponent(editing)}`
            : '/api/v1/projects',
          editing ? 'PATCH' : 'POST',
          { name }
        );
      }}>
      <label className="text-xs font-medium" htmlFor="project-name">
        Название проекта
      </label>
      <input
        id="project-name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={120}
        required
        placeholder="Название проекта"
        className={fieldClass}
      />
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-1">
        <button
          className={actionClass}
          disabled={busy || !name.trim()}
          type="submit">
          Сохранить
        </button>
        <button
          className={actionClass}
          type="button"
          onClick={() => {
            setShowForm(false);
            setProjectMenu(null);
          }}>
          Отмена
        </button>
      </div>
    </form>
  );

  return (
    <section className="text-sm" aria-label="Проекты">
      <div
        data-active={isProjectMenuActive || undefined}
        className={`flex w-full min-w-0 items-center rounded-sm transition-colors hover:bg-neutral-50 hover:text-black ${isProjectMenuActive ? 'bg-neutral-50 text-black' : 'text-muted-foreground'}`}>
        <button
          type="button"
          aria-label="Проекты"
          aria-current={isProjectPage ? 'location' : undefined}
          aria-expanded={!collapsed && expanded}
          onClick={() => {
            if (collapsed) {
              openAside();
              setMenuExpanded(true);
            } else {
              setMenuExpanded(!expanded);
            }
          }}
          className="flex min-w-0 flex-1 items-center overflow-hidden rounded-sm p-2 outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <svg
            aria-hidden="true"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="shrink-0">
            <path d="M3 17V6a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2" />
            <path d="m3 17 2-6h16l-2 6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
            <path d="M10 13v3m0-1.5h2.5m-2.5 1.5h2.5" />
          </svg>
          <span
            className={`shrink-0 overflow-hidden leading-none font-medium whitespace-nowrap transition-[max-width,margin-left,opacity] duration-500 ease-in-out motion-reduce:transition-none ${collapsed ? 'pointer-events-none ml-0 max-w-0 opacity-0' : 'ml-3 max-w-[180px] opacity-100'}`}>
            Проекты
          </span>
        </button>
        <div
          aria-hidden={collapsed}
          inert={collapsed}
          className={`overflow-hidden transition-[max-width,opacity] duration-500 ease-in-out motion-reduce:transition-none ${collapsed ? 'pointer-events-none max-w-0 opacity-0' : 'max-w-8 opacity-100'}`}>
          <Popover
            open={showForm && editing === null && !collapsed}
            onOpenChange={(open) => {
              setShowForm(open);
              if (open) {
                setEditing(null);
                setName('');
                setError('');
                setMenuExpanded(true);
              }
            }}>
            <PopoverTrigger
              aria-label="Добавить проект"
              disabled={busy || ownedCount >= 5}
              className="flex size-8 shrink-0 items-center justify-center rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40">
              <Plus aria-hidden="true" className="size-4" />
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="w-60 rounded-sm border border-border">
              {projectForm}
            </PopoverContent>
          </Popover>
        </div>
      </div>
      <div
        aria-hidden={collapsed || !expanded}
        inert={collapsed || !expanded}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out motion-reduce:transition-none ${!collapsed && expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
        <div className="min-h-0 overflow-hidden">
          <div className="ml-4 border-l border-border pl-3">
            <ul className="space-y-1 py-1">
              {active.map((project) => (
                <li key={project.id} className="break-words">
                  <div className="flex min-w-0 items-center gap-1">
                    <button
                      type="button"
                      className="flex min-w-0 flex-1 items-center gap-1 rounded-sm py-1 text-left text-sm text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                      aria-expanded={openProjects.includes(project.id)}
                      onClick={() => {
                        setOpenProjects((previous) =>
                          previous.includes(project.id)
                            ? previous.filter((id) => id !== project.id)
                            : [...previous, project.id]
                        );
                        if (project.isOwner !== false) {
                          const changed = selectProject(project.id);
                          if (changed && pathname === '/dashboard')
                            router.refresh();
                        }
                      }}>
                      <ChevronRight
                        aria-hidden="true"
                        className={`size-4 shrink-0 transition-transform ${openProjects.includes(project.id) ? 'rotate-90' : ''}`}
                      />
                      <span className="truncate">{project.name}</span>
                    </button>
                    {project.isOwner !== false && (
                      <DropdownMenu
                        open={projectMenu === project.id}
                        onOpenChange={(open) => {
                          setProjectMenu(open ? project.id : null);
                          if (!open && editing === project.id) {
                            setEditing(null);
                            setShowForm(false);
                          }
                        }}>
                        <DropdownMenuTrigger
                          aria-label={`Действия проекта ${project.name}`}
                          className="flex size-7 shrink-0 items-center justify-center rounded-sm text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
                          <Ellipsis aria-hidden="true" className="size-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className={
                            editing === project.id && showForm ? 'w-60' : 'w-40'
                          }>
                          {editing === project.id && showForm ? (
                            projectForm
                          ) : (
                            <>
                              <DropdownMenuItem
                                closeOnClick={false}
                                onClick={() => {
                                  setEditing(project.id);
                                  setName(project.name);
                                  setError('');
                                  setShowForm(true);
                                }}>
                                Переименовать
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                variant="destructive"
                                disabled={busy}
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      `Переместить проект «${project.name}» в архив? Его задачи и сообщения будут удалены через 30 дней. До этого проект можно восстановить.`
                                    )
                                  )
                                    void change(
                                      `/api/v1/projects/${encodeURIComponent(project.id)}`,
                                      'DELETE'
                                    ).then((success) => {
                                      if (!success) return;
                                      if (
                                        document.cookie
                                          .split('; ')
                                          .some(
                                            (part) =>
                                              part ===
                                              `dashboard_project=${encodeURIComponent(project.id)}`
                                          )
                                      )
                                        document.cookie =
                                          'dashboard_project=; Path=/; SameSite=Lax; Max-Age=0';
                                      if (
                                        pathname.startsWith(
                                          `/projects/${encodeURIComponent(project.id)}/`
                                        )
                                      )
                                        router.push('/dashboard');
                                      router.refresh();
                                    });
                                }}>
                                В архив
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                  <div
                    aria-hidden={!openProjects.includes(project.id)}
                    inert={!openProjects.includes(project.id)}
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out motion-reduce:transition-none ${openProjects.includes(project.id) ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                    <ul className="ml-2 min-h-0 overflow-hidden border-l border-border pl-4">
                      {(project.isOwner === false
                        ? ([] as const)
                        : (['calendar', 'tasks'] as const)
                      ).map((page) => {
                        const href = `/projects/${encodeURIComponent(project.id)}/${page}`;
                        return (
                          <li key={page}>
                            <Link
                              className={`flex min-w-0 items-center gap-2 rounded-sm px-1 py-1.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring ${pathname === href ? 'bg-neutral-50 font-medium text-black' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
                              href={href}
                              onClick={() => {
                                if (project.isOwner !== false)
                                  selectProject(project.id);
                              }}>
                              <SvgIcon
                                icon={page}
                                className="size-4 shrink-0"
                              />
                              <span className="truncate">
                                {page === 'calendar' ? 'Календарь' : 'Задачи'}
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </li>
              ))}
            </ul>
            {error && (
              <p role="alert" className="mt-2 text-destructive">
                {error}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
