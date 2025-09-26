import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, Users, Calendar, MessageCircle } from 'lucide-react';
import { Patient } from '@shared/api';
import { useAuth } from '@/contexts/AuthContext';

interface PatientListProps {
  onSelectPatient?: (patient: Patient) => void;
  selectedPatientId?: string;
}

export function PatientList({ onSelectPatient, selectedPatientId }: PatientListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const { token } = useAuth();

  const { data: patients, isLoading } = useQuery({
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

  const filteredPatients = patients?.data?.activePatients?.filter((patient: Patient) =>
    patient.user?.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.user?.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.user?.email?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-[600px] flex flex-col">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          Patients
        </CardTitle>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search patients..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex-1 p-0">
        <ScrollArea className="h-full">
          <div className="space-y-1">
            {filteredPatients.map((patient: Patient) => (
              <Button
                key={patient.id}
                variant={selectedPatientId === patient.id ? 'secondary' : 'ghost'}
                className="w-full justify-start h-auto p-3"
                onClick={() => onSelectPatient?.(patient)}
              >
                <div className="flex items-center gap-3 w-full">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback>
                      {patient.user?.firstName?.[0]}{patient.user?.lastName?.[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 text-left min-w-0">
                    <div className="font-medium truncate">
                      {patient.user?.firstName} {patient.user?.lastName}
                    </div>
                    <div className="text-sm text-muted-foreground truncate">
                      {patient.user?.email}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-xs">
                        {patient.currentCycleStatus || 'No active cycle'}
                      </Badge>
                      {patient.lastMenstrualPeriod && (
                        <span className="text-xs text-muted-foreground">
                          LMP: {new Date(patient.lastMenstrualPeriod).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </Button>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
