import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { type ComponentProps, useState } from 'react';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/components/dropdown/ui/dropdownMenu';

import {
  ProjectActionForm,
  projectActionsPopupClass,
} from './projectActionForm';

const InteractiveForm = (args: ComponentProps<typeof ProjectActionForm>) => {
  const [value, setValue] = useState(args.value);
  return (
    <div className="w-80 max-w-[calc(100vw-6rem)] rounded-md border bg-popover p-4 text-popover-foreground shadow-lg">
      <ProjectActionForm {...args} value={value} onChange={setValue} />
    </div>
  );
};

const meta = {
  title: 'Widgets/Projects/Action form',
  component: ProjectActionForm,
  parameters: { layout: 'centered' },
  args: {
    value: '',
    onChange: () => undefined,
    onSubmit: () => undefined,
    onCancel: () => undefined,
  },
  render: (args) => <InteractiveForm {...args} />,
} satisfies Meta<typeof ProjectActionForm>;

export default meta;
type Story = StoryObj<typeof meta>;
export const Invite: Story = { args: { kind: 'invite' } };
export const Rename: Story = {
  args: { kind: 'project', editing: true, value: 'Тестовый' },
};

const MenuPreview = () => {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState('Тестовый');
  return (
    <DropdownMenu
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setEditing(false);
      }}>
      <DropdownMenuTrigger className="rounded border px-3 py-2">
        Действия проекта
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={projectActionsPopupClass}>
        {editing ? (
          <ProjectActionForm
            kind="project"
            editing
            value={value}
            onChange={setValue}
            onSubmit={() => setOpen(false)}
            onCancel={() => setOpen(false)}
          />
        ) : (
          <DropdownMenuItem
            closeOnClick={false}
            onClick={() => setEditing(true)}>
            Переименовать
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
export const MenuAnimation: Story = {
  args: { kind: 'project' },
  render: () => <MenuPreview />,
};
