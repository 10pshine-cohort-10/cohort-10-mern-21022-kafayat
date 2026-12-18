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

export async function getNotes(
  signal?: AbortSignal
): Promise<Note[]> {
  const notes = requireData(
    await apiRequest<BackendNote[]>("/notes", { signal })
  );

  return notes.map(mapNote);
}

export async function createNote(
  title: string,
  content: string
): Promise<Note> {
  const note = requireData(
    await apiRequest<BackendNote>("/notes", {
      method: "POST",
      body: JSON.stringify({ title, content }),
    })
  );

  return mapNote(note);
}

export async function updateNote(
  id: string,
  title: string,
  content: string
): Promise<Note> {
  const note = requireData(
    await apiRequest<BackendNote>(
      `/notes/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: JSON.stringify({ title, content }),
      }
    )
  );

  return mapNote(note);
}

export async function deleteNote(
  id: string
): Promise<void> {
  await apiRequest(`/notes/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}