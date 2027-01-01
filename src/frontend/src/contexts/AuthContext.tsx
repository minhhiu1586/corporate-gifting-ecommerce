"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  clearAccessToken,
  setOnUnauthorizedCallback,
} from "@/lib/api-client";
import { authService } from "@/services/auth-service";
import type {
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  UserInfoResponse,
} from "@/types/auth";

export interface AuthContextValue {
  user: UserInfoResponse | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginRequest) => Promise<LoginResponse>;
  register: (payload: RegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<UserInfoResponse | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<UserInfoResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const handleForcedLogout = useCallback(() => {
    clearAccessToken();
    setUser(null);
  }, []);

  useEffect(() => {
    setOnUnauthorizedCallback(handleForcedLogout);
    return () => {
      setOnUnauthorizedCallback(null);
    };
  }, [handleForcedLogout]);

  useEffect(() => {
    let isMounted = true;

    async function bootstrapSession(): Promise<void> {
      try {
        const tokenData = await authService.refresh({ notifyOnFailure: false });
        if (isMounted && tokenData.accessToken) {
          const currentUser = await authService.getMe();
          if (isMounted) {
            setUser(currentUser);
          }
        }
      } catch {
        if (isMounted) {
          clearAccessToken();
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void bootstrapSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = useCallback(
    async (payload: LoginRequest): Promise<LoginResponse> => {
      const loginData = await authService.login(payload);
      setUser(loginData.user);
      return loginData;
    },
    []
  );

  const register = useCallback(
    async (payload: RegisterRequest): Promise<void> => {
      await authService.register(payload);
    },
    []
  );

  const logout = useCallback(async (): Promise<void> => {
    try {
      await authService.logout();
    } catch {
      // Bỏ qua lỗi mạng/401 khi đăng xuất để luôn đưa UI về trạng thái đã đăng xuất
    } finally {
      clearAccessToken();
      setUser(null);
    }
  }, []);

  const refreshUser = useCallback(async (): Promise<UserInfoResponse | null> => {
    const freshUser = await authService.getMe();
    setUser(freshUser);
    return freshUser;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: user !== null,
      login,
      register,
      logout,
      refreshUser,
    }),
    [user, isLoading, login, register, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth phải được sử dụng bên trong AuthProvider.");
  }
  return context;
}