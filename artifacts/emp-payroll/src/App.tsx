import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/use-auth";

// Auth Pages
import Login from "@/pages/auth/login";
import Register from "@/pages/auth/register";
import ForgotPassword from "@/pages/auth/forgot-password";

// Admin Pages
import AdminDashboard from "@/pages/admin/dashboard";
import AdminEmployees from "@/pages/admin/employees";
import AdminAttendance from "@/pages/admin/attendance";
import AdminPayroll from "@/pages/admin/payroll";

// Employee Pages
import EmployeeProfile from "@/pages/employee/profile";
import EmployeeAttendance from "@/pages/employee/attendance";
import EmployeePayroll from "@/pages/employee/payroll";

import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function Home() {
  const { user, isLoading } = useAuth();
  
  if (isLoading) return null;
  if (!user) return <Redirect to="/login" />;
  
  if (user.role === "admin") return <Redirect to="/admin/dashboard" />;
  return <Redirect to="/employee/dashboard" />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      
      {/* Auth Routes */}
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/forgot-password" component={ForgotPassword} />

      {/* Admin Routes */}
      <Route path="/admin/dashboard" component={AdminDashboard} />
      <Route path="/admin/employees" component={AdminEmployees} />
      <Route path="/admin/attendance" component={AdminAttendance} />
      <Route path="/admin/payroll" component={AdminPayroll} />

      {/* Employee Routes */}
      <Route path="/employee/dashboard" component={EmployeeProfile} />
      <Route path="/employee/profile" component={EmployeeProfile} />
      <Route path="/employee/attendance" component={EmployeeAttendance} />
      <Route path="/employee/payroll" component={EmployeePayroll} />

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
