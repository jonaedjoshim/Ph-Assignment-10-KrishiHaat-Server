import type { UserRole } from "../modules/user/user.model.js";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        role: UserRole;
        isVerified: boolean;
      };
    }
  }
}

export {};
