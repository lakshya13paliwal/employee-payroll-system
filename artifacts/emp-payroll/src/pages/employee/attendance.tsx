import { useState } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { useListAttendance, useGetAttendanceSummary } from "@workspace/api-client-react";
import { format } from "date-fns";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { Calendar, CheckCircle2, XCircle, Clock } from "lucide-react";

export default function EmployeeAttendance() {
  const [month, setMonth] = useState(format(new Date(), "yyyy-MM"));
  
  const { data: records, isLoading: listLoading } = useListAttendance({ month, limit: 100 });
  const { data: summary, isLoading: sumLoading } = useGetAttendanceSummary({ month });

  const statusColors: Record<string, string> = {
    present: "bg-emerald-100 text-emerald-800 border-emerald-200",
    absent: "bg-red-100 text-red-800 border-red-200",
    half: "bg-amber-100 text-amber-800 border-amber-200",
    leave: "bg-blue-100 text-blue-800 border-blue-200",
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground">My Attendance</h1>
            <p className="text-muted-foreground font-medium mt-1">View your monthly attendance records</p>
          </div>
          
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              type="month" 
              value={month} 
              onChange={(e) => setMonth(e.target.value)} 
              className="pl-9 h-11 w-48 rounded-xl shadow-sm border-border bg-card"
            />
          </div>
        </div>

        {!sumLoading && summary && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="bg-emerald-50/50 border-emerald-100 dark:bg-emerald-950/20 dark:border-emerald-900/50 shadow-sm">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="p-3 bg-emerald-100 text-emerald-600 rounded-xl dark:bg-emerald-900/50 dark:text-emerald-400">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-emerald-800 dark:text-emerald-400">Present</p>
                  <p className="text-2xl font-bold text-emerald-950 dark:text-emerald-300">{summary.present}</p>
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-red-50/50 border-red-100 dark:bg-red-950/20 dark:border-red-900/50 shadow-sm">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="p-3 bg-red-100 text-red-600 rounded-xl dark:bg-red-900/50 dark:text-red-400">
                  <XCircle className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-red-800 dark:text-red-400">Absent</p>
                  <p className="text-2xl font-bold text-red-950 dark:text-red-300">{summary.absent}</p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-amber-50/50 border-amber-100 dark:bg-amber-950/20 dark:border-amber-900/50 shadow-sm">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="p-3 bg-amber-100 text-amber-600 rounded-xl dark:bg-amber-900/50 dark:text-amber-400">
                  <Clock className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-amber-800 dark:text-amber-400">Half Days</p>
                  <p className="text-2xl font-bold text-amber-950 dark:text-amber-300">{summary.half}</p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-blue-50/50 border-blue-100 dark:bg-blue-950/20 dark:border-blue-900/50 shadow-sm">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="p-3 bg-blue-100 text-blue-600 rounded-xl dark:bg-blue-900/50 dark:text-blue-400">
                  <Calendar className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-blue-800 dark:text-blue-400">Leave</p>
                  <p className="text-2xl font-bold text-blue-950 dark:text-blue-300">{summary.leave}</p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        <div className="bg-card border border-border/50 rounded-2xl shadow-sm overflow-hidden mt-6">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow className="hover:bg-transparent border-border/50">
                <TableHead className="font-semibold">Date</TableHead>
                <TableHead className="font-semibold">Status</TableHead>
                <TableHead className="font-semibold">Check In</TableHead>
                <TableHead className="font-semibold">Check Out</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {listLoading ? (
                <TableRow><TableCell colSpan={4} className="text-center py-8">Loading records...</TableCell></TableRow>
              ) : records?.attendance?.length === 0 ? (
                <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">No records found for {month}.</TableCell></TableRow>
              ) : (
                records?.attendance.map((rec) => (
                  <TableRow key={rec.id} className="hover:bg-muted/50 border-border/50">
                    <TableCell className="font-medium text-foreground">{formatDate(rec.date)}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`capitalize font-semibold border ${statusColors[rec.status] || ''}`}>
                        {rec.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground font-medium">{rec.checkIn || '--:--'}</TableCell>
                    <TableCell className="text-muted-foreground font-medium">{rec.checkOut || '--:--'}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </AppLayout>
  );
}
