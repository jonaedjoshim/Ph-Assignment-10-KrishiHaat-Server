import axios from "axios";

import { env } from "../../config/env.js";
import { HttpError } from "../../lib/http-error.js";
import { Batch } from "../batch/batch.model.js";
import { Crop } from "../crop/crop.model.js";
import { Order } from "../order/order.model.js";
import { Payment } from "../payment/payment.model.js";
import { detectDataIntent, type AiDataIntent } from "./data-intent.js";
import { findMatchingFaqs, type FaqEntry } from "./faq.js";
import { getGeminiClient, geminiModel } from "./gemini.js";
import type { AskAssistantInput } from "./ai.validation.js";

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
  "Do not invent live data such as current prices, availability, harvest dates, order status, or payment status beyond the verified data sections below. If no verified data section covers the question, tell the user to check the batches/orders pages. Do not invent platform policies (refunds, delivery times, payment methods) that are not stated here or in the FAQ section; if unsure, say so and suggest checking the relevant page.",
].join("\n");

const isoDate = (value: Date | string | undefined) =>
  value ? new Date(value).toISOString().slice(0, 10) : "not set";

async function openBatchesContext(): Promise<string> {
  const batches = await Batch.find({ status: "open", availableKg: { $gt: 0 } })
    .sort({ harvestDate: 1 })
    .limit(6)
    .lean();
  if (batches.length === 0) {
    return "There are currently no open harvest batches with kg available.";
  }
  const lines = batches.map(
    (b) =>
      `- ${b.title} (${b.cropName}, ${b.category}) from ${b.farmName ?? b.operatorName ?? "a farmer group"}, ${b.district}: BDT ${b.pricePerKg}/kg, minimum order ${b.minOrderKg} kg, delivery charge BDT ${b.deliveryCharge}, ${b.availableKg} kg of ${b.totalKg} kg available, harvest expected ${isoDate(b.harvestDate)}`,
  );
  return `Currently open batches:\n${lines.join("\n")}`;
}

async function cropsContext(): Promise<string> {
  const crops = await Crop.find({ isActive: true }).sort({ name: 1 }).lean();
  if (crops.length === 0) return "There are currently no active crops listed.";
  const lines = crops.map(
    (c) => `- ${c.name} (${c.category}${c.season ? `, season ${c.season}` : ""})`,
  );
  return `Active crops:\n${lines.join("\n")}`;
}

async function myLatestOrderContext(email: string): Promise<string> {
  const order = await Order.findOne({ buyerEmail: email })
    .sort({ createdAt: -1 })
    .lean();
  if (!order) return "The signed-in buyer has no orders yet.";
  return [
    "Latest order for the signed-in buyer (own account only):",
    `- batch: ${order.batchTitle ?? order.cropName ?? "unknown batch"}`,
    `- quantity: ${order.quantityKg} kg at BDT ${order.pricePerKg}/kg plus delivery BDT ${order.deliveryCharge}`,
    `- total paid: BDT ${order.totalAmount}`,
    `- order status: ${order.status}`,
    `- payment status: ${order.paymentStatus}`,
    `- transaction id: ${order.tranId}`,
    `- expected harvest: ${isoDate(order.harvestDate)}`,
  ].join("\n");
}

async function myPaymentContext(email: string): Promise<string> {
  const payment = await Payment.findOne({ buyerEmail: email })
    .sort({ createdAt: -1 })
    .lean();
  if (!payment) return "The signed-in buyer has no payment records yet.";
  return [
    "Latest payment for the signed-in buyer (own account only):",
    `- crop: ${payment.cropName ?? "unknown"}`,
    `- amount: BDT ${payment.amount} ${payment.currency}`,
    `- status: ${payment.status}`,
    `- transaction id: ${payment.tranId}`,
    `- method: ${payment.cardType ?? "not recorded"}`,
    `- at: ${payment.paidAt ? new Date(payment.paidAt).toISOString() : "not completed"}`,
  ].join("\n");
}

