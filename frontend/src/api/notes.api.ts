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
  const notes = new Map<string, Note>();
  const limit = 50;

  for (let page = 1; page <= 1000; page++) {
    const response = await apiRequest<BackendNote[]>(
      `/notes?page=${page}&limit=${limit}`,
      { headers: accountHeaders(authId), signal }
    );
    const items = requireData(response);
    const pagination = response.pagination;

    if (!Array.isArray(items) || items.length > limit ||
        !pagination || pagination.page !== page ||
        pagination.limit !== limit ||
        typeof pagination.hasMore !== "boolean" ||
        (pagination.hasMore && items.length !== limit)) {
      throw new ApiError("Invalid notes pagination response.", 502);
    }

    for (const item of items) {
      const note = mapNote(item);
      notes.set(note.id, note);
    }

    if (!pagination.hasMore) {
      return Array.from(notes.values());
    }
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
  id: string
): Promise<void> {
  await apiRequest(
    `/notes/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      headers: accountHeaders(authId),
    }
  );
}

export async function getNote(authId: string, id: string, signal?: AbortSignal): Promise<Note> {
  return mapNote(requireData(await apiRequest<BackendNote>(`/notes/${encodeURIComponent(id)}`, { headers: accountHeaders(authId), signal })));
}
