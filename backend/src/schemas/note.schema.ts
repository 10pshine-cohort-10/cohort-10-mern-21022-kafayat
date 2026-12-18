import { z } from "zod";

const noteTitleSchema = z
  .string()
  .trim()
  .min(1, "Title is required.")
  .max(255, "Title cannot exceed 255 characters.")
  .refine(
    (value: string): boolean =>
      !value.includes("\u0000"),
    "Title contains an invalid character."
  );

const noteContentSchema = z
  .string()
  .max(100000, "Content cannot exceed 100,000 characters.")
  .refine(
    (value: string): boolean =>
      !value.includes("\u0000"),
    "Content contains an invalid character."
  );

export const createNoteSchema = z
  .object({
    title: noteTitleSchema,
    content: noteContentSchema,
  })
  .strict();

export const updateNoteSchema = createNoteSchema;

export const noteIdSchema = z
  .string()
  .regex(/^[1-9]\d*$/, "Invalid note ID.")
  .transform(Number)
  .pipe(
    z.number().int().positive().max(2147483647)
  );
