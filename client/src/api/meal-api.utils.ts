export function credentials(data: FormData) {
  const owner = String(data.get('owner') ?? '').trim();
  const bytes = new TextEncoder().encode(owner + ':' + data.get('password'));
  return 'Basic ' + btoa(String.fromCharCode(...bytes));
}

export function messageOf(data: unknown, fallback: string) {
  if (data && typeof data === 'object' && 'message' in data && typeof data.message === 'string') {
    return data.message;
  }
  return fallback;
}

export function retryable(status: number) {
  return status === 408 || status === 429 || status >= 500;
}
