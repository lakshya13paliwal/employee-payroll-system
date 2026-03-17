import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useLocation } from "wouter";
import { Building2, ArrowLeft } from "lucide-react";
import { useRegister } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const registerSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters"),
  phone: z.string().regex(/^\+91[0-9]{10}$/, "Phone must be in format +91XXXXXXXXXX"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["admin", "employee"]).default("employee"),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function Register() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const registerMutation = useRegister();
  
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: "employee"
    }
  });

  const onSubmit = async (data: RegisterFormValues) => {
    try {
      await registerMutation.mutateAsync({ data });
      toast({
        title: "Registration successful",
        description: "You can now login with your credentials.",
      });
      setLocation("/login");
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Registration failed",
        description: error?.message || "An error occurred during registration.",
      });
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-4">
      <div className="mb-8 flex items-center gap-3">
        <div className="p-2 bg-primary rounded-xl shadow-lg shadow-primary/20">
          <Building2 className="w-8 h-8 text-white" />
        </div>
        <span className="text-3xl font-display font-bold tracking-tight text-foreground">PaySphere</span>
      </div>

      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl shadow-black/5 border border-border/50 p-8 sm:p-10">
        <div className="mb-8">
          <h2 className="text-2xl font-display font-bold tracking-tight text-foreground">Create Account</h2>
          <p className="text-muted-foreground mt-2 font-medium">Set up a new administrative or employee account.</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              placeholder="e.g. johndoe"
              {...register("username")}
              className="h-12 rounded-xl"
            />
            {errors.username && <p className="text-sm text-destructive">{errors.username.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number</Label>
            <Input
              id="phone"
              placeholder="+919876543210"
              {...register("phone")}
              className="h-12 rounded-xl"
            />
            {errors.phone && <p className="text-sm text-destructive">{errors.phone.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              {...register("password")}
              className="h-12 rounded-xl"
            />
            {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="role">Role</Label>
            <Select onValueChange={(val) => setValue("role", val as "admin" | "employee")} defaultValue="employee">
              <SelectTrigger className="h-12 rounded-xl">
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="employee">Employee</SelectItem>
                <SelectItem value="admin">Administrator</SelectItem>
              </SelectContent>
            </Select>
            {errors.role && <p className="text-sm text-destructive">{errors.role.message}</p>}
          </div>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-12 rounded-xl text-base font-semibold mt-4"
          >
            {isSubmitting ? "Creating account..." : "Register"}
          </Button>
        </form>

        <div className="mt-8 text-center">
          <Link href="/login">
            <span className="inline-flex items-center text-sm font-semibold text-muted-foreground hover:text-primary transition-colors cursor-pointer">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to login
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
