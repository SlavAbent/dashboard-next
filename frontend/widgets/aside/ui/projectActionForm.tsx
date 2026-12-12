'use client';

import { Button, Input } from '@dashboard/ui';
import { FolderKanban, MailPlus } from 'lucide-react';
import type { FormEvent } from 'react';

export const projectActionsPopupClass =
  'w-[min(20rem,calc(100vw-2rem))] rounded-md p-4 shadow-lg duration-200 data-open:zoom-in-100 data-closed:zoom-out-100 data-[side=bottom]:slide-in-from-top-0 data-[side=top]:slide-in-from-bottom-0 data-[side=left]:slide-in-from-right-0 data-[side=right]:slide-in-from-left-0 data-[side=inline-start]:slide-in-from-right-0 data-[side=inline-end]:slide-in-from-left-0 motion-reduce:duration-0';

type ProjectActionFormProps = {
  kind: 'project' | 'invite';
  editing?: boolean;
  value: string;
  busy?: boolean;
  error?: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
};

export const ProjectActionForm = ({
  kind,
  editing = false,
  value,
  busy = false,
  error,
  onChange,
  onSubmit,
  onCancel,
}: ProjectActionFormProps) => {
  const invite = kind === 'invite';
  const Icon = invite ? MailPlus : FolderKanban;
  const id = invite ? 'invite-email' : 'project-name';
  return (
    <form
      className="w-full min-w-0 space-y-4 p-1 motion-safe:animate-in motion-safe:duration-200 motion-safe:fade-in-0"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' && event.key !== 'Tab')
          event.stopPropagation();
      }}
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        onSubmit();
      }}>
      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
          <Icon className="size-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 space-y-1">
          <h3 className="text-sm font-semibold text-foreground">
            {invite
              ? 'Пригласить участника'
              : editing
                ? 'Название проекта'
                : 'Новый проект'}
          </h3>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {invite
              ? 'Укажите email зарегистрированного пользователя.'
              : editing
                ? 'Измените название вашего проекта.'
                : 'Дайте проекту понятное название.'}
          </p>
        </div>
      </div>
      <div className="space-y-1.5">
        <label htmlFor={id} className="text-xs font-medium text-foreground">
          {invite ? 'Email участника' : 'Название проекта'}
        </label>
        <Input
          id={id}
          type={invite ? 'email' : 'text'}
          autoComplete={invite ? 'email' : 'off'}
          placeholder={invite ? 'name@example.com' : 'Например, Рабочие задачи'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          maxLength={invite ? 254 : 120}
          required
          className="h-10 bg-background"
        />
      </div>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2 border-t border-border pt-3">
        <Button
          type="button"
          variant="outline"
          className="rounded-sm"
          disabled={busy}
          onClick={onCancel}>
          Отмена
        </Button>
        <Button
          type="submit"
          className="rounded-sm bg-primary text-primary-foreground hover:bg-primary/90"
          disabled={busy || !value.trim()}>
          {busy ? 'Сохранение…' : invite ? 'Пригласить' : 'Сохранить'}
        </Button>
      </div>
    </form>
  );
};
