import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import {
  MemoryRouter,
  Route,
  Routes,
} from "react-router-dom";

import LoginPage from "../pages/LoginPage";
import RegisterPage from "../pages/RegisterPage";

import { useAuth } from "../context/useAuth";

import type { AuthContextType } from "../context/auth-context";
import type { User } from "../services/auth.service";

vi.mock("../context/useAuth", () => ({
  useAuth: vi.fn(),
}));

const mockUseAuth = vi.mocked(useAuth);

const testUser: User = {
  id: "user-1",
  name: "Test Customer",
  email: "customer@test.com",
  role: "CUSTOMER",
  createdAt: new Date().toISOString(),
};

function createAuth(
  overrides: Partial<AuthContextType> = {}
): AuthContextType {
  return {
    user: null,
    isAuthenticated: false,
    isLoading: false,
    login: vi.fn().mockResolvedValue(testUser),
    register: vi.fn().mockResolvedValue(undefined),
    logout: vi.fn(),
    ...overrides,
  };
}

function TestRoutes({ page }: { page: "login" | "register" }) {
  return (
    <MemoryRouter initialEntries={[`/${page}`]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route
          path="/admin"
          element={<p>ADMIN_DESTINATION</p>}
        />

        <Route
          path="/events"
          element={<p>CUSTOMER_DESTINATION</p>}
        />
      </Routes>
    </MemoryRouter>
  );
}

describe("Login and Registration Pages", () => {
  beforeEach(() => {
    mockUseAuth.mockReset();
  });

  it("should login a customer and redirect to events", async () => {
    const user = userEvent.setup();

    const login = vi.fn().mockResolvedValue(testUser);

    mockUseAuth.mockReturnValue(createAuth({ login }));

    render(<TestRoutes page="login" />);

    await user.type(
      screen.getByLabelText("Email address"),
      "  customer@test.com  "
    );

    await user.type(
      screen.getByLabelText("Password"),
      "Password123"
    );

    await user.click(
      screen.getByRole("button", { name: "Sign in" })
    );

    expect(await screen.findByText("CUSTOMER_DESTINATION"))
      .toBeInTheDocument();

    expect(login).toHaveBeenCalledWith({
      email: "customer@test.com",
      password: "Password123",
    });
  });

  it("should redirect an admin to the admin dashboard", async () => {
    const user = userEvent.setup();

    const login = vi.fn().mockResolvedValue({
      ...testUser,
      role: "ADMIN",
    });

    mockUseAuth.mockReturnValue(createAuth({ login }));

    render(<TestRoutes page="login" />);

    await user.type(
      screen.getByLabelText("Email address"),
      "admin@test.com"
    );

    await user.type(
      screen.getByLabelText("Password"),
      "Password123"
    );

    await user.click(
      screen.getByRole("button", { name: "Sign in" })
    );

    expect(await screen.findByText("ADMIN_DESTINATION"))
      .toBeInTheDocument();
  });

  it("should display an error when login credentials are invalid", async () => {
    const user = userEvent.setup();

    const loginError = Object.assign(
      new Error("Invalid credentials"),
      {
        isAxiosError: true,
        response: {
          data: {
            error: "INVALID_CREDENTIALS",
          },
        },
      }
    );

    const login = vi.fn().mockRejectedValue(loginError);

    mockUseAuth.mockReturnValue(createAuth({ login }));

    render(<TestRoutes page="login" />);

    await user.type(
      screen.getByLabelText("Email address"),
      "wrong@test.com"
    );

    await user.type(
      screen.getByLabelText("Password"),
      "WrongPassword"
    );

    await user.click(
      screen.getByRole("button", { name: "Sign in" })
    );

    expect(await screen.findByRole("alert"))
      .toHaveTextContent("Incorrect email or password.");
  });

  it("should reject registration when passwords do not match", async () => {
    const user = userEvent.setup();

    const register = vi.fn();

    mockUseAuth.mockReturnValue(createAuth({ register }));

    render(<TestRoutes page="register" />);

    await user.type(
      screen.getByLabelText("Full name"),
      "Test Customer"
    );

    await user.type(
      screen.getByLabelText("Email address"),
      "customer@test.com"
    );

    await user.type(
      screen.getByLabelText("Password"),
      "Password123"
    );

    await user.type(
      screen.getByLabelText("Confirm password"),
      "DifferentPassword123"
    );

    await user.click(
      screen.getByRole("button", { name: "Create account" })
    );

    expect(await screen.findByRole("alert"))
      .toHaveTextContent("Your passwords do not match.");

    expect(register).not.toHaveBeenCalled();
  });

  it("should successfully register a customer", async () => {
    const user = userEvent.setup();

    const register = vi.fn().mockResolvedValue(undefined);

    mockUseAuth.mockReturnValue(createAuth({ register }));

    render(<TestRoutes page="register" />);

    await user.type(
      screen.getByLabelText("Full name"),
      "Test Customer"
    );

    await user.type(
      screen.getByLabelText("Email address"),
      "customer@test.com"
    );

    await user.type(
      screen.getByLabelText("Password"),
      "Password123"
    );

    await user.type(
      screen.getByLabelText("Confirm password"),
      "Password123"
    );

    await user.click(
      screen.getByRole("button", { name: "Create account" })
    );

    expect(
      await screen.findByRole("heading", {
        name: "Account created successfully!",
      })
    ).toBeInTheDocument();

    expect(register).toHaveBeenCalledWith({
      name: "Test Customer",
      email: "customer@test.com",
      password: "Password123",
    });
  });
});
