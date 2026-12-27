import { createHash } from "node:crypto";
import sanitizeHtml from "sanitize-html";

import * as noteRepository from "../repositories/note.repository";
import { AppError } from "../utils/app-error";

import type {
  Note,
  CreateNoteInput,
  UpdateNoteInput,
  NotesPagination,
  NotesPage,
} from "../types/note";

function sanitizeContent(content: string): string {
  return sanitizeHtml(content, {
    allowedTags: [
      "p",
      "br",
      "strong",
      "b",
      "em",
      "i",
      "u",
      "s",
      "del",
      "strike",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "ul",
      "ol",
      "li",
      "blockquote",
      "pre",
      "code",
      "hr",
      "a",
    ],
    allowedAttributes: {
      a: ["href", "title"],
      ol: ["start"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowProtocolRelative: false,
  });
}

export async function createNote(
  authId: string,
  input: CreateNoteInput,
  idempotencyKey: string
): Promise<Note> {
  try {
    const requestHash = createHash("sha256")
      .update(JSON.stringify([input.title, input.content]))
      .digest("hex");

    const note = await noteRepository.createNote(
      authId,
      {
        title: input.title,
        content: sanitizeContent(input.content),
      },
      idempotencyKey,
      requestHash
    );

    if (!note) {
      throw new AppError("Authentication required.", 401);
    }

    return note;
  } catch (error: unknown) {
    throw error;
  }
}

export async function getNotes(
  authId: string,
  pagination: NotesPagination
): Promise<NotesPage> {
  try {
    return await noteRepository.findNotesByAuthId(
      authId,
      pagination
    );
  } catch (error: unknown) {
    throw error;
  }
}

export async function getNoteById(
  noteId: number,
  authId: string
): Promise<Note> {
  try {
    const note = await noteRepository.findNoteById(
      noteId,
      authId
    );

    if (!note) {
      throw new AppError("Note not found.", 404);
    }

    return note;
  } catch (error: unknown) {
    throw error;
  }
}

export async function updateNote(
  noteId: number,
  authId: string,
  input: UpdateNoteInput
): Promise<Note> {
  try {
    const note = await noteRepository.updateNote(
      noteId,
      authId,
      {
        title: input.title,
        content: sanitizeContent(input.content),
        revision: input.revision,
      }
    );

    if (!note) {
      if (await noteRepository.findNoteById(noteId, authId)) {
        throw new AppError("Note revision conflict. Reload the note before saving.", 409);
      }
      throw new AppError("Note not found.", 404);
    }

    return note;
  } catch (error: unknown) {
    throw error;
  }
}

export async function deleteNote(
  noteId: number,
  authId: string,
  revision: number
): Promise<void> {
  try {
    const deleted = await noteRepository.deleteNote(
      noteId,
      authId,
      revision
    );

    if (!deleted) {
      if (await noteRepository.findNoteById(noteId, authId)) {
        throw new AppError("Note revision conflict. Reload the note before deleting.", 409);
      }
      throw new AppError("Note not found.", 404);
    }
  } catch (error: unknown) {
    throw error;
  }
}
