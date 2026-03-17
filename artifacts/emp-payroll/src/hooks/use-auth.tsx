import { createContext, useContext, ReactNode, useCallback } from "react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetMe,
  useLogin,
  useLogout,
  LoginRequest,
  UserResponse,
  getGetMeQueryKey,
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

interface AuthContextType {
  user: UserResponse | null;
  isLoading: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: user, isLoading } = useGetMe({
    query: {
      retry: false,
      staleTime: Infinity,
    },
  });

  const loginMutation = useLogin();
  const logoutMutation = useLogout();

  const login = useCallback(
    async (credentials: LoginRequest) => {
      try {
        const result = await loginMutation.mutateAsync({ data: credentials });
        toast({
          title: "Welcome back!",
          description: "Successfully logged in.",
        });
        
        queryClient.setQueryData(getGetMeQueryKey(), result.user);
        
        if (result.user.role === "admin") {
          setLocation("/admin/dashboard");
        } else {
          setLocation("/employee/dashboard");
        }
      } catch (error: any) {
        toast({
          variant: "destructive",
          title: "Login failed",
          description: error?.message || "Invalid credentials. Please try again.",
        });
        throw error;
      }
    },
    [loginMutation, setLocation, toast, queryClient]
  );

  const logout = useCallback(async () => {
    try {
      await logoutMutation.mutateAsync();
      queryClient.setQueryData(getGetMeQueryKey(), null);
      queryClient.clear();
      setLocation("/login");
      toast({
        title: "Logged out",
        description: "You have been successfully logged out.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Logout failed",
        description: "An error occurred while logging out.",
      });
    }
  }, [logoutMutation, setLocation, queryClient, toast]);

  return (
    <AuthContext.Provider
      value={{
        user: user || null,
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
