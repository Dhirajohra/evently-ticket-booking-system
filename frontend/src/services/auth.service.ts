import api from "../lib/api";

export interface User {
  id: string;
  name: string | null;
  email: string;
  role: "CUSTOMER" | "ADMIN";
  createdAt: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  message: string;
  token: string;
  user: User;
}

export interface RegisterResponse {
  message: string;
  user: User;
}

// CUSTOMER REGISTRATION
export async function registerUser(
  payload: RegisterPayload
): Promise<RegisterResponse> {
  const response = await api.post<RegisterResponse>(
    "/auth/register",
    payload
  );

  return response.data;
}

// USER LOGIN
export async function loginUser(
  payload: LoginPayload
): Promise<AuthResponse> {
  const response = await api.post<AuthResponse>(
    "/auth/login",
    payload
  );

  return response.data;
}