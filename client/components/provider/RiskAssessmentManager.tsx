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
  Edit,
  Trash2,
  AlertTriangle,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Minus,
  Activity,
  Users,
  Calendar,
  FileText,
  Target
} from 'lucide-react';
import { RiskAssessment, RiskFactor, Patient } from '@shared/api';

interface RiskAssessmentManagerProps {
  className?: string;
}

export function RiskAssessmentManager({ className }: RiskAssessmentManagerProps) {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [formData, setFormData] = useState({
    patientId: '',
    assessmentType: 'pre_treatment' as 'pre_treatment' | 'during_cycle' | 'post_cycle',
    overallRisk: 'low' as 'low' | 'medium' | 'high',
    riskFactors: [
      {
        category: 'medical' as 'medical' | 'lifestyle' | 'genetic' | 'environmental',
        factor: '',
        severity: 'low' as 'low' | 'medium' | 'high',
        description: '',
        recommendations: [''],
      },
    ],
    recommendations: '',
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

  // Fetch risk assessments
  const { data: riskAssessmentsData, isLoading: assessmentsLoading } = useQuery({
    queryKey: ['risk-assessments', selectedPatient?.id],
    queryFn: async () => {
      if (!selectedPatient) return null;

      const response = await fetch(`/api/risk-assessments/patient/${selectedPatient.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error('Failed to fetch risk assessments');
      return response.json();
    },
    enabled: !!token && !!selectedPatient,
  });

  // Create risk assessment mutation
  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const response = await fetch('/api/risk-assessments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) throw new Error('Failed to create risk assessment');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['risk-assessments'] });
      setIsCreateDialogOpen(false);
      resetForm();
      toast({
        title: 'Success',
        description: 'Risk assessment created successfully',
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
      assessmentType: 'pre_treatment',
      overallRisk: 'low',
      riskFactors: [
        {
          category: 'medical',
          factor: '',
          severity: 'low',
          description: '',
          recommendations: [''],
        },
      ],
      recommendations: '',
      notes: '',
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(formData);
  };

  const addRiskFactor = () => {
    setFormData({
      ...formData,
      riskFactors: [
        ...formData.riskFactors,
        {
          category: 'medical',
          factor: '',
          severity: 'low',
          description: '',
          recommendations: [''],
        },
      ],
    });
  };

  const updateRiskFactor = (index: number, field: string, value: any) => {
    const newRiskFactors = [...formData.riskFactors];
    newRiskFactors[index] = { ...newRiskFactors[index], [field]: value };
    setFormData({ ...formData, riskFactors: newRiskFactors });
  };

  const addRecommendation = (riskFactorIndex: number) => {
    const newRiskFactors = [...formData.riskFactors];
    newRiskFactors[riskFactorIndex].recommendations = [
      ...newRiskFactors[riskFactorIndex].recommendations,
      '',
    ];
    setFormData({ ...formData, riskFactors: newRiskFactors });
  };

  const updateRecommendation = (riskFactorIndex: number, recIndex: number, value: string) => {
    const newRiskFactors = [...formData.riskFactors];
    newRiskFactors[riskFactorIndex].recommendations[recIndex] = value;
    setFormData({ ...formData, riskFactors: newRiskFactors });
  };

  const removeRecommendation = (riskFactorIndex: number, recIndex: number) => {
    const newRiskFactors = [...formData.riskFactors];
    newRiskFactors[riskFactorIndex].recommendations = newRiskFactors[riskFactorIndex].recommendations.filter(
      (_, i) => i !== recIndex
    );
    setFormData({ ...formData, riskFactors: newRiskFactors });
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'low': return 'bg-green-100 text-green-800 border-green-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'high': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getRiskIcon = (risk: string) => {
    switch (risk) {
      case 'low': return <CheckCircle className="h-4 w-4" />;
      case 'medium': return <AlertCircle className="h-4 w-4" />;
      case 'high': return <AlertTriangle className="h-4 w-4" />;
      default: return <Minus className="h-4 w-4" />;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'medical': return 'bg-blue-100 text-blue-800';
      case 'lifestyle': return 'bg-purple-100 text-purple-800';
      case 'genetic': return 'bg-pink-100 text-pink-800';
      case 'environmental': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (patientsLoading) {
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
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center">
              <Activity className="h-4 w-4 text-white" />
            </div>
            <div>
              <CardTitle>Risk Assessment</CardTitle>
              <p className="text-sm text-muted-foreground">Evaluate patient risks for IVF treatment</p>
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
                  New Assessment
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create Risk Assessment</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-6">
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
                      <Label htmlFor="assessmentType">Assessment Type</Label>
                      <Select
                        value={formData.assessmentType}
                        onValueChange={(value: 'pre_treatment' | 'during_cycle' | 'post_cycle') =>
                          setFormData({ ...formData, assessmentType: value })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pre_treatment">Pre-Treatment</SelectItem>
                          <SelectItem value="during_cycle">During Cycle</SelectItem>
                          <SelectItem value="post_cycle">Post-Cycle</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="overallRisk">Overall Risk Level</Label>
                    <Select
                      value={formData.overallRisk}
                      onValueChange={(value: 'low' | 'medium' | 'high') =>
                        setFormData({ ...formData, overallRisk: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low Risk</SelectItem>
                        <SelectItem value="medium">Medium Risk</SelectItem>
                        <SelectItem value="high">High Risk</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Risk Factors */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <Label>Risk Factors</Label>
                      <Button type="button" variant="outline" size="sm" onClick={addRiskFactor}>
                        <Plus className="h-4 w-4 mr-1" />
                        Add Risk Factor
                      </Button>
                    </div>
                    <div className="space-y-4">
                      {formData.riskFactors.map((riskFactor, index) => (
                        <Card key={index} className="p-4">
                          <div className="grid grid-cols-2 gap-4 mb-3">
                            <div>
                              <Label>Category</Label>
                              <Select
                                value={riskFactor.category}
                                onValueChange={(value: 'medical' | 'lifestyle' | 'genetic' | 'environmental') =>
                                  updateRiskFactor(index, 'category', value)
                                }
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="medical">Medical</SelectItem>
                                  <SelectItem value="lifestyle">Lifestyle</SelectItem>
                                  <SelectItem value="genetic">Genetic</SelectItem>
                                  <SelectItem value="environmental">Environmental</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div>
                              <Label>Risk Factor</Label>
                              <Input
                                value={riskFactor.factor}
                                onChange={(e) => updateRiskFactor(index, 'factor', e.target.value)}
                                placeholder="e.g., Diabetes, Smoking, Family History"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-4 mb-3">
                            <div>
                              <Label>Severity</Label>
                              <Select
                                value={riskFactor.severity}
                                onValueChange={(value: 'low' | 'medium' | 'high') =>
                                  updateRiskFactor(index, 'severity', value)
                                }
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="low">Low</SelectItem>
                                  <SelectItem value="medium">Medium</SelectItem>
                                  <SelectItem value="high">High</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div>
                              <Label>Description</Label>
                              <Input
                                value={riskFactor.description}
                                onChange={(e) => updateRiskFactor(index, 'description', e.target.value)}
                                placeholder="Brief description"
                              />
                            </div>
                          </div>

                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <Label>Recommendations</Label>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => addRecommendation(index)}
                              >
                                <Plus className="h-4 w-4 mr-1" />
                                Add Recommendation
                              </Button>
                            </div>
                            <div className="space-y-2">
                              {riskFactor.recommendations.map((rec, recIndex) => (
                                <div key={recIndex} className="flex gap-2">
                                  <Input
                                    value={rec}
                                    onChange={(e) => updateRecommendation(index, recIndex, e.target.value)}
                                    placeholder="Recommendation..."
                                  />
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => removeRecommendation(index, recIndex)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              ))}
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="recommendations">Overall Recommendations</Label>
                    <Textarea
                      id="recommendations"
                      value={formData.recommendations}
                      onChange={(e) => setFormData({ ...formData, recommendations: e.target.value })}
                      placeholder="Overall treatment recommendations..."
                      rows={3}
                    />
                  </div>

                  <div>
                    <Label htmlFor="notes">Additional Notes</Label>
                    <Textarea
                      id="notes"
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      placeholder="Additional notes or observations..."
                      rows={3}
                    />
                  </div>

                  <div className="flex gap-2 pt-4">
                    <Button type="submit" disabled={createMutation.isPending}>
                      Create Risk Assessment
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
            assessmentsLoading ? (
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
                    <p className="text-sm text-muted-foreground">Risk Assessment History</p>
                  </div>
                </div>

                {riskAssessmentsData?.data?.length ? (
                  <div className="space-y-4">
                    {riskAssessmentsData.data.map((assessment: RiskAssessment) => (
                      <Card key={assessment.id}>
                        <CardHeader>
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-3">
                              <Badge className={getRiskColor(assessment.overallRisk)}>
                                {getRiskIcon(assessment.overallRisk)}
                                <span className="ml-1 capitalize">{assessment.overallRisk} Risk</span>
                              </Badge>
                              <Badge variant="outline">
                                {assessment.assessmentType.replace('_', ' ').toUpperCase()}
                              </Badge>
                            </div>
                            <div className="flex gap-2">
                              <Button variant="outline" size="sm">
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button variant="outline" size="sm">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            <div>
                              <h4 className="font-semibold mb-2">Risk Factors</h4>
                              <div className="space-y-2">
                                {assessment.riskFactors.map((factor: RiskFactor, index: number) => (
                                  <div key={index} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                                    <Badge className={getCategoryColor(factor.category)}>
                                      {factor.category}
                                    </Badge>
                                    <div className="flex-1">
                                      <div className="flex items-center gap-2 mb-1">
                                        <span className="font-medium">{factor.factor}</span>
                                        <Badge variant="outline" className="text-xs">
                                          {factor.severity} severity
                                        </Badge>
                                      </div>
                                      <p className="text-sm text-muted-foreground mb-2">{factor.description}</p>
                                      {factor.recommendations && factor.recommendations.length > 0 && (
                                        <div>
                                          <p className="text-xs font-medium text-gray-700 mb-1">Recommendations:</p>
                                          <ul className="text-xs text-gray-600 list-disc list-inside">
                                            {factor.recommendations.map((rec, recIndex) => (
                                              <li key={recIndex}>{rec}</li>
                                            ))}
                                          </ul>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {assessment.recommendations && (
                              <div>
                                <h4 className="font-semibold mb-2">Overall Recommendations</h4>
                                <p className="text-sm text-muted-foreground">{assessment.recommendations}</p>
                              </div>
                            )}

                            {assessment.notes && (
                              <div>
                                <h4 className="font-semibold mb-2">Notes</h4>
                                <p className="text-sm text-muted-foreground">{assessment.notes}</p>
                              </div>
                            )}

                            <div className="text-xs text-muted-foreground">
                              Completed on {new Date(assessment.completedAt).toLocaleDateString()}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Activity className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                    <p className="text-gray-600 mb-4">No risk assessments for this patient</p>
                    <Button onClick={() => setIsCreateDialogOpen(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Create First Assessment
                    </Button>
                  </div>
                )}
              </div>
            )
          ) : (
            <div className="text-center py-8">
              <Users className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p className="text-gray-600 mb-4">Select a patient to view risk assessments</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
