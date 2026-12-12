type ErrorMapper = (response: Response) => Error | Promise<Error>;

type RequestOptions = RequestInit & {
  errorMessage: string;
  mapError?: ErrorMapper;
};

const calendarProjects = new Map<string, string>();

export const setCalendarProjectItems = (items: Array<[string, string]>) => {
  calendarProjects.clear();
  items.forEach(([id, projectId]) => calendarProjects.set(id, projectId));
};

const requestResponse = async (
  input: RequestInfo | URL,
  { errorMessage, mapError, ...init }: RequestOptions
) => {
  const pathname =
    typeof window === 'undefined' ? '' : window.location.pathname;
  const match = pathname.match(
    /^\/projects\/([^/]+)\/(?:tasks|calendar)(?:\/|$)/
  );
  const itemMatch =
    typeof input === 'string'
      ? input.match(/^\/api\/v1\/board\/(?:tasks|folders)\/([^/]+)/)
      : null;
  let folderId: string | undefined;
  if (typeof init.body === 'string') {
    try {
      folderId = JSON.parse(init.body).taskFolderId;
    } catch {
      // Requests without a JSON body do not identify a destination folder.
    }
  }
  const itemProject =
    itemMatch && calendarProjects.get(decodeURIComponent(itemMatch[1]));
  const folderProject = folderId && calendarProjects.get(folderId);
  if (
    pathname === '/calendar' &&
    itemMatch &&
    folderId &&
    itemProject !== folderProject
  ) {
    throw new Error('Cannot move a task between projects');
  }
  const projectId =
    match?.[1] ??
    (pathname === '/calendar'
      ? (itemProject ?? (!itemMatch && folderProject))
      : undefined);
  const scopedInput =
    typeof input === 'string' &&
    projectId &&
    (input === '/api/v1/board' || input.startsWith('/api/v1/board/'))
      ? input.replace(
          '/api/v1/board',
          `/api/v1/projects/${encodeURIComponent(decodeURIComponent(projectId))}/board`
        )
      : input;
  const response = await fetch(scopedInput, init);

  if (!response.ok) {
    throw mapError ? await mapError(response) : new Error(errorMessage);
  }

  return response;
};

export const request = async (
  input: RequestInfo | URL,
  options: RequestOptions
) => {
  await requestResponse(input, options);
};

export const requestJson = async <T>(
  input: RequestInfo | URL,
  options: RequestOptions
): Promise<T> => {
  const response = await requestResponse(input, options);
  const result = await response.json();
  if (
    typeof window !== 'undefined' &&
    window.location.pathname === '/calendar' &&
    typeof input === 'string' &&
    input === '/api/v1/board/tasks' &&
    typeof options.body === 'string'
  ) {
    const folderId = JSON.parse(options.body).taskFolderId;
    const projectId = calendarProjects.get(folderId);
    if (projectId && result?.id) calendarProjects.set(result.id, projectId);
  }
  return result as T;
};
