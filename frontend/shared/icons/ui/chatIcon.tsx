import { IconType } from '@/shared/icons/types/icon.types';

export const ChatIcon = (props: IconType) => (
  <svg
    width={props.size?.width}
    height={props.size?.height}
    className={props.className}
    fill="none"
    viewBox="0 0 20 20"
    xmlns="http://www.w3.org/2000/svg">
    <path
      d="M4.25 3.75h11.5a1.75 1.75 0 0 1 1.75 1.75v7a1.75 1.75 0 0 1-1.75 1.75H9l-3.75 2.5v-2.5h-1A1.75 1.75 0 0 1 2.5 12.5v-7a1.75 1.75 0 0 1 1.75-1.75Z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M6.5 8.25h7M6.5 10.75h4.5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);
