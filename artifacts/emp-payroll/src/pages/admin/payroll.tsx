import { useState } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { useListPayroll, useProcessPayroll, generatePayslip } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Calculator, Download, Loader2, CheckCircle2 
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";

export default function Payroll() {
  const [month, setMonth] = useState(format(new Date(), "yyyy-MM"));
  const [isProcessing, setIsProcessing] = useState(false);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useListPayroll({ monthYear: month, limit: 100 });
  const processMutation = useProcessPayroll();

  const handleProcess = async () => {
    if (!confirm(`Process payroll for all employees for ${month}?`)) return;
    setIsProcessing(true);
    try {
      const res = await processMutation.mutateAsync({ data: { monthYear: month } });
      queryClient.invalidateQueries({ queryKey: ["/api/payroll"] });
      toast({ 
        title: "Success", 
        description: `Processed ${res.processed} records. ${res.message}` 
      });
    } catch (e: any) {
      toast({ variant: "destructive", title: "Failed", description: e.message });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = async (id: number) => {
    setDownloadingId(id);
    try {
      const blob = await generatePayslip(id.toString());
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Payslip-${id}-${month}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (e) {
      toast({ variant: "destructive", title: "Download Failed", description: "Could not generate PDF." });
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <AppLayout requireAdmin>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground">Payroll Processing</h1>
            <p className="text-muted-foreground font-medium mt-1">Calculate and disburse monthly salaries</p>
          </div>
          
          <div className="flex items-center gap-3">
            <Input 
              type="month" 
              value={month} 
              onChange={(e) => setMonth(e.target.value)} 
              className="h-11 w-40 rounded-xl bg-card border-border shadow-sm"
            />
            <Button 
              onClick={handleProcess} 
              disabled={isProcessing}
              className="h-11 rounded-xl shadow-lg shadow-primary/20 transition-all font-semibold"
            >
              {isProcessing ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processing...</>
              ) : (
                <><Calculator className="w-4 h-4 mr-2" /> Process Month</>
              )}
            </Button>
          </div>
        </div>

        <div className="bg-card border border-border/50 rounded-2xl shadow-sm overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow className="hover:bg-transparent border-border/50">
                <TableHead className="font-semibold">Employee</TableHead>
                <TableHead className="font-semibold text-right">Basic</TableHead>
                <TableHead className="font-semibold text-right">Allowances</TableHead>
                <TableHead className="font-semibold text-right">Deductions</TableHead>
                <TableHead className="font-semibold text-right">Net Salary</TableHead>
                <TableHead className="font-semibold text-center">Status</TableHead>
                <TableHead className="font-semibold text-right">Payslip</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8">Loading...</TableCell></TableRow>
              ) : data?.payroll?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                    <p className="font-medium text-lg text-foreground mb-1">No Payroll Records</p>
                    <p>Click "Process Month" to generate payroll for {month}.</p>
                  </TableCell>
                </TableRow>
              ) : (
                data?.payroll.map((rec) => (
                  <TableRow key={rec.id} className="hover:bg-muted/50 border-border/50 transition-colors">
                    <TableCell>
                      <span className="font-semibold block text-foreground">{rec.employeeName}</span>
                      <span className="text-xs text-muted-foreground">{rec.empId}</span>
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground font-medium">{formatCurrency(rec.basic)}</TableCell>
                    <TableCell className="text-right text-emerald-600 font-medium">+{formatCurrency(rec.allowances)}</TableCell>
                    <TableCell className="text-right text-red-600 font-medium">-{formatCurrency(rec.deductions)}</TableCell>
                    <TableCell className="text-right font-bold text-primary">{formatCurrency(rec.netSalary)}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline" className={
                        rec.status === 'processed' 
                          ? "bg-emerald-100 text-emerald-800 border-emerald-200" 
                          : "bg-amber-100 text-amber-800 border-amber-200"
                      }>
                        {rec.status === 'processed' && <CheckCircle2 className="w-3 h-3 mr-1" />}
                        {rec.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => handleDownload(rec.id)}
                        disabled={downloadingId === rec.id || rec.status !== 'processed'}
                        className="rounded-lg hover:bg-primary/10 hover:text-primary transition-colors"
                      >
                        {downloadingId === rec.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <><Download className="w-4 h-4 mr-2" /> PDF</>
                        )}
                      </Button>
                    </TableCell>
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
