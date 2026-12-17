import type { Request, Response } from "express";

import * as noteService from "../services/note.service";
import { noteIdSchema } from "../schemas/note.schema";
import { AppError } from "../utils/app-error";

import type {
  CreateNoteInput,
  UpdateNoteInput,
} from "../types/note";

function getUserId(req: Request): number {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  return req.user.id;
}

function getNoteId(req: Request): number {
  const result = noteIdSchema.safeParse(req.params.id);

  if (!result.success) {
    throw new AppError("Invalid note ID.", 400);
  }

  return result.data;
}

export async function createNote(
  req: Request,
  res: Response
): Promise<void> {
  const userId = getUserId(req);
  const input: CreateNoteInput = req.body;

  const note = await noteService.createNote(
    userId,
    input
  );

  req.log.info(
    { userId, noteId: note.id },
    "Note created successfully"
  );

  res.status(201).json({
    success: true,
    message: "Note created successfully.",
    data: note,
  });
}

export async function getNotes(
  req: Request,
  res: Response
): Promise<void> {
  const userId = getUserId(req);

  const notes = await noteService.getNotes(userId);

  req.log.info(
    { userId, noteCount: notes.length },
    "User notes retrieved"
  );

  res.status(200).json({
    success: true,
    data: notes,
  });
}

export async function getNoteById(
  req: Request,
  res: Response
): Promise<void> {
  const userId = getUserId(req);
  const noteId = getNoteId(req);

  const note = await noteService.getNoteById(
    noteId,
    userId
  );

  req.log.info(
    { userId, noteId },
    "Note retrieved successfully"
  );

  res.status(200).json({
    success: true,
    data: note,
  });
}

export async function updateNote(
  req: Request,
  res: Response
): Promise<void> {
  const userId = getUserId(req);
  const noteId = getNoteId(req);
  const input: UpdateNoteInput = req.body;

  const note = await noteService.updateNote(
    noteId,
    userId,
    input
  );

  req.log.info(
    { userId, noteId },
    "Note updated successfully"
  );

  res.status(200).json({
    success: true,
    message: "Note updated successfully.",
    data: note,
  });
}

export async function deleteNote(
  req: Request,
  res: Response
): Promise<void> {
  const userId = getUserId(req);
  const noteId = getNoteId(req);

  await noteService.deleteNote(noteId, userId);

  req.log.info(
    { userId, noteId },
    "Note deleted successfully"
  );

  res.status(200).json({
    success: true,
    message: "Note deleted successfully.",
  });
}