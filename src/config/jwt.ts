import { createRemoteJWKSet, jwtVerify } from "jose";

import { env } from "./env.js";

const jwks = createRemoteJWKSet(new URL(`${env.clientUrl}/api/auth/jwks`));

export type TokenClaims = {
  id: string;
  email: string;
  role: "user" | "operator" | "admin";
  isVerified: boolean;
};

export const verifyBearerToken = async (token: string): Promise<TokenClaims> => {
  const { payload } = await jwtVerify(token, jwks, {
    issuer: env.clientUrl,
    audience: env.clientUrl,
  });

  if (typeof payload.email !== "string") {
    throw new Error("Token payload is missing email");
  }

  return {
    id: typeof payload.id === "string" ? payload.id : String(payload.sub ?? ""),
    email: payload.email,
    role:
      payload.role === "operator" || payload.role === "admin"
        ? payload.role
        : "user",
    isVerified: payload.isVerified === true,
  };
};
