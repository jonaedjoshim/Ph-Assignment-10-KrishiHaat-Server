import { z } from "zod";

export const askAssistantSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  previousInteractionId: z.string().trim().min(1).max(200).optional(),
});

export type AskAssistantInput = z.infer<typeof askAssistantSchema>;
