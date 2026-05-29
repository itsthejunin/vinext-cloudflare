import * as z from "zod";

export const workflowSchema = z.object({
  postUid: z.string().min(1, "Post UID is required"),
});

export type WorkflowValues = z.infer<typeof workflowSchema>;
