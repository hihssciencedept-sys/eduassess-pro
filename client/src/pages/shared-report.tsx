import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useToast } from "@/hooks/use-toast";
import { 
  Calendar, CheckCircle, Clock, BookOpen, User,
  AlertCircle, ArrowLeft, Trophy, AlertTriangle, ChevronDown,
  Target, BarChart3
} from "lucide-react";
import { Link } from "wouter";

interface StudentReportData {
  studentId: string;
  studentName: string;
  className: string;
  subject: string;
  lastAssessment?: string;
  quizzesTaken?: number;
  overallScore?: number;
  improvement?: number;
  classAverageScore?: number;
  quizzes?: QuizReport[];
  quizAttempts?: QuizReport[];
  overview?: StudentOverview;
  strengths?: ChapterStrength[];
  learningGaps?: LearningGap[];
}

interface StudentOverview {
  quizzesTaken: number;
  averageScore: number;
  classAverageScore: number;
  learningGapsCount: number;
}

interface QuizReport {
  quizId: string;
  quizName: string;
  dateAssigned?: string;
  dateCompleted: string;
  timeTaken?: number;
  studentScore?: number;
  totalPoints?: number;
  marks?: string; // "12/24" format
  percentage?: number;
  studentPercentage?: number;
  score?: number;
  classAverageScore?: number;
  classAveragePercentage?: number;
  chapters?: ChapterReport[];
  remedialQuizzes?: RemedialQuizReport[]; // NEW: Linked remedial quiz results
  gapClosureComment?: string; // NEW: Gap closure analysis comment
  gapClosureStatus?: "learning_gaps_closed" | "needs_improvement"; // NEW: Gap closure status
}

interface RemedialQuizReport {
  quizId: string;
  quizName: string;
  status: "assigned" | "completed";
  dateAssigned: string;
  dateCompleted: string | null;
  timeTaken: number;
  studentScore: number;
  totalPoints: number;
  studentPercentage: number;
  chapters: ChapterReport[];
  learningGapsClosed: boolean;
  gapAnalysis: {
    overallGapsClosed: boolean;
    overallMessage: string;
    totalObjectives: number;
    closedGaps: number;
    improvedObjectives: Array<{
      objectiveId: string;
      objectiveName: string;
      originalScore: number;
      remedialScore: number;
      improvement: number;
      status: string;
    }>;
    persistentGaps: Array<{
      objectiveId: string;
      objectiveName: string;
      originalScore: number;
      remedialScore: number;
      improvement: number;
      status: string;
    }>;
    newMasteries: Array<{
      objectiveId: string;
      objectiveName: string;
      originalScore: number;
      remedialScore: number;
      improvement: number;
      status: string;
    }>;
    summary: {
      masteryAchieved: number;
      improved: number;
      persistentGaps: number;
      improvementRate: number;
    };
  };
}

interface ChapterReport {
  chapterId: string;
  chapterName: string;
  learningObjectives: LearningObjectiveReport[];
}

interface LearningObjectiveReport {
  objectiveId: string;
  objectiveName: string;
  correctAnswers: number;
  totalQuestions: number;
  averageScore: number;
}

interface ChapterStrength {
  chapterId: string;
  chapterName: string;
  averageScore: number;
  quizCount: number;
}

interface LearningGap {
  chapterId: string;
  chapterName: string;
  averageScore: number;
  questionCount: number;
  learningObjectives?: LearningObjectiveGap[];
  objectives?: LearningObjectiveGap[];
}

interface LearningObjectiveGap {
  objectiveId: string;
  objectiveName: string;
  averageScore: number;
  questionCount?: number;
  questionsAnswered?: number;
  status?: string;
}

