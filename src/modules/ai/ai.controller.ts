import type { Request, Response } from "express";

import * as aiService from "./ai.service.js";
import { askAssistantSchema } from "./ai.validation.js";

export const askAssistant = async (req: Request, res: Response) => {
  const input = askAssistantSchema.parse(req.body);
  const result = await aiService.answerAssistantMessage(input, {
    email: req.user!.email,
    role: req.user!.role,
  });

  res.json({ success: true, data: result });
};
