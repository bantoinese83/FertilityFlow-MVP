import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Shield, Plus, Edit, Trash2, Calendar, DollarSign, FileText, AlertCircle } from 'lucide-react';
import { Insurance } from '@shared/api';

interface InsuranceManagerProps {
  className?: string;
}

export function InsuranceManager({ className }: InsuranceManagerProps) {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingInsurance, setEditingInsurance] = useState<Insurance | null>(null);
  const [formData, setFormData] = useState({
    providerName: '',
    policyNumber: '',
    groupNumber: '',
    memberId: '',
    coverageType: '',
    deductible: '',
    coinsurance: '',
    copay: '',
    outOfPocketMax: '',
    effectiveDate: '',
    expirationDate: '',
    authorizationRequired: false,
    preAuthNumber: '',
    notes: '',
  });

  const { token } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch insurance data
  const { data: insuranceData, isLoading } = useQuery({
    queryKey: ['patient-insurance'],
    queryFn: async () => {
      const response = await fetch('/api/insurance', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error('Failed to fetch insurance');
      return response.json();
    },
    enabled: !!token,
  });

  // Create insurance mutation
  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const response = await fetch('/api/insurance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...data,
          deductible: data.deductible ? parseInt(data.deductible) : undefined,
          coinsurance: data.coinsurance ? parseInt(data.coinsurance) : undefined,
          copay: data.copay ? parseInt(data.copay) : undefined,
          outOfPocketMax: data.outOfPocketMax ? parseInt(data.outOfPocketMax) : undefined,
        }),
      });

      if (!response.ok) throw new Error('Failed to create insurance');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patient-insurance'] });
      setIsCreateDialogOpen(false);
      resetForm();
      toast({
        title: 'Success',
        description: 'Insurance information added successfully',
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

  // Update insurance mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: typeof formData }) => {
      const response = await fetch(`/api/insurance/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...data,
          deductible: data.deductible ? parseInt(data.deductible) : undefined,
          coinsurance: data.coinsurance ? parseInt(data.coinsurance) : undefined,
          copay: data.copay ? parseInt(data.copay) : undefined,
          outOfPocketMax: data.outOfPocketMax ? parseInt(data.outOfPocketMax) : undefined,
        }),
      });

      if (!response.ok) throw new Error('Failed to update insurance');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patient-insurance'] });
      setEditingInsurance(null);
      resetForm();
      toast({
        title: 'Success',
        description: 'Insurance information updated successfully',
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

  // Delete insurance mutation
  const deleteMutation = useMutation({
    mutationFn: async (insuranceId: string) => {
      const response = await fetch(`/api/insurance/${insuranceId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error('Failed to delete insurance');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patient-insurance'] });
      toast({
        title: 'Success',
        description: 'Insurance information deleted successfully',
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
      providerName: '',
      policyNumber: '',
      groupNumber: '',
      memberId: '',
      coverageType: '',
      deductible: '',
      coinsurance: '',
      copay: '',
      outOfPocketMax: '',
      effectiveDate: '',
      expirationDate: '',
      authorizationRequired: false,
      preAuthNumber: '',
      notes: '',
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (editingInsurance) {
      updateMutation.mutate({ id: editingInsurance.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleEdit = (insurance: Insurance) => {
    setEditingInsurance(insurance);
    setFormData({
      providerName: insurance.providerName,
      policyNumber: insurance.policyNumber,
      groupNumber: insurance.groupNumber || '',
      memberId: insurance.memberId || '',
      coverageType: insurance.coverageType || '',
      deductible: insurance.deductible?.toString() || '',
      coinsurance: insurance.coinsurance?.toString() || '',
      copay: insurance.copay?.toString() || '',
      outOfPocketMax: insurance.outOfPocketMax?.toString() || '',
      effectiveDate: insurance.effectiveDate || '',
      expirationDate: insurance.expirationDate || '',
      authorizationRequired: insurance.authorizationRequired,
      preAuthNumber: insurance.preAuthNumber || '',
      notes: insurance.notes || '',
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getCoverageTypeColor = (type: string) => {
    switch (type) {
      case 'primary': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'secondary': return 'bg-green-100 text-green-800 border-green-200';
      case 'supplemental': return 'bg-purple-100 text-purple-800 border-purple-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  if (isLoading) {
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
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
              <Shield className="h-4 w-4 text-white" />
            </div>
            <div>
              <CardTitle>Insurance Information</CardTitle>
              <p className="text-sm text-muted-foreground">Manage your insurance coverage</p>
            </div>
          </div>
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Insurance
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Add Insurance Information</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="providerName">Insurance Provider</Label>
                    <Input
                      id="providerName"
                      value={formData.providerName}
                      onChange={(e) => setFormData({ ...formData, providerName: e.target.value })}
                      placeholder="Blue Cross Blue Shield"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="policyNumber">Policy Number</Label>
                    <Input
                      id="policyNumber"
                      value={formData.policyNumber}
                      onChange={(e) => setFormData({ ...formData, policyNumber: e.target.value })}
                      placeholder="123456789"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="groupNumber">Group Number</Label>
                    <Input
                      id="groupNumber"
                      value={formData.groupNumber}
                      onChange={(e) => setFormData({ ...formData, groupNumber: e.target.value })}
                      placeholder="GRP12345"
                    />
                  </div>
                  <div>
                    <Label htmlFor="memberId">Member ID</Label>
                    <Input
                      id="memberId"
                      value={formData.memberId}
                      onChange={(e) => setFormData({ ...formData, memberId: e.target.value })}
                      placeholder="MEM12345"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="coverageType">Coverage Type</Label>
                  <Select
                    value={formData.coverageType}
                    onValueChange={(value) => setFormData({ ...formData, coverageType: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select coverage type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="primary">Primary</SelectItem>
                      <SelectItem value="secondary">Secondary</SelectItem>
                      <SelectItem value="supplemental">Supplemental</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="deductible">Deductible ($)</Label>
                    <Input
                      id="deductible"
                      type="number"
                      value={formData.deductible}
                      onChange={(e) => setFormData({ ...formData, deductible: e.target.value })}
                      placeholder="2000"
                    />
                  </div>
                  <div>
                    <Label htmlFor="coinsurance">Coinsurance (%)</Label>
                    <Input
                      id="coinsurance"
                      type="number"
                      value={formData.coinsurance}
                      onChange={(e) => setFormData({ ...formData, coinsurance: e.target.value })}
                      placeholder="20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="copay">Copay ($)</Label>
                    <Input
                      id="copay"
                      type="number"
                      value={formData.copay}
                      onChange={(e) => setFormData({ ...formData, copay: e.target.value })}
                      placeholder="25"
                    />
                  </div>
                  <div>
                    <Label htmlFor="outOfPocketMax">Out-of-Pocket Max ($)</Label>
                    <Input
                      id="outOfPocketMax"
                      type="number"
                      value={formData.outOfPocketMax}
                      onChange={(e) => setFormData({ ...formData, outOfPocketMax: e.target.value })}
                      placeholder="5000"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="effectiveDate">Effective Date</Label>
                    <Input
                      id="effectiveDate"
                      type="date"
                      value={formData.effectiveDate}
                      onChange={(e) => setFormData({ ...formData, effectiveDate: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="expirationDate">Expiration Date</Label>
                    <Input
                      id="expirationDate"
                      type="date"
                      value={formData.expirationDate}
                      onChange={(e) => setFormData({ ...formData, expirationDate: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Additional notes about coverage..."
                    rows={3}
                  />
                </div>

                <div className="flex gap-2 pt-4">
                  <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                    {editingInsurance ? 'Update' : 'Add'} Insurance
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsCreateDialogOpen(false);
                      setEditingInsurance(null);
                      resetForm();
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </CardHeader>

        <CardContent>
          {insuranceData?.data?.length ? (
            <div className="space-y-4">
              {insuranceData.data.map((insurance: Insurance) => (
                <div key={insurance.id} className="border rounded-lg p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
                        <Shield className="h-4 w-4 text-white" />
                      </div>
                      <div>
                        <h4 className="font-semibold">{insurance.providerName}</h4>
                        <p className="text-sm text-muted-foreground">Policy: {insurance.policyNumber}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => handleEdit(insurance)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => deleteMutation.mutate(insurance.id)}
                        disabled={deleteMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Coverage Type:</span>
                      <Badge className={`ml-2 ${getCoverageTypeColor(insurance.coverageType || '')}`}>
                        {insurance.coverageType || 'Not specified'}
                      </Badge>
                    </div>
                    {insurance.deductible && (
                      <div>
                        <span className="text-muted-foreground">Deductible:</span>
                        <p className="font-medium">{formatCurrency(insurance.deductible)}</p>
                      </div>
                    )}
                    {insurance.coinsurance && (
                      <div>
                        <span className="text-muted-foreground">Coinsurance:</span>
                        <p className="font-medium">{insurance.coinsurance}%</p>
                      </div>
                    )}
                    {insurance.copay && (
                      <div>
                        <span className="text-muted-foreground">Copay:</span>
                        <p className="font-medium">{formatCurrency(insurance.copay)}</p>
                      </div>
                    )}
                  </div>

                  {insurance.authorizationRequired && (
                    <div className="mt-3 p-2 bg-yellow-50 border border-yellow-200 rounded-md">
                      <div className="flex items-center gap-2 text-yellow-800">
                        <AlertCircle className="h-4 w-4" />
                        <span className="text-sm font-medium">Authorization Required</span>
                        {insurance.preAuthNumber && (
                          <span className="text-sm">Pre-auth: {insurance.preAuthNumber}</span>
                        )}
                      </div>
                    </div>
                  )}

                  {insurance.notes && (
                    <div className="mt-3 p-2 bg-gray-50 border border-gray-200 rounded-md">
                      <div className="flex items-start gap-2">
                        <FileText className="h-4 w-4 text-gray-500 mt-0.5" />
                        <p className="text-sm text-gray-700">{insurance.notes}</p>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Shield className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p className="text-gray-600 mb-4">No insurance information added yet</p>
              <Button onClick={() => setIsCreateDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Insurance
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
