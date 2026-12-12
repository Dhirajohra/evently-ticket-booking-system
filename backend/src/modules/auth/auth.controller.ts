import type { Request, Response } from "express";

import { registerSchema, loginSchema } from "./auth.schema.js";
import { registerCustomer, loginUser } from "./auth.service.js";

// CUSTOMER REGISTRATION
export async function registerController(
  req: Request,
  res: Response
): Promise<void> {
  const validation = registerSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      error: "VALIDATION_ERROR",
      details: validation.error.issues,
    });
    return;
  }

  try {
    const user = await registerCustomer(validation.data);

    if (!user) {
      res.status(409).json({
        error: "EMAIL_ALREADY_EXISTS",
      });
      return;
    }

    res.status(201).json({
      message: "Registration successful",
      user,
    });
  } catch (error) {
    console.error("Registration failed:", error);

    res.status(500).json({
      error: "INTERNAL_SERVER_ERROR",
    });
  }
}

// USER LOGIN
export async function loginController(
  req: Request,
  res: Response
): Promise<void> {
  const validation = loginSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      error: "VALIDATION_ERROR",
      details: validation.error.issues,
    });
    return;
  }

  try {
    const result = await loginUser(validation.data);

    if (!result) {
      res.status(401).json({
        error: "INVALID_CREDENTIALS",
      });
      return;
    }

    res.status(200).json({
      message: "Login successful",
      ...result,
    });
  } catch (error) {
    console.error("Login failed:", error);

    res.status(500).json({
      error: "INTERNAL_SERVER_ERROR",
    });
  }
}
