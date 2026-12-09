import { tw } from '@dashboard/tailwind';

import { TypographyType } from '@/shared/components/typography/typography.types';

export function TypographyH2({ text, className }: TypographyType) {
  return (
    <h3
      className={tw`
        scroll-m-20
        border-b
        pb-2
        text-3xl
        font-semibold
        tracking-tight
        first:mt-0
        ${className}
      `}>
      {text}
    </h3>
  );
}
