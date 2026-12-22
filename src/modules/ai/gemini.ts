import { GoogleGenAI } from "@google/genai";

import { env } from "../../config/env.js";
import { HttpError } from "../../lib/http-error.js";

export const geminiModel = env.geminiModel;

let client: GoogleGenAI | null = null;

// Lazily created so the API can boot without a Gemini key during local
// development / payment debugging; the assistant route fails clearly instead.
export const getGeminiClient = (): GoogleGenAI => {
  if (!env.geminiApiKey) {
    throw new HttpError(
      503,
      "AI assistant is not configured. Set GEMINI_API_KEY on the server.",
    );
  }

  client ??= new GoogleGenAI({
    apiKey: env.geminiApiKey,
    httpOptions: { timeout: 15_000 },
  });
  return client;
};
