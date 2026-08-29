export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

export function createApiClient(baseUrl: string) {
  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(`${baseUrl}${path}`, init);

    if (!response.ok) {
      throw new ApiError(
        response.status,
        `${response.status} ${response.statusText} — ${path}`,
      );
    }

    return (await response.json()) as T;
  }

  return {
    get: <T>(path: string) => request<T>(path),
  };
}
