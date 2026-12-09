import { tw } from '@dashboard/tailwind';
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
} from 'react';

export const WeatherText = ({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) => (
  <small className={`text-sm leading-none font-medium ${className}`}>
    {children}
  </small>
);

export const WeatherSkeleton = ({ className = '' }: { className?: string }) => (
  <div
    className={tw`
      relative
      w-full
      overflow-hidden
      rounded-md
      bg-muted/60
      before:absolute
      before:inset-0
      before:-translate-x-full
      before:skew-x-12
      before:animate-shimmer
      before:bg-gradient-to-r
      before:from-transparent
      before:via-white/10
      before:to-transparent
      ${className}
    `}
  />
);

export const WeatherInput = ({
  className = '',
  ...props
}: InputHTMLAttributes<HTMLInputElement>) => (
  <input
    {...props}
    className={tw`
      w-full
      rounded-sm
      border
      border-input
      bg-transparent
      py-[7px]
      pl-3
      text-[14px]
      transition-colors
      outline-none
      focus-visible:border-ring
      focus-visible:ring-1
      focus-visible:ring-ring/50
      ${className}
    `}
  />
);

export const WeatherButton = ({
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button
    type="button"
    {...props}
    className={tw`
      flex
      h-10
      cursor-pointer
      items-center
      justify-center
      gap-2
      rounded-sm
      bg-secondary
      px-2.5
      text-xs
      font-medium
      text-secondary-foreground
      transition-all
      disabled:pointer-events-none
      disabled:opacity-50
      ${className}
    `}
  />
);
