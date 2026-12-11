import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { authService } from "@/services/auth.service";
import type { LoginPayload, RegisterPayload, User } from "@/types/auth";
import {
  AuthContext,
  type AuthStatus,
} from "@/providers/authContext";

const fetchUser = async (): Promise<User | null> => {
  try {
    const response = await authService.me();
    return response.success ? response.data : null;
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");

  const refreshUser = useCallback(async () => {
    const nextUser = await fetchUser();
    setUser(nextUser);
    setStatus(nextUser ? "authenticated" : "anonymous");
    return nextUser;
  }, []);

  useEffect(() => {
    fetchUser().then((nextUser) => {
      setUser(nextUser);
      setStatus(nextUser ? "authenticated" : "anonymous");
    });
  }, []);

  const login = useCallback(
    async (payload: LoginPayload) => {
      await authService.login(payload);
      return await refreshUser();
    },
    [refreshUser],
  );

  const register = useCallback(async (payload: RegisterPayload) => {
    await authService.register(payload);
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
      setStatus("anonymous");
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      status,
      isAuthenticated: status === "authenticated",
      refreshUser,
      login,
      register,
      logout,
    }),
    [user, status, refreshUser, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
