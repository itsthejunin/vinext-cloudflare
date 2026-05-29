import * as z from "zod";

export const aiActionSchema = z.enum(["summarize", "tags", "chat"]);

export const aiFormSchema = z.object({
  action: aiActionSchema,
  text: z.string().min(1, "Please enter some text for the AI to process"),
});

export type AiAction = z.infer<typeof aiActionSchema>;
export type AiFormValues = z.infer<typeof aiFormSchema>;
