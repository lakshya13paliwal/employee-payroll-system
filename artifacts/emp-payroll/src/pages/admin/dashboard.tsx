import { AppLayout } from "@/components/layout/app-layout";
import { StatCard } from "@/components/ui/stat-card";
import { useListEmployees, useListAttendance, useListPayroll } from "@workspace/api-client-react";
import { format } from "date-fns";
import { Users, UserCheck, Banknote, Briefcase } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

export default function AdminDashboard() {
  const currentMonth = format(new Date(), "yyyy-MM");
  
  const { data: empData } = useListEmployees({ limit: 100 });
  const { data: attData } = useListAttendance({ month: currentMonth, limit: 1000 });
  const { data: payData } = useListPayroll({ monthYear: currentMonth, limit: 1000 });

  const totalEmployees = empData?.total || 0;
  
  // Calculate today's attendance
  const todayStr = format(new Date(), "yyyy-MM-dd");
  const todayAtt = attData?.attendance?.filter(a => a.date === todayStr) || [];
  const presentToday = todayAtt.filter(a => a.status === "present" || a.status === "half").length;

  // Calculate payroll stats
  const processedPayroll = payData?.payroll?.filter(p => p.status === "processed") || [];
  const totalDisbursed = processedPayroll.reduce((sum, p) => sum + p.netSalary, 0);
  const payrollProgress = payData?.total ? Math.round((processedPayroll.length / payData.total) * 100) : 0;

  // Mock data for chart
  const chartData = [
    { name: "Jan", amount: 400000 },
    { name: "Feb", amount: 420000 },
    { name: "Mar", amount: 415000 },
    { name: "Apr", amount: 450000 },
    { name: "May", amount: 480000 },
    { name: "Jun", amount: totalDisbursed || 500000 },
  ];

  return (
    <AppLayout requireAdmin>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1 font-medium">Overview of your organization's performance.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Total Employees"
            value={totalEmployees}
            icon={Users}
            iconClassName="bg-blue-100 text-blue-600 dark:bg-blue-900/30"
            description="Active in directory"
          />
          <StatCard
            title="Present Today"
            value={presentToday}
            icon={UserCheck}
            iconClassName="bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30"
            description={`${totalEmployees > 0 ? Math.round((presentToday/totalEmployees)*100) : 0}% attendance rate`}
          />
          <StatCard
            title="Payroll Processed"
            value={`${payrollProgress}%`}
            icon={Briefcase}
            iconClassName="bg-amber-100 text-amber-600 dark:bg-amber-900/30"
            description={`For ${format(new Date(), "MMMM yyyy")}`}
          />
          <StatCard
            title="Salary Disbursed"
            value={formatCurrency(totalDisbursed)}
            icon={Banknote}
            iconClassName="bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30"
            description="Current month total"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="col-span-1 lg:col-span-2 shadow-sm border-border/50">
            <CardHeader>
              <CardTitle className="font-display font-bold">Salary Disbursement Trend</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: 'hsl(var(--muted-foreground))', fontSize: 12}} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: 'hsl(var(--muted-foreground))', fontSize: 12}} tickFormatter={(val) => `₹${val/1000}k`} />
                    <Tooltip 
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                      formatter={(value: number) => [formatCurrency(value), 'Disbursed']}
                    />
                    <Area type="monotone" dataKey="amount" stroke="hsl(var(--primary))" strokeWidth={3} fillOpacity={1} fill="url(#colorAmount)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-border/50">
            <CardHeader>
              <CardTitle className="font-display font-bold">Recent Hires</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6 mt-2">
                {empData?.employees?.slice(0, 5).map((emp) => (
                  <div key={emp.id} className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center font-bold text-sm">
                      {emp.fullName.substring(0,2).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate text-foreground">{emp.fullName}</p>
                      <p className="text-xs text-muted-foreground truncate">{emp.designation}</p>
                    </div>
                  </div>
                ))}
                {!empData?.employees?.length && (
                  <div className="text-center text-muted-foreground text-sm py-8">
                    No employees found
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
