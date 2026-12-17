import sanitizeHtml from "sanitize-html";

import * as noteRepository from "../repositories/note.repository";
import { AppError } from "../utils/app-error";

import type {
  Note,
  CreateNoteInput,
  UpdateNoteInput,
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
  userId: number,
  input: CreateNoteInput
): Promise<Note> {
  return noteRepository.createNote(userId, {
    title: input.title,
    content: sanitizeContent(input.content),
  });
}

export async function getNotes(
  userId: number
): Promise<Note[]> {
  return noteRepository.findNotesByUserId(userId);
}

export async function getNoteById(
  noteId: number,
  userId: number
): Promise<Note> {
  const note = await noteRepository.findNoteById(
    noteId,
    userId
  );

  if (!note) {
    throw new AppError("Note not found.", 404);
  }

  return note;
}

export async function updateNote(
  noteId: number,
  userId: number,
  input: UpdateNoteInput
): Promise<Note> {
  const note = await noteRepository.updateNote(
    noteId,
    userId,
    {
      title: input.title,
      content: sanitizeContent(input.content),
    }
  );

  if (!note) {
    throw new AppError("Note not found.", 404);
  }

  return note;
}

export async function deleteNote(
  noteId: number,
  userId: number
): Promise<void> {
  const deleted = await noteRepository.deleteNote(
    noteId,
    userId
  );

  if (!deleted) {
    throw new AppError("Note not found.", 404);
  }
}