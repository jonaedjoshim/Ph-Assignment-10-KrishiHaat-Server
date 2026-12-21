import type { AssistantViewer } from "./ai.service.js";

/**
 * Questions the assistant can answer from the database. The intent decides
 * which scoped query runs; the language model never queries MongoDB itself.
 * Personal intents are role-scoped: a buyer only ever sees own orders and
 * payments; an operator only sees orders of own batches.
 */
export type AiDataIntent =
  | "open-batches"
  | "crops"
  | "my-latest-order"
  | "my-payment"
  | "my-batch-orders"
  | "latest-payment"
  | "none";

function normalize(value: string) {
  return ` ${value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()} `;
}

function matchesAny(text: string, phrases: string[]) {
  return phrases.some((phrase) => text.includes(` ${phrase} `));
}

const MY_ORDER_PHRASES = [
  "my latest order",
  "my last order",
  "my recent order",
  "my order status",
  "my order details",
  "where is my order",
  "did i order",
  "what did i order",
  "show my order",
  "my preorder",
  "my pre order",
  "my reservation",
];

const MY_PAYMENT_PHRASES = [
  "my payment",
  "my transaction",
  "my tran id",
  "my payment status",
  "did i pay",
  "my last payment",
];

const MY_BATCH_ORDER_PHRASES = [
  "my batch orders",
  "orders for my batches",
  "orders for my batch",
  "who ordered",
  "my harvest orders",
  "batch orders",
];

const LATEST_PAYMENT_PHRASES = [
  "latest payment",
  "last payment",
  "recent payment",
  "latest transaction",
  "most recent payment",
  "last successful payment",
  "latest successful payment",
];

const CROP_PHRASES = [
  "crop list",
  "all crops",
  "which crops",
  "crops in season",
  "what crops",
  "list crops",
];

const OPEN_BATCH_PHRASES = [
  "open batches",
  "available batches",
  "recommend a batch",
  "recommendation",
  "what can i buy",
  "which batches",
  "show batches",
  "find a batch",
  "harvests available",
];

const BUY_WORDS = ["buy", "need", "want", "order", "get"];
const CROP_WORDS = [
  "mango",
  "himsagar",
  "langra",
  "lychee",
  "lichi",
  "rice",
  "chinigura",
  "honey",
  "hilsa",
  "fish",
  "orange",
  "malta",
  "potato",
];

export function detectDataIntent(
  message: string,
  role: AssistantViewer["role"],
): AiDataIntent {
  const text = normalize(message);

  if (role === "user") {
    if (matchesAny(text, MY_ORDER_PHRASES)) return "my-latest-order";
    if (matchesAny(text, MY_PAYMENT_PHRASES)) return "my-payment";
  }

  if (role === "operator" && matchesAny(text, MY_BATCH_ORDER_PHRASES)) {
    return "my-batch-orders";
  }

  if (role === "admin" && matchesAny(text, LATEST_PAYMENT_PHRASES)) {
    return "latest-payment";
  }

  if (matchesAny(text, CROP_PHRASES)) return "crops";

  if (matchesAny(text, OPEN_BATCH_PHRASES)) return "open-batches";

  if (matchesAny(text, BUY_WORDS) && matchesAny(text, CROP_WORDS)) {
    return "open-batches";
  }

  return "none";
}
