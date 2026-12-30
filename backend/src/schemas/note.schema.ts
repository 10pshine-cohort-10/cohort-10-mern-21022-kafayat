import { z } from "zod";

import {
  DEFAULT_NOTES_PAGE_SIZE,
  MAX_NOTES_PAGE_SIZE,
  MAX_NOTES_PAGE,
} from "../config/notes";

const noteTitleSchema = z
  .string()
  .trim()
  .min(1, "Title is required.")
  .max(255, "Title cannot exceed 255 characters.")
  .refine(
    (value) => !value.includes("\u0000"),
    "Title cannot contain NUL characters."
  );

const noteContentSchema = z
  .string()
  .max(100000, "Content cannot exceed 100,000 characters.")
  .refine(
    (value) => !value.includes("\u0000"),
    "Content cannot contain NUL characters."
  );

export const createNoteSchema = z
  .object({
    title: noteTitleSchema,
    content: noteContentSchema,
  })
  .strict();

export const updateNoteSchema = createNoteSchema.extend({
  revision: z.number().int().positive().max(2147483646),
});

export const noteIdSchema = z
  .string()
  .regex(/^[1-9]\d*$/, "Invalid note ID.")
  .transform(Number)
  .pipe(
    z.number().int().positive().max(2147483647)
  );

export const notesPaginationSchema = z
  .object({
    page: z
      .string()
      .regex(/^[1-9]\d*$/)
      .transform(Number)
      .pipe(
        z.number().int().min(1).max(MAX_NOTES_PAGE)
      )
      .optional()
      .transform((value) => value ?? 1),

    limit: z
      .string()
      .regex(/^[1-9]\d*$/)
      .transform(Number)
      .pipe(
        z.number().int().min(1).max(MAX_NOTES_PAGE_SIZE)
      )
      .optional()
      .transform(
        (value) => value ?? DEFAULT_NOTES_PAGE_SIZE
      ),
  })
  .strict();
