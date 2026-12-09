import { tw } from '@dashboard/tailwind';
import { Card } from '@dashboard/ui';
import { TypographyH3 } from '@dashboard/ui';
import { cn } from '@lib/cn';
import { ReactNode } from 'react';

type DashboardCardProps = {
  title?: string;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
};

export const DashboardCard = ({
  title,
  children,
  className,
  contentClassName,
}: DashboardCardProps) => {
  return (
    <Card
      className={cn(
        tw`
          flex
          h-full
          min-h-0
          min-w-0
          flex-col
          gap-3
          overflow-hidden
          rounded-2xl
          border
          bg-card
          p-3!
          text-card-foreground
          shadow-sm
          sm:p-4!
        `,
        className
      )}>
      {title && (
        <TypographyH3
          text={title}
          className="truncate text-left text-lg! leading-6! sm:text-xl!"
        />
      )}
      <div
        className={cn(
          'flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden',
          contentClassName
        )}>
        {children}
      </div>
    </Card>
  );
};
