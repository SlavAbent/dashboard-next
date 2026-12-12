import { createElement } from 'react';

import { getWeatherIcon } from '../config/weatherIcons';
import type { OpenWeatherForecastResponse } from '../types';
import { WeatherText } from './weatherPrimitives';

export type ForecastDay = NonNullable<
  OpenWeatherForecastResponse['list']
>[number];

export const WeatherForecastDays = ({
  days,
  compact = false,
}: {
  days: ForecastDay[];
  compact?: boolean;
}) => (
  <>
    {days.map((dayData) => {
      const [, month, day] = dayData.dt_txt.split(' ')[0].split('-');
      const Icon = getWeatherIcon(dayData.weather?.[0]?.icon ?? '01d');

      return (
        <div
          key={`${dayData.dt}-${dayData.dt_txt}`}
          className={compact ? 'min-w-0 p-1' : 'p-4 pb-0'}>
          <div
            className={compact ? 'flex flex-col gap-1' : 'flex flex-col gap-3'}>
            <WeatherText
              className={
                compact
                  ? 'text-center text-[10px] font-bold'
                  : 'text-[12px] font-bold'
              }>
              {day}/{month}
            </WeatherText>
            <div
              className={
                compact
                  ? 'flex flex-col items-center gap-0.5'
                  : 'flex flex-col items-center gap-2'
              }>
              {createElement(Icon, {
                className: compact
                  ? 'text-muted-foreground mx-auto size-5'
                  : 'text-muted-foreground mx-auto h-8 w-8',
              })}
              <WeatherText
                className={
                  compact ? 'text-xs font-bold' : 'text-2xl font-bold'
                }>
                {Math.round(dayData.main.temp)}°C
              </WeatherText>
            </div>
          </div>
        </div>
      );
    })}
  </>
);
