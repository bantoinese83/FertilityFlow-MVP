import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import {
  Plus,
  DollarSign,
  CreditCard,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle,
  Clock,
  Users,
  Calendar,
  Receipt,
  FileText
} from 'lucide-react';
import { BillingItem, Payment, Patient } from '@shared/api';

interface BillingManagerProps {
  className?: string;
}

export function BillingManager({ className }: BillingManagerProps) {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [formData, setFormData] = useState({
    patientId: '',
    serviceType: '',
    serviceName: '',
    serviceDate: '',
    quantity: '1',
    unitPrice: '',
    insuranceCoverage: '',
    notes: '',
  });

  const [paymentFormData, setPaymentFormData] = useState({
    billingItemId: '',
    patientId: '',
    amount: '',
    paymentMethod: '',
    transactionId: '',
    notes: '',
  });

  const { token } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch patients for selection
  const { data: patientsData, isLoading: patientsLoading } = useQuery({
    queryKey: ['provider-patients'],
    queryFn: async () => {
      const response = await fetch('/api/dashboard/provider', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error('Failed to fetch patients');
      return response.json();
    },
    enabled: !!token,
  });

  // Fetch billing summary
  const { data: billingSummary, isLoading: summaryLoading } = useQuery({
    queryKey: ['billing-summary'],
    queryFn: async () => {
      const response = await fetch('/api/billing/summary', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error('Failed to fetch billing summary');
      return response.json();
    },
    enabled: !!token,
  });

  // Fetch patient billing (when patient is selected)
  const { data: patientBilling, isLoading: billingLoading } = useQuery({
    queryKey: ['patient-billing', selectedPatient?.id],
    queryFn: async () => {
      if (!selectedPatient) return null;

      const response = await fetch(`/api/billing/patient/${selectedPatient.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error('Failed to fetch patient billing');
      return response.json();
    },
    enabled: !!token && !!selectedPatient,
  });

  // Create billing item mutation
  const createBillingMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const response = await fetch('/api/billing/items', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...data,
          quantity: parseInt(data.quantity),
          unitPrice: parseInt(data.unitPrice),
          insuranceCoverage: data.insuranceCoverage ? parseInt(data.insuranceCoverage) : undefined,
        }),
      });

      if (!response.ok) throw new Error('Failed to create billing item');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['billing-summary'] });
      queryClient.invalidateQueries({ queryKey: ['patient-billing'] });
      setIsCreateDialogOpen(false);
      resetForm();
      toast({
        title: 'Success',
        description: 'Billing item created successfully',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Create payment mutation
  const createPaymentMutation = useMutation({
    mutationFn: async (data: typeof paymentFormData) => {
      const response = await fetch('/api/billing/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...data,
          amount: parseInt(data.amount),
        }),
      });

      if (!response.ok) throw new Error('Failed to create payment');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['billing-summary'] });
      queryClient.invalidateQueries({ queryKey: ['patient-billing'] });
      setPaymentFormData({
        billingItemId: '',
        patientId: '',
        amount: '',
        paymentMethod: '',
        transactionId: '',
        notes: '',
      });
      toast({
        title: 'Success',
        description: 'Payment recorded successfully',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const resetForm = () => {
    setFormData({
      patientId: '',
      serviceType: '',
      serviceName: '',
      serviceDate: '',
      quantity: '1',
      unitPrice: '',
      insuranceCoverage: '',
      notes: '',
    });
  };

  const handleBillingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createBillingMutation.mutate(formData);
  };

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createPaymentMutation.mutate(paymentFormData);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount / 100); // Convert cents to dollars
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'bg-green-100 text-green-800 border-green-200';
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'overdue': return 'bg-red-100 text-red-800 border-red-200';
      case 'cancelled': return 'bg-gray-100 text-gray-800 border-gray-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'paid': return <CheckCircle className="h-4 w-4" />;
      case 'pending': return <Clock className="h-4 w-4" />;
      case 'overdue': return <AlertTriangle className="h-4 w-4" />;
      default: return <Receipt className="h-4 w-4" />;
    }
  };

  if (patientsLoading || summaryLoading) {
    return (
      <Card className={className}>
        <CardContent className="p-6">
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={className}>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center">
              <Receipt className="h-4 w-4 text-white" />
            </div>
            <div>
              <CardTitle>Billing & Payments</CardTitle>
              <p className="text-sm text-muted-foreground">Manage billing items and payments</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Select
              value={selectedPatient?.id || ''}
              onValueChange={(value) => {
                const patient = patientsData?.data?.activePatients?.find((p: Patient) => p.id === value);
                setSelectedPatient(patient);
              }}
            >
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Select patient" />
              </SelectTrigger>
              <SelectContent>
                {patientsData?.data?.activePatients?.map((patient: Patient) => (
                  <SelectItem key={patient.id} value={patient.id}>
                    {patient.user?.firstName} {patient.user?.lastName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button disabled={!selectedPatient}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Billing Item
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Add Billing Item</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleBillingSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="patientId">Patient</Label>
                      <Select
                        value={formData.patientId}
                        onValueChange={(value) => setFormData({ ...formData, patientId: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select patient" />
                        </SelectTrigger>
                        <SelectContent>
                          {patientsData?.data?.activePatients?.map((patient: Patient) => (
                            <SelectItem key={patient.id} value={patient.id}>
                              {patient.user?.firstName} {patient.user?.lastName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="serviceDate">Service Date</Label>
                      <Input
                        id="serviceDate"
                        type="date"
                        value={formData.serviceDate}
                        onChange={(e) => setFormData({ ...formData, serviceDate: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="serviceType">Service Type</Label>
                      <Select
                        value={formData.serviceType}
                        onValueChange={(value) => setFormData({ ...formData, serviceType: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select service type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="consultation">Consultation</SelectItem>
                          <SelectItem value="procedure">Procedure</SelectItem>
                          <SelectItem value="medication">Medication</SelectItem>
                          <SelectItem value="lab_test">Lab Test</SelectItem>
                          <SelectItem value="imaging">Imaging</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="serviceName">Service Name</Label>
                      <Input
                        id="serviceName"
                        value={formData.serviceName}
                        onChange={(e) => setFormData({ ...formData, serviceName: e.target.value })}
                        placeholder="IVF Consultation"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="quantity">Quantity</Label>
                      <Input
                        id="quantity"
                        type="number"
                        value={formData.quantity}
                        onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                        min="1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="unitPrice">Unit Price ($)</Label>
                      <Input
                        id="unitPrice"
                        type="number"
                        value={formData.unitPrice}
                        onChange={(e) => setFormData({ ...formData, unitPrice: e.target.value })}
                        placeholder="150.00"
                        step="0.01"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="insuranceCoverage">Insurance Coverage ($)</Label>
                      <Input
                        id="insuranceCoverage"
                        type="number"
                        value={formData.insuranceCoverage}
                        onChange={(e) => setFormData({ ...formData, insuranceCoverage: e.target.value })}
                        placeholder="75.00"
                        step="0.01"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="notes">Notes</Label>
                    <Textarea
                      id="notes"
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      placeholder="Additional notes..."
                      rows={2}
                    />
                  </div>

                  <div className="flex gap-2 pt-4">
                    <Button type="submit" disabled={createBillingMutation.isPending}>
                      Create Billing Item
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setIsCreateDialogOpen(false);
                        resetForm();
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>

        <CardContent>
          {selectedPatient ? (
            billingLoading ? (
              <div className="flex items-center justify-center h-32">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                  <div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold">
                    {selectedPatient.user?.firstName?.[0]}{selectedPatient.user?.lastName?.[0]}
                  </div>
                  <div>
                    <h3 className="font-semibold">
                      {selectedPatient.user?.firstName} {selectedPatient.user?.lastName}
                    </h3>
                    <p className="text-sm text-muted-foreground">Billing & Payment History</p>
                  </div>
                </div>

                <Tabs defaultValue="billing" className="space-y-4">
                  <TabsList>
                    <TabsTrigger value="billing">Billing Items</TabsTrigger>
                    <TabsTrigger value="payments">Payments</TabsTrigger>
                  </TabsList>

                  <TabsContent value="billing" className="space-y-4">
                    {patientBilling?.data?.billingItems?.length ? (
                      patientBilling.data.billingItems.map((item: BillingItem) => (
                        <Card key={item.id}>
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex items-center gap-3">
                                <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center">
                                  <Receipt className="h-4 w-4 text-white" />
                                </div>
                                <div>
                                  <h4 className="font-semibold">{item.serviceName}</h4>
                                  <p className="text-sm text-muted-foreground">{item.serviceType}</p>
                                </div>
                              </div>
                              <Badge className={getStatusColor(item.status)}>
                                {getStatusIcon(item.status)}
                                <span className="ml-1 capitalize">{item.status}</span>
                              </Badge>
                            </div>

                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                              <div>
                                <span className="text-muted-foreground">Date:</span>
                                <p className="font-medium">{new Date(item.serviceDate).toLocaleDateString()}</p>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Total:</span>
                                <p className="font-medium">{formatCurrency(item.totalAmount)}</p>
                              </div>
                              {item.insuranceCoverage && (
                                <div>
                                  <span className="text-muted-foreground">Insurance:</span>
                                  <p className="font-medium">{formatCurrency(item.insuranceCoverage)}</p>
                                </div>
                              )}
                              <div>
                                <span className="text-muted-foreground">Patient Due:</span>
                                <p className="font-medium">{formatCurrency(item.patientResponsibility || 0)}</p>
                              </div>
                            </div>

                            {item.notes && (
                              <div className="mt-3 p-2 bg-gray-50 border border-gray-200 rounded-md">
                                <p className="text-sm text-gray-700">{item.notes}</p>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      ))
                    ) : (
                      <div className="text-center py-8">
                        <Receipt className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                        <p className="text-gray-600 mb-4">No billing items for this patient</p>
                        <Button onClick={() => setIsCreateDialogOpen(true)}>
                          <Plus className="h-4 w-4 mr-2" />
                          Add Billing Item
                        </Button>
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="payments" className="space-y-4">
                    {patientBilling?.data?.payments?.length ? (
                      patientBilling.data.payments.map((payment: Payment) => (
                        <Card key={payment.id}>
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex items-center gap-3">
                                <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
                                  <CreditCard className="h-4 w-4 text-white" />
                                </div>
                                <div>
                                  <h4 className="font-semibold">Payment Received</h4>
                                  <p className="text-sm text-muted-foreground">
                                    {payment.paymentMethod && payment.paymentMethod.replace('_', ' ')}
                                  </p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="font-semibold text-green-600">{formatCurrency(payment.amount)}</p>
                                <p className="text-xs text-muted-foreground">
                                  {new Date(payment.paymentDate).toLocaleDateString()}
                                </p>
                              </div>
                            </div>

                            {payment.transactionId && (
                              <div className="text-xs text-muted-foreground mb-2">
                                Transaction ID: {payment.transactionId}
                              </div>
                            )}

                            {payment.notes && (
                              <div className="p-2 bg-gray-50 border border-gray-200 rounded-md">
                                <p className="text-sm text-gray-700">{payment.notes}</p>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      ))
                    ) : (
                      <div className="text-center py-8">
                        <CreditCard className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                        <p className="text-gray-600 mb-4">No payments recorded for this patient</p>
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </div>
            )
          ) : (
            <div className="text-center py-8">
              <Users className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p className="text-gray-600 mb-4">Select a patient to view billing information</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
