type ErrorMapper = (response: Response) => Error | Promise<Error>;

type RequestOptions = RequestInit & {
  errorMessage: string;
  mapError?: ErrorMapper;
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
  const scopedInput =
    typeof input === 'string' &&
    match &&
    (input === '/api/v1/board' || input.startsWith('/api/v1/board/'))
      ? input.replace('/api/v1/board', `/api/v1/projects/${match[1]}/board`)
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
  return response.json() as Promise<T>;
};
