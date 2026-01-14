"use client";

import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getAllUserPayments, addPayment, type BranchPaymentSummary } from "@/lib/firebase";
import { DollarSign, Calendar, AlertCircle, Building2, User, Plus, ChevronDown, ChevronRight } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

export default function PaymentsPage() {
  const { data: session, status } = useSession();
  const [loading, setLoading] = useState(true);
  const [branchPayments, setBranchPayments] = useState<BranchPaymentSummary[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<BranchPaymentSummary | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    description: "",
    transactionId: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const toggleRow = (key: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(key)) {
      newExpanded.delete(key);
    } else {
      newExpanded.add(key);
    }
    setExpandedRows(newExpanded);
  };

  useEffect(() => {
    if (status === "unauthenticated") {
      redirect("/login");
    }
  }, [status]);

  const loadPayments = async () => {
    if (!session?.user?.login) return;
    
    setLoading(true);
    try {
      console.log('Loading payments for user:', session.user.login);
      const payments = await getAllUserPayments(session.user.login);
      console.log('Payments retrieved:', payments);
      setBranchPayments(payments);
    } catch (error) {
      console.error("Failed to load payments:", error);
      toast.error("Failed to load payments");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (status === "authenticated" && session?.user?.login) {
      loadPayments();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, session]);

  const handleAddPayment = async () => {
    if (!session?.user?.login || !selectedBranch) return;
    
    const amount = parseFloat(paymentForm.amount);
    if (isNaN(amount) || amount <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }

    if (!paymentForm.description.trim()) {
      toast.error("Please enter a description");
      return;
    }

    setSubmitting(true);
    try {
      await addPayment(
        session.user.login,
        selectedBranch.owner,
        selectedBranch.repoId,
        selectedBranch.repoName,
        selectedBranch.branchName,
        amount,
        paymentForm.description.trim(),
        paymentForm.transactionId.trim() || undefined
      );

      toast.success("Payment added successfully");
      setDialogOpen(false);
      setPaymentForm({ amount: "", description: "", transactionId: "" });
      setSelectedBranch(null);
      
      // Reload payments
      await loadPayments();
    } catch (error) {
      console.error("Failed to add payment:", error);
      toast.error("Failed to add payment");
    } finally {
      setSubmitting(false);
    }
  };

  if (status === "loading" || loading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold mb-2">Payments</h1>
            <p className="text-muted-foreground">
              Track payment status for selected branches
            </p>
          </div>
          <div className="grid gap-4">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardContent className="pt-6">
                  <Skeleton className="h-24 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Group branches by type
  const organizationBranches = branchPayments.filter(b => b.type === "organization");
  const personalBranches = branchPayments.filter(b => b.type === "personal");

  // Group organization branches by organization name
  const branchesByOrg = organizationBranches.reduce((acc, branch) => {
    const orgName = branch.organizationName || "Unknown";
    if (!acc[orgName]) {
      acc[orgName] = [];
    }
    acc[orgName].push(branch);
    return acc;
  }, {} as Record<string, BranchPaymentSummary[]>);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const getBranchKey = (branch: BranchPaymentSummary) => 
    `${branch.repoId}_${branch.branchName}`;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">Payments</h1>
          <p className="text-muted-foreground">
            Track payment records for selected branches
          </p>
        </div>

        {branchPayments.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <AlertCircle className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No branches selected</h3>
              <p className="text-sm text-muted-foreground text-center max-w-md">
                Go to the Dashboard and select branches to track their payments
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Payment Overview</CardTitle>
              <CardDescription>
                Click on any row to view payment details
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12"></TableHead>
                      <TableHead>Repository / Branch</TableHead>
                      <TableHead>Owner</TableHead>
                      <TableHead className="text-right">Total Paid</TableHead>
                      <TableHead className="text-center">Payments</TableHead>
                      <TableHead>Last Payment</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {branchPayments.map((branch) => {
                      const key = getBranchKey(branch);
                      const isExpanded = expandedRows.has(key);
                      
                      return (
                        <React.Fragment key={key}>
                          <TableRow 
                            className="cursor-pointer hover:bg-muted/50"
                          >
                            <TableCell>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0"
                                onClick={() => toggleRow(key)}
                              >
                                {isExpanded ? (
                                  <ChevronDown className="h-4 w-4" />
                                ) : (
                                  <ChevronRight className="h-4 w-4" />
                                )}
                              </Button>
                            </TableCell>
                            <TableCell 
                              className="font-medium"
                              onClick={() => toggleRow(key)}
                            >
                              <div>
                                <div className="flex items-center gap-2">
                                  {branch.type === "organization" ? (
                                    <Building2 className="h-4 w-4 text-muted-foreground" />
                                  ) : (
                                    <User className="h-4 w-4 text-muted-foreground" />
                                  )}
                                  <span>{branch.repoName}</span>
                                </div>
                                <div className="text-sm text-muted-foreground ml-6">
                                  {branch.branchName}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell onClick={() => toggleRow(key)}>
                              <span className="text-sm text-muted-foreground">@{branch.owner}</span>
                            </TableCell>
                            <TableCell 
                              className="text-right font-semibold text-green-600"
                              onClick={() => toggleRow(key)}
                            >
                              {formatCurrency(branch.totalAmount)}
                            </TableCell>
                            <TableCell 
                              className="text-center"
                              onClick={() => toggleRow(key)}
                            >
                              <Badge variant="secondary">
                                {branch.paymentCount}
                              </Badge>
                            </TableCell>
                            <TableCell onClick={() => toggleRow(key)}>
                              <div className="text-sm">
                                {branch.lastPaymentDate ? (
                                  <span className="flex items-center gap-1 text-muted-foreground">
                                    <Calendar className="h-3 w-3" />
                                    {format(branch.lastPaymentDate, "MMM d, yyyy")}
                                  </span>
                                ) : (
                                  <span className="text-muted-foreground">No payments</span>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedBranch(branch);
                                  setDialogOpen(true);
                                }}
                              >
                                <Plus className="h-4 w-4 mr-1" />
                                Add Payment
                              </Button>
                            </TableCell>
                          </TableRow>

                          {/* Expanded row with payment details */}
                          {isExpanded && (
                            <TableRow>
                              <TableCell colSpan={7} className="bg-muted/30 p-0">
                                <div className="p-6">
                                  {branch.payments.length > 0 ? (
                                    <div className="space-y-3">
                                      <h4 className="font-semibold text-sm mb-4">Payment History</h4>
                                      <div className="space-y-2">
                                        {branch.payments.map((payment) => (
                                          <div
                                            key={payment.id}
                                            className="flex items-center justify-between p-4 rounded-lg bg-background border"
                                          >
                                            <div className="flex-1">
                                              <p className="font-medium">{payment.description}</p>
                                              <div className="flex items-center gap-4 mt-1.5 text-sm text-muted-foreground">
                                                <span className="flex items-center gap-1">
                                                  <Calendar className="h-3.5 w-3.5" />
                                                  {format(payment.date, "MMMM d, yyyy 'at' h:mm a")}
                                                </span>
                                                {payment.transactionId && (
                                                  <span className="font-mono text-xs bg-secondary px-2 py-0.5 rounded">
                                                    ID: {payment.transactionId}
                                                  </span>
                                                )}
                                              </div>
                                            </div>
                                            <div className="text-right">
                                              <p className="text-2xl font-bold text-green-600">
                                                {formatCurrency(payment.amount)}
                                              </p>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="text-center py-8">
                                      <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                                      <p className="text-sm text-muted-foreground">
                                        No payment records yet. Click "Add Payment" to create the first one.
                                      </p>
                                    </div>
                                  )}
                                </div>
                              </TableCell>
                            </TableRow>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Add Payment Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Payment</DialogTitle>
              <DialogDescription>
                {selectedBranch && (
                  <>
                    Add a payment record for <strong>{selectedBranch.repoName} / {selectedBranch.branchName}</strong>
                  </>
                )}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="amount">Amount ($)</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={paymentForm.amount}
                  onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                  disabled={submitting}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Input
                  id="description"
                  placeholder="e.g., Initial payment, Milestone 1, etc."
                  value={paymentForm.description}
                  onChange={(e) => setPaymentForm({ ...paymentForm, description: e.target.value })}
                  disabled={submitting}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="transactionId">Transaction ID (Optional)</Label>
                <Input
                  id="transactionId"
                  placeholder="e.g., TXN123456"
                  value={paymentForm.transactionId}
                  onChange={(e) => setPaymentForm({ ...paymentForm, transactionId: e.target.value })}
                  disabled={submitting}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={submitting}>
                Cancel
              </Button>
              <Button onClick={handleAddPayment} disabled={submitting}>
                {submitting ? "Adding..." : "Add Payment"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
