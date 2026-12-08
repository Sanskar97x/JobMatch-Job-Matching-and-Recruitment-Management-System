export interface AppError {
  status: number;
  title: string;
  detail: string;
  traceId?: string;
  raw?: unknown;
}

export interface ProblemDetails {
  status?: number;
  title?: string;
  detail?: string;
  traceId?: string;
}

export function toAppError(status: number, body: unknown, fallbackTitle: string): AppError {
  const problem = (body ?? {}) as ProblemDetails;
  const record = body as Record<string, unknown> | null;
  const outerMessage =
    typeof record?.['message'] === 'string'
      ? record['message']
      : typeof record?.['Message'] === 'string'
        ? record['Message']
        : undefined;
  const dataMessage =
    record && typeof record['data'] === 'object' && record['data'] !== null
      ? ((record['data'] as Record<string, unknown>)['message'] as string | undefined)
      : undefined;
  // Some endpoints (including the company-verification conflict) return a plain string body.
  const plainMessage = typeof body === 'string' && body.trim() ? body.trim() : undefined;
  // Auth failures wrap the useful text in data.message; other endpoints use a top-level message.
  const message = dataMessage || outerMessage || plainMessage;

  return {
    status,
    title: problem.title || defaultTitle(status, fallbackTitle),
    detail: problem.detail || message || defaultDetail(status),
    traceId: problem.traceId,
    raw: body,
  };
}

function defaultTitle(status: number, fallback: string): string {
  if (status === 400) return 'Check your input';
  if (status === 401) return 'Sign in required';
  if (status === 403) return 'Not allowed';
  if (status === 404) return 'Not found';
  if (status === 409) return 'Conflict';
  return fallback || 'Something went wrong';
}

function defaultDetail(status: number): string {
  if (status === 0) return 'Could not reach the API. Check that the backend is running.';
  if (status === 401) return 'Your session has expired or is invalid. Sign in again.';
  if (status === 403) return 'You do not have permission to do that.';
  if (status === 404) return 'The item you requested is no longer available.';
  if (status === 409) return 'That change conflicts with existing data. Refresh and try again.';
  if (status >= 500) return 'The server had a problem completing this request. Try again shortly.';
  return 'The request could not be completed.';
}
