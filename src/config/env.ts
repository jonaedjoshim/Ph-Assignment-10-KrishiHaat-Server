import dotenv from "dotenv";

dotenv.config();

const isProduction = process.env.NODE_ENV === "production";
const requiredInProduction = [
  "CLIENT_URL",
  "SERVER_URL",
  "MONGODB_URI",
  "SSLCOMMERZ_STORE_ID",
  "SSLCOMMERZ_STORE_PASSWORD",
] as const;

if (isProduction) {
  const missing = requiredInProduction.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables in production: ${missing.join(", ")}`,
    );
  }
}

const toOrigin = (value: string) => new URL(value).origin;

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || "development",
  clientUrl: toOrigin(process.env.CLIENT_URL || "http://localhost:3000"),
  serverUrl: toOrigin(
    process.env.SERVER_URL || `http://localhost:${process.env.PORT || 5000}`,
  ),
  mongodbUri: process.env.MONGODB_URI || "",
  sslcommerzBaseUrl:
    process.env.SSLCOMMERZ_IS_LIVE === "true"
      ? "https://securepay.sslcommerz.com"
      : "https://sandbox.sslcommerz.com",
  sslcommerzStoreId: process.env.SSLCOMMERZ_STORE_ID || "",
  sslcommerzStorePassword: process.env.SSLCOMMERZ_STORE_PASSWORD || "",
  sslcommerzIsLive: process.env.SSLCOMMERZ_IS_LIVE === "true",
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  geminiModel: process.env.GEMINI_AI_MODEL || "gemini-2.5-flash",
  groqApiKey: process.env.GROQ_API_KEY || "",
  openRouterApiKey: process.env.OPENROUTER_API_KEY || "",
  openRouterModel:
    process.env.OPENROUTER_MODEL ||
    "meta-llama/llama-3.3-70b-instruct:free",
  xaiApiKey: process.env.XAI_API_KEY || "",
  xaiModel: process.env.XAI_MODEL || "grok-4",
};
