import type {
  RequestHandler,
} from "express";

import jwt from "jsonwebtoken";

export type UserRole = "CUSTOMER" | "ADMIN";

export interface AuthenticatedUser {
  userId: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthenticatedUser;
    }
  }
}

function isUserRole(value: unknown): value is UserRole {
  return value === "CUSTOMER" || value === "ADMIN";
}

// Verify JWT and attach authenticated identity to the request.
export const authenticateToken: RequestHandler = (
  req,
  res,
  next
) => {
  const authorization = req.headers.authorization;

  if (!authorization) {
    res.status(401).json({
      error: "TOKEN_REQUIRED",
    });
    return;
  }

  const match = /^Bearer\s+(\S+)$/i.exec(authorization);

  if (!match) {
    res.status(401).json({
      error: "INVALID_TOKEN",
    });
    return;
  }

  const secret = process.env.JWT_SECRET;

  if (!secret) {
    res.status(500).json({
      error: "AUTH_CONFIGURATION_ERROR",
    });
    return;
  }

  try {
    const decoded = jwt.verify(match[1], secret, {
      algorithms: ["HS256"],
    });

    if (
      typeof decoded === "string" ||
      typeof decoded.sub !== "string" ||
      !isUserRole(decoded.role)
    ) {
      res.status(401).json({
        error: "INVALID_TOKEN",
      });
      return;
    }

    req.auth = {
      userId: decoded.sub,
      role: decoded.role,
    };

    next();
  } catch {
    res.status(401).json({
      error: "INVALID_TOKEN",
    });
  }
};

// Restrict routes to specified roles.
export function authorizeRoles(
  ...allowedRoles: UserRole[]
): RequestHandler {
  return (req, res, next) => {
    if (!req.auth) {
      res.status(401).json({
        error: "AUTHENTICATION_REQUIRED",
      });
      return;
    }

    if (!allowedRoles.includes(req.auth.role)) {
      res.status(403).json({
        error: "FORBIDDEN",
      });
      return;
    }

    next();
  };
}