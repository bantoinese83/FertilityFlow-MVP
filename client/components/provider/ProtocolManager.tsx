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
  Users,
  Clock,
  Pill,
  Activity,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  FileText,
  Calendar,
  Target
} from 'lucide-react';
import { Protocol, Patient } from '@shared/api';

interface ProtocolManagerProps {
  className?: string;
}

export function ProtocolManager({ className }: ProtocolManagerProps) {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingProtocol, setEditingProtocol] = useState<Protocol | null>(null);
  const [activeTab, setActiveTab] = useState('protocols');
  const [selectedPatients, setSelectedPatients] = useState<string[]>([]);
  const [selectedProtocol, setSelectedProtocol] = useState<string>('');
  const { token } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '',
    steps: [{ day: 1, instruction: '', medication: '', dosage: '' }],
    duration: '',
    medicationSchedule: [{ medication: '', dosage: '', frequency: '', timing: '' }],
    monitoringSchedule: [{ type: '', frequency: '', timing: '' }],
    successRate: '',
    contraindications: [''],
    sideEffects: [''],
  });

  // Fetch protocols
  const { data: protocolsData, isLoading: protocolsLoading } = useQuery({
    queryKey: ['protocols'],
    queryFn: async () => {
      const response = await fetch('/api/protocols', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error('Failed to fetch protocols');
      return response.json();
    },
    enabled: !!token,
  });

  // Fetch patients for assignment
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

  // Create protocol mutation
  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const response = await fetch('/api/protocols', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) throw new Error('Failed to create protocol');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['protocols'] });
      setIsCreateDialogOpen(false);
      resetForm();
      toast({
        title: 'Success',
        description: 'Protocol created successfully',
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

  // Group protocol assignment mutation
  const assignProtocolMutation = useMutation({
    mutationFn: async ({ protocolId, patientIds }: { protocolId: string; patientIds: string[] }) => {
      const response = await fetch('/api/protocols/assign', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ protocolId, patientIds }),
      });

      if (!response.ok) throw new Error('Failed to assign protocol');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['protocols'] });
      queryClient.invalidateQueries({ queryKey: ['provider-patients'] });
      setSelectedPatients([]);
      setSelectedProtocol('');
      toast({
        title: 'Success',
        description: 'Protocol assigned to selected patients successfully',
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
      name: '',
      description: '',
      category: '',
      steps: [{ day: 1, instruction: '', medication: '', dosage: '' }],
      duration: '',
      medicationSchedule: [{ medication: '', dosage: '', frequency: '', timing: '' }],
      monitoringSchedule: [{ type: '', frequency: '', timing: '' }],
      successRate: '',
      contraindications: [''],
      sideEffects: [''],
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(formData);
  };

  const addStep = () => {
    setFormData({
      ...formData,
      steps: [...formData.steps, { day: formData.steps.length + 1, instruction: '', medication: '', dosage: '' }],
    });
  };

  const updateStep = (index: number, field: string, value: string) => {
    const newSteps = [...formData.steps];
    newSteps[index] = { ...newSteps[index], [field]: value };
    setFormData({ ...formData, steps: newSteps });
  };

  const addContraindication = () => {
    setFormData({
      ...formData,
      contraindications: [...formData.contraindications, ''],
    });
  };

  const updateContraindication = (index: number, value: string) => {
    const newContraindications = [...formData.contraindications];
    newContraindications[index] = value;
    setFormData({ ...formData, contraindications: newContraindications });
  };

  const addSideEffect = () => {
    setFormData({
      ...formData,
      sideEffects: [...formData.sideEffects, ''],
    });
  };

  const updateSideEffect = (index: number, value: string) => {
    const newSideEffects = [...formData.sideEffects];
    newSideEffects[index] = value;
    setFormData({ ...formData, sideEffects: newSideEffects });
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'stimulation': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'retrieval': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'transfer': return 'bg-green-100 text-green-800 border-green-200';
      case 'monitoring': return 'bg-orange-100 text-orange-800 border-orange-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  if (protocolsLoading || patientsLoading) {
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
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center">
              <FileText className="h-4 w-4 text-white" />
            </div>
            <div>
              <CardTitle>Protocol Management</CardTitle>
              <p className="text-sm text-muted-foreground">Create and manage IVF treatment protocols</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList>
                <TabsTrigger value="protocols">Protocols</TabsTrigger>
                <TabsTrigger value="assign">Assign</TabsTrigger>
              </TabsList>
            </Tabs>
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Protocol
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create New Protocol</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="name">Protocol Name</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Short Protocol"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="category">Category</Label>
                      <Select
                        value={formData.category}
                        onValueChange={(value) => setFormData({ ...formData, category: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="stimulation">Stimulation</SelectItem>
                          <SelectItem value="retrieval">Retrieval</SelectItem>
                          <SelectItem value="transfer">Transfer</SelectItem>
                          <SelectItem value="monitoring">Monitoring</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Detailed description of the protocol..."
                      rows={3}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="duration">Duration (days)</Label>
                      <Input
                        id="duration"
                        type="number"
                        value={formData.duration}
                        onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                        placeholder="14"
                      />
                    </div>
                    <div>
                      <Label htmlFor="successRate">Success Rate (%)</Label>
                      <Input
                        id="successRate"
                        type="number"
                        value={formData.successRate}
                        onChange={(e) => setFormData({ ...formData, successRate: e.target.value })}
                        placeholder="45"
                      />
                    </div>
                  </div>

                  {/* Protocol Steps */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <Label>Protocol Steps</Label>
                      <Button type="button" variant="outline" size="sm" onClick={addStep}>
                        <Plus className="h-4 w-4 mr-1" />
                        Add Step
                      </Button>
                    </div>
                    <div className="space-y-3">
                      {formData.steps.map((step, index) => (
                        <div key={index} className="grid grid-cols-4 gap-3 p-3 border rounded-lg">
                          <div>
                            <Label className="text-xs">Day {index + 1}</Label>
                            <Input
                              type="number"
                              value={step.day}
                              onChange={(e) => updateStep(index, 'day', e.target.value)}
                              placeholder="1"
                            />
                          </div>
                          <div className="col-span-2">
                            <Label className="text-xs">Instruction</Label>
                            <Input
                              value={step.instruction}
                              onChange={(e) => updateStep(index, 'instruction', e.target.value)}
                              placeholder="Start stimulation medication"
                            />
                          </div>
                          <div>
                            <Label className="text-xs">Medication</Label>
                            <Input
                              value={step.medication}
                              onChange={(e) => updateStep(index, 'medication', e.target.value)}
                              placeholder="Follistim"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-2 pt-4">
                    <Button type="submit" disabled={createMutation.isPending}>
                      Create Protocol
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
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsContent value="protocols" className="space-y-4">
              {protocolsData?.data?.length ? (
                protocolsData.data.map((protocol: Protocol) => (
                  <div key={protocol.id} className="border rounded-lg p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center">
                          <FileText className="h-4 w-4 text-white" />
                        </div>
                        <div>
                          <h4 className="font-semibold">{protocol.name}</h4>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge className={getCategoryColor(protocol.category || '')}>
                              {protocol.category || 'General'}
                            </Badge>
                            {protocol.successRate && (
                              <Badge variant="outline" className="text-emerald-600 border-emerald-200">
                                <TrendingUp className="h-3 w-3 mr-1" />
                                {protocol.successRate}%
                              </Badge>
                            )}
                          </div>
                        </div>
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

                    <p className="text-sm text-muted-foreground mb-3">{protocol.description}</p>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span>{protocol.duration || 'N/A'} days</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Activity className="h-4 w-4 text-muted-foreground" />
                        <span>{protocol.steps?.length || 0} steps</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        <span>Active patients</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Target className="h-4 w-4 text-muted-foreground" />
                        <span>Custom protocol</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                  <p className="text-gray-600 mb-4">No protocols created yet</p>
                  <Button onClick={() => setIsCreateDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Your First Protocol
                  </Button>
                </div>
              )}
            </TabsContent>

            <TabsContent value="assign" className="space-y-4">
              <div className="grid gap-6 md:grid-cols-2">
                {/* Patient Selection */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Users className="h-5 w-5" />
                      Select Patients
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-3 max-h-64 overflow-y-auto">
                      {patientsData?.data?.activePatients?.map((patient: Patient) => (
                        <div key={patient.id} className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-50">
                          <input
                            type="checkbox"
                            checked={selectedPatients.includes(patient.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedPatients([...selectedPatients, patient.id]);
                              } else {
                                setSelectedPatients(selectedPatients.filter(id => id !== patient.id));
                              }
                            }}
                            className="rounded border-gray-300"
                          />
                          <div className="flex-1">
                            <p className="font-medium">
                              {patient.user?.firstName} {patient.user?.lastName}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {patient.currentCycleStatus || 'No active cycle'}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="pt-2 border-t">
                      <p className="text-sm text-muted-foreground">
                        {selectedPatients.length} patient{selectedPatients.length !== 1 ? 's' : ''} selected
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Protocol Selection & Assignment */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="h-5 w-5" />
                      Select Protocol & Assign
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium mb-2">Select Protocol</label>
                      <Select
                        value={selectedProtocol}
                        onValueChange={setSelectedProtocol}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Choose a protocol" />
                        </SelectTrigger>
                        <SelectContent>
                          {protocolsData?.data?.map((protocol: Protocol) => (
                            <SelectItem key={protocol.id} value={protocol.id}>
                              {protocol.name} - {protocol.category}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {selectedProtocol && (
                      <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                        <h4 className="font-medium text-blue-900 mb-2">Protocol Details</h4>
                        {(() => {
                          const protocol = protocolsData?.data?.find((p: Protocol) => p.id === selectedProtocol);
                          return protocol ? (
                            <div className="text-sm space-y-1">
                              <p><strong>Duration:</strong> {protocol.duration || 'N/A'} days</p>
                              <p><strong>Steps:</strong> {protocol.steps?.length || 0}</p>
                              <p><strong>Success Rate:</strong> {protocol.successRate || 'N/A'}%</p>
                              <p className="text-blue-700">{protocol.description}</p>
                            </div>
                          ) : null;
                        })()}
                      </div>
                    )}

                    <Button
                      className="w-full"
                      onClick={() => {
                        if (selectedPatients.length > 0 && selectedProtocol) {
                          assignProtocolMutation.mutate({
                            protocolId: selectedProtocol,
                            patientIds: selectedPatients,
                          });
                        }
                      }}
                      disabled={selectedPatients.length === 0 || !selectedProtocol || assignProtocolMutation.isPending}
                    >
                      {assignProtocolMutation.isPending ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      ) : (
                        <Users className="h-4 w-4 mr-2" />
                      )}
                      Assign to {selectedPatients.length} Patient{selectedPatients.length !== 1 ? 's' : ''}
                    </Button>

                    {selectedPatients.length > 0 && (
                      <div className="text-xs text-muted-foreground">
                        <p>This will assign the selected protocol to all chosen patients.</p>
                        <p>Patients will be notified via secure message.</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Assignment History */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="h-5 w-5" />
                    Recent Assignments
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-8 text-muted-foreground">
                    <Calendar className="h-8 w-8 mx-auto mb-3 opacity-50" />
                    <p>Assignment history will be displayed here</p>
                    <p className="text-sm">Track protocol assignments and patient progress</p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
