import { useState } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { useListEmployees, useCreateEmployee, useDeleteEmployee } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger 
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Plus, Search, Trash2, Edit, AlertCircle } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";

const empSchema = z.object({
  username: z.string().min(3, "Required"),
  phone: z.string().regex(/^\+91[0-9]{10}$/, "Format: +91XXXXXXXXXX"),
  password: z.string().min(6, "Min 6 chars"),
  fullName: z.string().min(2, "Required"),
  department: z.string().min(2, "Required"),
  designation: z.string().min(2, "Required"),
  basicSalary: z.coerce.number().min(1000, "Min 1000"),
  allowances: z.coerce.number().default(0),
  deductions: z.coerce.number().default(0),
  joiningDate: z.string().min(1, "Required"),
  bankAccount: z.string().optional(),
  ifsc: z.string().optional(),
});

type EmpFormValues = z.infer<typeof empSchema>;

export default function Employees() {
  const [search, setSearch] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useListEmployees({ search, limit: 50 });
  const createMutation = useCreateEmployee();
  const deleteMutation = useDeleteEmployee();

  const form = useForm<EmpFormValues>({
    resolver: zodResolver(empSchema),
    defaultValues: {
      allowances: 0,
      deductions: 0,
    }
  });

  const onSubmit = async (vals: EmpFormValues) => {
    try {
      await createMutation.mutateAsync({ data: vals });
      queryClient.invalidateQueries({ queryKey: ["/api/employees"] });
      setIsOpen(false);
      form.reset();
      toast({ title: "Employee created successfully" });
    } catch (e: any) {
      toast({ variant: "destructive", title: "Failed to create", description: e.message });
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this employee?")) return;
    try {
      await deleteMutation.mutateAsync({ id: id.toString() });
      queryClient.invalidateQueries({ queryKey: ["/api/employees"] });
      toast({ title: "Deleted successfully" });
    } catch (e: any) {
      toast({ variant: "destructive", title: "Delete failed" });
    }
  };

  return (
    <AppLayout requireAdmin>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground">Employees</h1>
            <p className="text-muted-foreground font-medium mt-1">Manage employee directory and records</p>
          </div>
          
          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button className="rounded-xl shadow-lg shadow-primary/20 transition-all hover:-translate-y-0.5">
                <Plus className="w-5 h-5 mr-2" /> Add Employee
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px] rounded-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="font-display text-2xl">New Employee</DialogTitle>
              </DialogHeader>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Full Name</Label>
                    <Input {...form.register("fullName")} className="rounded-lg" />
                    {form.formState.errors.fullName && <p className="text-xs text-destructive">{form.formState.errors.fullName.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>Username</Label>
                    <Input {...form.register("username")} className="rounded-lg" />
                    {form.formState.errors.username && <p className="text-xs text-destructive">{form.formState.errors.username.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>Phone (+91...)</Label>
                    <Input {...form.register("phone")} className="rounded-lg" />
                    {form.formState.errors.phone && <p className="text-xs text-destructive">{form.formState.errors.phone.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>Initial Password</Label>
                    <Input type="password" {...form.register("password")} className="rounded-lg" />
                    {form.formState.errors.password && <p className="text-xs text-destructive">{form.formState.errors.password.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>Department</Label>
                    <Input {...form.register("department")} className="rounded-lg" />
                    {form.formState.errors.department && <p className="text-xs text-destructive">{form.formState.errors.department.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>Designation</Label>
                    <Input {...form.register("designation")} className="rounded-lg" />
                    {form.formState.errors.designation && <p className="text-xs text-destructive">{form.formState.errors.designation.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>Joining Date</Label>
                    <Input type="date" {...form.register("joiningDate")} className="rounded-lg" />
                    {form.formState.errors.joiningDate && <p className="text-xs text-destructive">{form.formState.errors.joiningDate.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>Basic Salary (₹)</Label>
                    <Input type="number" {...form.register("basicSalary")} className="rounded-lg" />
                    {form.formState.errors.basicSalary && <p className="text-xs text-destructive">{form.formState.errors.basicSalary.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>Bank Account (Optional)</Label>
                    <Input {...form.register("bankAccount")} className="rounded-lg" />
                  </div>
                  <div className="space-y-2">
                    <Label>IFSC (Optional)</Label>
                    <Input {...form.register("ifsc")} className="rounded-lg" />
                  </div>
                </div>
                <Button type="submit" disabled={form.formState.isSubmitting} className="w-full rounded-xl mt-4">
                  {form.formState.isSubmitting ? "Saving..." : "Save Employee"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="bg-card border border-border/50 rounded-2xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-border/50 flex gap-4 bg-muted/20">
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input 
                placeholder="Search employees..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 rounded-xl bg-background border-border"
              />
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow className="hover:bg-transparent border-border/50">
                  <TableHead className="font-semibold">ID / Name</TableHead>
                  <TableHead className="font-semibold">Role</TableHead>
                  <TableHead className="font-semibold">Joined</TableHead>
                  <TableHead className="font-semibold text-right">Salary</TableHead>
                  <TableHead className="text-right font-semibold">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-10">Loading...</TableCell>
                  </TableRow>
                ) : data?.employees?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-10 text-muted-foreground flex flex-col items-center">
                      <AlertCircle className="w-8 h-8 mb-2 opacity-20" />
                      No employees found.
                    </TableCell>
                  </TableRow>
                ) : (
                  data?.employees.map((emp) => (
                    <TableRow key={emp.id} className="hover:bg-muted/50 transition-colors border-border/50">
                      <TableCell>
                        <div>
                          <p className="font-semibold text-foreground">{emp.fullName}</p>
                          <p className="text-xs text-muted-foreground font-medium">{emp.empId}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium text-foreground">{emp.designation}</p>
                          <p className="text-xs text-muted-foreground">{emp.department}</p>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm font-medium">
                        {formatDate(emp.joiningDate)}
                      </TableCell>
                      <TableCell className="text-right font-semibold text-foreground">
                        {formatCurrency(emp.basicSalary)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary rounded-lg">
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => handleDelete(emp.id)}
                            className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
