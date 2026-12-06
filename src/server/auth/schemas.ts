import "server-only";
import { z } from "zod";

/** Same rules as the forms (PRD 3.3). The API is the source of truth. */
const email = z.string().trim().toLowerCase().email("Enter a valid email address, like name@example.com");

const newPassword = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(72, "Use 72 characters or fewer") // bcrypt only reads the first 72 bytes
  .refine((p) => Buffer.byteLength(p, "utf8") <= 72, "Use 72 characters or fewer");

export const signUpSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(80, "Use 80 characters or fewer"),
  email,
  password: newPassword,
});

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password").max(200),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z.object({
  token: z.string().min(20).max(200),
  password: newPassword,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password").max(200),
  newPassword,
});
