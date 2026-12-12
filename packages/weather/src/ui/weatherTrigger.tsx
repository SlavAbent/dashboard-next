import { createElement } from 'react';

import { getWeatherIcon } from '../config/weatherIcons';
import { useWeatherState } from '../weatherState';
import { WeatherSkeleton, WeatherText } from './weatherPrimitives';

export const WeatherTrigger = () => {
  const { weather } = useWeatherState();
  const current = weather.data?.list?.[0];
  const currentTemp = current ? `${Math.floor(current.main.temp)}°C` : '—';
  const Icon = getWeatherIcon(current?.weather?.[0]?.icon ?? '01d');

  return (
    <div className="flex min-w-16 cursor-pointer items-center gap-1">
      {!weather.isFetching ? (
        <>
          {createElement(Icon, {
            size: 24,
            className: 'text-muted-foreground',
          })}
          <WeatherText className="!leading-5">{currentTemp}</WeatherText>
        </>
      ) : (
        <WeatherSkeleton className="h-6 w-24 rounded-md" />
      )}
    </div>
  );
};

export const CurrentWeather = () => {
  const { weather } = useWeatherState();
  const current = weather.data?.list?.[0];
  const Icon = getWeatherIcon(current?.weather?.[0]?.icon ?? '01d');

  if (weather.isFetching && !current) {
    return <WeatherSkeleton className="mx-auto size-14 rounded-full" />;
  }

  return (
    <div
      role="img"
      aria-label={
        current
          ? `${Math.floor(current.main.temp)}°C, ${current.weather?.[0]?.description ?? 'current weather'}`
          : 'Current weather unavailable'
      }
      className="flex min-w-0 flex-col items-center justify-center gap-1">
      {createElement(Icon, {
        'aria-hidden': true,
        size: 48,
        className: 'shrink-0 text-muted-foreground',
      })}
      <span className="text-base font-semibold tabular-nums">
        {current ? `${Math.floor(current.main.temp)}°C` : '—'}
      </span>
    </div>
  );
};
