'use client';

import { ThemeSwitch } from '@dashboard/ui';
import { cn } from '@lib/cn';
import { Archive } from 'lucide-react';
import { signOut, useSession } from 'next-auth/react';
import React, { useState } from 'react';

import { useAsideStore } from '@/entities/aside/model/aside.store';
import { DropdownMenuItem } from '@/shared/components/dropdown/ui/dropdownMenu';
import { ProjectArchive } from '@/widgets/aside/ui/projectArchive';

export const AsideFooter = () => {
  const { data: session } = useSession();
  const collapsed = useAsideStore((state) => state.collapsed);
  const [archiveOpen, setArchiveOpen] = useState(false);

  return (
    <div
      className={cn(
        'flex grow items-end bg-sidebar px-3 py-5',
        'transition-[width] duration-500 ease-in-out',
        collapsed ? 'w-16' : 'w-60'
      )}>
      <ThemeSwitch
        user={session?.user}
        showUserName={!collapsed}
        onLogout={() => void signOut({ redirectTo: '/login' })}>
        <DropdownMenuItem
          onClick={() => setArchiveOpen(true)}
          className="cursor-pointer rounded-md">
          <Archive aria-hidden />
          Project archive
        </DropdownMenuItem>
      </ThemeSwitch>
      <ProjectArchive open={archiveOpen} onOpenChange={setArchiveOpen} />
    </div>
  );
};
