import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Send, MessageCircle } from 'lucide-react';
import { Message, User } from '@shared/api';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface MessageListProps {
  conversationWith?: string;
}

export function MessageList({ conversationWith }: MessageListProps) {
  const [newMessage, setNewMessage] = useState('');
  const { user, token } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch messages
  const { data: messages, isLoading } = useQuery({
    queryKey: ['messages', conversationWith],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (conversationWith) params.append('conversationWith', conversationWith);
      
      const response = await fetch(`/api/messages?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (!response.ok) throw new Error('Failed to fetch messages');
      return response.json();
    },
    enabled: !!token,
    refetchInterval: 5000, // Refetch every 5 seconds
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      if (!conversationWith) throw new Error('No recipient selected');
      
      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          recipientId: conversationWith,
          content,
        }),
      });
      
      if (!response.ok) throw new Error('Failed to send message');
      return response.json();
    },
    onSuccess: () => {
      setNewMessage('');
      queryClient.invalidateQueries({ queryKey: ['messages'] });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to send message',
        variant: 'destructive',
      });
    },
  });

  // Mark as read mutation
  const markAsReadMutation = useMutation({
    mutationFn: async (messageId: string) => {
      const response = await fetch(`/api/messages/${messageId}/read`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (!response.ok) throw new Error('Failed to mark as read');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages'] });
    },
  });

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (newMessage.trim() && conversationWith) {
      sendMessageMutation.mutate(newMessage.trim());
    }
  };

  const handleMessageClick = (message: Message) => {
    if (!message.isRead && message.recipientId === user?.id) {
      markAsReadMutation.mutate(message.id);
    }
  };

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
    <Card className="h-[600px] flex flex-col bg-gradient-to-br from-purple-50 to-purple-100/50 border-purple-200">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-purple-500 flex items-center justify-center">
            <MessageCircle className="h-4 w-4 text-white" />
          </div>
          <div>
            <CardTitle className="text-lg text-purple-900">Messages</CardTitle>
            <p className="text-purple-600 text-sm">Secure communication with your care team</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col p-0">
        <ScrollArea className="flex-1 p-4">
          <div className="space-y-4">
            {messages?.data?.map((message: Message) => {
              const isOwnMessage = message.senderId === user?.id;
              const sender = message.sender as User;

              return (
                <div
                  key={message.id}
                  className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                  onClick={() => handleMessageClick(message)}
                >
                  <div className={`flex items-start gap-3 max-w-[85%] ${isOwnMessage ? 'flex-row-reverse' : ''}`}>
                    <div className={`h-10 w-10 rounded-full flex items-center justify-center font-semibold text-sm flex-shrink-0 ${
                      isOwnMessage
                        ? 'bg-blue-500 text-white'
                        : 'bg-gradient-to-br from-purple-400 to-purple-600 text-white'
                    }`}>
                      {sender?.firstName?.[0]}{sender?.lastName?.[0]}
                    </div>
                    <div
                      className={`
                        rounded-xl px-4 py-3 text-sm transition-all duration-200 hover:shadow-md
                        ${isOwnMessage
                          ? 'bg-blue-500 text-white'
                          : 'bg-white border border-purple-100 shadow-sm'
                        }
                        ${!message.isRead && message.recipientId === user?.id ? 'ring-2 ring-blue-300' : ''}
                      `}
                    >
                      <div className={`font-semibold text-xs mb-2 ${
                        isOwnMessage ? 'text-blue-100' : 'text-purple-700'
                      }`}>
                        {sender?.firstName} {sender?.lastName}
                        {!message.isRead && message.recipientId === user?.id && (
                          <span className="ml-2 text-xs bg-blue-400 px-2 py-1 rounded-full">
                            New
                          </span>
                        )}
                      </div>
                      <div className={isOwnMessage ? 'text-blue-50' : 'text-gray-800'}>
                        {message.content}
                      </div>
                      <div className={`text-xs mt-2 ${
                        isOwnMessage ? 'text-blue-200' : 'text-purple-500'
                      }`}>
                        {new Date(message.createdAt).toLocaleTimeString()}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
            {!messages?.data?.length && !isLoading && (
              <div className="text-center py-12 text-purple-500">
                <MessageCircle className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p className="font-medium">No messages yet</p>
                <p className="text-sm text-purple-400">Start a conversation to begin messaging</p>
              </div>
            )}
          </div>
        </ScrollArea>

        {conversationWith && (
          <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-purple-100">
            <div className="flex gap-3">
              <Input
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type your message..."
                disabled={sendMessageMutation.isPending}
                className="border-purple-200 focus:border-purple-400 focus:ring-purple-200"
              />
              <Button
                type="submit"
                size="sm"
                disabled={!newMessage.trim() || sendMessageMutation.isPending}
                className="bg-purple-500 hover:bg-purple-600 px-4"
              >
                {sendMessageMutation.isPending ? (
                  <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
