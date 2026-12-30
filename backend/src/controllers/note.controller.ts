import type {
  Request,
  Response,
  NextFunction,
} from "express";

import * as noteService from "../services/note.service";

import {
  noteIdSchema,
  notesPaginationSchema,
} from "../schemas/note.schema";

import { AppError } from "../utils/app-error";

import type {
  CreateNoteInput,
  UpdateNoteInput,
} from "../types/note";

import type {
  AuthenticatedUser,
} from "../types/user";

function getAuthenticatedUser(
  req: Request
): AuthenticatedUser {
  if (!req.user) {
    throw new AppError("Authentication required.", 401);
  }

  return req.user;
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
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = getAuthenticatedUser(req);
    const input: CreateNoteInput = req.body;

    const idempotencyKey = req.get("Idempotency-Key");

    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (!idempotencyKey || !uuidPattern.test(idempotencyKey)) {
      throw new AppError(
        "A valid idempotency key is required.",
        400
      );
    }

    const note = await noteService.createNote(
      user.auth_id,
      input,
      idempotencyKey
    );

    req.log.info(
      { userId: user.id, noteId: note.id },
      "Note created successfully"
    );

    res.status(201).json({
      success: true,
      message: "Note created successfully.",
      data: note,
    });
  } catch (error: unknown) {
    next(error);
  }
}

export async function getNotes(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = getAuthenticatedUser(req);

    const result = notesPaginationSchema.safeParse(
      req.query
    );

    if (!result.success) {
      throw new AppError(
        "Invalid pagination parameters.",
        400
      );
    }

    const { notes, pagination } =
      await noteService.getNotes(
        user.auth_id,
        result.data
      );

    req.log.info(
      {
        userId: user.id,
        noteCount: notes.length,
        before: result.data.before,
        limit: pagination.limit,
      },
      "User notes retrieved"
    );

    res.status(200).json({
      success: true,
      data: notes,
      pagination,
    });
  } catch (error: unknown) {
    next(error);
  }
}

export async function getNoteById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = getAuthenticatedUser(req);
    const noteId = getNoteId(req);

    const note = await noteService.getNoteById(
      noteId,
      user.auth_id
    );

    req.log.info(
      { userId: user.id, noteId },
      "Note retrieved successfully"
    );

    res.status(200).json({
      success: true,
      data: note,
    });
  } catch (error: unknown) {
    next(error);
  }
}

export async function updateNote(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = getAuthenticatedUser(req);
    const noteId = getNoteId(req);
    const input: UpdateNoteInput = req.body;

    const note = await noteService.updateNote(
      noteId,
      user.auth_id,
      input
    );

    req.log.info(
      { userId: user.id, noteId },
      "Note updated successfully"
    );

    res.status(200).json({
      success: true,
      message: "Note updated successfully.",
      data: note,
    });
  } catch (error: unknown) {
    next(error);
  }
}

export async function deleteNote(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = getAuthenticatedUser(req);
    const noteId = getNoteId(req);

    await noteService.deleteNote(
      noteId,
      user.auth_id,
      req.body.revision as number
    );

    req.log.info(
      { userId: user.id, noteId },
      "Note deleted successfully"
    );

    res.status(200).json({
      success: true,
      message: "Note deleted successfully.",
    });
  } catch (error: unknown) {
    next(error);
  }
}
