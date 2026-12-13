import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { AuthProvider } from "../context/AuthProvider";
import { useAuth } from "../context/useAuth";

import {
  loginUser,
  registerUser,
  type User,
} from "../services/auth.service";

import { TOKEN_STORAGE_KEY } from "../lib/api";

vi.mock("../services/auth.service", () => ({
  loginUser: vi.fn(),
  registerUser: vi.fn(),
}));

const testUser: User = {
  id: "user-1",
  name: "Test Customer",
  email: "customer@test.com",
  role: "CUSTOMER",
  createdAt: new Date().toISOString(),
};

function AuthHarness() {
  const {
    user,
    isAuthenticated,
    login,
    register,
    logout,
  } = useAuth();

  return (
    <div>
      <p role="status">
        {isAuthenticated
          ? `Signed in: ${user?.email}`
          : "Signed out"}
      </p>

      <button
        onClick={() =>
          void login({
            email: testUser.email,
            password: "Password123",
          })
        }
      >
        Login
      </button>

      <button
        onClick={() =>
          void register({
            name: testUser.name!,
            email: testUser.email,
            password: "Password123",
          })
        }
      >
        Register
      </button>

      <button onClick={logout}>
        Logout
      </button>
    </div>
  );
}

describe("AuthProvider", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(loginUser).mockReset();
    vi.mocked(registerUser).mockReset();
  });

  it("should restore an authenticated user from localStorage", () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, "stored-token");
    localStorage.setItem("evently_user", JSON.stringify(testUser));

    render(
      <AuthProvider>
        <AuthHarness />
      </AuthProvider>
    );

    expect(
      screen.getByRole("status")
    ).toHaveTextContent(`Signed in: ${testUser.email}`);
  });

  it("should login and save JWT and user details", async () => {
    const user = userEvent.setup();

    vi.mocked(loginUser).mockResolvedValue({
      message: "Login successful",
      token: "test-jwt-token",
      user: testUser,
    });

    render(
      <AuthProvider>
        <AuthHarness />
      </AuthProvider>
    );

    await user.click(screen.getByRole("button", { name: "Login" }));

    expect(
      await screen.findByText(`Signed in: ${testUser.email}`)
    ).toBeInTheDocument();

    expect(localStorage.getItem(TOKEN_STORAGE_KEY))
      .toBe("test-jwt-token");

    expect(JSON.parse(localStorage.getItem("evently_user")!))
      .toEqual(testUser);
  });

  it("should remove authentication details after logout", async () => {
    const user = userEvent.setup();

    vi.mocked(loginUser).mockResolvedValue({
      message: "Login successful",
      token: "test-jwt-token",
      user: testUser,
    });

    render(
      <AuthProvider>
        <AuthHarness />
      </AuthProvider>
    );

    await user.click(screen.getByRole("button", { name: "Login" }));

    expect(
      await screen.findByText(`Signed in: ${testUser.email}`)
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Logout" }));

    expect(screen.getByRole("status"))
      .toHaveTextContent("Signed out");

    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem("evently_user")).toBeNull();
  });

  it("should register a user without automatically logging them in", async () => {
    const user = userEvent.setup();

    vi.mocked(registerUser).mockResolvedValue({
      message: "Registration successful",
      user: testUser,
    });

    render(
      <AuthProvider>
        <AuthHarness />
      </AuthProvider>
    );

    await user.click(screen.getByRole("button", { name: "Register" }));

    expect(registerUser).toHaveBeenCalledWith({
      name: testUser.name,
      email: testUser.email,
      password: "Password123",
    });

    expect(screen.getByRole("status"))
      .toHaveTextContent("Signed out");
  });
});
