import pool from "../config/database";

import type { PoolClient } from "pg";

import {
  MAX_NOTES_PER_ACCOUNT,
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
  input: CreateNoteInput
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

    await client.query(
      "BEGIN ISOLATION LEVEL READ COMMITTED"
    );

    const userResult = await client.query<{ id: number }>(
      `SELECT id
       FROM public.users
       WHERE auth_id = $1
       FOR NO KEY UPDATE`,
      [authId]
    );

    const user = userResult.rows[0];

    if (!user) {
      await client.query("ROLLBACK");
      return null;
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
      `INSERT INTO public.notes (user_id, title, content)
       VALUES ($1, $2, $3)
       RETURNING id, user_id, title, content,
                 created_at, updated_at`,
      [user.id, input.title, input.content]
    );

    const note = result.rows[0];

    if (!note) {
      throw new Error("Note creation returned no result.");
    }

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
    const { page, limit } = pagination;
    const offset = (page - 1) * limit;

    const result = await pool.query<Note>(
      `SELECT id, user_id, title, content,
              created_at, updated_at
       FROM public.notes
       WHERE user_id = (
         SELECT id
         FROM public.users
         WHERE auth_id = $1
       )
       ORDER BY updated_at DESC, id DESC
       LIMIT $2 OFFSET $3`,
      [authId, limit + 1, offset]
    );

    return {
      notes: result.rows.slice(0, limit),
      pagination: {
        page,
        limit,
        hasMore: result.rows.length > limit,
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
  } catch (error: unknown) {
    throw error;
  }
}

export async function deleteNote(
  noteId: number,
  authId: string
): Promise<boolean> {
  try {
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
  } catch (error: unknown) {
    throw error;
  }
}
