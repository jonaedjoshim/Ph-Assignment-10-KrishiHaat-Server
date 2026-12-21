export interface FaqEntry {
  id: string;
  keywords: string[];
  answer: string;
}

/**
 * Approved KrishiHaat policy answers. The model must use these as the only
 * source of truth for policy questions and not invent additional policies.
 */
export const FAQS: FaqEntry[] = [
  {
    id: "how-preorder-works",
    keywords: [
      "how does pre-order work",
      "how to pre-order",
      "how to preorder",
      "pre-order process",
      "when will i get",
      "when do i get my",
      "after harvest",
    ],
    answer:
      "A verified farmer group lists an upcoming harvest batch before picking. You choose a batch, enter kilograms (at least the batch minimum order), and pay the full amount online. The farmer harvests on the harvest date, then dispatches the batch; your order status moves from confirmed to dispatched to delivered.",
  },
  {
    id: "payment",
    keywords: [
      "how do i pay",
      "payment method",
      "sslcommerz",
      "bkash",
      "online payment",
      "pay now",
    ],
    answer:
      "Payment is completed on the secure SSLCommerz page (cards and supported mobile banking options as shown there). You pay the full order amount in BDT, including the flat delivery charge. An order is only confirmed after the payment is validated on our server, and stock decreases only then.",
  },
  {
    id: "delivery-charge",
    keywords: ["delivery charge", "delivery cost", "shipping charge"],
    answer:
      "Each batch has a flat delivery charge per order, set by the farmer group. It is shown on the batch page before you order and is added to kg x price per kg in the total you pay.",
  },
  {
    id: "refund-cancelled-batch",
    keywords: [
      "refund",
      "batch cancelled",
      "cancelled batch",
      "harvest failed",
      "money back",
    ],
    answer:
      "If a farmer group cancels a batch before dispatch (for example after a flood or storm), its paid orders are marked cancelled with payment status Refund Pending. You can track that status on your My Orders page.",
  },
  {
    id: "operator-verification",
    keywords: [
      "operator verification",
      "verified farmer",
      "farmer group verify",
      "why cant i create a batch",
      "cannot create batch",
      "waiting for admin verification",
    ],
    answer:
      "Farmer group (operator) accounts must be verified by an admin before they can publish harvest batches. A new operator can log in and see the dashboard, but the Add Batch page stays blocked, with a banner, until the account is verified.",
  },
  {
    id: "sold-out-and-stock",
    keywords: ["sold out", "available kg", "out of stock", "stock"],
    answer:
      "Available kg for a batch goes down only after a validated payment. When it reaches 0 the batch shows Sold Out and cannot be ordered. Two buyers cannot take the same last kilograms: if stock runs out during payment, the order is marked cancelled with refund pending.",
  },
  {
    id: "harvest-date",
    keywords: ["harvest date", "when is the harvest", "orders close"],
    answer:
      "Each batch shows its expected harvest date. Orders can only be placed while the batch is open and before that date passes. Delivery follows the operator's dispatched then delivered updates in your order status.",
  },
];

function normalize(value: string) {
  return ` ${value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()} `;
}

export function findMatchingFaqs(message: string, limit = 2): FaqEntry[] {
  const text = normalize(message);
  return FAQS.filter((faq) =>
    faq.keywords.some((keyword) => text.includes(` ${keyword} `)),
  ).slice(0, limit);
}
