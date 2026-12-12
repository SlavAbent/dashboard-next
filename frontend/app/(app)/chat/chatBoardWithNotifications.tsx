'use client';

import { ChatBoard } from '@dashboard/chat';
import type { ComponentProps } from 'react';
import { toast } from 'react-hot-toast';

export const ChatBoardWithNotifications = (
  props: ComponentProps<typeof ChatBoard>
) => (
  <ChatBoard
    {...props}
    onReviewError={() => toast.error('Could not review this room request.')}
  />
);
