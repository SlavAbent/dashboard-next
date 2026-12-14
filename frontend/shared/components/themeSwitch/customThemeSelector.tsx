import { defaultCustomColor, isCustomColor } from '@lib/theme';
import { Palette } from 'lucide-react';
import { useState } from 'react';
import { ColorPicker, useColor } from 'react-color-palette';

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/shared/components/popover/popover';
import { useThemeStore } from '@/shared/store/themeStore';

export const CustomThemeSelector = () => {
  const customColor = useThemeStore((state) => state.customColor);
  const setCustomColor = useThemeStore((state) => state.setCustomColor);
  const [initialColor] = useState(() =>
    isCustomColor(customColor) ? customColor : defaultCustomColor
  );
  const [color, setColor] = useColor(initialColor);

  return (
    <div className="px-1 pb-1">
      <Popover>
        <PopoverTrigger className="mt-2 flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-xs hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
          <Palette aria-hidden className="size-4" />
          Other Theme
        </PopoverTrigger>
        <PopoverContent
          side="top"
          align="start"
          className="w-64 max-w-[calc(100vw-2rem)]">
          <ColorPicker
            color={color}
            hideAlpha
            onChange={(nextColor) => {
              setColor(nextColor);
              setCustomColor(nextColor.hex);
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
};
