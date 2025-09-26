import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { Calendar } from '@/components/calendar/Calendar';
import { MessageList } from '@/components/messaging/MessageList';
import { ConversationList } from '@/components/messaging/ConversationList';
import { InsuranceManager } from '@/components/patient/InsuranceManager';
import { EducationManager } from '@/components/patient/EducationManager';
import { NotificationSettings } from '@/components/patient/NotificationSettings';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar as CalendarIcon, MessageCircle, Pill, Clock, AlertCircle, Shield } from 'lucide-react';
import { PatientDashboardData, CalendarEvent } from '@shared/api';

export default function PatientDashboard() {
  const { user, token } = useAuth();
  const [selectedConversation, setSelectedConversation] = useState<string | undefined>();

  // Fetch dashboard data
  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ['patient-dashboard'],
    queryFn: async () => {
      const response = await fetch('/api/dashboard/patient', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (!response.ok) throw new Error('Failed to fetch dashboard data');
      return response.json();
    },
    enabled: !!token,
  });

  // Convert appointments and medications to calendar events
  const calendarEvents: CalendarEvent[] = [
    ...(dashboardData?.data?.upcomingAppointments || []).map(apt => ({
      id: apt.id,
      title: apt.title,
      type: 'appointment' as const,
      date: apt.appointmentDate,
      time: apt.appointmentTime,
      description: apt.description,
      status: apt.status,
      color: 'blue',
    })),
    ...(dashboardData?.data?.todayMedications || []).map(med => ({
      id: med.id,
      title: `${med.medication?.name} (${med.medication?.dosage})`,
      type: 'medication' as const,
      date: new Date().toISOString().split('T')[0],
      time: med.scheduledTime,
      description: med.medication?.instructions,
      status: med.administered ? 'completed' : 'pending',
      color: med.administered ? 'green' : 'orange',
    })),
  ];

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
              Welcome back, {user?.firstName}!
            </h1>
            <p className="text-muted-foreground text-base">
              Your IVF journey dashboard
            </p>
          </div>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="calendar">Calendar</TabsTrigger>
          <TabsTrigger value="messages">Messages</TabsTrigger>
          <TabsTrigger value="medications">Medications</TabsTrigger>
          <TabsTrigger value="insurance">Insurance</TabsTrigger>
          <TabsTrigger value="education">Education</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-8">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <Card className="bg-gradient-to-br from-blue-50 to-blue-100/50 border-blue-200 hover:shadow-lg transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="text-sm font-semibold text-blue-900">Upcoming Appointments</CardTitle>
                <div className="h-8 w-8 rounded-full bg-blue-500 flex items-center justify-center">
                  <CalendarIcon className="h-4 w-4 text-white" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-blue-900">
                  {dashboardData?.data?.upcomingAppointments?.length || 0}
                </div>
                <p className="text-sm text-blue-700 mt-1">
                  Next 7 days
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100/50 border-emerald-200 hover:shadow-lg transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="text-sm font-semibold text-emerald-900">Today's Medications</CardTitle>
                <div className="h-8 w-8 rounded-full bg-emerald-500 flex items-center justify-center">
                  <Pill className="h-4 w-4 text-white" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-emerald-900">
                  {dashboardData?.data?.todayMedications?.length || 0}
                </div>
                <p className="text-sm text-emerald-700 mt-1">
                  Scheduled today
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
                  {dashboardData?.data?.recentMessages?.filter((msg: any) => !msg.isRead).length || 0}
                </div>
                <p className="text-sm text-purple-700 mt-1">
                  From your care team
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-amber-50 to-amber-100/50 border-amber-200 hover:shadow-lg transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="text-sm font-semibold text-amber-900">Current Protocol</CardTitle>
                <div className="h-8 w-8 rounded-full bg-amber-500 flex items-center justify-center">
                  <Clock className="h-4 w-4 text-white" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-amber-900">
                  {dashboardData?.data?.currentProtocol ? 'Active' : 'None'}
                </div>
                <p className="text-sm text-amber-700 mt-1">
                  {dashboardData?.data?.currentProtocol?.protocol?.name || 'No protocol assigned'}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card className="bg-gradient-to-br from-slate-50 to-slate-100/50 border-slate-200">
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
                  {dashboardData?.data?.recentMessages?.slice(0, 3).map((message: any) => (
                    <div key={message.id} className="flex items-start gap-3 p-3 rounded-lg bg-white/50 hover:bg-white/80 transition-colors">
                      <div className="h-10 w-10 rounded-full bg-gradient-to-br from-purple-400 to-purple-600 text-white grid place-items-center font-semibold text-sm flex-shrink-0">
                        {message.sender?.firstName?.[0]}{message.sender?.lastName?.[0]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-sm text-slate-900">
                          {message.sender?.firstName} {message.sender?.lastName}
                        </div>
                        <p className="text-sm text-slate-600 truncate mt-1">
                          {message.content}
                        </p>
                        <div className="text-xs text-slate-500 mt-1">
                          {new Date(message.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      {!message.isRead && (
                        <div className="h-2 w-2 bg-blue-500 rounded-full flex-shrink-0 mt-2" />
                      )}
                    </div>
                  ))}
                  {!dashboardData?.data?.recentMessages?.length && (
                    <div className="text-center py-8 text-slate-500">
                      <MessageCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p>No messages yet</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100/50 border-emerald-200">
              <CardHeader className="pb-4">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-full bg-emerald-500 flex items-center justify-center">
                    <Pill className="h-4 w-4 text-white" />
                  </div>
                  <CardTitle className="text-lg">Today's Medications</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {dashboardData?.data?.todayMedications?.slice(0, 3).map((med: any) => (
                    <div key={med.id} className="flex items-center justify-between p-3 rounded-lg bg-white/50 hover:bg-white/80 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-emerald-100 text-emerald-800 grid place-items-center font-semibold flex-shrink-0">
                          <Pill className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="font-semibold text-sm text-emerald-900">
                            {med.medication?.name}
                          </div>
                          <div className="text-sm text-emerald-700">
                            {med.medication?.dosage}
                          </div>
                          <div className="text-xs text-emerald-600">
                            {med.scheduledTime}
                          </div>
                        </div>
                      </div>
                      <Badge variant={med.administered ? 'default' : 'secondary'} className={med.administered ? 'bg-emerald-500 hover:bg-emerald-600' : ''}>
                        {med.administered ? '✓ Taken' : '○ Pending'}
                      </Badge>
                    </div>
                  ))}
                  {!dashboardData?.data?.todayMedications?.length && (
                    <div className="text-center py-8 text-emerald-500">
                      <Pill className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p>No medications scheduled for today</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="calendar">
          <Calendar events={calendarEvents} />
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

        <TabsContent value="medications">
          <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100/50 border-emerald-200">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-emerald-500 flex items-center justify-center">
                  <Pill className="h-4 w-4 text-white" />
                </div>
                <CardTitle className="text-lg">Medication Schedule</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {dashboardData?.data?.todayMedications?.map((med: any) => (
                  <div key={med.id} className="flex items-center justify-between p-4 bg-white/50 rounded-lg hover:bg-white/80 transition-colors border border-emerald-100">
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 rounded-full bg-emerald-100 text-emerald-800 grid place-items-center font-semibold flex-shrink-0">
                        <Pill className="h-6 w-6" />
                      </div>
                      <div>
                        <div className="font-semibold text-emerald-900">
                          {med.medication?.name}
                        </div>
                        <div className="text-sm text-emerald-700">
                          {med.medication?.dosage} • {med.medication?.frequency || 'As needed'}
                        </div>
                        <div className="text-sm text-emerald-600">
                          📅 Scheduled for {med.scheduledTime}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant={med.administered ? 'default' : 'secondary'} className={med.administered ? 'bg-emerald-500 hover:bg-emerald-600' : ''}>
                        {med.administered ? '✓ Taken' : '○ Pending'}
                      </Badge>
                      {!med.administered && (
                        <Button size="sm" variant="outline" className="border-emerald-300 text-emerald-700 hover:bg-emerald-50">
                          Mark as Taken
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
                {!dashboardData?.data?.todayMedications?.length && (
                  <div className="text-center py-12 text-emerald-500">
                    <Pill className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p className="font-medium">No medications scheduled</p>
                    <p className="text-sm text-emerald-400">Check with your provider for updates</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="insurance" className="space-y-6">
          <InsuranceManager />
        </TabsContent>
        <TabsContent value="education" className="space-y-6">
          <EducationManager />
        </TabsContent>
        <TabsContent value="settings" className="space-y-6">
          <NotificationSettings />
        </TabsContent>
      </Tabs>
    </section>
  );
}
