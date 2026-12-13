import {
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  loginUser,
  registerUser,
} from "../services/auth.service";

import type {
  User,
  LoginPayload,
  RegisterPayload,
} from "../services/auth.service";

import { TOKEN_STORAGE_KEY } from "../lib/api";
import { AuthContext } from "./auth-context";
import type { AuthContextType } from "./auth-context";

const USER_STORAGE_KEY = "evently_user";

function getStoredUser(): User | null {
  try {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    const storedUser = localStorage.getItem(USER_STORAGE_KEY);

    if (!token || !storedUser) {
      return null;
    }

    return JSON.parse(storedUser) as User;
  } catch {
    return null;
  }
}

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] = useState<User | null>(
    getStoredUser
  );

  const login = useCallback(
    async (payload: LoginPayload): Promise<User> => {
      const response = await loginUser(payload);

      localStorage.setItem(
        TOKEN_STORAGE_KEY,
        response.token
      );

      localStorage.setItem(
        USER_STORAGE_KEY,
        JSON.stringify(response.user)
      );

      setUser(response.user);

      return response.user;
    },
    []
  );

  const register = useCallback(
    async (payload: RegisterPayload): Promise<void> => {
      await registerUser(payload);
    },
    []
  );

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setUser(null);
  }, []);

  const value: AuthContextType = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading: false,
      login,
      register,
      logout,
    }),
    [user, login, register, logout]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}