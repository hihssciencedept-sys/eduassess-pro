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
    name: "Ms. Sarah Chen",
    role: "teacher"
  };

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const { data: subjectStats = {} } = useQuery<{
    totalQuestions: number;
    totalQuizzes: number;
    totalStudents: number;
    averagePerformance: number;
  }>({
    queryKey: ["/api/subjects/math-subject-id/stats"],
    enabled: !!currentUser
  });

  const stats = {
    totalQuestions: subjectStats.totalQuestions || 1247,
    activeQuizzes: subjectStats.totalQuizzes || 12,
    totalStudents: subjectStats.totalStudents || 156,
    avgPerformance: subjectStats.averagePerformance || 78
  };

  // Import mutation
  const importQuestionsMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch("/api/questions/import", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) {
        throw new Error("Failed to import questions");
      }
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Import Successful",
        description: `Successfully imported ${data.questions?.length || 0} questions`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/questions"] });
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
    const formData = new FormData();
    formData.append("file", file);
    formData.append("subjectId", "dd7871cc-0926-4fef-8d33-430b81c797f5"); // Default to Mathematics
    formData.append("createdBy", "b6ad4227-b910-4c4a-8315-c81e9bb3eb5a"); // Default teacher ID
    importQuestionsMutation.mutate(formData);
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

  const recentActivities = [
    {
      id: 1,
      type: "completed",
      message: 'Quiz "Algebra Basics" completed by Class 9A',
      time: "2 hours ago",
      icon: Check,
      color: "text-secondary"
    },
    {
      id: 2,
      type: "imported",
      message: "Imported 25 questions to Physics bank",
      time: "1 day ago",
      icon: Upload,
      color: "text-primary"
    },
    {
      id: 3,
      type: "report",
      message: "Generated report for Sarah Johnson",
      time: "2 days ago",
      icon: BarChart3,
      color: "text-accent"
    }
  ];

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
                    {stats.totalQuestions.toLocaleString()}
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
                    {stats.activeQuizzes}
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
                  <p className="text-sm text-muted">Students</p>
                  <p className="text-2xl font-bold text-gray-900" data-testid="text-total-students">
                    {stats.totalStudents}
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
                    {Math.round(stats.avgPerformance)}%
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
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Import</h3>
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
                    ? "Importing questions..." 
                    : "Drop your quiz file here or click to browse"
                  }
                </p>
                <p className="text-sm text-muted">Supports .csv files with question data</p>
              </div>
              <Input
                ref={fileInputRef}
                type="file"
                accept=".csv,.txt"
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
                {recentActivities.map((activity) => {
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
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
