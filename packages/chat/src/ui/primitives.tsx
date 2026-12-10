import { tw } from '@dashboard/tailwind';
import type { ButtonHTMLAttributes, InputHTMLAttributes } from 'react';

export const joinClasses = (...classes: Array<string | undefined | false>) =>
  classes.filter(Boolean).join(' ');

export const Input = ({
  className = '',
  ...props
}: InputHTMLAttributes<HTMLInputElement>) => (
  <input
    {...props}
    className={tw`
      w-full rounded-sm border border-input bg-transparent px-3 py-2 text-sm
      transition-colors outline-none focus-visible:border-ring
      focus-visible:ring-1 focus-visible:ring-ring/50 ${className}
    `}
  />
);

export const Button = ({
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button
    type="button"
    {...props}
    className={tw`
      flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-sm
      bg-secondary px-3 text-sm font-medium text-secondary-foreground
      disabled:cursor-not-allowed disabled:opacity-50 ${className}
    `}
  />
);

export const Avatar = ({
  name,
  src,
}: {
  name: string;
  src?: string | null;
}) => {
  const initial = name.trim().charAt(0).toUpperCase() || '?';

  return (
    <div
      className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted text-sm text-muted-foreground"
      role={src ? 'img' : undefined}
      aria-label={src ? `${name} profile picture` : undefined}
      style={
        src
          ? {
              backgroundImage: `url(${JSON.stringify(src)})`,
              backgroundPosition: 'center',
              backgroundSize: 'cover',
            }
          : undefined
      }>
      <span className={src ? 'sr-only' : undefined}>{initial}</span>
    </div>
  );
};
