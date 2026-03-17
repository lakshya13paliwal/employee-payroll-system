import { AppLayout } from "@/components/layout/app-layout";
import { useGetMyProfile } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Building2, User, Phone, Briefcase, Calendar, CreditCard, Building } from "lucide-react";
import { formatDate, formatCurrency, getInitials } from "@/lib/utils";

export default function EmployeeProfile() {
  const { data: profile, isLoading } = useGetMyProfile();

  if (isLoading) return <AppLayout><div className="animate-pulse flex space-x-4"><div className="rounded-full bg-slate-200 h-10 w-10"></div><div className="flex-1 space-y-6 py-1"><div className="h-2 bg-slate-200 rounded"></div></div></div></AppLayout>;
  if (!profile) return (
    <AppLayout>
      <div className="max-w-4xl mx-auto mt-16 text-center space-y-4">
        <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mx-auto">
          <User className="w-10 h-10 text-muted-foreground" />
        </div>
        <h2 className="text-2xl font-bold text-foreground">Profile Not Set Up Yet</h2>
        <p className="text-muted-foreground max-w-md mx-auto">
          Your employee profile hasn't been created by the admin yet. Please contact your HR administrator to set up your employee record.
        </p>
      </div>
    </AppLayout>
  );

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">My Profile</h1>
          <p className="text-muted-foreground font-medium mt-1">Your personal and professional details</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <Card className="col-span-1 border-none shadow-xl shadow-black/5 bg-gradient-to-b from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 rounded-3xl overflow-hidden">
            <div className="h-32 bg-primary relative">
              {/* Decorative background */}
              <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_50%_120%,rgba(255,255,255,0.8),transparent)]" />
            </div>
            <CardContent className="pt-0 px-6 pb-8 flex flex-col items-center text-center -mt-16 relative z-10">
              <div className="w-32 h-32 rounded-full bg-white p-1 shadow-lg mb-4">
                <div className="w-full h-full rounded-full bg-primary/10 flex items-center justify-center text-primary text-4xl font-display font-bold border-4 border-white">
                  {getInitials(profile.fullName)}
                </div>
              </div>
              <h2 className="text-2xl font-display font-bold text-foreground">{profile.fullName}</h2>
              <p className="text-primary font-medium">{profile.designation}</p>
              
              <div className="mt-6 w-full space-y-3">
                <div className="flex items-center gap-3 px-4 py-3 bg-muted/30 rounded-xl">
                  <User className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm font-medium">{profile.empId}</span>
                </div>
                <div className="flex items-center gap-3 px-4 py-3 bg-muted/30 rounded-xl">
                  <Phone className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm font-medium">{profile.phone || 'N/A'}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="col-span-1 md:col-span-2 border-border/50 shadow-sm rounded-3xl p-2">
            <CardHeader className="pb-4">
              <h3 className="font-display text-xl font-bold">Employment Details</h3>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground font-medium flex items-center gap-2">
                    <Building2 className="w-4 h-4" /> Department
                  </p>
                  <p className="text-base font-semibold">{profile.department}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground font-medium flex items-center gap-2">
                    <Briefcase className="w-4 h-4" /> Designation
                  </p>
                  <p className="text-base font-semibold">{profile.designation}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground font-medium flex items-center gap-2">
                    <Calendar className="w-4 h-4" /> Date of Joining
                  </p>
                  <p className="text-base font-semibold">{formatDate(profile.joiningDate)}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground font-medium flex items-center gap-2">
                    <CreditCard className="w-4 h-4" /> Base Salary
                  </p>
                  <p className="text-base font-bold text-primary">{formatCurrency(profile.basicSalary)}</p>
                </div>
              </div>

              <div className="pt-6 border-t border-border/50">
                <h4 className="font-display text-lg font-bold mb-4 flex items-center gap-2">
                  <Building className="w-5 h-5 text-muted-foreground" /> Bank Information
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground font-medium">Account Number</p>
                    <p className="text-base font-mono font-medium tracking-wider">
                      {profile.bankAccount ? `•••• ${profile.bankAccount.slice(-4)}` : 'Not provided'}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground font-medium">IFSC Code</p>
                    <p className="text-base font-mono font-medium tracking-wider uppercase">
                      {profile.ifsc || 'Not provided'}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
