import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useLocation } from "wouter";
import { KeyRound, ArrowLeft, CheckCircle2 } from "lucide-react";
import { useForgotPassword, useVerifyOtp } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const phoneSchema = z.object({
  phone: z.string().min(1, "Phone is required"),
});

const otpSchema = z.object({
  otp: z.string().length(6, "OTP must be 6 digits"),
  newPassword: z.string().min(6, "Password must be at least 6 characters"),
});

export default function ForgotPassword() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [step, setStep] = useState<1 | 2>(1);
  const [phoneNumber, setPhoneNumber] = useState("");
  
  const forgotMutation = useForgotPassword();
  const verifyMutation = useVerifyOtp();

  const phoneForm = useForm({
    resolver: zodResolver(phoneSchema),
  });

  const otpForm = useForm({
    resolver: zodResolver(otpSchema),
  });

  const onPhoneSubmit = async (data: any) => {
    try {
      await forgotMutation.mutateAsync({ data });
      setPhoneNumber(data.phone);
      setStep(2);
      toast({
        title: "OTP Sent",
        description: "Please check your phone for the verification code. (Simulated)",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error?.message || "Failed to request password reset.",
      });
    }
  };

  const onOtpSubmit = async (data: any) => {
    try {
      await verifyMutation.mutateAsync({ 
        data: { 
          phone: phoneNumber, 
          otp: data.otp, 
          newPassword: data.newPassword 
        } 
      });
      toast({
        title: "Password Reset Successful",
        description: "You can now login with your new password.",
      });
      setLocation("/login");
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Reset Failed",
        description: error?.message || "Invalid OTP or request expired.",
      });
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl shadow-black/5 border border-border/50 p-8 sm:p-10 relative overflow-hidden">
        {/* Decor */}
        <div className="absolute top-0 right-0 -mt-16 -mr-16 w-32 h-32 bg-primary/10 rounded-full blur-2xl" />
        
        <div className="mb-8 relative z-10">
          <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mb-6">
            <KeyRound className="w-7 h-7 text-primary" />
          </div>
          <h2 className="text-2xl font-display font-bold tracking-tight text-foreground">
            {step === 1 ? "Reset Password" : "Verify OTP"}
          </h2>
          <p className="text-muted-foreground mt-2 font-medium">
            {step === 1 
              ? "Enter your registered phone number to receive a secure OTP." 
              : `Enter the 6-digit code sent to ${phoneNumber}`}
          </p>
        </div>

        {step === 1 ? (
          <form onSubmit={phoneForm.handleSubmit(onPhoneSubmit)} className="space-y-5 relative z-10">
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                placeholder="+91..."
                {...phoneForm.register("phone")}
                className="h-12 rounded-xl"
              />
              {phoneForm.formState.errors.phone && (
                <p className="text-sm text-destructive">{phoneForm.formState.errors.phone.message as string}</p>
              )}
            </div>
            <Button
              type="submit"
              disabled={phoneForm.formState.isSubmitting}
              className="w-full h-12 rounded-xl font-semibold"
            >
              {phoneForm.formState.isSubmitting ? "Sending..." : "Send Reset Link"}
            </Button>
          </form>
        ) : (
          <form onSubmit={otpForm.handleSubmit(onOtpSubmit)} className="space-y-5 relative z-10">
            <div className="space-y-2">
              <Label htmlFor="otp">6-Digit OTP</Label>
              <Input
                id="otp"
                placeholder="123456"
                maxLength={6}
                {...otpForm.register("otp")}
                className="h-12 rounded-xl tracking-widest text-center text-lg font-bold"
              />
              {otpForm.formState.errors.otp && (
                <p className="text-sm text-destructive">{otpForm.formState.errors.otp.message as string}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="newPassword">New Password</Label>
              <Input
                id="newPassword"
                type="password"
                placeholder="••••••••"
                {...otpForm.register("newPassword")}
                className="h-12 rounded-xl"
              />
              {otpForm.formState.errors.newPassword && (
                <p className="text-sm text-destructive">{otpForm.formState.errors.newPassword.message as string}</p>
              )}
            </div>
            <Button
              type="submit"
              disabled={otpForm.formState.isSubmitting}
              className="w-full h-12 rounded-xl font-semibold mt-2"
            >
              <CheckCircle2 className="w-5 h-5 mr-2" />
              {otpForm.formState.isSubmitting ? "Resetting..." : "Reset Password"}
            </Button>
          </form>
        )}

        <div className="mt-8 text-center relative z-10">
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
