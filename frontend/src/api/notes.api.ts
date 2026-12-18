import { apiRequest, requireData } from "./client";
import type { Note } from "../types/note";

interface BackendNote {
  id: number;
  user_id: number;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}

function mapNote(note: BackendNote): Note {
  return {
    id: String(note.id),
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
  const response = await apiRequest<BackendNote[]>(
    "/notes",
    {
      headers: accountHeaders(authId),
      signal,
    }
  );

  return requireData(response).map(mapNote);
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
  content: string
): Promise<Note> {
  const response = await apiRequest<BackendNote>(
    `/notes/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      headers: accountHeaders(authId),
      body: JSON.stringify({ title, content }),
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