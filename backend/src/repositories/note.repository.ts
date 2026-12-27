import pool from "../config/database";

import type { PoolClient } from "pg";

import {
  MAX_NOTES_PER_ACCOUNT,
  MAX_CREATION_RECORDS_PER_ACCOUNT,
  MAX_CONCURRENT_NOTE_CREATIONS,
} from "../config/notes";
import { AppError } from "../utils/app-error";

import type {
  Note,
  CreateNoteInput,
  UpdateNoteInput,
  NotesPagination,
  NotesPage,
} from "../types/note";

const activeCreations = new Map<string, number>();

export async function createNote(
  authId: string,
  input: CreateNoteInput,
  idempotencyKey: string,
  requestHash: string
): Promise<Note | null> {
  const activeCount = activeCreations.get(authId) ?? 0;

  if (activeCount >= MAX_CONCURRENT_NOTE_CREATIONS) {
    throw new AppError(
      "Too many concurrent note creation requests. Please try again.",
      429
    );
  }

  activeCreations.set(authId, activeCount + 1);

  let client: PoolClient | undefined;
  let discardClient = false;

  try {
    client = await pool.connect();

    await client.query("BEGIN ISOLATION LEVEL READ COMMITTED");

    const owner = await client.query<{ id: number }>(
      `SELECT id FROM public.users
       WHERE auth_id = $1 FOR NO KEY UPDATE`,
      [authId]
    );

    const user = owner.rows[0];

    if (!user) {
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
                created_at, updated_at, revision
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

    const ledger = await client.query<{ count: number }>(
      `SELECT COUNT(*)::integer AS count FROM public.note_creation_requests
       WHERE auth_id = $1`, [authId]
    );
    if (!ledger.rows[0]) throw new Error("Unable to determine creation record count.");
    if (ledger.rows[0].count > MAX_CREATION_RECORDS_PER_ACCOUNT) {
      throw new AppError("Account creation history limit reached.", 409);
    }

    const countResult = await client.query<{ count: number }>(
      `SELECT COUNT(*)::integer AS count
       FROM public.notes
       WHERE user_id = $1`,
      [user.id]
    );

    const count = countResult.rows[0];

    if (!count) {
      throw new Error("Unable to determine note count.");
    }

    if (count.count >= MAX_NOTES_PER_ACCOUNT) {
      throw new AppError(
        `Maximum of ${MAX_NOTES_PER_ACCOUNT} notes per account reached.`,
        409
      );
    }

    const result = await client.query<Note>(
      `INSERT INTO public.notes
       (user_id, title, content)
       SELECT id, $2, $3 FROM public.users
       WHERE auth_id = $1
       RETURNING id, user_id, title, content,
                 created_at, updated_at, revision`,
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
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch {
        discardClient = true;
      }
    }

    throw error;
  } finally {
    try {
      client?.release(discardClient);
    } finally {
      const remaining =
        (activeCreations.get(authId) ?? 1) - 1;

      if (remaining <= 0) {
        activeCreations.delete(authId);
      } else {
        activeCreations.set(authId, remaining);
      }
    }
  }
}

export async function findNotesByAuthId(
  authId: string,
  pagination: NotesPagination
): Promise<NotesPage> {
  try {
    const { before, limit } = pagination;

    const result = await pool.query<Note>(
      `SELECT id, user_id, title, content,
              created_at, updated_at, revision
       FROM public.notes
       WHERE user_id = (
         SELECT id
         FROM public.users
         WHERE auth_id = $1
       )
       AND ($3::integer IS NULL OR id < $3::integer)
       ORDER BY id DESC
       LIMIT $2`,
      [authId, limit + 1, before ?? null]
    );

    const notes = result.rows.slice(0, limit);
    const hasMore = result.rows.length > limit;
    return {
      notes,
      pagination: {
        nextCursor: hasMore ? notes[notes.length - 1]!.id : null,
        limit,
        hasMore,
      },
    };
  } catch (error: unknown) {
    throw error;
  }
}

export async function findNoteById(
  noteId: number,
  authId: string
): Promise<Note | null> {
  try {
    const result = await pool.query<Note>(
      `SELECT id, user_id, title, content,
              created_at, updated_at, revision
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
  } catch (error: unknown) {
    throw error;
  }
}

export async function updateNote(
  noteId: number,
  authId: string,
  input: UpdateNoteInput
): Promise<Note | null> {
  try {
    const result = await pool.query<Note>(
      `UPDATE public.notes
       SET title = $3,
           content = $4,
           updated_at = CURRENT_TIMESTAMP,
           revision = revision + 1
       WHERE id = $1 AND revision = $5
         AND user_id = (
           SELECT id
           FROM public.users
           WHERE auth_id = $2
           FOR SHARE
         )
       RETURNING id, user_id, title, content,
                 created_at, updated_at, revision`,
      [noteId, authId, input.title, input.content, input.revision]
    );

    return result.rows[0] ?? null;
  } catch (error: unknown) {
    throw error;
  }
}

export async function deleteNote(
  noteId: number,
  authId: string,
  revision: number
): Promise<boolean> {
  try {
    const result = await pool.query(
      `DELETE FROM public.notes
       WHERE id = $1 AND revision = $3
         AND user_id = (
           SELECT id
           FROM public.users
           WHERE auth_id = $2
           FOR SHARE
         )`,
      [noteId, authId, revision]
    );

    return (result.rowCount ?? 0) > 0;
  } catch (error: unknown) {
    throw error;
  }
}