export default function SharedReport() {
  const [, params] = useRoute("/shared-report/:classId");
  const [studentEmail, setStudentEmail] = useState("");
  const [accessAttempted, setAccessAttempted] = useState(false);
  const [expandedGaps, setExpandedGaps] = useState<Set<string>>(new Set());
  const { toast } = useToast();

  const classId = params?.classId;
  const urlParams = new URLSearchParams(window.location.search);
  const quizId = urlParams.get("quizId");
  const urlReportType = urlParams.get("reportType") as "half-year" | "year-end" | null;
  
  // Set report type based on URL parameter
  const initialReportType = urlReportType || "half-year";
  const [reportType, setReportType] = useState<"half-year" | "year-end">(initialReportType);

  // Get student report when email is provided
  const { data: studentReport, isLoading, error } = useQuery<StudentReportData>({
    queryKey: ["/api/shared-report", classId, studentEmail, quizId, reportType],
    queryFn: async () => {
      let url = `/api/shared-report/${classId}?email=${encodeURIComponent(studentEmail)}`;
      if (quizId) {
        url += `&quizId=${quizId}`;
      }
      if (urlReportType) {
        url += `&reportType=${urlReportType}`;
      }
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('Student not found or access denied');
      }
      return response.json();
    },
    enabled: !!classId && !!studentEmail && accessAttempted,
  });

  const toggleGapExpansion = (chapterId: string) => {
    const newExpanded = new Set(expandedGaps);
    if (newExpanded.has(chapterId)) {
      newExpanded.delete(chapterId);
    } else {
      newExpanded.add(chapterId);
    }
    setExpandedGaps(newExpanded);
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString || dateString === '1970-01-01T00:00:00.000Z') {
      return '—'; // Show dash for missing or invalid dates
    }
    const date = new Date(dateString);
    if (date.getFullYear() === 1970) {
      return '—'; // Show dash for epoch dates
    }
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getPerformanceBadge = (percentage: number) => {
    if (percentage >= 80) return <Badge className="bg-green-100 text-green-800">Excellent</Badge>;
    if (percentage >= 70) return <Badge className="bg-blue-100 text-blue-800">Good</Badge>;
    if (percentage >= 60) return <Badge className="bg-yellow-100 text-yellow-800">Average</Badge>;
    return <Badge className="bg-red-100 text-red-800">Needs Improvement</Badge>;
  };

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  };

  const handleAccessReport = () => {
    if (!studentEmail.trim()) {
      toast({
        title: "Email Required",
        description: "Please enter the student's email address to access the report.",
        variant: "destructive"
      });
      return;
    }
    setAccessAttempted(true);
  };

  return (
    <div className="container mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Student Performance Report</h1>
      </div>

      {/* Access Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Access Your Report</CardTitle>
          <p className="text-sm text-gray-600">
            Enter your email address to view your individual performance report
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="studentEmail">Student Email Address</Label>
            <div className="flex gap-2 mt-1">
              <Input
                id="studentEmail"
                type="email"
                placeholder="Enter student email address"
                value={studentEmail}
                onChange={(e) => setStudentEmail(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAccessReport()}
                data-testid="input-student-email"
              />
              <Button 
                onClick={handleAccessReport}
                disabled={isLoading}
                data-testid="button-access-report"
              >
                {isLoading ? "Loading..." : "Access Report"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Error State */}
      {error && accessAttempted && (
        <Card>
          <CardContent className="py-8">
            <div className="text-center">
              <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Access Denied</h3>
              <p className="text-gray-600">
                Student not found in this class or invalid email address. Please check the email and try again.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Student Performance Report */}
      {studentReport && !isLoading && (
        <div className="space-y-6">
          {/* Report Title */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Calendar className="h-5 w-5 mr-2" />
{quizId ? "Quiz" : urlReportType === "year-end" ? "Year-End" : "Half-Year"} Performance Report - {studentReport.studentName}
              </CardTitle>
            </CardHeader>
          </Card>

          {/* Student Overview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <User className="h-5 w-5 mr-2 text-indigo-600" />
                Student Overview
              </CardTitle>
            </CardHeader>
            <CardContent>
              {quizId ? (
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-900">
                    {studentReport.studentName}
                  </div>
                  <div className="text-lg text-gray-600 mt-2">
                    {studentReport.className} • {studentReport.subject}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-900">
                      {studentReport.studentName}
                    </div>
                    <div className="text-sm text-gray-600">
                      {studentReport.className} • {studentReport.subject}
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">
                      {studentReport.quizzesTaken || (studentReport.quizAttempts && studentReport.quizAttempts.length) || (studentReport.quizzes && studentReport.quizzes.length) || 0}
                    </div>
                    <div className="text-sm text-gray-600">Quizzes Taken</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">
                      {studentReport.overallScore || studentReport.overview?.averageScore || 0}%
                    </div>
                    <div className="text-sm text-gray-600">
                      Average Score (Class: {studentReport.classAverageScore || studentReport.overview?.classAverageScore || 0}%)
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-red-600">
                      {studentReport.learningGaps?.length || 0}
                    </div>
                    <div className="text-sm text-gray-600">Learning Gaps</div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quiz Performance Details */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <BarChart3 className="h-5 w-5 mr-2 text-blue-600" />
{quizId ? "Quiz" : urlReportType === "year-end" ? "Annual" : "Half-Year"} Performance Details
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Quiz Name
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Marks
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Score
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Class Average
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Date Completed
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Performance
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {(studentReport.quizAttempts || studentReport.quizzes || []).map((quiz) => (
                      <>
                        {/* Original Quiz Row */}
                        <tr key={quiz.quizId} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            <div className="flex items-center space-x-2">
                              <span>{quiz.quizName}</span>
                              {quiz.remedialQuizzes && quiz.remedialQuizzes.length > 0 && (
                                <Badge variant="outline" className="text-xs">
                                  Original
                                </Badge>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {quiz.marks || `${quiz.studentScore || 0}/${quiz.totalPoints || 0}`}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            <span className={`font-semibold ${
                              (quiz.score || quiz.percentage || quiz.studentPercentage || 0) >= 80 ? 'text-green-600' :
                              (quiz.score || quiz.percentage || quiz.studentPercentage || 0) >= 70 ? 'text-blue-600' :
                              (quiz.score || quiz.percentage || quiz.studentPercentage || 0) >= 60 ? 'text-yellow-600' : 'text-red-600'
                            }`}>
                              {quiz.score || quiz.percentage || quiz.studentPercentage || 0}%
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {quiz.classAverageScore || quiz.classAveragePercentage || 0}%
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {formatDate(quiz.dateCompleted)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {getPerformanceBadge(quiz.score || quiz.percentage || quiz.studentPercentage || 0)}
                          </td>
                        </tr>

                        {/* Remedial Quiz Rows */}
                        {quiz.remedialQuizzes && quiz.remedialQuizzes.map((remedialQuiz: any, index: number) => (
                          <tr key={`${quiz.quizId}-remedial-${index}`} className="bg-purple-50 hover:bg-purple-100">
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              <div className="flex items-center space-x-2 pl-4">
                                <span className="text-purple-600">↳</span>
                                <span className="text-purple-800">{remedialQuiz.quizName}</span>
                                <Badge variant="secondary" className="text-xs bg-purple-200 text-purple-800">
                                  Remedial
                                </Badge>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {remedialQuiz.status === 'completed' ? `${remedialQuiz.studentScore ?? 0}/${remedialQuiz.totalPoints ?? 0}` : <span className="text-gray-500 italic">Not Started</span>}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              <span className={`font-semibold ${
                                remedialQuiz.status === 'completed' ? (
                                  (remedialQuiz.studentPercentage ?? 0) >= 80 ? 'text-green-600' :
                                  (remedialQuiz.studentPercentage ?? 0) >= 70 ? 'text-blue-600' :
                                  (remedialQuiz.studentPercentage ?? 0) >= 60 ? 'text-yellow-600' : 'text-red-600'
                                ) : 'text-gray-500'
                              }`}>
                                {remedialQuiz.status === 'completed' ? `${remedialQuiz.studentPercentage ?? 0}%` : <span className="italic">Assigned</span>}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              -
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {remedialQuiz.status === 'completed' ? formatDate(remedialQuiz.dateCompleted) : formatDate(remedialQuiz.dateAssigned)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              {remedialQuiz.status === 'completed' ? getPerformanceBadge(remedialQuiz.studentPercentage ?? 0) : <Badge className="bg-gray-100 text-gray-600">Pending</Badge>}
                            </td>
                          </tr>
                        ))}

                        {/* Gap Closure Analysis Row */}
                        {quiz.gapClosureComment && (
                          <tr key={`${quiz.quizId}-analysis`} className="bg-blue-50">
                            <td colSpan={6} className="px-6 py-3">
                              <div className="flex items-start space-x-3">
                                <div className={`flex-shrink-0 w-2 h-2 rounded-full mt-2 ${
                                  quiz.gapClosureStatus === 'learning_gaps_closed' ? 'bg-green-500' : 'bg-red-500'
                                }`}></div>
                                <div className="flex-1">
                                  <div className="text-sm font-medium text-gray-900 mb-1">
                                    Learning Gap Analysis
                                  </div>
                                  <div className="text-sm text-gray-700">
                                    {quiz.gapClosureComment}
                                  </div>
                                  {quiz.remedialQuizzes && quiz.remedialQuizzes.length > 0 && (
                                    <div className="text-xs text-gray-600 mt-1">
                                      Improvement: {Math.max(...quiz.remedialQuizzes.map((rq: any) => rq.score)) - (quiz.score || quiz.percentage || quiz.studentPercentage || 0)}% 
                                      ({quiz.remedialQuizzes.length} remedial assessment{quiz.remedialQuizzes.length !== 1 ? 's' : ''} completed)
                                    </div>
                                  )}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Strengths */}
          {studentReport.strengths && studentReport.strengths.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Trophy className="h-5 w-5 mr-2 text-green-600" />
                  Student Strengths
                  <Badge variant="secondary" className="ml-2">
                    Chapters scoring &gt;65%
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {studentReport.strengths.map((strength) => (
                    <div key={strength.chapterId} className="p-4 bg-green-50 rounded-lg border border-green-200">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-semibold text-green-800">{strength.chapterName}</h4>
                        <CheckCircle className="h-5 w-5 text-green-600" />
                      </div>
                      <div className="text-2xl font-bold text-green-600 mb-1">
                        {strength.averageScore}%
                      </div>
                      <div className="text-sm text-green-700">
                        Based on {strength.quizCount} quiz{strength.quizCount !== 1 ? 'es' : ''}
                      </div>
                      <Progress value={strength.averageScore} className="mt-2 h-2" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Learning Gaps */}
          {studentReport.learningGaps && studentReport.learningGaps.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <AlertTriangle className="h-5 w-5 mr-2 text-red-600" />
                  Learning Gaps Identified
                  <Badge variant="destructive" className="ml-2">
                    Chapters scoring &lt;40%
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {studentReport.learningGaps.map((gap) => (
                    <Collapsible key={gap.chapterId}>
                      <CollapsibleTrigger
                        className="w-full"
                        onClick={() => toggleGapExpansion(gap.chapterId)}
                      >
                        <div className="p-4 bg-red-50 rounded-lg border border-red-200 hover:bg-red-100 transition-colors">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                              <AlertTriangle className="h-5 w-5 text-red-600" />
                              <div className="text-left">
                                <h4 className="font-semibold text-red-800">{gap.chapterName}</h4>
                                <div className="text-sm text-red-700">
                                  Average Score: {gap.averageScore}% • {(gap.objectives || gap.learningObjectives || []).length} Learning Objectives
                                </div>
                              </div>
                            </div>
                            <ChevronDown className={`h-5 w-5 text-red-600 transform transition-transform ${
                              expandedGaps.has(gap.chapterId) ? 'rotate-180' : ''
                            }`} />
                          </div>
                          <Progress value={gap.averageScore} className="mt-3 h-2" />
                        </div>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <div className="mt-2 p-4 bg-white border border-red-200 rounded-lg">
                          <h5 className="font-medium text-gray-900 mb-3 flex items-center">
                            <Target className="h-4 w-4 mr-2" />
                            Learning Objectives Breakdown
                          </h5>
                          <div className="space-y-3">
                            {(gap.objectives || gap.learningObjectives || []).map((objective) => (
                              <div key={objective.objectiveId} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                                <div className="flex-1">
                                  <div className="font-medium text-gray-900">{objective.objectiveName}</div>
                                  <div className="text-sm text-gray-600">
                                    {objective.questionCount || objective.questionsAnswered || 0} questions answered
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className={`text-lg font-bold ${
                                    (objective.averageScore || 0) >= 60 ? 'text-yellow-600' :
                                    (objective.averageScore || 0) >= 40 ? 'text-orange-600' : 'text-red-600'
                                  }`}>
                                    {objective.status || `${objective.averageScore || 0}%`}
                                  </div>
                                  <div className="w-20">
                                    <Progress value={objective.averageScore || 0} className="h-2" />
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </CollapsibleContent>
                    </Collapsible>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Legacy Quiz Details for backward compatibility - Only show for topical reports */}
          {quizId && studentReport.quizzes && studentReport.quizzes.some(quiz => quiz.chapters) && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <BookOpen className="h-5 w-5 mr-2" />
                  Detailed Quiz Analysis
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {(studentReport.quizzes || studentReport.quizAttempts || []).filter(quiz => quiz.chapters).map((quiz) => (
                    <div key={quiz.quizId} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold">{quiz.quizName}</h3>
                        <div className="flex items-center gap-4 text-sm text-gray-600">
                          {quiz.dateAssigned && (
                            <div className="flex items-center gap-1">
                              <Calendar className="w-4 h-4" />
                              <span>Assigned: {formatDate(quiz.dateAssigned)}</span>
                            </div>
                          )}
                          <div className="flex items-center gap-1">
                            <CheckCircle className="w-4 h-4" />
                            <span>Completed: {formatDate(quiz.dateCompleted)}</span>
                          </div>
                          {quiz.timeTaken && (
                            <div className="flex items-center gap-1">
                              <Clock className="w-4 h-4" />
                              <span>Time: {formatTime(quiz.timeTaken)}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Quiz Score Summary */}
                      <div className="grid grid-cols-3 gap-6 mb-6 p-4 bg-gray-50 rounded-lg">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-blue-600">
                            {quiz.marks || `${quiz.studentScore || 0}/${quiz.totalPoints || 0}`}
                          </div>
                          <div className="text-sm text-gray-600">Marks</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-green-600">
                            {(quiz.percentage || quiz.studentPercentage || 0).toFixed(1)}%
                          </div>
                          <div className="text-sm text-gray-600">Student Score</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-purple-600">
                            {(quiz.classAveragePercentage || quiz.classAverageScore || 0).toFixed(1)}%
                          </div>
                          <div className="text-sm text-gray-600">Class Average</div>
                        </div>
                      </div>

                      {/* Chapters and Learning Objectives */}
                      {quiz.chapters && quiz.chapters.length > 0 && (
                        <div className="space-y-4">
                          <h4 className="font-semibold text-gray-900">Chapters Assessed in This Quiz:</h4>
                          {quiz.chapters.map((chapter) => (
                            <div key={chapter.chapterId} className="border rounded-lg p-4">
                              <h5 className="font-medium text-gray-800 mb-3 flex items-center gap-2">
                                <BookOpen className="w-4 h-4" />
                                {chapter.chapterName}
                              </h5>
                              <div className="space-y-3">
                                {chapter.learningObjectives.map((objective) => (
                                  <div key={objective.objectiveId} className="flex items-center justify-between p-3 bg-white border rounded">
                                    <div className="flex-1">
                                      <div className="font-medium text-sm text-gray-800">{objective.objectiveName}</div>
                                      <div className="text-xs text-gray-500">
                                        {objective.correctAnswers} of {objective.totalQuestions} questions correct
                                      </div>
                                    </div>
                                    <div className="text-right">
                                      <div className={`text-lg font-bold ${
                                        objective.averageScore >= 80 ? 'text-green-600' : 
                                        objective.averageScore >= 60 ? 'text-yellow-600' : 'text-red-600'
                                      }`}>
                                        {objective.averageScore.toFixed(1)}%
                                      </div>
                                      <div className="text-xs text-gray-500">
                                        {objective.averageScore >= 80 ? 'Strong' : 
                                         objective.averageScore >= 60 ? 'Good' : 'Needs Work'}
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Loading State */}
      {isLoading && accessAttempted && (
        <Card>
          <CardContent className="py-8">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-gray-600">Loading student performance report...</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}