import { CalendarPage } from '@/widgets/calendar';

export default async function ProjectCalendar({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  return <CalendarPage projectId={projectId} />;
}
