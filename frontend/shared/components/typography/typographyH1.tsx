import { tw } from '@dashboard/tailwind';

import { TypographyType } from '@/shared/components/typography/typography.types';

export function TypographyH1({ text, className }: TypographyType) {
  return (
    <h3
      className={tw`
        scroll-m-20
        text-center
        text-4xl
        font-extrabold
        tracking-tight
        text-balance
        ${className}
      `}>
      {text}
    </h3>
  );
}
