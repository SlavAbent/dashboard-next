'use client';

import { CurrentWeather, WeatherContent } from '@dashboard/weather';

import { DashboardCard } from './dashboardCard';

export const WeatherCard = () => {
  return (
    <DashboardCard>
      <WeatherContent compact />
    </DashboardCard>
  );
};

export const CurrentWeatherCard = () => (
  <DashboardCard contentClassName="items-center justify-center">
    <CurrentWeather />
  </DashboardCard>
);
