import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link } from "wouter";
import { Building2, ArrowRight, Lock, User } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const loginSchema = z.object({
  identifier: z.string().min(3, "Username or phone required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function Login() {
  const { login } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormValues) => {
    setIsSubmitting(true);
    try {
      await login(data);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex w-full bg-background font-sans">
      {/* Left section: Visual */}
      <div className="hidden lg:flex w-1/2 relative overflow-hidden bg-sidebar">
        <img
          src={`${import.meta.env.BASE_URL}images/auth-hero.png`}
          alt="Corporate Building"
          className="absolute inset-0 w-full h-full object-cover opacity-60 mix-blend-overlay"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-primary/80 to-sidebar/90" />
        <div className="relative z-10 flex flex-col justify-between p-12 h-full">
          <div className="flex items-center gap-3 text-white">
            <div className="p-2 bg-white/10 rounded-xl backdrop-blur-sm">
              <Building2 className="w-8 h-8" />
            </div>
            <span className="text-2xl font-display font-bold tracking-tight">PaySphere</span>
          </div>
          
          <div className="max-w-lg">
            <h1 className="text-5xl font-display font-bold text-white leading-tight mb-6">
              Streamline your workforce management.
            </h1>
            <p className="text-lg text-white/80 leading-relaxed font-medium">
              The complete solution for employee records, attendance tracking, and automated payroll processing.
            </p>
          </div>
          
          <div className="text-white/60 text-sm font-medium">
            &copy; {new Date().getFullYear()} PaySphere Enterprise. All rights reserved.
          </div>
        </div>
      </div>

      {/* Right section: Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 sm:p-12 relative">
        <div className="w-full max-w-md space-y-8 relative z-10">
          <div className="text-center lg:text-left">
            <h2 className="text-3xl font-display font-bold tracking-tight text-foreground mb-2">
              Welcome back
            </h2>
            <p className="text-muted-foreground font-medium">
              Enter your credentials to access your account
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 mt-8">
            <div className="space-y-4">
              <div className="space-y-2 relative">
                <Label htmlFor="identifier">Username or Phone</Label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <User className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <Input
                    id="identifier"
                    placeholder="johndoe or +919876543210"
                    {...register("identifier")}
                    className="pl-10 h-12 rounded-xl border-border/80 bg-background focus-visible:ring-primary/20 focus-visible:border-primary transition-all shadow-sm"
                  />
                </div>
                {errors.identifier && (
                  <p className="text-sm text-destructive font-medium">{errors.identifier.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <Link href="/forgot-password">
                    <span className="text-sm font-medium text-primary hover:text-primary/80 transition-colors cursor-pointer">
                      Forgot password?
                    </span>
                  </Link>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    {...register("password")}
                    className="pl-10 h-12 rounded-xl border-border/80 bg-background focus-visible:ring-primary/20 focus-visible:border-primary transition-all shadow-sm"
                  />
                </div>
                {errors.password && (
                  <p className="text-sm text-destructive font-medium">{errors.password.message}</p>
                )}
              </div>
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-12 rounded-xl text-base font-semibold shadow-lg shadow-primary/20 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200"
            >
              {isSubmitting ? "Authenticating..." : "Sign in to account"}
              {!isSubmitting && <ArrowRight className="ml-2 w-5 h-5" />}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground font-medium">
            Don't have an account?{" "}
            <Link href="/register">
              <span className="text-primary hover:underline font-semibold cursor-pointer">
                Contact administrator
              </span>
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
