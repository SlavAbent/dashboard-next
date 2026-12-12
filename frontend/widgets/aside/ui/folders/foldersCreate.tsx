'use client';

import { Card } from '@dashboard/ui';
import cn from 'clsx';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

import { useAsideStore } from '@/entities/aside/model/aside.store';
import { normalizePath } from '@/shared/config/normalizePath';
import { FoldersCreateProps } from '@/widgets/aside/types/folder.types';
import { FolderItem } from '@/widgets/aside/ui/folders/folderItem';
import { ProjectsMenu } from '@/widgets/aside/ui/projectsMenu';

export const FoldersCreate = ({ data }: FoldersCreateProps) => {
  const pathname = usePathname();
  const collapsed = useAsideStore((state) => state.collapsed);
  const [expandedPath, setExpandedPath] = useState<string | null>(null);
  const projectMenuActive = !collapsed && expandedPath === pathname;

  return (
    <Card
      className={cn(
        'items-left flex flex-col gap-1 bg-transparent transition-[width] duration-500 ease-in-out motion-reduce:transition-none',
        collapsed ? 'w-[64px]' : 'w-60'
      )}>
      {data.menu.map((folder) => {
        if (folder.slug === 'tasks' || folder.slug === 'calendar') return null;
        const { isActive, href } = normalizePath(pathname, folder.slug);

        return (
          <div key={folder.id} className="flex flex-col gap-1">
            {folder.slug === 'personal' && (
              <ProjectsMenu
                onExpandedChange={(open) =>
                  setExpandedPath(open ? pathname : null)
                }
              />
            )}
            <FolderItem
              {...folder}
              isActive={isActive && !projectMenuActive}
              href={href}
            />
          </div>
        );
      })}
    </Card>
  );
};
