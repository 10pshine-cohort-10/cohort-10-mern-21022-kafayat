const API_URL: string = (
  import.meta.env.VITE_API_URL ??
  "http://localhost:4000/api"
).replace(/\/+$/, "");

export class ApiError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  errors?: { field: string; message: string }[];
}

export function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "An unexpected error occurred.";
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const headers = new Headers(options.headers);

  if (options.body) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
      credentials: "include",
      cache: "no-store",
    });
  } catch (error: unknown) {
    if (options.signal?.aborted) {
      throw error;
    }

    throw new ApiError(
      "Unable to connect to the server. Please try again.",
      0
    );
  }

  const result: ApiResponse<T> = await response
    .json()
    .catch(() => ({
      success: false,
      message: "Invalid server response.",
    }));

  if (!response.ok || !result.success) {
    throw new ApiError(
      result.errors?.[0]?.message ??
        result.message ??
        "Request failed.",
      response.status
    );
  }

  return result;
}

export function requireData<T>(
  response: ApiResponse<T>
): T {
  if (response.data === undefined || response.data === null) {
    throw new ApiError("Missing server response data.", 502);
  }

  return response.data;
}