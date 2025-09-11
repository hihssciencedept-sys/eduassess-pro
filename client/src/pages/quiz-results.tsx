import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Users, Clock, TrendingUp, BarChart3, CheckCircle, 
  XCircle, Search, Calendar, ArrowLeft, Download,
  User, Target, AlertCircle, BookOpen
} from "lucide-react";
import type { Quiz } from "@shared/schema";

interface QuizAttempt {
  id: string;
  studentId: string;
  quizId: string;
  startedAt: string;
  completedAt: string | null;
  totalScore: number;
  totalPoints: number;
  percentage: number;
  timeSpent: number;
  status: string;
  student: {
    name: string;
    email: string;
  };
}

interface StudentWithAttempt {
  student: {
    id: string;
    name: string;
    email: string;
  };
  attempt?: QuizAttempt;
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
  const [showIncompleteOnly, setShowIncompleteOnly] = useState(false);
  
  // Generate remedial quiz mutation
  const generateRemedialQuizMutation = useMutation({
    mutationFn: async ({ studentId, quizId }: { studentId: string; quizId: string }) => {
      const response = await fetch(`/api/quizzes/${quizId}/remedial/${studentId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to generate remedial quiz');
      }
      
      return response.json();
    },
    onSuccess: (data: any) => {
      const message = data.reusedExisting 
        ? `Assigned to existing remedial quiz "${data.quiz.title}" covering ${data.learningGapsAddressed} learning gaps. ${data.studentsAssigned} students with matching gaps were assigned.`
        : `Created new remedial quiz "${data.quiz.title}" with ${data.questionsGenerated} questions covering ${data.learningGapsAddressed} learning gaps. ${data.studentsAssigned} students with matching gaps were assigned.`;
      alert(message);
    },
    onError: (error: any) => {
      console.error('Error generating remedial quiz:', error);
      alert('Failed to generate remedial quiz. Please try again.');
    },
  });

  // Bulk generate remedial quizzes mutation
  const generateBulkRemedialQuizzesMutation = useMutation({
    mutationFn: async ({ quizId, classId }: { quizId: string; classId: string }) => {
      const response = await fetch(`/api/quizzes/${quizId}/remedial-bulk`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ classId }),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to generate bulk remedial quizzes');
      }
      
      return response.json();
    },
    onSuccess: (data: any) => {
      const summary = data.summary;
      const message = `Bulk remedial quiz generation completed!\n\n` +
        `📊 Summary:\n` +
        `• Students processed: ${summary.totalStudentsProcessed}\n` +
        `• New quizzes generated: ${summary.generatedQuizzes}\n` +
        `• Existing quizzes reused: ${summary.reusedQuizzes}\n` +
        `• Students with no gaps: ${summary.studentsWithNoGaps}\n` +
        `• Unique learning patterns: ${summary.uniqueFingerprintsFound}`;
      
      alert(message);
      
      // Refresh the quiz data to show updated results
      queryClient.invalidateQueries({
        queryKey: ["/api/quizzes", quizId, "students"],
      });
    },
    onError: (error: any) => {
      console.error('Error generating bulk remedial quizzes:', error);
      alert('Failed to generate bulk remedial quizzes. Please try again.');
    },
  });
  
  const quizId = params?.id;

  const { data: quiz, isLoading: quizLoading } = useQuery<Quiz>({
    queryKey: ["/api/quizzes", quizId],
    enabled: !!quizId,
    staleTime: 0, // Always consider data stale
    gcTime: 0, // Don't cache data in memory
  });

  const { data: studentsWithAttempts = [], isLoading: studentsLoading } = useQuery<StudentWithAttempt[]>({
    queryKey: ["/api/quizzes", quizId, "students"],
    enabled: !!quizId,
    staleTime: 0, // Always consider data stale
    gcTime: 0, // Don't cache data in memory
  });

  // Convert to legacy format for analytics
  const attempts = studentsWithAttempts
    .filter(s => s.attempt)
    .map(s => s.attempt!);

  const completedAttempts = attempts.filter(a => a.status === 'completed');
  const analytics: QuizAnalytics = {
    totalAttempts: attempts.length,
    completedAttempts: completedAttempts.length,
    averageScore: completedAttempts.length > 0 ? completedAttempts.reduce((sum, a) => sum + a.percentage, 0) / completedAttempts.length : 0,
    averageTime: completedAttempts.length > 0 ? completedAttempts.reduce((sum, a) => sum + a.timeSpent, 0) / completedAttempts.length : 0,
    passRate: completedAttempts.length > 0 ? (completedAttempts.filter(a => a.percentage >= (quiz?.passingScore || 60)).length / completedAttempts.length) * 100 : 0
  };

  const filteredStudents = studentsWithAttempts.filter(studentWithAttempt => {
    const matchesSearch = studentWithAttempt.student.name.toLowerCase().includes(searchQuery.toLowerCase());
    const status = !studentWithAttempt.attempt ? 'not_started' : studentWithAttempt.attempt.status;
    const isIncomplete = status !== 'completed';
    
    if (showIncompleteOnly) {
      return matchesSearch && isIncomplete;
    }
    return matchesSearch;
  });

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

  if (quizLoading || studentsLoading) {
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
          {quiz.classId && (
            <Button 
              variant="outline"
              onClick={() => {
                const confirmMessage = `Generate remedial quizzes for ALL students in this class?\n\n` +
                  `This will:\n` +
                  `• Analyze learning gaps for each student\n` +
                  `• Generate personalized remedial quizzes\n` +
                  `• Only process students who have learning gaps\n` +
                  `• Reuse existing quizzes when possible\n\n` +
                  `Continue?`;
                
                if (confirm(confirmMessage)) {
                  generateBulkRemedialQuizzesMutation.mutate({ 
                    quizId: quiz.id, 
                    classId: quiz.classId 
                  });
                }
              }}
              disabled={generateBulkRemedialQuizzesMutation.isPending}
              data-testid="button-generate-bulk-remedial"
            >
              <BookOpen className="w-4 h-4 mr-2" />
              {generateBulkRemedialQuizzesMutation.isPending ? 'Generating...' : 'Generate All Remedial Quizzes'}
            </Button>
          )}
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
                <p className="text-sm text-gray-600">Total Students</p>
                <p className="text-2xl font-semibold text-gray-900" data-testid="text-total-students">
                  {studentsWithAttempts.length}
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
                  {analytics.averageScore.toFixed(1)}%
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
                  {analytics.passRate.toFixed(1)}%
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
                  {formatTime(analytics.averageTime)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Results Tabs */}
      <Tabs defaultValue="attempts" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 h-10 p-1 bg-gray-100 rounded-lg">
          <TabsTrigger 
            value="attempts" 
            className="text-sm font-medium rounded-md px-3 py-1.5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-white data-[state=active]:text-gray-900 data-[state=active]:shadow-sm text-gray-600 hover:text-gray-900"
          >
            Student Attempts
          </TabsTrigger>
          <TabsTrigger 
            value="analytics"
            className="text-sm font-medium rounded-md px-3 py-1.5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-white data-[state=active]:text-gray-900 data-[state=active]:shadow-sm text-gray-600 hover:text-gray-900"
          >
            Analytics
          </TabsTrigger>
        </TabsList>

        <TabsContent value="attempts" className="space-y-6">
          {/* Search and Filter */}
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-6">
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
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="show-incomplete" 
                  checked={showIncompleteOnly}
                  onCheckedChange={(checked) => setShowIncompleteOnly(!!checked)}
                  data-testid="checkbox-show-incomplete"
                />
                <Label htmlFor="show-incomplete" className="text-sm cursor-pointer font-medium">
                  Show incomplete only
                </Label>
              </div>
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
                      <th className="text-left p-4 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.map((studentWithAttempt) => {
                      const { student, attempt } = studentWithAttempt;
                      const status = !attempt ? 'not_started' : attempt.status;
                      
                      return (
                        <tr key={student.id} className="border-b hover:bg-gray-50" data-testid={`row-student-${student.id}`}>
                          <td className="p-4">
                            <div className="flex items-center space-x-3">
                              <div className="p-2 bg-gray-100 rounded-full">
                                <User className="w-4 h-4 text-gray-600" />
                              </div>
                              <span className="font-medium">{student.name}</span>
                            </div>
                          </td>
                          <td className="p-4">
                            <Badge 
                              variant={status === 'completed' ? 'default' : 'secondary'}
                              className={
                                status === 'completed' ? 'bg-green-100 text-green-800' : 
                                status === 'in_progress' ? 'bg-orange-100 text-orange-800' :
                                'bg-gray-100 text-gray-800'
                              }
                            >
                              {status === 'completed' ? 'Completed' : 
                               status === 'in_progress' ? 'In Progress' : 
                               'Not Started'}
                            </Badge>
                          </td>
                          <td className="p-4">
                            <div className="flex items-center space-x-2">
                              <span className="font-medium">
                                {attempt && attempt.status === 'completed' ? `${attempt.percentage.toFixed(1)}%` : '-'}
                              </span>
                              {attempt && attempt.status === 'completed' && (
                                <span className="text-sm text-gray-500">
                                  ({attempt.totalScore}/{attempt.totalPoints})
                                </span>
                              )}
                              {attempt && attempt.status === 'completed' && attempt.percentage >= (quiz.passingScore || 60) && (
                                <CheckCircle className="w-4 h-4 text-green-500" />
                              )}
                              {attempt && attempt.status === 'completed' && attempt.percentage < (quiz.passingScore || 60) && (
                                <XCircle className="w-4 h-4 text-red-500" />
                              )}
                            </div>
                          </td>
                          <td className="p-4">
                            {attempt && attempt.status === 'completed' ? formatTime(attempt.timeSpent) : '-'}
                          </td>
                          <td className="p-4">
                            {attempt ? (
                              <div className="flex items-center space-x-1 text-sm text-gray-600">
                                <Calendar className="w-3 h-3" />
                                <span>{formatDate(attempt.startedAt)}</span>
                              </div>
                            ) : (
                              <span className="text-sm text-gray-500">-</span>
                            )}
                          </td>
                          <td className="p-4">
                            {attempt && attempt.completedAt ? (
                              <div className="flex items-center space-x-1 text-sm text-gray-600">
                                <Calendar className="w-3 h-3" />
                                <span>{formatDate(attempt.completedAt)}</span>
                              </div>
                            ) : (
                              <span className="text-sm text-gray-500">-</span>
                            )}
                          </td>
                          <td className="p-4">
                            {attempt && attempt.status === 'completed' && attempt.percentage < (quiz.passingScore || 60) ? (
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => generateRemedialQuizMutation.mutate({ studentId: student.id, quizId: quiz.id })}
                                disabled={generateRemedialQuizMutation.isPending}
                                className="text-xs"
                                data-testid={`button-generate-remedial-${student.id}`}
                              >
                                <BookOpen className="w-3 h-3 mr-1" />
                                {generateRemedialQuizMutation.isPending ? 'Generating...' : 'Remedial Quiz'}
                              </Button>
                            ) : (
                              <span className="text-sm text-gray-500">-</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {filteredStudents.length === 0 && (
                  <div className="text-center py-8">
                    <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No students found</h3>
                    <p className="text-gray-600">
                      {studentsWithAttempts.length === 0 
                        ? "No students are assigned to this quiz."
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
                  {(() => {
                    const ranges = [
                      { label: '90-100%', min: 90, max: 100, color: 'bg-green-500' },
                      { label: '80-89%', min: 80, max: 89, color: 'bg-blue-500' },
                      { label: '70-79%', min: 70, max: 79, color: 'bg-orange-500' },
                      { label: 'Below 70%', min: 0, max: 69, color: 'bg-red-500' }
                    ];
                    
                    return ranges.map(range => {
                      const studentsInRange = completedAttempts.filter(attempt => 
                        attempt.percentage >= range.min && attempt.percentage <= range.max
                      ).length;
                      const percentage = completedAttempts.length > 0 ? (studentsInRange / completedAttempts.length) * 100 : 0;
                      
                      return (
                        <div key={range.label}>
                          <div className="flex justify-between text-sm mb-1">
                            <span>{range.label}</span>
                            <span>{studentsInRange} student{studentsInRange !== 1 ? 's' : ''}</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div className={`${range.color} h-2 rounded-full`} style={{ width: `${percentage}%` }}></div>
                          </div>
                        </div>
                      );
                    });
                  })()}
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
                      {analytics.totalAttempts > 0 ? ((analytics.completedAttempts / analytics.totalAttempts) * 100).toFixed(1) : '0.0'}%
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Pass Rate</span>
                    <span className="font-medium text-green-600">
                      {analytics.passRate.toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Average Time</span>
                    <span className="font-medium">
                      {formatTime(analytics.averageTime)}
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