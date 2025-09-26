import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Progress } from '../ui/progress';
import { BookOpen, ExternalLink, Play, Search, Filter, Eye, Clock } from 'lucide-react';
import { EducationContent } from '@shared/api';

const EducationManager: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedContentType, setSelectedContentType] = useState<string>('');

  // Fetch education content
  const { data: educationContent, isLoading: contentLoading } = useQuery({
    queryKey: ['education-content', searchTerm, selectedCategory, selectedContentType],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (selectedCategory) params.append('category', selectedCategory);
      if (selectedContentType) params.append('contentType', selectedContentType);

      const response = await fetch(`/api/education?${params}`);
      if (!response.ok) throw new Error('Failed to fetch education content');
      return response.json();
    },
  });

  // Fetch patient progress
  const { data: patientProgress } = useQuery({
    queryKey: ['patient-progress'],
    queryFn: async () => {
      const response = await fetch('/api/education/progress', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });
      if (!response.ok) throw new Error('Failed to fetch progress');
      return response.json();
    },
  });

  // Track progress mutation
  const trackProgressMutation = useMutation({
    mutationFn: async ({ contentId, progressType, progressValue }: {
      contentId: string;
      progressType: 'content_viewed' | 'quiz_completed' | 'milestone_reached';
      progressValue: number;
    }) => {
      const response = await fetch('/api/education/progress', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          contentId,
          progressType,
          progressValue,
        }),
      });
      if (!response.ok) throw new Error('Failed to track progress');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patient-progress'] });
      toast({
        title: "Progress Updated",
        description: "Your learning progress has been saved.",
      });
    },
  });

  const handleViewContent = (content: EducationContent) => {
    // Track content view
    trackProgressMutation.mutate({
      contentId: content.id,
      progressType: 'content_viewed',
      progressValue: 100,
    });

    // Open external link or navigate to content
    if (content.contentUrl) {
      window.open(content.contentUrl, '_blank');
    }
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      'ivf_basics': 'bg-blue-100 text-blue-800',
      'medication_guide': 'bg-green-100 text-green-800',
      'cycle_stages': 'bg-purple-100 text-purple-800',
      'lifestyle': 'bg-orange-100 text-orange-800',
      'emotional_support': 'bg-pink-100 text-pink-800',
    };
    return colors[category] || 'bg-gray-100 text-gray-800';
  };

  const getContentTypeIcon = (contentType: string) => {
    const icons: Record<string, React.ReactNode> = {
      'article': <BookOpen className="h-4 w-4" />,
      'video': <Play className="h-4 w-4" />,
      'external_link': <ExternalLink className="h-4 w-4" />,
    };
    return icons[contentType] || <BookOpen className="h-4 w-4" />;
  };

  const categories = [
    { value: '', label: 'All Categories' },
    { value: 'ivf_basics', label: 'IVF Basics' },
    { value: 'medication_guide', label: 'Medication Guide' },
    { value: 'cycle_stages', label: 'Cycle Stages' },
    { value: 'lifestyle', label: 'Lifestyle' },
    { value: 'emotional_support', label: 'Emotional Support' },
  ];

  const contentTypes = [
    { value: '', label: 'All Types' },
    { value: 'article', label: 'Articles' },
    { value: 'video', label: 'Videos' },
    { value: 'external_link', label: 'External Links' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Education Center</h2>
        <p className="text-gray-600 mt-2">
          Access educational resources to better understand your IVF journey.
        </p>
      </div>

      <Tabs defaultValue="content" className="space-y-6">
        <TabsList>
          <TabsTrigger value="content">Browse Content</TabsTrigger>
          <TabsTrigger value="progress">My Progress</TabsTrigger>
        </TabsList>

        <TabsContent value="content" className="space-y-6">
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search content..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md"
            >
              {categories.map((category) => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </select>
            <select
              value={selectedContentType}
              onChange={(e) => setSelectedContentType(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md"
            >
              {contentTypes.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          {/* Content Grid */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {contentLoading ? (
              <div className="col-span-full text-center py-8">
                <p className="text-gray-500">Loading educational content...</p>
              </div>
            ) : educationContent?.length === 0 ? (
              <div className="col-span-full text-center py-8">
                <p className="text-gray-500">No educational content found.</p>
              </div>
            ) : (
              educationContent?.map((content: EducationContent) => (
                <Card key={content.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        {getContentTypeIcon(content.contentType)}
                        <Badge className={getCategoryColor(content.category)}>
                          {content.category.replace('_', ' ').toUpperCase()}
                        </Badge>
                      </div>
                      <div className="flex items-center text-sm text-gray-500">
                        <Eye className="h-3 w-3 mr-1" />
                        {content.viewCount || 0}
                      </div>
                    </div>
                    <CardTitle className="text-lg">{content.title}</CardTitle>
                    <CardDescription className="line-clamp-2">
                      {content.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center text-sm text-gray-500">
                        <Clock className="h-3 w-3 mr-1" />
                        {new Date(content.createdAt).toLocaleDateString()}
                      </div>
                      <Button
                        onClick={() => handleViewContent(content)}
                        variant="outline"
                        size="sm"
                      >
                        {content.contentType === 'external_link' ? (
                          <>
                            <ExternalLink className="h-3 w-3 mr-1" />
                            View
                          </>
                        ) : (
                          'Read More'
                        )}
                      </Button>
                    </div>
                    {content.tags && content.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-3">
                        {content.tags.slice(0, 3).map((tag: string, index: number) => (
                          <Badge key={index} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                        {content.tags.length > 3 && (
                          <Badge variant="secondary" className="text-xs">
                            +{content.tags.length - 3} more
                          </Badge>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="progress" className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold">Your Learning Progress</h3>
            <p className="text-gray-600 text-sm mt-1">
              Track your educational journey and completed content.
            </p>
          </div>

          {patientProgress?.data?.length === 0 ? (
            <div className="text-center py-8">
              <BookOpen className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">No progress tracked yet.</p>
              <p className="text-gray-400 text-sm mt-1">
                Start exploring educational content to track your progress.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {patientProgress?.data?.map((progress: any) => (
                <Card key={progress.id}>
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <p className="font-medium">
                          {progress.progressType.replace('_', ' ').toUpperCase()}
                        </p>
                        <p className="text-sm text-gray-500">
                          {new Date(progress.completedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge variant="outline">
                        {progress.progressValue}%
                      </Badge>
                    </div>
                    <Progress value={progress.progressValue} className="mb-2" />
                    {progress.notes && (
                      <p className="text-sm text-gray-600">{progress.notes}</p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export { EducationManager };
export default EducationManager;
