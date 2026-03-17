import { useState } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { useListAttendance, useMarkAttendance } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger 
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { PlusCircle, Calendar as CalIcon } from "lucide-react";
import { formatDate } from "@/lib/utils";

const markSchema = z.object({
  employeeId: z.coerce.number().min(1),
  date: z.string().min(1),
  status: z.enum(["present", "absent", "half", "leave"]),
  checkIn: z.string().optional(),
  checkOut: z.string().optional(),
});

type MarkFormValues = z.infer<typeof markSchema>;

export default function Attendance() {
  const [month, setMonth] = useState(format(new Date(), "yyyy-MM"));
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useListAttendance({ month, limit: 100 });
  const markMutation = useMarkAttendance();

  const form = useForm<MarkFormValues>({
    resolver: zodResolver(markSchema),
    defaultValues: {
      date: format(new Date(), "yyyy-MM-dd"),
      status: "present",
    }
  });

  const onSubmit = async (vals: MarkFormValues) => {
    try {
      await markMutation.mutateAsync({ data: vals });
      queryClient.invalidateQueries({ queryKey: ["/api/attendance"] });
      setIsOpen(false);
      form.reset();
      toast({ title: "Attendance recorded successfully" });
    } catch (e: any) {
      toast({ variant: "destructive", title: "Failed to record", description: e.message });
    }
  };

  const statusColors: Record<string, string> = {
    present: "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400",
    absent: "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-400",
    half: "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400",
    leave: "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400",
  };

  return (
    <AppLayout requireAdmin>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground">Attendance</h1>
            <p className="text-muted-foreground font-medium mt-1">Track and manage employee attendance</p>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="relative">
              <CalIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <Input 
                type="month" 
                value={month} 
                onChange={(e) => setMonth(e.target.value)} 
                className="pl-9 h-10 w-40 rounded-xl"
              />
            </div>
            
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
              <DialogTrigger asChild>
                <Button className="rounded-xl h-10 shadow-md">
                  <PlusCircle className="w-4 h-4 mr-2" /> Mark Attendance
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px] rounded-2xl">
                <DialogHeader>
                  <DialogTitle className="font-display">Record Attendance</DialogTitle>
                </DialogHeader>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label>Employee ID (Database ID)</Label>
                    <Input type="number" {...form.register("employeeId")} className="rounded-lg" />
                  </div>
                  <div className="space-y-2">
                    <Label>Date</Label>
                    <Input type="date" {...form.register("date")} className="rounded-lg" />
                  </div>
                  <div className="space-y-2">
                    <Label>Status</Label>
                    <Select onValueChange={(val) => form.setValue("status", val as any)} defaultValue="present">
                      <SelectTrigger className="rounded-lg"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="present">Present</SelectItem>
                        <SelectItem value="absent">Absent</SelectItem>
                        <SelectItem value="half">Half Day</SelectItem>
                        <SelectItem value="leave">On Leave</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Check In Time</Label>
                      <Input type="time" {...form.register("checkIn")} className="rounded-lg" />
                    </div>
                    <div className="space-y-2">
                      <Label>Check Out Time</Label>
                      <Input type="time" {...form.register("checkOut")} className="rounded-lg" />
                    </div>
                  </div>
                  <Button type="submit" disabled={form.formState.isSubmitting} className="w-full rounded-xl mt-4">
                    Save Record
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="bg-card border border-border/50 rounded-2xl shadow-sm overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow className="hover:bg-transparent border-border/50">
                <TableHead className="font-semibold">Date</TableHead>
                <TableHead className="font-semibold">Employee</TableHead>
                <TableHead className="font-semibold">Status</TableHead>
                <TableHead className="font-semibold">Check In</TableHead>
                <TableHead className="font-semibold">Check Out</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8">Loading...</TableCell></TableRow>
              ) : data?.attendance?.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No records for this month.</TableCell></TableRow>
              ) : (
                data?.attendance.map((rec) => (
                  <TableRow key={rec.id} className="hover:bg-muted/50 border-border/50">
                    <TableCell className="font-medium text-foreground">{formatDate(rec.date)}</TableCell>
                    <TableCell>
                      <span className="font-semibold block">{rec.employeeName}</span>
                      <span className="text-xs text-muted-foreground">{rec.empId}</span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`capitalize font-semibold border ${statusColors[rec.status] || ''}`}>
                        {rec.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{rec.checkIn || '-'}</TableCell>
                    <TableCell className="text-muted-foreground">{rec.checkOut || '-'}</TableCell>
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
