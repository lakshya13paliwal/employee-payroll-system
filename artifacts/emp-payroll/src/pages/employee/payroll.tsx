import { AppLayout } from "@/components/layout/app-layout";
import { useGetMyPayroll, generatePayslip } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Download, Loader2, FileText } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

export default function EmployeePayroll() {
  const { data, isLoading } = useGetMyPayroll({ limit: 24 });
  const { toast } = useToast();
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  const handleDownload = async (id: number, month: string) => {
    setDownloadingId(id);
    try {
      const blob = await generatePayslip(id.toString());
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Payslip-${month}.pdf`;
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
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">My Payslips</h1>
          <p className="text-muted-foreground font-medium mt-1">View and download your monthly salary slips</p>
        </div>

        <div className="bg-card border border-border/50 rounded-2xl shadow-sm overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow className="hover:bg-transparent border-border/50">
                <TableHead className="font-semibold">Month/Year</TableHead>
                <TableHead className="font-semibold text-right">Basic</TableHead>
                <TableHead className="font-semibold text-right">Allowances</TableHead>
                <TableHead className="font-semibold text-right">Deductions</TableHead>
                <TableHead className="font-semibold text-right text-primary">Net Salary</TableHead>
                <TableHead className="font-semibold text-center">Status</TableHead>
                <TableHead className="font-semibold text-right">Download</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-10">Loading payslips...</TableCell></TableRow>
              ) : data?.payroll?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-16 text-muted-foreground flex flex-col items-center">
                    <FileText className="w-10 h-10 mb-3 opacity-20" />
                    No payslips generated yet.
                  </TableCell>
                </TableRow>
              ) : (
                data?.payroll.map((rec) => (
                  <TableRow key={rec.id} className="hover:bg-muted/50 border-border/50 transition-colors">
                    <TableCell className="font-bold text-foreground">{rec.monthYear}</TableCell>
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
                        {rec.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button 
                        variant="default" 
                        size="sm" 
                        onClick={() => handleDownload(rec.id, rec.monthYear)}
                        disabled={downloadingId === rec.id || rec.status !== 'processed'}
                        className="rounded-lg shadow-sm"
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
