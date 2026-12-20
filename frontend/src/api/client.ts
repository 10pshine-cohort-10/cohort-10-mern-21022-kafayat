const configuredUrl: string = (
  import.meta.env.VITE_API_URL ??
  "http://localhost:5000/api"
);
let end = configuredUrl.length;
while (end > 0 && configuredUrl[end - 1] === "/") end--;
const API_URL = configuredUrl.slice(0, end);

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
  pagination?: { page: number; limit: number; hasMore: boolean };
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

  let payload: unknown;

  try {
    payload = await response.json();
  } catch {
    throw new ApiError(
      "Invalid server response.",
      response.ok ? 502 : response.status
    );
  }

  if (
    typeof payload !== "object" ||
    payload === null ||
    !("success" in payload) ||
    typeof payload.success !== "boolean"
  ) {
    throw new ApiError(
      "Invalid server response.",
      response.ok ? 502 : response.status
    );
  }

  const result = payload as ApiResponse<T>;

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
