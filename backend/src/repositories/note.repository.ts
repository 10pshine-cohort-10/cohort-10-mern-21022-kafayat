import { AppError } from "../utils/app-error";
import pool from "../config/database";

import type {
  Note,
  CreateNoteInput,
  UpdateNoteInput,
} from "../types/note";

export async function createNote(
  authId: string,
  input: CreateNoteInput,
  idempotencyKey: string,
  requestHash: string
): Promise<Note | null> {
  const client = await pool.connect();
  let discardClient = false;

  try {
    await client.query("BEGIN");

    const owner = await client.query(
      `SELECT id FROM public.users
       WHERE auth_id = $1 FOR SHARE`,
      [authId]
    );

    if (owner.rowCount === 0) {
      await client.query("ROLLBACK");
      return null;
    }

    await client.query(
      `INSERT INTO public.note_creation_requests
       (auth_id, idempotency_key, request_hash)
       VALUES ($1, $2, $3)
       ON CONFLICT (auth_id, idempotency_key)
       DO NOTHING`,
      [authId, idempotencyKey, requestHash]
    );

    const operations = await client.query<{
      request_hash: string;
      note_id: number | null;
    }>(
      `SELECT request_hash, note_id
       FROM public.note_creation_requests
       WHERE auth_id = $1 AND idempotency_key = $2
       FOR UPDATE`,
      [authId, idempotencyKey]
    );

    const operation = operations.rows[0];

    if (!operation) {
      throw new Error("Creation operation not found.");
    }

    if (operation.request_hash !== requestHash) {
      throw new AppError(
        "Idempotency key already used with different data.",
        409
      );
    }

    if (operation.note_id !== null) {
      const existing = await client.query<Note>(
        `SELECT id, user_id, title, content,
                created_at, updated_at
         FROM public.notes
         WHERE id = $1
           AND user_id = (
             SELECT id FROM public.users
             WHERE auth_id = $2
           )`,
        [operation.note_id, authId]
      );

      const previous = existing.rows[0];

      if (!previous) {
        throw new AppError(
          "The previously created note no longer exists.",
          410
        );
      }

      await client.query("COMMIT");

      return previous;
    }

    const result = await client.query<Note>(
      `INSERT INTO public.notes
       (user_id, title, content)
       SELECT id, $2, $3 FROM public.users
       WHERE auth_id = $1
       RETURNING id, user_id, title, content,
                 created_at, updated_at`,
      [authId, input.title, input.content]
    );

    const note = result.rows[0];

    if (!note) {
      throw new AppError("Authentication required.", 401);
    }

    await client.query(
      `UPDATE public.note_creation_requests
       SET note_id = $3
       WHERE auth_id = $1 AND idempotency_key = $2`,
      [authId, idempotencyKey, note.id]
    );

    await client.query("COMMIT");

    return note;
  } catch (error: unknown) {
    try {
      await client.query("ROLLBACK");
    } catch {
      discardClient = true;
    }

    throw error;
  } finally {
    client.release(discardClient);
  }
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