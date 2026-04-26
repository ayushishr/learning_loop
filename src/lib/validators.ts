import { z } from "zod";

export const signupSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  email: z.string().trim().toLowerCase().email("Invalid email"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export const deckCreateSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(120),
  description: z.string().trim().max(500).optional().default(""),
  tags: z.array(z.string().trim().max(30)).max(10).optional().default([]),
});

export const deckUpdateSchema = deckCreateSchema.partial();

export const cardCreateSchema = z.object({
  front: z.string().trim().min(1, "Front is required").max(2000),
  back: z.string().trim().min(1, "Back is required").max(2000),
});

export const cardUpdateSchema = cardCreateSchema.partial();

export const reviewSchema = z.object({
  grade: z.enum(["again", "hard", "good", "easy"]),
});

export const aiGenerateSchema = z.object({
  source: z.string().trim().min(20, "Provide at least 20 characters of source text").max(15000),
  count: z.number().int().min(3).max(20).optional().default(8),
  deckId: z.string().optional(),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type DeckCreateInput = z.infer<typeof deckCreateSchema>;
export type CardCreateInput = z.infer<typeof cardCreateSchema>;
export type ReviewInput = z.infer<typeof reviewSchema>;
export type AiGenerateInput = z.infer<typeof aiGenerateSchema>;
