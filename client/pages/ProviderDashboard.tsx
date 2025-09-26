import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { PatientList } from '@/components/provider/PatientList';
import { MessageList } from '@/components/messaging/MessageList';
import { ConversationList } from '@/components/messaging/ConversationList';
import { ProtocolManager } from '@/components/provider/ProtocolManager';
import { RiskAssessmentManager } from '@/components/provider/RiskAssessmentManager';
import { BillingManager } from '@/components/provider/BillingManager';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar as CalendarIcon, MessageCircle, Users, Clock, AlertCircle, FileText, Activity, Receipt } from 'lucide-react';
import { ProviderDashboardData, Patient, Appointment } from '@shared/api';

export default function ProviderDashboard() {
  const { user, token } = useAuth();
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [selectedConversation, setSelectedConversation] = useState<string | undefined>();

  // Fetch dashboard data
  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ['provider-dashboard'],
    queryFn: async () => {
      const response = await fetch('/api/dashboard/provider', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (!response.ok) throw new Error('Failed to fetch dashboard data');
      return response.json();
    },
    enabled: !!token,
  });

  if (isLoading) {
    return (
      <section className="container py-10">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </section>
    );
  }

  return (
    <section className="container py-8">
      <div className="mb-8 space-y-3">
        <div className="flex items-center gap-3 mb-2">
          <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
            <span className="text-white font-semibold text-sm">
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </span>
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Welcome back, Dr. {user?.lastName}!
            </h1>
            <p className="text-muted-foreground text-base">
              Manage your patients and clinic workflow
            </p>
          </div>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="patients">Patients</TabsTrigger>
          <TabsTrigger value="schedule">Schedule</TabsTrigger>
          <TabsTrigger value="protocols">Protocols</TabsTrigger>
          <TabsTrigger value="risk-assessments">Risk Assessment</TabsTrigger>
          <TabsTrigger value="billing">Billing</TabsTrigger>
          <TabsTrigger value="messages">Messages</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-8">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <Card className="bg-gradient-to-br from-blue-50 to-blue-100/50 border-blue-200 hover:shadow-lg transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="text-sm font-semibold text-blue-900">Today's Appointments</CardTitle>
                <div className="h-8 w-8 rounded-full bg-blue-500 flex items-center justify-center">
                  <CalendarIcon className="h-4 w-4 text-white" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-blue-900">
                  {dashboardData?.data?.todayAppointments?.length || 0}
                </div>
                <p className="text-sm text-blue-700 mt-1">
                  Scheduled today
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100/50 border-emerald-200 hover:shadow-lg transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="text-sm font-semibold text-emerald-900">Active Patients</CardTitle>
                <div className="h-8 w-8 rounded-full bg-emerald-500 flex items-center justify-center">
                  <Users className="h-4 w-4 text-white" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-emerald-900">
                  {dashboardData?.data?.activePatients?.length || 0}
                </div>
                <p className="text-sm text-emerald-700 mt-1">
                  Under your care
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-purple-50 to-purple-100/50 border-purple-200 hover:shadow-lg transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="text-sm font-semibold text-purple-900">Unread Messages</CardTitle>
                <div className="h-8 w-8 rounded-full bg-purple-500 flex items-center justify-center">
                  <MessageCircle className="h-4 w-4 text-white" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-purple-900">
                  {dashboardData?.data?.unreadMessages?.length || 0}
                </div>
                <p className="text-sm text-purple-700 mt-1">
                  From patients
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-amber-50 to-amber-100/50 border-amber-200 hover:shadow-lg transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="text-sm font-semibold text-amber-900">Recent Activity</CardTitle>
                <div className="h-8 w-8 rounded-full bg-amber-500 flex items-center justify-center">
                  <Clock className="h-4 w-4 text-white" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-amber-900">
                  {dashboardData?.data?.recentActivity?.length || 0}
                </div>
                <p className="text-sm text-amber-700 mt-1">
                  Last 24 hours
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card className="bg-gradient-to-br from-blue-50 to-blue-100/50 border-blue-200">
              <CardHeader className="pb-4">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-full bg-blue-500 flex items-center justify-center">
                    <CalendarIcon className="h-4 w-4 text-white" />
                  </div>
                  <CardTitle className="text-lg">Today's Schedule</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {dashboardData?.data?.todayAppointments?.slice(0, 5).map((appointment: Appointment) => (
                    <div key={appointment.id} className="flex items-center justify-between p-4 bg-white/50 rounded-lg hover:bg-white/80 transition-colors border border-blue-100">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 rounded-full bg-blue-100 text-blue-800 grid place-items-center font-semibold text-sm flex-shrink-0">
                          {appointment.appointmentTime}
                        </div>
                        <div>
                          <div className="font-semibold text-sm text-blue-900">
                            {appointment.title}
                          </div>
                          <div className="text-sm text-blue-700">
                            {appointment.patient?.user?.firstName} {appointment.patient?.user?.lastName}
                          </div>
                          <div className="text-xs text-blue-600">
                            {appointment.type} • {appointment.duration} minutes
                          </div>
                        </div>
                      </div>
                      <Badge variant="outline" className="border-blue-300 text-blue-700">
                        {appointment.status}
                      </Badge>
                    </div>
                  ))}
                  {!dashboardData?.data?.todayAppointments?.length && (
                    <div className="text-center py-8 text-blue-500">
                      <CalendarIcon className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p>No appointments scheduled for today</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-purple-50 to-purple-100/50 border-purple-200">
              <CardHeader className="pb-4">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-full bg-purple-500 flex items-center justify-center">
                    <MessageCircle className="h-4 w-4 text-white" />
                  </div>
                  <CardTitle className="text-lg">Recent Messages</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {dashboardData?.data?.unreadMessages?.slice(0, 3).map((message: any) => (
                    <div key={message.id} className="flex items-start gap-3 p-3 rounded-lg bg-white/50 hover:bg-white/80 transition-colors">
                      <div className="h-10 w-10 rounded-full bg-gradient-to-br from-purple-400 to-purple-600 text-white grid place-items-center font-semibold text-sm flex-shrink-0">
                        {message.sender?.firstName?.[0]}{message.sender?.lastName?.[0]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-sm text-purple-900">
                          {message.sender?.firstName} {message.sender?.lastName}
                        </div>
                        <p className="text-sm text-purple-600 truncate mt-1">
                          {message.content}
                        </p>
                        <div className="text-xs text-purple-500 mt-1">
                          {new Date(message.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="h-2 w-2 bg-blue-500 rounded-full flex-shrink-0 mt-2" />
                    </div>
                  ))}
                  {!dashboardData?.data?.unreadMessages?.length && (
                    <div className="text-center py-8 text-purple-500">
                      <MessageCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p>No unread messages</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="patients">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="md:col-span-1">
              <PatientList
                onSelectPatient={setSelectedPatient}
                selectedPatientId={selectedPatient?.id}
              />
            </div>
            <div className="md:col-span-2">
              {selectedPatient ? (
                <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100/50 border-emerald-200">
                  <CardHeader className="pb-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-emerald-100 text-emerald-800 grid place-items-center font-semibold flex-shrink-0">
                        {selectedPatient.user?.firstName?.[0]}{selectedPatient.user?.lastName?.[0]}
                      </div>
                      <div>
                        <CardTitle className="text-xl">
                          {selectedPatient.user?.firstName} {selectedPatient.user?.lastName}
                        </CardTitle>
                        <p className="text-emerald-600 text-sm">Patient Details</p>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-6">
                      <div className="bg-white/50 rounded-lg p-4 border border-emerald-100">
                        <h3 className="font-semibold text-emerald-900 mb-3 flex items-center gap-2">
                          <div className="h-5 w-5 rounded-full bg-emerald-500 flex items-center justify-center">
                            <span className="text-white text-xs">ℹ</span>
                          </div>
                          Patient Information
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                          <div className="space-y-2">
                            <div className="flex justify-between">
                              <span className="text-emerald-700 font-medium">Email:</span>
                              <span className="text-emerald-900">{selectedPatient.user?.email}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-emerald-700 font-medium">Phone:</span>
                              <span className="text-emerald-900">{selectedPatient.user?.phone || 'Not provided'}</span>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <div className="flex justify-between">
                              <span className="text-emerald-700 font-medium">Cycle Status:</span>
                              <span className="text-emerald-900">{selectedPatient.currentCycleStatus || 'No active cycle'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-emerald-700 font-medium">Last Menstrual Period:</span>
                              <span className="text-emerald-900">
                                {selectedPatient.lastMenstrualPeriod ? new Date(selectedPatient.lastMenstrualPeriod).toLocaleDateString() : 'Not provided'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                      {selectedPatient.initialDiagnosis && (
                        <div className="bg-white/50 rounded-lg p-4 border border-emerald-100">
                          <h3 className="font-semibold text-emerald-900 mb-3 flex items-center gap-2">
                            <div className="h-5 w-5 rounded-full bg-emerald-500 flex items-center justify-center">
                              <span className="text-white text-xs">📋</span>
                            </div>
                            Initial Diagnosis
                          </h3>
                          <p className="text-emerald-700 bg-emerald-50 p-3 rounded border-l-4 border-emerald-300">
                            {selectedPatient.initialDiagnosis}
                          </p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card className="bg-gradient-to-br from-slate-50 to-slate-100/50 border-slate-200">
                  <CardContent className="p-8">
                    <div className="text-center text-slate-500">
                      <div className="h-16 w-16 rounded-full bg-slate-100 mx-auto mb-4 flex items-center justify-center">
                        <Users className="h-8 w-8 text-slate-400" />
                      </div>
                      <p className="font-medium text-slate-600">Select a patient to view details</p>
                      <p className="text-sm text-slate-400 mt-1">Choose a patient from the list to see their information</p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="schedule">
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100/50 border-blue-200">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-blue-500 flex items-center justify-center">
                  <CalendarIcon className="h-4 w-4 text-white" />
                </div>
                <CardTitle className="text-lg">Today's Schedule</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {dashboardData?.data?.todayAppointments?.map((appointment: Appointment) => (
                  <div key={appointment.id} className="flex items-center justify-between p-4 bg-white/50 rounded-lg hover:bg-white/80 transition-colors border border-blue-100">
                    <div className="flex items-center gap-4">
                      <div className="h-14 w-14 rounded-full bg-blue-100 text-blue-800 grid place-items-center font-bold text-lg flex-shrink-0">
                        {appointment.appointmentTime}
                      </div>
                      <div>
                        <div className="font-bold text-blue-900">
                          {appointment.title}
                        </div>
                        <div className="text-sm text-blue-700">
                          {appointment.patient?.user?.firstName} {appointment.patient?.user?.lastName}
                        </div>
                        <div className="text-sm text-blue-600">
                          {appointment.type} • {appointment.duration} minutes
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="border-blue-300 text-blue-700">
                        {appointment.status}
                      </Badge>
                      <Button size="sm" variant="outline" className="border-blue-300 text-blue-700 hover:bg-blue-50">
                        View Details
                      </Button>
                    </div>
                  </div>
                ))}
                {!dashboardData?.data?.todayAppointments?.length && (
                  <div className="text-center py-12 text-blue-500">
                    <CalendarIcon className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p className="font-medium">No appointments scheduled</p>
                    <p className="text-sm text-blue-400">Your schedule is clear for today</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="risk-assessments">
          <RiskAssessmentManager />
        </TabsContent>

        <TabsContent value="billing">
          <BillingManager />
        </TabsContent>

        <TabsContent value="messages">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="md:col-span-1">
              <ConversationList
                onSelectConversation={setSelectedConversation}
                selectedUserId={selectedConversation}
              />
            </div>
            <div className="md:col-span-2">
              <MessageList conversationWith={selectedConversation} />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="protocols">
          <ProtocolManager />
        </TabsContent>
      </Tabs>
    </section>
  );
}
