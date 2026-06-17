import { useAuthStore } from "@/stores/authStore";
import { useToastStore } from "@/stores/toastStore";
import { ApiError, type ApiErrorBody } from "@/lib/api/errors";

export async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const { role, userId } = useAuthStore.getState();

  try {
    const response = await fetch(path, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        "x-user-role": role,
        "x-user-id": userId,
        ...(init?.headers ?? {}),
      },
    });

    if (!response.ok) {
      const body = (await response.json().catch(() => ({
        error: response.statusText,
        code: "HTTP_ERROR",
      }))) as ApiErrorBody;

      const apiError = new ApiError(response.status, body);

      if (response.status === 403) {
        useToastStore
          .getState()
          .show("Insufficient permissions", "error");
      }

      throw apiError;
    }

    return response.json() as Promise<T>;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (init?.signal?.aborted) {
      throw new ApiError(0, {
        error: "Request cancelled",
        code: "ABORTED",
      });
    }

    throw new ApiError(0, {
      error: "Network error. Check your connection.",
      code: "NETWORK_ERROR",
    });
  }
}
