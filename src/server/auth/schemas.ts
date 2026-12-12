import "server-only";
import { z } from "zod";

/** Same rules as the forms (PRD 3.3). The API is the source of truth. */
const EMAIL_MESSAGE = "Enter a valid email address, like name@example.com";
const email = z
  .string({ error: "Enter your email address" })
  .trim()
  .toLowerCase()
  .min(1, "Enter your email address")
  .max(254, EMAIL_MESSAGE)
  .pipe(z.email({ error: EMAIL_MESSAGE }));

const newPassword = z
  .string({ error: "Create a password" })
  .min(8, "Use at least 8 characters")
  // bcrypt only reads the first 72 bytes; accented letters and emoji take more than one.
  .refine((p) => Buffer.byteLength(p, "utf8") <= 72, "That password is too long. Use a shorter one.");

export const signUpSchema = z.object({
  name: z.string({ error: "Enter your name" }).trim().min(1, "Enter your name").max(80, "Use 80 characters or fewer"),
  email,
  password: newPassword,
});

export const signInSchema = z.object({
  email,
  password: z.string({ error: "Enter your password" }).min(1, "Enter your password").max(200),
});

export const forgotPasswordSchema = z.object({
  email,
  /** Where to return after the reset (a join link only; anything else is dropped by the route). */
  next: z.string().max(300).optional(),
});

export const resetPasswordSchema = z.object({
  // Any token string is accepted here; a wrong one is answered with 410 by the route.
  token: z.string().max(200).default(""),
  password: newPassword,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string({ error: "Enter your current password" }).min(1, "Enter your current password").max(200),
  newPassword,
});
