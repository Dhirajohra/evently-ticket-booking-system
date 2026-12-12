import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(320)
    .transform((value) => value.toLowerCase()),
  password: z.string().min(8).refine(
    (value) => Buffer.byteLength(value, "utf8") <= 72,
    "Password must not exceed 72 UTF-8 bytes"
  ),
}).strict();

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().trim().email().max(320)
    .transform((value) => value.toLowerCase()),
  password: z.string().min(1),
}).strict();

export type LoginInput = z.infer<typeof loginSchema>;
