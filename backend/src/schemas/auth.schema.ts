import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .max(255)
  .pipe(z.email("Invalid email address."))
  .transform((email) => email.toLowerCase());

const passwordSchema = z
  .string()
  .min(8, "Password must contain at least 8 characters.")
  .refine(
    (password: string): boolean =>
      Buffer.byteLength(password, "utf8") <= 72,
    "Password must not exceed 72 bytes."
  );

export const signupSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2)
      .max(100)
      .refine(
        (name: string): boolean =>
          !name.includes("\u0000"),
        "Name must not contain NUL characters."
      ),

    email: emailSchema,

    password: passwordSchema
      .regex(/[A-Z]/, "Include an uppercase letter.")
      .regex(/[a-z]/, "Include a lowercase letter.")
      .regex(/\d/, "Include a number.")
      .regex(/[^A-Za-z0-9]/, "Include a special character."),
  })
  .strict();

export const loginSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
  })
  .strict();

export type SignupInput = z.infer<typeof signupSchema>;

export type LoginInput = z.infer<typeof loginSchema>;
