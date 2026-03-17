import { useState } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { useListEmployees, useCreateEmployee, useUpdateEmployee, useDeleteEmployee } from "@workspace/api-client-react";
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

const createSchema = z.object({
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

const editSchema = z.object({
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

type CreateFormValues = z.infer<typeof createSchema>;
type EditFormValues = z.infer<typeof editSchema>;

type Employee = {
  id: number;
  empId: string;
  fullName: string;
  department: string;
  designation: string;
  basicSalary: string | number;
  allowances?: string | number;
  deductions?: string | number;
  joiningDate: string;
  bankAccount?: string | null;
  ifsc?: string | null;
};

export default function Employees() {
  const [search, setSearch] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useListEmployees({ search, limit: 50 });
  const createMutation = useCreateEmployee();
  const updateMutation = useUpdateEmployee();
  const deleteMutation = useDeleteEmployee();

  const createForm = useForm<CreateFormValues>({
    resolver: zodResolver(createSchema),
    defaultValues: { allowances: 0, deductions: 0 }
  });

  const editForm = useForm<EditFormValues>({
    resolver: zodResolver(editSchema),
  });

  const onCreateSubmit = async (vals: CreateFormValues) => {
    try {
      await createMutation.mutateAsync({ data: vals });
      queryClient.invalidateQueries({ queryKey: ["/api/employees"] });
      setIsCreateOpen(false);
      createForm.reset();
      toast({ title: "Employee created successfully" });
    } catch (e: any) {
      toast({ variant: "destructive", title: "Failed to create", description: e.message });
    }
  };

  const openEdit = (emp: Employee) => {
    setEditingEmployee(emp);
    editForm.reset({
      fullName: emp.fullName,
      department: emp.department,
      designation: emp.designation,
      basicSalary: Number(emp.basicSalary),
      allowances: Number(emp.allowances ?? 0),
      deductions: Number(emp.deductions ?? 0),
      joiningDate: emp.joiningDate,
      bankAccount: emp.bankAccount ?? "",
      ifsc: emp.ifsc ?? "",
    });
  };

  const onEditSubmit = async (vals: EditFormValues) => {
    if (!editingEmployee) return;
    try {
      await updateMutation.mutateAsync({ id: editingEmployee.id.toString(), data: vals });
      queryClient.invalidateQueries({ queryKey: ["/api/employees"] });
      setEditingEmployee(null);
      toast({ title: "Employee updated successfully" });
    } catch (e: any) {
      toast({ variant: "destructive", title: "Failed to update", description: e.message });
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this employee?")) return;
    try {
      await deleteMutation.mutateAsync({ id: id.toString() });
      queryClient.invalidateQueries({ queryKey: ["/api/employees"] });
      toast({ title: "Deleted successfully" });
    } catch (e: any) {
      toast({ variant: "destructive", title: "Delete failed", description: e.message });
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
          
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button className="rounded-xl shadow-lg shadow-primary/20 transition-all hover:-translate-y-0.5">
                <Plus className="w-5 h-5 mr-2" /> Add Employee
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px] rounded-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="font-display text-2xl">New Employee</DialogTitle>
              </DialogHeader>
              <form onSubmit={createForm.handleSubmit(onCreateSubmit)} className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Full Name</Label>
                    <Input {...createForm.register("fullName")} className="rounded-lg" />
                    {createForm.formState.errors.fullName && <p className="text-xs text-destructive">{createForm.formState.errors.fullName.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>Username</Label>
                    <Input {...createForm.register("username")} className="rounded-lg" />
                    {createForm.formState.errors.username && <p className="text-xs text-destructive">{createForm.formState.errors.username.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>Phone (+91...)</Label>
                    <Input {...createForm.register("phone")} placeholder="+91XXXXXXXXXX" className="rounded-lg" />
                    {createForm.formState.errors.phone && <p className="text-xs text-destructive">{createForm.formState.errors.phone.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>Initial Password</Label>
                    <Input type="password" {...createForm.register("password")} className="rounded-lg" />
                    {createForm.formState.errors.password && <p className="text-xs text-destructive">{createForm.formState.errors.password.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>Department</Label>
                    <Input {...createForm.register("department")} className="rounded-lg" />
                    {createForm.formState.errors.department && <p className="text-xs text-destructive">{createForm.formState.errors.department.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>Designation</Label>
                    <Input {...createForm.register("designation")} className="rounded-lg" />
                    {createForm.formState.errors.designation && <p className="text-xs text-destructive">{createForm.formState.errors.designation.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>Joining Date</Label>
                    <Input type="date" {...createForm.register("joiningDate")} className="rounded-lg" />
                    {createForm.formState.errors.joiningDate && <p className="text-xs text-destructive">{createForm.formState.errors.joiningDate.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>Basic Salary (Rs.)</Label>
                    <Input type="number" {...createForm.register("basicSalary")} className="rounded-lg" />
                    {createForm.formState.errors.basicSalary && <p className="text-xs text-destructive">{createForm.formState.errors.basicSalary.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>Bank Account (Optional)</Label>
                    <Input {...createForm.register("bankAccount")} className="rounded-lg" />
                  </div>
                  <div className="space-y-2">
                    <Label>IFSC (Optional)</Label>
                    <Input {...createForm.register("ifsc")} className="rounded-lg" />
                  </div>
                </div>
                <Button type="submit" disabled={createForm.formState.isSubmitting} className="w-full rounded-xl mt-4">
                  {createForm.formState.isSubmitting ? "Saving..." : "Save Employee"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Edit Dialog */}
        <Dialog open={!!editingEmployee} onOpenChange={(open) => { if (!open) setEditingEmployee(null); }}>
          <DialogContent className="sm:max-w-[600px] rounded-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-display text-2xl">Edit Employee — {editingEmployee?.empId}</DialogTitle>
            </DialogHeader>
            <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Full Name</Label>
                  <Input {...editForm.register("fullName")} className="rounded-lg" />
                  {editForm.formState.errors.fullName && <p className="text-xs text-destructive">{editForm.formState.errors.fullName.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label>Department</Label>
                  <Input {...editForm.register("department")} className="rounded-lg" />
                  {editForm.formState.errors.department && <p className="text-xs text-destructive">{editForm.formState.errors.department.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label>Designation</Label>
                  <Input {...editForm.register("designation")} className="rounded-lg" />
                  {editForm.formState.errors.designation && <p className="text-xs text-destructive">{editForm.formState.errors.designation.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label>Basic Salary (Rs.)</Label>
                  <Input type="number" {...editForm.register("basicSalary")} className="rounded-lg" />
                  {editForm.formState.errors.basicSalary && <p className="text-xs text-destructive">{editForm.formState.errors.basicSalary.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label>Allowances</Label>
                  <Input type="number" {...editForm.register("allowances")} className="rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Label>Deductions</Label>
                  <Input type="number" {...editForm.register("deductions")} className="rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Label>Joining Date</Label>
                  <Input type="date" {...editForm.register("joiningDate")} className="rounded-lg" />
                  {editForm.formState.errors.joiningDate && <p className="text-xs text-destructive">{editForm.formState.errors.joiningDate.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label>Bank Account (Optional)</Label>
                  <Input {...editForm.register("bankAccount")} className="rounded-lg" />
                </div>
                <div className="col-span-2 space-y-2">
                  <Label>IFSC (Optional)</Label>
                  <Input {...editForm.register("ifsc")} className="rounded-lg" />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <Button type="button" variant="outline" className="flex-1 rounded-xl" onClick={() => setEditingEmployee(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={editForm.formState.isSubmitting} className="flex-1 rounded-xl">
                  {editForm.formState.isSubmitting ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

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
                    <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                      <AlertCircle className="w-8 h-8 mb-2 opacity-20 mx-auto" />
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
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEdit(emp as Employee)}
                            className="h-8 w-8 text-muted-foreground hover:text-primary rounded-lg"
                          >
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
