import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { 
  Upload, Plus, HelpCircle, ClipboardList, Users, TrendingUp,
  Check, FileText, BarChart3
} from "lucide-react";
import { useRef, useState } from "react";

export default function Dashboard() {
  // Mock current user - in real app this would come from auth context
  const currentUser = {
    id: "user-1",
    name: "Mr. Desmond Chan",
    role: "teacher"
  };

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const { data: dashboardStats, isLoading: statsLoading } = useQuery<{
    totalQuestions: number;
    totalQuizzes: number;
    totalClasses: number;
    averagePerformance: number;
  }>({
    queryKey: ["/api/dashboard/stats"],
    enabled: !!currentUser
  });

  const { data: recentActivitiesData, isLoading: activitiesLoading } = useQuery<{
    id: string;
    type: string;
    message: string;
    time: string;
    entityType: string;
    entityName: string;
  }[]>({
    queryKey: ["/api/dashboard/activities"],
    enabled: !!currentUser
  });

  const stats = {
    totalQuestions: dashboardStats?.totalQuestions || 0,
    activeQuizzes: dashboardStats?.totalQuizzes || 0,
    totalClasses: dashboardStats?.totalClasses || 0,
    avgPerformance: dashboardStats?.averagePerformance || 0
  };

  // Import mutation
  const importQuestionsMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch("/api/questions/import", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to import questions");
      }
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Import Successful", 
        description: `Successfully imported ${data.questions?.length || 0} questions${data.errors?.length ? ` with ${data.errors.length} warnings` : ''}. You can now edit them in Question Bank to add subject, chapter, and learning objectives.`,
      });
      queryClient.invalidateQueries({ 
        predicate: (query) => query.queryKey[0]?.toString().startsWith('/api/questions')
      });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      
      // Show detailed errors if any
      if (data.errors?.length > 0) {
        console.log("Import warnings:", data.errors);
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Import Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleFileUpload = (file: File) => {
    // Validate file type
    const fileName = file.name.toLowerCase();
    if (!fileName.endsWith('.csv') && !fileName.endsWith('.json') && !fileName.endsWith('.zip')) {
      toast({
        title: "Unsupported File Format",
        description: "Please upload a ZIP, CSV or JSON file exported from GetMark tool.",
        variant: "destructive",
      });
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("subjectId", "a381679a-299b-423d-b3d5-c282798dc9c7"); // Mathematics ID from seeded data
    formData.append("createdBy", "b6ad4227-b910-4c4a-8315-c81e9bb3eb5a"); // Default teacher ID
    importQuestionsMutation.mutate(formData);
  };

  // Force clear all caches - temporary fix for cache issues
  const clearAllCaches = () => {
    queryClient.clear();
    window.location.reload();
  };

  // Force refresh all data immediately
  const forceRefresh = () => {
    queryClient.invalidateQueries();
    queryClient.refetchQueries();
  };

  // Proper bulk delete using API (not direct SQL)
  const bulkDeleteMutation = useMutation({
    mutationFn: async (afterDate: string) => {
      const response = await apiRequest("DELETE", "/api/questions", { afterDate });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Questions Deleted",
        description: `Successfully deleted ${data.deletedCount} questions.`,
      });
      // Proper cache invalidation after API operation
      queryClient.invalidateQueries({ 
        predicate: (query) => query.queryKey[0]?.toString().startsWith('/api/questions')
      });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Delete Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Clean up imported questions using proper API
  const handleCleanupImported = () => {
    const today = new Date().toISOString().split('T')[0];
    bulkDeleteMutation.mutate(`${today} 14:00:00`); // Delete questions imported today after 2 PM
  };

  // Force complete cache clear and reload
  const forceCompleteRefresh = () => {
    queryClient.clear();
    queryClient.invalidateQueries();
    setTimeout(() => {
      window.location.reload();
    }, 100);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileUpload(files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileUpload(files[0]);
    }
  };

  // Format activities with proper icons and relative timestamps
  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffHours < 1) return "Just now";
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    return date.toLocaleDateString();
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'completion': return { icon: Check, color: 'text-green-600' };
      case 'quiz_created': return { icon: Plus, color: 'text-blue-600' };
      case 'imported': return { icon: Upload, color: 'text-purple-600' };
      default: return { icon: FileText, color: 'text-gray-600' };
    }
  };

  const recentActivities = (recentActivitiesData || []).map(activity => ({
    ...activity,
    time: formatTime(activity.time),
    ...getActivityIcon(activity.type)
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Welcome Section */}
      <div className="mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900" data-testid="text-welcome">
              Welcome back, {currentUser.name}!
            </h2>
            <p className="text-muted mt-1">Here's an overview of your quiz assessment activities</p>
          </div>
          <div className="mt-4 sm:mt-0 flex space-x-3">
            <Button 
              variant="outline" 
              onClick={forceCompleteRefresh}
              className="bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
              data-testid="button-force-refresh"
            >
              <BarChart3 className="w-4 h-4 mr-2" />
              Force Refresh
            </Button>
            <Button 
              className="bg-primary text-white hover:bg-primary/90" 
              onClick={() => fileInputRef.current?.click()}
              data-testid="button-import-quiz"
            >
              <Upload className="w-4 h-4 mr-2" />
              Import Quiz
            </Button>
            <Link href="/quiz-generator">
              <Button className="bg-secondary text-white hover:bg-secondary/90" data-testid="button-create-quiz">
                <Plus className="w-4 h-4 mr-2" />
                Create Quiz
              </Button>
            </Link>
          </div>
        </div>

        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <HelpCircle className="h-6 w-6 text-primary" />
                </div>
                <div className="ml-4">
                  <p className="text-sm text-muted">Total Questions</p>
                  <p className="text-2xl font-bold text-gray-900" data-testid="text-total-questions">
                    {statsLoading ? "..." : stats.totalQuestions.toLocaleString()}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-2 bg-green-100 rounded-lg">
                  <ClipboardList className="h-6 w-6 text-secondary" />
                </div>
                <div className="ml-4">
                  <p className="text-sm text-muted">Active Quizzes</p>
                  <p className="text-2xl font-bold text-gray-900" data-testid="text-active-quizzes">
                    {statsLoading ? "..." : stats.activeQuizzes}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-2 bg-orange-100 rounded-lg">
                  <Users className="h-6 w-6 text-accent" />
                </div>
                <div className="ml-4">
                  <p className="text-sm text-muted">Total Classes</p>
                  <p className="text-2xl font-bold text-gray-900" data-testid="text-total-classes">
                    {statsLoading ? "..." : stats.totalClasses}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <TrendingUp className="h-6 w-6 text-purple-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm text-muted">Avg. Performance</p>
                  <p className="text-2xl font-bold text-gray-900" data-testid="text-avg-performance">
                    {statsLoading ? "..." : `${Math.round(stats.avgPerformance)}%`}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Quiz Import Section */}
          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">GetMark Quiz Import</h3>
              <div 
                className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer ${
                  isDragOver 
                    ? "border-primary bg-primary/5" 
                    : "border-gray-300 hover:border-primary"
                }`}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onClick={() => fileInputRef.current?.click()}
                data-testid="area-file-upload"
              >
                <Upload className={`mx-auto h-12 w-12 mb-3 ${isDragOver ? "text-primary" : "text-gray-400"}`} />
                <p className="text-gray-600 mb-2">
                  {importQuestionsMutation.isPending 
                    ? "Importing questions from GetMark..." 
                    : "Drop your GetMark export file here or click to browse"
                  }
                </p>
                <p className="text-sm text-muted">Supports .zip, .csv and .json files from GetMark tool. ZIP files can include question images. Questions can be edited later to add metadata.</p>
              </div>
              <Input
                ref={fileInputRef}
                type="file"
                accept=".zip,.csv,.json,.txt"
                onChange={handleFileInputChange}
                className="hidden"
              />
            </CardContent>
          </Card>

          {/* Recent Activities */}
          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activities</h3>
              <div className="space-y-3">
                {activitiesLoading ? (
                  <div className="text-center py-4">
                    <p className="text-sm text-muted">Loading recent activities...</p>
                  </div>
                ) : recentActivities.length === 0 ? (
                  <div className="text-center py-4">
                    <p className="text-sm text-muted">No recent activities</p>
                  </div>
                ) : (
                  recentActivities.map((activity) => {
                    const IconComponent = activity.icon;
                    return (
                      <div key={activity.id} className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                        <div className="p-1 bg-white rounded">
                          <IconComponent className={`h-4 w-4 ${activity.color}`} />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900" data-testid={`text-activity-${activity.id}`}>
                            {activity.message}
                          </p>
                          <p className="text-xs text-muted">{activity.time}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
