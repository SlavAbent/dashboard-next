'use client';

import { type ChangeEvent, useState } from 'react';

import { getForecastDays } from '../lib/getForecastDays';
import { useWeatherState } from '../weatherState';
import { WeatherForecastDays } from './weatherForecastDays';
import {
  WeatherButton,
  WeatherInput,
  WeatherSkeleton,
  WeatherText,
} from './weatherPrimitives';

type WeatherContentProps = {
  compact?: boolean;
};

export const WeatherContent = ({ compact = false }: WeatherContentProps) => {
  const [query, setQuery] = useState('');
  const { city, weather, setCity } = useWeatherState();
  const { data, isFetching: loading, error } = weather;
  const days = getForecastDays(data);
  const currentCity = data?.city?.name ?? city ?? '';

  const handleSearch = () => {
    const next = query.trim();
    if (next) setCity(next);
  };

  return (
    <div
      className={
        compact
          ? 'flex h-full min-h-0 flex-col gap-2 overflow-hidden'
          : 'contents'
      }>
      <WeatherText className="truncate !leading-5">
        Current city: {currentCity}
      </WeatherText>
      <div className="flex w-full items-center gap-2">
        <WeatherInput
          value={query}
          onChange={(event: ChangeEvent<HTMLInputElement>) =>
            setQuery(event.target.value)
          }
          onKeyDown={(event) => event.key === 'Enter' && handleSearch()}
          placeholder="Search city..."
          className={compact ? 'h-8 py-1!' : undefined}
        />
        <WeatherButton
          onClick={handleSearch}
          className={
            compact
              ? 'h-8! w-fit rounded-sm px-2 py-0!'
              : 'w-fit rounded-sm py-[17px]'
          }>
          Search
        </WeatherButton>
      </div>
      <div
        className={
          compact
            ? 'grid min-h-0 flex-1 grid-cols-5 items-stretch overflow-hidden'
            : 'flex min-h-[94px] items-center justify-between overflow-x-auto'
        }>
        <WeatherForecastDays days={days} compact={compact} />
        {loading && (
          <WeatherSkeleton
            className={compact ? 'col-span-5 h-full' : 'h-[94px] w-full'}
          />
        )}
      </div>
      {error && (
        <WeatherText className={compact ? 'truncate text-xs' : ''}>
          {(error as Error).message}
        </WeatherText>
      )}
    </div>
  );
};
