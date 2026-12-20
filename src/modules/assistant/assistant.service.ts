import { HttpError } from "../../lib/http-error.js";
import { getGeminiClient, geminiModel } from "./gemini.js";
import type { AskAssistantInput } from "./assistant.validation.js";

export interface AssistantViewer {
  email: string;
  role: "user" | "operator" | "admin";
}

export interface AssistantReply {
  reply: string;
  interactionId: string | null;
}

const ASSISTANT_PREAMBLE = [
  "You are the KrishiHaat assistant for a farm-to-home harvest pre-order platform in Bangladesh.",
  "Be concise and helpful. Reply in the same language the user writes in (Bangla or English).",
  "KrishiHaat basics: admins manage crops; verified farmer groups (operators) publish harvest batches with price per kg and harvest date; buyers browse open batches, place a pre-order for a quantity in kg, and pay with SSLCommerz. Batch stock is reduced only after payment is validated.",
  "Do not invent live data such as current prices, availability, harvest dates, order status, or payment status. If the user asks about live data, tell them to check the batches/orders pages. Do not invent platform policies (refunds, delivery times, payment methods) that are not stated here; if unsure, say so and suggest checking the relevant page.",
].join("\n");

const buildInput = (message: string, hasPreviousInteraction: boolean) =>
  hasPreviousInteraction
    ? message
    : `${ASSISTANT_PREAMBLE}\n\nUser question:\n${message}`;

// Doc-following call: GoogleGenAI Interactions API
// (https://aistudio.google.com/docs/get-started), with server-side state via
// previous_interaction_id for follow-up turns.
export const answerAssistantMessage = async (
  input: AskAssistantInput,
  _viewer: AssistantViewer,
): Promise<AssistantReply> => {
  const ai = getGeminiClient();
  const previousInteractionId = input.previousInteractionId;

  try {
    const interaction = await ai.interactions.create({
      model: geminiModel,
      input: buildInput(input.message, Boolean(previousInteractionId)),
      ...(previousInteractionId
        ? { previous_interaction_id: previousInteractionId }
        : {}),
    });

    return {
      reply:
        interaction.output_text ??
        "Sorry, I could not produce a reply. Please try again.",
      interactionId: interaction.id ?? null,
    };
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.error("assistant reply failed", error);
    throw new HttpError(
      502,
      "The AI assistant is temporarily unavailable. Please try again later.",
    );
  }
};
