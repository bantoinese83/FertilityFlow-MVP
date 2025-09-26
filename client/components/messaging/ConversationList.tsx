import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MessageCircle, Users } from 'lucide-react';
import { User } from '@shared/api';
import { useAuth } from '@/contexts/AuthContext';

interface Conversation {
  user?: User;
  lastMessage: {
    id: string;
    content: string;
    createdAt: string;
    isRead: boolean;
  } | null;
}

interface ConversationListProps {
  onSelectConversation: (userId: string) => void;
  selectedUserId?: string;
}

export function ConversationList({ onSelectConversation, selectedUserId }: ConversationListProps) {
  const { token } = useAuth();

  const { data: conversations, isLoading, error } = useQuery({
    queryKey: ['conversations'],
    queryFn: async () => {
      const response = await fetch('/api/messages/conversations', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error('Failed to fetch conversations');
      const result = await response.json();

      // Handle both direct array and wrapped response
      return result.data || result;
    },
    enabled: !!token,
  });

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

  if (error) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center h-32 text-center">
            <div>
              <MessageCircle className="h-8 w-8 mx-auto mb-2 text-red-500" />
              <p className="text-red-600 font-medium">Failed to load conversations</p>
              <p className="text-red-500 text-sm">Please try again later</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-[600px] flex flex-col bg-gradient-to-br from-slate-50 to-slate-100/50 border-slate-200">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-slate-500 flex items-center justify-center">
            <Users className="h-4 w-4 text-white" />
          </div>
          <div>
            <CardTitle className="text-lg text-slate-900">Conversations</CardTitle>
            <p className="text-slate-600 text-sm">Your message history</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex-1 p-0">
        <ScrollArea className="h-full">
          <div className="space-y-2 p-2">
            {conversations?.data?.filter((conversation: Conversation) => conversation && conversation.user).map((conversation: Conversation) => (
                <Button
                  key={conversation.user!.id}
                  variant={selectedUserId === conversation.user!.id ? 'secondary' : 'ghost'}
                  className={`w-full justify-start h-auto p-4 rounded-lg transition-all duration-200 ${
                    selectedUserId === conversation.user!.id
                      ? 'bg-slate-600 text-white hover:bg-slate-700'
                      : 'hover:bg-white/50'
                  }`}
                  onClick={() => onSelectConversation(conversation.user!.id)}
                >
                <div className="flex items-center gap-3 w-full">
                  <div className="h-12 w-12 rounded-full bg-gradient-to-br from-slate-400 to-slate-600 text-white grid place-items-center font-semibold text-sm flex-shrink-0">
                    {conversation.user.firstName?.[0]}{conversation.user.lastName?.[0]}
                  </div>
                  <div className="flex-1 text-left min-w-0">
                    <div className={`font-semibold truncate ${
                      selectedUserId === conversation.user!.id ? 'text-white' : 'text-slate-900'
                    }`}>
                      {conversation.user.firstName} {conversation.user.lastName}
                    </div>
                    <div className={`text-sm truncate ${
                      selectedUserId === conversation.user!.id ? 'text-slate-200' : 'text-slate-600'
                    }`}>
                      {conversation.lastMessage?.content || 'No messages yet'}
                    </div>
                    {conversation.lastMessage && (
                      <div className={`text-xs ${
                        selectedUserId === conversation.user!.id ? 'text-slate-300' : 'text-slate-500'
                      }`}>
                        {new Date(conversation.lastMessage.createdAt).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                  {conversation.lastMessage && !conversation.lastMessage.isRead && (
                    <div className="h-3 w-3 bg-blue-500 rounded-full flex-shrink-0 animate-pulse" />
                  )}
                </div>
              </Button>
            ))}
            {(!conversations?.data || conversations.data.length === 0) && !isLoading && (
              <div className="text-center py-12 text-slate-500">
                <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p className="font-medium">No conversations yet</p>
                <p className="text-sm text-slate-400">Start messaging to see your conversation history</p>
              </div>
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
