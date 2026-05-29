import * as z from "zod";

export const postSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").max(100, "Title is too long"),
  content: z.string().min(10, "Content must be at least 10 characters"),
});

export type PostValues = z.infer<typeof postSchema>;
