'use client';

import { type ForecastDay, WeatherForecastDays } from './weatherForecastDays';
import { WeatherButton, WeatherInput, WeatherText } from './weatherPrimitives';

const previewDays: ForecastDay[] = [
  ['2026-12-12', 12],
  ['2026-12-13', 14],
  ['2026-12-14', 16],
  ['2026-12-15', 15],
  ['2026-12-16', 13],
].map(([date, temperature], index) => ({
  dt: index,
  dt_txt: `${date} 12:00:00`,
  main: { temp: temperature as number },
  weather: [
    {
      id: 802,
      main: 'Clouds',
      description: 'scattered clouds',
      icon: '02d',
    },
  ],
}));

export const WeatherPreview = () => (
  <div className="flex h-full min-h-0 flex-col gap-2 overflow-hidden">
    <WeatherText className="truncate !leading-5">
      Current city: Saint Petersburg
    </WeatherText>
    <div className="flex w-full items-center gap-2">
      <WeatherInput
        disabled
        value=""
        placeholder="Search city..."
        className="h-8 py-1!"
      />
      <WeatherButton disabled className="h-8! w-fit rounded-sm px-2 py-0!">
        Search
      </WeatherButton>
    </div>
    <div className="grid min-h-0 flex-1 grid-cols-5 items-stretch overflow-hidden">
      <WeatherForecastDays days={previewDays} compact />
    </div>
  </div>
);
