import pool from "../config/database";

import type {
  Note,
  CreateNoteInput,
  UpdateNoteInput,
} from "../types/note";

export async function createNote(
  authId: string,
  input: CreateNoteInput
): Promise<Note | null> {
  const result = await pool.query<Note>(
    `INSERT INTO public.notes (user_id, title, content)
     SELECT id, $2, $3
     FROM public.users
     WHERE auth_id = $1
     FOR SHARE
     RETURNING id, user_id, title, content,
               created_at, updated_at`,
    [authId, input.title, input.content]
  );

  return result.rows[0] ?? null;
}

export async function findNotesByAuthId(
  authId: string
): Promise<Note[]> {
  const result = await pool.query<Note>(
    `SELECT id, user_id, title, content,
            created_at, updated_at
     FROM public.notes
     WHERE user_id = (
       SELECT id
       FROM public.users
       WHERE auth_id = $1
     )
     ORDER BY updated_at DESC, id DESC`,
    [authId]
  );

  return result.rows;
}

export async function findNoteById(
  noteId: number,
  authId: string
): Promise<Note | null> {
  const result = await pool.query<Note>(
    `SELECT id, user_id, title, content,
            created_at, updated_at
     FROM public.notes
     WHERE id = $1
       AND user_id = (
         SELECT id
         FROM public.users
         WHERE auth_id = $2
       )`,
    [noteId, authId]
  );

  return result.rows[0] ?? null;
}

export async function updateNote(
  noteId: number,
  authId: string,
  input: UpdateNoteInput
): Promise<Note | null> {
  const result = await pool.query<Note>(
    `UPDATE public.notes
     SET title = $3,
         content = $4,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $1
       AND user_id = (
         SELECT id
         FROM public.users
         WHERE auth_id = $2
         FOR SHARE
       )
     RETURNING id, user_id, title, content,
               created_at, updated_at`,
    [noteId, authId, input.title, input.content]
  );

  return result.rows[0] ?? null;
}

export async function deleteNote(
  noteId: number,
  authId: string
): Promise<boolean> {
  const result = await pool.query(
    `DELETE FROM public.notes
     WHERE id = $1
       AND user_id = (
         SELECT id
         FROM public.users
         WHERE auth_id = $2
         FOR SHARE
       )`,
    [noteId, authId]
  );

  return (result.rowCount ?? 0) > 0;
}