import pool from "../config/database";

import type {
  Note,
  CreateNoteInput,
  UpdateNoteInput,
} from "../types/note";

export async function createNote(
  userId: number,
  input: CreateNoteInput
): Promise<Note> {
  const result = await pool.query<Note>(
    `INSERT INTO public.notes (user_id, title, content)
     VALUES ($1, $2, $3)
     RETURNING id, user_id, title, content,
               created_at, updated_at`,
    [userId, input.title, input.content]
  );

  const note = result.rows[0];

  if (!note) {
    throw new Error("Failed to create note.");
  }

  return note;
}

export async function findNotesByUserId(
  userId: number
): Promise<Note[]> {
  const result = await pool.query<Note>(
    `SELECT id, user_id, title, content,
            created_at, updated_at
     FROM public.notes
     WHERE user_id = $1
     ORDER BY updated_at DESC, id DESC`,
    [userId]
  );

  return result.rows;
}

export async function findNoteById(
  noteId: number,
  userId: number
): Promise<Note | null> {
  const result = await pool.query<Note>(
    `SELECT id, user_id, title, content,
            created_at, updated_at
     FROM public.notes
     WHERE id = $1 AND user_id = $2`,
    [noteId, userId]
  );

  return result.rows[0] ?? null;
}

export async function updateNote(
  noteId: number,
  userId: number,
  input: UpdateNoteInput
): Promise<Note | null> {
  const result = await pool.query<Note>(
    `UPDATE public.notes
     SET title = $3,
         content = $4,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $1 AND user_id = $2
     RETURNING id, user_id, title, content,
               created_at, updated_at`,
    [noteId, userId, input.title, input.content]
  );

  return result.rows[0] ?? null;
}

export async function deleteNote(
  noteId: number,
  userId: number
): Promise<boolean> {
  const result = await pool.query(
    `DELETE FROM public.notes
     WHERE id = $1 AND user_id = $2`,
    [noteId, userId]
  );

  return (result.rowCount ?? 0) > 0;
}