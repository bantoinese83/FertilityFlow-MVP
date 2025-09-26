import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Switch } from '../ui/switch';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Bell, Mail, MessageSquare, Clock, Settings } from 'lucide-react';
import { NotificationPreferences } from '@shared/api';

const NotificationSettings: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch notification preferences
  const { data: preferences, isLoading } = useQuery({
    queryKey: ['notification-preferences'],
    queryFn: async () => {
      const response = await fetch('/api/notifications/preferences', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });
      if (!response.ok) throw new Error('Failed to fetch notification preferences');
      return response.json();
    },
  });

  // Update preferences mutation
  const updatePreferencesMutation = useMutation({
    mutationFn: async (updates: Partial<NotificationPreferences>) => {
      const response = await fetch('/api/notifications/preferences', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(updates),
      });
      if (!response.ok) throw new Error('Failed to update notification preferences');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notification-preferences'] });
      toast({
        title: "Settings Updated",
        description: "Your notification preferences have been saved.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update notification preferences.",
        variant: "destructive",
      });
    },
  });

  const handleToggle = (key: keyof NotificationPreferences, value: boolean) => {
    updatePreferencesMutation.mutate({
      [key]: value,
    });
  };

  const handleTimezoneChange = (timezone: string) => {
    updatePreferencesMutation.mutate({
      timezone,
    });
  };

  const handleReminderTimingChange = (timing: {
    medicationBeforeMinutes: number;
    appointmentBeforeHours: number;
  }) => {
    updatePreferencesMutation.mutate({
      reminderTiming: timing,
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <p className="text-gray-500">Loading notification settings...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Notification Settings</h2>
        <p className="text-gray-600 mt-2">
          Configure how and when you want to receive notifications and reminders.
        </p>
      </div>

      <div className="grid gap-6">
        {/* Delivery Methods */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Delivery Methods
            </CardTitle>
            <CardDescription>
              Choose how you want to receive notifications.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-gray-500" />
                <div>
                  <Label htmlFor="email-notifications">Email Notifications</Label>
                  <p className="text-sm text-gray-500">Receive notifications via email</p>
                </div>
              </div>
              <Switch
                id="email-notifications"
                checked={preferences?.data?.emailEnabled || false}
                onCheckedChange={(checked) => handleToggle('emailEnabled', checked)}
                disabled={updatePreferencesMutation.isPending}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <MessageSquare className="h-4 w-4 text-gray-500" />
                <div>
                  <Label htmlFor="sms-notifications">SMS Notifications</Label>
                  <p className="text-sm text-gray-500">Receive notifications via text message</p>
                </div>
              </div>
              <Switch
                id="sms-notifications"
                checked={preferences?.data?.smsEnabled || false}
                onCheckedChange={(checked) => handleToggle('smsEnabled', checked)}
                disabled={updatePreferencesMutation.isPending}
              />
            </div>
          </CardContent>
        </Card>

        {/* Reminder Types */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Reminder Types
            </CardTitle>
            <CardDescription>
              Choose which types of reminders you want to receive.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="medication-reminders">Medication Reminders</Label>
                <p className="text-sm text-gray-500">Reminders for medication doses</p>
              </div>
              <Switch
                id="medication-reminders"
                checked={preferences?.data?.medicationReminders || false}
                onCheckedChange={(checked) => handleToggle('medicationReminders', checked)}
                disabled={updatePreferencesMutation.isPending}
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="appointment-reminders">Appointment Reminders</Label>
                <p className="text-sm text-gray-500">Reminders for upcoming appointments</p>
              </div>
              <Switch
                id="appointment-reminders"
                checked={preferences?.data?.appointmentReminders || false}
                onCheckedChange={(checked) => handleToggle('appointmentReminders', checked)}
                disabled={updatePreferencesMutation.isPending}
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="24h-appointment-reminders">24-Hour Appointment Reminders</Label>
                <p className="text-sm text-gray-500">Reminders sent 24 hours before appointments</p>
              </div>
              <Switch
                id="24h-appointment-reminders"
                checked={preferences?.data?.appointmentReminders24h || false}
                onCheckedChange={(checked) => handleToggle('appointmentReminders24h', checked)}
                disabled={updatePreferencesMutation.isPending}
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="1h-appointment-reminders">1-Hour Appointment Reminders</Label>
                <p className="text-sm text-gray-500">Reminders sent 1 hour before appointments</p>
              </div>
              <Switch
                id="1h-appointment-reminders"
                checked={preferences?.data?.appointmentReminders1h || false}
                onCheckedChange={(checked) => handleToggle('appointmentReminders1h', checked)}
                disabled={updatePreferencesMutation.isPending}
              />
            </div>
          </CardContent>
        </Card>

        {/* Timing Preferences */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Timing Preferences
            </CardTitle>
            <CardDescription>
              Customize when and how often you receive reminders.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="timezone">Timezone</Label>
              <Select
                value={preferences?.data?.timezone || 'UTC'}
                onValueChange={handleTimezoneChange}
                disabled={updatePreferencesMutation.isPending}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select timezone" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UTC">UTC</SelectItem>
                  <SelectItem value="America/New_York">Eastern Time</SelectItem>
                  <SelectItem value="America/Chicago">Central Time</SelectItem>
                  <SelectItem value="America/Denver">Mountain Time</SelectItem>
                  <SelectItem value="America/Los_Angeles">Pacific Time</SelectItem>
                  <SelectItem value="Europe/London">London</SelectItem>
                  <SelectItem value="Europe/Paris">Paris</SelectItem>
                  <SelectItem value="Asia/Tokyo">Tokyo</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="medication-timing">Medication Reminder (minutes before)</Label>
                <Select
                  value={preferences?.data?.reminderTiming?.medicationBeforeMinutes?.toString() || '60'}
                  onValueChange={(value) =>
                    handleReminderTimingChange({
                      medicationBeforeMinutes: parseInt(value),
                      appointmentBeforeHours: preferences?.data?.reminderTiming?.appointmentBeforeHours || 24,
                    })
                  }
                  disabled={updatePreferencesMutation.isPending}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="15">15 minutes</SelectItem>
                    <SelectItem value="30">30 minutes</SelectItem>
                    <SelectItem value="60">1 hour</SelectItem>
                    <SelectItem value="120">2 hours</SelectItem>
                    <SelectItem value="240">4 hours</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="appointment-timing">Appointment Reminder (hours before)</Label>
                <Select
                  value={preferences?.data?.reminderTiming?.appointmentBeforeHours?.toString() || '24'}
                  onValueChange={(value) =>
                    handleReminderTimingChange({
                      medicationBeforeMinutes: preferences?.data?.reminderTiming?.medicationBeforeMinutes || 60,
                      appointmentBeforeHours: parseInt(value),
                    })
                  }
                  disabled={updatePreferencesMutation.isPending}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 hour</SelectItem>
                    <SelectItem value="2">2 hours</SelectItem>
                    <SelectItem value="6">6 hours</SelectItem>
                    <SelectItem value="12">12 hours</SelectItem>
                    <SelectItem value="24">24 hours</SelectItem>
                    <SelectItem value="48">48 hours</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Other Notifications */}
        <Card>
          <CardHeader>
            <CardTitle>Other Notifications</CardTitle>
            <CardDescription>
              Additional notification preferences.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="educational-content">Educational Content</Label>
                <p className="text-sm text-gray-500">Notifications about new educational resources</p>
              </div>
              <Switch
                id="educational-content"
                checked={preferences?.data?.educationalContent || false}
                onCheckedChange={(checked) => handleToggle('educationalContent', checked)}
                disabled={updatePreferencesMutation.isPending}
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="system-announcements">System Announcements</Label>
                <p className="text-sm text-gray-500">Important updates and announcements</p>
              </div>
              <Switch
                id="system-announcements"
                checked={preferences?.data?.systemAnnouncements || false}
                onCheckedChange={(checked) => handleToggle('systemAnnouncements', checked)}
                disabled={updatePreferencesMutation.isPending}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="text-center">
        <Button
          onClick={() => {
            // Reset to defaults
            updatePreferencesMutation.mutate({
              emailEnabled: true,
              smsEnabled: false,
              medicationReminders: true,
              appointmentReminders: true,
              appointmentReminders24h: true,
              appointmentReminders1h: false,
              educationalContent: true,
              systemAnnouncements: true,
              timezone: 'UTC',
              reminderTiming: {
                medicationBeforeMinutes: 60,
                appointmentBeforeHours: 24,
              },
            });
          }}
          variant="outline"
          disabled={updatePreferencesMutation.isPending}
        >
          Reset to Defaults
        </Button>
      </div>
    </div>
  );
};

export { NotificationSettings };
export default NotificationSettings;
