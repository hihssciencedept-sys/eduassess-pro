import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Users, Clock, TrendingUp, BarChart3, CheckCircle, 
  XCircle, Search, Calendar, ArrowLeft, Download,
  User, Target, AlertCircle
} from "lucide-react";
import type { Quiz } from "@shared/schema";

interface QuizAttempt {
  id: string;
  studentName: string;
  studentId: string;
  quizId: string;
  startedAt: string;
  completedAt: string | null;
  totalScore: number;
  totalPoints: number;
  percentage: number;
  timeSpent: number;
  status: string;
}

interface QuizAnalytics {
  totalAttempts: number;
  completedAttempts: number;
  averageScore: number;
  averageTime: number;
  passRate: number;
}

export default function QuizResults() {
  const [match, params] = useRoute("/quiz-results/:id");
  const [searchQuery, setSearchQuery] = useState("");
  
  const quizId = params?.id;

  const { data: quiz, isLoading: quizLoading } = useQuery<Quiz>({
    queryKey: ["/api/quizzes", quizId],
    enabled: !!quizId
  });

  // Mock data - these would come from the API
  const mockAttempts: QuizAttempt[] = [
    {
      id: "attempt-1",
      studentName: "John Doe",
      studentId: "student-1",
      quizId: quizId || "",
      startedAt: "2024-01-15T10:00:00Z",
      completedAt: "2024-01-15T10:25:00Z",
      totalScore: 8,
      totalPoints: 10,
      percentage: 80,
      timeSpent: 1500, // 25 minutes in seconds
      status: "completed"
    },
    {
      id: "attempt-2",
      studentName: "Jane Smith",
      studentId: "student-2",
      quizId: quizId || "",
      startedAt: "2024-01-15T11:00:00Z",
      completedAt: "2024-01-15T11:30:00Z",
      totalScore: 9,
      totalPoints: 10,
      percentage: 90,
      timeSpent: 1800,
      status: "completed"
    },
    {
      id: "attempt-3",
      studentName: "Bob Johnson",
      studentId: "student-3", 
      quizId: quizId || "",
      startedAt: "2024-01-15T12:00:00Z",
      completedAt: null,
      totalScore: 0,
      totalPoints: 10,
      percentage: 0,
      timeSpent: 0,
      status: "in_progress"
    }
  ];

  const mockAnalytics: QuizAnalytics = {
    totalAttempts: mockAttempts.length,
    completedAttempts: mockAttempts.filter(a => a.status === 'completed').length,
    averageScore: mockAttempts.filter(a => a.status === 'completed').reduce((sum, a) => sum + a.percentage, 0) / mockAttempts.filter(a => a.status === 'completed').length,
    averageTime: mockAttempts.filter(a => a.status === 'completed').reduce((sum, a) => sum + a.timeSpent, 0) / mockAttempts.filter(a => a.status === 'completed').length,
    passRate: (mockAttempts.filter(a => a.status === 'completed' && a.percentage >= (quiz?.passingScore || 60)).length / mockAttempts.filter(a => a.status === 'completed').length) * 100
  };

  const filteredAttempts = mockAttempts.filter(attempt =>
    attempt.studentName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (quizLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Card>
          <CardContent className="p-8 text-center">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Quiz Not Found</h3>
            <p className="text-gray-600 mb-4">The quiz you're looking for doesn't exist.</p>
            <Link href="/quiz-management">
              <Button>Back to Quiz Management</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
        <div className="flex items-center space-x-4">
          <Link href="/quiz-management">
            <Button variant="ghost" size="sm" data-testid="button-back">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900" data-testid="text-quiz-title">
              {quiz.title} - Results
            </h1>
            <p className="text-gray-600 mt-1">Monitor student progress and performance</p>
          </div>
        </div>
        
        <div className="mt-4 sm:mt-0 flex space-x-3">
          <Button variant="outline" data-testid="button-export">
            <Download className="w-4 h-4 mr-2" />
            Export Results
          </Button>
        </div>
      </div>

      {/* Analytics Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Total Attempts</p>
                <p className="text-2xl font-semibold text-gray-900" data-testid="text-total-attempts">
                  {mockAnalytics.totalAttempts}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Average Score</p>
                <p className="text-2xl font-semibold text-gray-900" data-testid="text-average-score">
                  {Math.round(mockAnalytics.averageScore)}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <TrendingUp className="w-6 h-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Pass Rate</p>
                <p className="text-2xl font-semibold text-gray-900" data-testid="text-pass-rate">
                  {Math.round(mockAnalytics.passRate)}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-orange-100 rounded-lg">
                <Clock className="w-6 h-6 text-orange-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Avg. Time</p>
                <p className="text-2xl font-semibold text-gray-900" data-testid="text-average-time">
                  {formatTime(mockAnalytics.averageTime)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Results Tabs */}
      <Tabs defaultValue="attempts" className="space-y-6">
        <TabsList>
          <TabsTrigger value="attempts">Student Attempts</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="attempts" className="space-y-6">
          {/* Search */}
          <div className="flex justify-between items-center">
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search students..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="input-search-students"
              />
            </div>
          </div>

          {/* Attempts Table */}
          <Card>
            <CardHeader>
              <CardTitle>Student Submissions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-4 font-medium">Student</th>
                      <th className="text-left p-4 font-medium">Status</th>
                      <th className="text-left p-4 font-medium">Score</th>
                      <th className="text-left p-4 font-medium">Time</th>
                      <th className="text-left p-4 font-medium">Started</th>
                      <th className="text-left p-4 font-medium">Completed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAttempts.map((attempt) => (
                      <tr key={attempt.id} className="border-b hover:bg-gray-50" data-testid={`row-attempt-${attempt.id}`}>
                        <td className="p-4">
                          <div className="flex items-center space-x-3">
                            <div className="p-2 bg-gray-100 rounded-full">
                              <User className="w-4 h-4 text-gray-600" />
                            </div>
                            <span className="font-medium">{attempt.studentName}</span>
                          </div>
                        </td>
                        <td className="p-4">
                          <Badge 
                            variant={attempt.status === 'completed' ? 'default' : 'secondary'}
                            className={attempt.status === 'completed' ? 'bg-green-100 text-green-800' : ''}
                          >
                            {attempt.status === 'completed' ? 'Completed' : 'In Progress'}
                          </Badge>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center space-x-2">
                            <span className="font-medium">
                              {attempt.status === 'completed' ? `${attempt.percentage}%` : '-'}
                            </span>
                            {attempt.status === 'completed' && (
                              <span className="text-sm text-gray-500">
                                ({attempt.totalScore}/{attempt.totalPoints})
                              </span>
                            )}
                            {attempt.status === 'completed' && attempt.percentage >= (quiz.passingScore || 60) && (
                              <CheckCircle className="w-4 h-4 text-green-500" />
                            )}
                            {attempt.status === 'completed' && attempt.percentage < (quiz.passingScore || 60) && (
                              <XCircle className="w-4 h-4 text-red-500" />
                            )}
                          </div>
                        </td>
                        <td className="p-4">
                          {attempt.status === 'completed' ? formatTime(attempt.timeSpent) : '-'}
                        </td>
                        <td className="p-4">
                          <div className="flex items-center space-x-1 text-sm text-gray-600">
                            <Calendar className="w-3 h-3" />
                            <span>{formatDate(attempt.startedAt)}</span>
                          </div>
                        </td>
                        <td className="p-4">
                          {attempt.completedAt ? (
                            <div className="flex items-center space-x-1 text-sm text-gray-600">
                              <Calendar className="w-3 h-3" />
                              <span>{formatDate(attempt.completedAt)}</span>
                            </div>
                          ) : (
                            <span className="text-sm text-gray-500">-</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {filteredAttempts.length === 0 && (
                  <div className="text-center py-8">
                    <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No submissions yet</h3>
                    <p className="text-gray-600">
                      {mockAttempts.length === 0 
                        ? "Students haven't started taking this quiz yet."
                        : "No students match your search criteria."
                      }
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Score Distribution */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <BarChart3 className="w-5 h-5" />
                  <span>Score Distribution</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>90-100%</span>
                      <span>1 student</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className="bg-green-500 h-2 rounded-full" style={{ width: '50%' }}></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>80-89%</span>
                      <span>1 student</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className="bg-blue-500 h-2 rounded-full" style={{ width: '50%' }}></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>70-79%</span>
                      <span>0 students</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className="bg-orange-500 h-2 rounded-full" style={{ width: '0%' }}></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Below 70%</span>
                      <span>0 students</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className="bg-red-500 h-2 rounded-full" style={{ width: '0%' }}></div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Performance Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Target className="w-5 h-5" />
                  <span>Performance Summary</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Completion Rate</span>
                    <span className="font-medium">
                      {Math.round((mockAnalytics.completedAttempts / mockAnalytics.totalAttempts) * 100)}%
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Pass Rate</span>
                    <span className="font-medium text-green-600">
                      {Math.round(mockAnalytics.passRate)}%
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Average Time</span>
                    <span className="font-medium">
                      {formatTime(mockAnalytics.averageTime)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Time Limit</span>
                    <span className="font-medium">
                      {quiz.timeLimit ? `${quiz.timeLimit} minutes` : 'No limit'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Passing Score</span>
                    <span className="font-medium">
                      {quiz.passingScore || 60}%
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}