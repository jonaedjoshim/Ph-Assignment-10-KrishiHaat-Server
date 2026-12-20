import type { Request, Response } from "express";

import * as assistantService from "./assistant.service.js";
import { askAssistantSchema } from "./assistant.validation.js";

export const askAssistant = async (req: Request, res: Response) => {
  const input = askAssistantSchema.parse(req.body);
  const result = await assistantService.answerAssistantMessage(input, {
    email: req.user!.email,
    role: req.user!.role,
  });

  res.json({ success: true, data: result });
};