async function myBatchOrdersContext(email: string): Promise<string> {
  const orders = await Order.find({ operatorEmail: email })
    .sort({ createdAt: -1 })
    .limit(5)
    .lean();
  const total = await Order.countDocuments({ operatorEmail: email });
  if (orders.length === 0) {
    return "No orders have been placed for this operator's batches yet.";
  }
  const lines = orders.map(
    (o) =>
      `- ${o.batchTitle ?? o.cropName ?? "batch"}: ${o.quantityKg} kg, BDT ${o.totalAmount}, order ${o.status}, payment ${o.paymentStatus}, buyer ${o.buyerName ?? o.buyerEmail}`,
  );
  return `Orders for this operator's batches (${total} total, latest ${orders.length}):\n${lines.join("\n")}`;
}

async function latestPaymentContext(): Promise<string> {
  const payment = await Payment.findOne({}).sort({ createdAt: -1 }).lean();
  if (!payment) return "There are no recorded payment transactions yet.";
  const order = payment.orderId
    ? await Order.findById(payment.orderId).lean()
    : null;
  return [
    "Latest payment transaction in the system (staff access):",
    `- crop: ${payment.cropName ?? "unknown"}`,
    `- amount: BDT ${payment.amount} ${payment.currency}`,
    `- status: ${payment.status}`,
    `- transaction id: ${payment.tranId}`,
    `- buyer: ${payment.buyerEmail ?? "not recorded"}`,
    `- operator: ${payment.operatorEmail ?? "not recorded"}`,
    `- related order status: ${order ? order.status : "not found"}`,
  ].join("\n");
}

async function dataContextFor(
  intent: AiDataIntent,
  viewer: AssistantViewer,
): Promise<string | null> {
  switch (intent) {
    case "open-batches":
      return openBatchesContext();
    case "crops":
      return cropsContext();
    case "my-latest-order":
      return myLatestOrderContext(viewer.email);
    case "my-payment":
      return myPaymentContext(viewer.email);
    case "my-batch-orders":
      return myBatchOrdersContext(viewer.email);
    case "latest-payment":
      return latestPaymentContext();
    default:
      return null;
  }
}

function faqContext(faqs: FaqEntry[]) {
  return faqs.map((faq) => faq.answer).join("\n\n");
}

function buildInput(
  message: string,
  hasPreviousInteraction: boolean,
  faqs: FaqEntry[],
  dataContext: string | null,
) {
  const sections: string[] = [];

  if (!hasPreviousInteraction) sections.push(ASSISTANT_PREAMBLE);

  if (dataContext) {
    sections.push(
      `Verified data below was fetched from the database and is limited to what this signed-in user is allowed to see. Use it as the only source of truth for live prices, availability, harvest dates, order status and payment status. Recommend batches from this data when relevant and copy numbers, names and transaction ids exactly. Never invent or reveal any other account data.\n\n${dataContext}`,
    );
  }

  if (faqs.length > 0) {
    sections.push(
      `Use the approved policy answers below as the only source of truth for KrishiHaat policies. Do not contradict them or add policies that are not stated.\n\n${faqContext(faqs)}`,
    );
  }

  sections.push(`User question:\n${message}`);
  return sections.join("\n\n");
}

type FallbackProvider = {
  name: string;
  url: string;
  apiKey: string;
  model: string;
};

// OpenAI-compatible fallbacks, used only when Gemini is unavailable
// (missing key, timeout, or free-tier 503 after retry). Gemini stays primary.
const fallbackProviders = (): FallbackProvider[] =>
  [
    env.groqApiKey
      ? {
          name: "groq",
          url: "https://api.groq.com/openai/v1/chat/completions",
          apiKey: env.groqApiKey,
          model: "llama-3.3-70b-versatile",
        }
      : null,
    env.openRouterApiKey
      ? {
          name: "openrouter",
          url: "https://openrouter.ai/api/v1/chat/completions",
          apiKey: env.openRouterApiKey,
          model: env.openRouterModel,
        }
      : null,
    env.xaiApiKey
      ? {
          name: "xai",
          url: "https://api.x.ai/v1/chat/completions",
          apiKey: env.xaiApiKey,
          model: env.xaiModel,
        }
      : null,
  ].filter((provider): provider is FallbackProvider => provider !== null);

