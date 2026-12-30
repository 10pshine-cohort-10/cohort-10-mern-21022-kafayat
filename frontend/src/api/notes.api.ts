import type { ApiResponse } from "./client";
import { ApiError, apiRequest, requireData } from "./client";
import type { Note } from "../types/note";

interface BackendNote {
  id: number;
  revision: number;
  user_id: number;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}

function mapNote(note: BackendNote): Note {
  return {
    id: String(note.id),
    revision: note.revision,
    title: note.title,
    content: note.content,
    createdAt: note.created_at,
    updatedAt: note.updated_at,
  };
}

function accountHeaders(authId: string): Headers {
  return new Headers({
    "X-Expected-Account": authId,
  });
}

export async function getNotes(
  authId: string,
  signal?: AbortSignal
): Promise<Note[]> {
  const notes: Note[] = [];
  const limit = 50;
  let before: number | null = null;

  for (let page = 0; page < 1000; page++) {
    const response: ApiResponse<BackendNote[]> = await apiRequest<BackendNote[]>(
      `/notes?limit=${limit}${before === null ? "" : `&before=${before}`}`,
      { headers: accountHeaders(authId), signal }
    );
    const items = requireData(response);
    const pagination: ApiResponse<BackendNote[]>["pagination"] = response.pagination;
    if (!Array.isArray(items) || items.length > limit ||
        !pagination || pagination.limit !== limit ||
        typeof pagination.hasMore !== "boolean" ||
        (pagination.hasMore && items.length !== limit)) {
      throw new ApiError("Invalid notes pagination response.", 502);
    }
    let previous: number = before ?? 2147483648;
    for (const item of items) {
      if (!item || !Number.isInteger(item.id) || item.id <= 0 || item.id >= previous) {
        throw new ApiError("Invalid notes pagination order.", 502);
      }
      previous = item.id;
      notes.push(mapNote(item));
    }
    if (!pagination.hasMore) {
      if (pagination.nextCursor !== null) throw new ApiError("Invalid notes cursor.", 502);
      return notes;
    }
    if (pagination.nextCursor !== previous) throw new ApiError("Invalid notes cursor.", 502);
    before = previous;
  }
  throw new ApiError("Notes collection exceeds the supported page range.", 502);
}

export async function createNote(
  authId: string,
  title: string,
  content: string,
  idempotencyKey: string
): Promise<Note> {
  const headers = accountHeaders(authId);

  headers.set("Idempotency-Key", idempotencyKey);

  const response = await apiRequest<BackendNote>(
    "/notes",
    {
      method: "POST",
      headers,
      body: JSON.stringify({ title, content }),
    }
  );

  return mapNote(requireData(response));
}

export async function updateNote(
  authId: string,
  id: string,
  title: string,
  content: string,
  revision: number
): Promise<Note> {
  const response = await apiRequest<BackendNote>(
    `/notes/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      headers: accountHeaders(authId),
      body: JSON.stringify({ title, content, revision }),
    }
  );

  return mapNote(requireData(response));
}

export async function deleteNote(
  authId: string,
  id: string,
  revision: number
): Promise<void> {
  await apiRequest(
    `/notes/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      headers: accountHeaders(authId),
      body: JSON.stringify({ revision }),
    }
  );
}

export async function getNote(authId: string, id: string, signal?: AbortSignal): Promise<Note> {
  return mapNote(requireData(await apiRequest<BackendNote>(`/notes/${encodeURIComponent(id)}`, { headers: accountHeaders(authId), signal })));
}
