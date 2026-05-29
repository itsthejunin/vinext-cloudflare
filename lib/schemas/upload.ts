import * as z from "zod";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

export const uploadSchema = z.object({
  file: z
    .any()
    .refine((file) => file instanceof File, "File is required")
    .refine((file) => file?.size <= MAX_FILE_SIZE, `Max file size is 10MB.`)
    .refine(
      (file) => ACCEPTED_IMAGE_TYPES.includes(file?.type) || file?.type === "application/pdf",
      "Only .jpg, .jpeg, .png, .webp and .pdf formats are supported."
    ),
});

export type UploadValues = z.infer<typeof uploadSchema>;