const tryFallbackProviders = async (prompt: string): Promise<string | null> => {
  for (const provider of fallbackProviders()) {
    try {
      const { data } = await axios.post<{
        choices?: { message?: { content?: string } }[];
      }>(
        provider.url,
        {
          model: provider.model,
          messages: [{ role: "user", content: prompt }],
        },
        {
          headers: { Authorization: `Bearer ${provider.apiKey}` },
          timeout: 20_000,
        },
      );
      const content = data.choices?.[0]?.message?.content?.trim();
      if (content) {
        console.log("ai fallback answered via", provider.name);
        return content;
      }
    } catch (error) {
      console.error(`ai fallback ${provider.name} failed`, error);
    }
  }
  return null;
};

// Doc-following call: GoogleGenAI Interactions API
// (https://aistudio.google.com/docs/get-started), with server-side state via
// previous_interaction_id for follow-up turns. Real DB rows are fetched by
// intent on the server and injected as verified context; the model itself
// never queries the database.
export const answerAssistantMessage = async (
  input: AskAssistantInput,
  viewer: AssistantViewer,
): Promise<AssistantReply> => {
  let ai: ReturnType<typeof getGeminiClient> | null = null;
  try {
    ai = getGeminiClient();
  } catch {
    ai = null;
  }
  const previousInteractionId = input.previousInteractionId;
  const intent = detectDataIntent(input.message, viewer.role);
  const faqs = findMatchingFaqs(input.message);

  let dataContext: string | null = null;
  if (intent !== "none") {
    try {
      dataContext = await dataContextFor(intent, viewer);
    } catch (error) {
      console.error("ai data lookup failed", error);
      dataContext =
        "The requested live data could not be loaded right now. Do not guess it; tell the user to try again or check the batches/orders pages.";
    }
  }

  console.log("ai intent", intent, "faq matches", faqs.map((f) => f.id));

  const createInteraction = () => {
    if (!ai) {
      throw new HttpError(
        503,
        "AI assistant is not configured. Set GEMINI_API_KEY on the server.",
      );
    }
    return ai.interactions.create({
      model: geminiModel,
      input: buildInput(
        input.message,
        Boolean(previousInteractionId),
        faqs,
        dataContext,
      ),
      ...(previousInteractionId
        ? { previous_interaction_id: previousInteractionId }
        : {}),
    });
  };

  try {
    let interaction;
    // Free-tier 503s are transient capacity errors; one short retry rides
    // over most of them before the user ever sees a failure.
    try {
      interaction = await createInteraction();
    } catch (firstError) {
      const status = (firstError as { status?: number })?.status;
      const message =
        firstError instanceof Error ? firstError.message : "";
      const transient =
        status === 503 || /503|UNAVAILABLE|overloaded/i.test(message);
      if (!transient) throw firstError;
      await new Promise((resolve) => setTimeout(resolve, 1800));
      interaction = await createInteraction();
    }

    return {
      reply:
        interaction.output_text ??
        "Sorry, I could not produce a reply. Please try again.",
      interactionId: interaction.id ?? null,
    };
  } catch (error) {
    const fallbackReply = await tryFallbackProviders(
      buildInput(input.message, false, faqs, dataContext),
    );
    if (fallbackReply) {
      return { reply: fallbackReply, interactionId: null };
    }
    if (error instanceof HttpError) throw error;
    console.error("assistant reply failed", error);
    throw new HttpError(
      502,
      "The AI assistant is temporarily unavailable. Please try again later.",
    );
  }
};
