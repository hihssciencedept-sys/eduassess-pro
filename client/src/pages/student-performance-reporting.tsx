import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { 
  Users, Clock, BookOpen, Calendar, FileText, Send, CheckCircle, 
  AlertCircle, ArrowLeft, Link as LinkIcon
} from "lucide-react";
import { useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";

interface StudentReportData {
  studentId: string;
  studentName: string;
  className: string;
  subject: string;
  quizzes: QuizReport[];
  parentEmail?: string;
  parentPhone?: string;
}

interface QuizReport {
  quizId: string;
  quizName: string;
  dateAssigned: string;
  dateCompleted: string;
  timeTaken: number; // in seconds
  studentScore: number;
  totalPoints: number; // NEW: Total possible points for the quiz
  studentPercentage: number;
  classAveragePercentage: number;
  chapters: ChapterReport[];
  remedialQuizzes?: RemedialQuizReport[]; // NEW: Linked remedial quiz results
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
  averageScore: number;
  totalQuestions: number;
  correctAnswers: number;
}

export default function StudentPerformanceReporting() {
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [selectedReportType, setSelectedReportType] = useState<string>("topical");
  const [selectedQuizId, setSelectedQuizId] = useState<string>("all");
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  // Get all classes
  const { data: classes = [] } = useQuery({
    queryKey: ["/api/classes"],
  });

  // Get students for selected class directly
  const { data: classStudents = [] } = useQuery({
    queryKey: ["/api/classes", selectedClassId, "students"],
    enabled: !!selectedClassId,
  });

  // Get quizzes for selected class when topical report is selected
  const { data: classQuizzes = [] } = useQuery({
    queryKey: ["/api/classes", selectedClassId, "quizzes"],
    enabled: !!selectedClassId && selectedReportType === "topical",
  });

  // Get detailed report data for selected student
  const { data: studentReport, isLoading } = useQuery<StudentReportData>({
    queryKey: ["/api/students", selectedStudentId, "performance-report", selectedClassId, selectedQuizId],
    queryFn: async () => {
      const url = `/api/students/${selectedStudentId}/performance-report/${selectedClassId}${selectedQuizId && selectedQuizId !== 'all' ? `?quizId=${selectedQuizId}` : ''}`;
      const response = await fetch(url);
      return response.json();
    },
    enabled: !!selectedStudentId && !!selectedClassId,
  });

  // Email sending mutation for parent notifications
  const sendParentEmailsMutation = useMutation({
    mutationFn: async (emailData: { classId: string; shareUrl: string; reportType: string }) => {
      return apiRequest("POST", "/api/reports/send-parent-notifications", emailData);
    },
    onSuccess: (response: any) => {
      toast({
        title: "Parent Notifications Sent",
        description: `Successfully sent report links to ${response.emailsSent || 'all'} parents.`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Email Sending Failed",
        description: error.message || "Failed to send notifications to parents. Please try again.",
        variant: "destructive",
      });
    },
  });





  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;
    
    if (hours > 0) {
      return `${hours}h ${minutes}m ${remainingSeconds}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${remainingSeconds}s`;
    } else {
      return `${remainingSeconds}s`;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-4 mb-4">
          <Button
            variant="ghost"
            onClick={() => setLocation("/reports")}
            className="flex items-center gap-2"
            data-testid="button-back-to-reports"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Reports
          </Button>
        </div>
        <h1 className="text-3xl font-bold text-gray-900" data-testid="text-header">
          Student Performance Reporting
        </h1>
        <p className="text-gray-600 mt-2">
          Generate detailed student performance reports for parent and student communication
        </p>
      </div>

      {/* Filters */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Filter Students</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Report Type
              </label>
              <Select value={selectedReportType} onValueChange={setSelectedReportType} data-testid="select-report-type">
                <SelectTrigger>
                  <SelectValue placeholder="Choose report type..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="topical">Topical Quiz Report</SelectItem>
                  <SelectItem value="half-year">Half Year Progress Report</SelectItem>
                  <SelectItem value="year-end">Year End Progress Report</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Class
              </label>
              <Select value={selectedClassId} onValueChange={setSelectedClassId} data-testid="select-class">
                <SelectTrigger>
                  <SelectValue placeholder="Choose a class..." />
                </SelectTrigger>
                <SelectContent>
                  {(classes as any[]).map((cls: any) => (
                    <SelectItem key={cls.id} value={cls.id}>
                      {cls.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {selectedReportType === "topical" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Quiz
                </label>
                <Select 
                  value={selectedQuizId} 
                  onValueChange={setSelectedQuizId}
                  disabled={!selectedClassId}
                  data-testid="select-quiz"
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All quizzes or choose specific..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Quizzes</SelectItem>
                    {(classQuizzes as any[]).map((quiz: any) => (
                      <SelectItem key={quiz.id} value={quiz.id}>
                        {quiz.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {selectedClassId && (classStudents as any[]).length > 0 && (
        <>
          {/* Share Link */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="text-lg font-semibold">Share Class Report</CardTitle>
              <p className="text-sm text-gray-600">
                Create a shareable link for students and parents to access individual reports
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="text-sm text-gray-600">
                  Generate a secure link where students and parents can access individual reports by entering the student's email address
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button
                    onClick={() => {
                      let shareUrl = `${window.location.origin}/shared-report/${selectedClassId}`;
                      if (selectedReportType === "topical" && selectedQuizId && selectedQuizId !== 'all') {
                        shareUrl += `?quizId=${selectedQuizId}`;
                      } else if (selectedReportType !== "topical") {
                        shareUrl += `?reportType=${selectedReportType}`;
                      }
                      
                      // Copy to clipboard
                      navigator.clipboard.writeText(shareUrl);
                      
                      toast({
                        title: "Share Link Created!",
                        description: `The shareable ${selectedReportType} report link has been copied to your clipboard.`,
                      });
                    }}
                    variant="outline"
                    data-testid="button-create-share-link"
                  >
                    <LinkIcon className="w-4 h-4 mr-2" />
                    Create Share Link
                  </Button>
                  <Button
                    onClick={() => {
                      let shareUrl = `${window.location.origin}/shared-report/${selectedClassId}`;
                      if (selectedReportType === "topical" && selectedQuizId && selectedQuizId !== 'all') {
                        shareUrl += `?quizId=${selectedQuizId}`;
                      } else if (selectedReportType !== "topical") {
                        shareUrl += `?reportType=${selectedReportType}`;
                      }
                      
                      // Copy to clipboard
                      navigator.clipboard.writeText(shareUrl);
                      
                      // Send emails to all parents in the class
                      sendParentEmailsMutation.mutate({
                        classId: selectedClassId,
                        shareUrl: shareUrl,
                        reportType: selectedReportType
                      });
                      
                      toast({
                        title: "Share Link Created!",
                        description: `The shareable ${selectedReportType} report link has been copied to your clipboard and emails are being sent to all parents.`,
                      });
                    }}
                    disabled={sendParentEmailsMutation.isPending}
                    data-testid="button-share-link-and-email"
                  >
                    <Send className="w-4 h-4 mr-2" />
                    {sendParentEmailsMutation.isPending ? "Sending Emails..." : "Create Share Link & Email Parents"}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* Student Performance Report */}
      {selectedStudentId && selectedReportType === "topical" && studentReport && !isLoading && (
        <div className="space-y-8">
          {/* Quiz Reports */}
          {studentReport.quizzes?.map((quiz) => (
            <Card key={quiz.quizId} className="border-l-4 border-l-blue-500">
              <CardHeader>
                <CardTitle className="text-xl font-bold text-gray-900 mb-2">
                  Performance Report: {studentReport.studentName}
                </CardTitle>
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">{quiz.quizName}</h3>
                  <div className="flex items-center gap-4 text-sm text-gray-600">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      <span>Assigned: {formatDate(quiz.dateAssigned)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <CheckCircle className="w-4 h-4" />
                      <span>Completed: {formatDate(quiz.dateCompleted)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      <span>Time: {formatTime(quiz.timeTaken)}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-6 text-sm text-gray-600 mt-2">
                  <span><strong>Subject:</strong> {studentReport.subject}</span>
                  <span><strong>Class:</strong> {studentReport.className}</span>
                </div>
              </CardHeader>
              <CardContent>
                {/* Quiz Score Summary */}
                <div className="grid grid-cols-3 gap-6 mb-6 p-4 bg-gray-50 rounded-lg">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">{quiz.studentScore}/{quiz.totalPoints}</div>
                    <div className="text-sm text-gray-600">Marks</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">{quiz.studentPercentage.toFixed(1)}%</div>
                    <div className="text-sm text-gray-600">Student Score</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-600">{quiz.classAveragePercentage.toFixed(1)}%</div>
                    <div className="text-sm text-gray-600">Class Average</div>
                  </div>
                </div>

                {/* Original Quiz: Chapters and Learning Objectives */}
                <div className="space-y-6">
                  <h4 className="font-semibold text-gray-900 mb-4">Original Quiz Results - Chapters Assessed:</h4>
                  {quiz.chapters?.map((chapter) => (
                    <div key={chapter.chapterId} className="border rounded-lg p-4">
                      <h5 className="font-medium text-gray-800 mb-3 flex items-center gap-2">
                        <BookOpen className="w-4 h-4" />
                        {chapter.chapterName}
                      </h5>
                      <div className="space-y-3">
                        {chapter.learningObjectives?.map((objective) => (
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

                {/* Remedial Quiz Results Section */}
                {quiz.remedialQuizzes && quiz.remedialQuizzes.length > 0 && (
                  <div className="space-y-6 mt-8 pt-8 border-t-2 border-gray-200">
                    <div className="flex items-center gap-2 mb-6">
                      <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                      <h4 className="font-semibold text-gray-900 text-lg">Remedial Quiz Results & Learning Gap Analysis</h4>
                    </div>
                    
                    {quiz.remedialQuizzes.map((remedialQuiz, index) => (
                      <div key={remedialQuiz.quizId} className="border-2 border-purple-200 rounded-lg p-4 bg-purple-50">
                        <div className="flex items-center justify-between mb-4">
                          <h5 className="font-medium text-purple-900 text-lg">{remedialQuiz.quizName}</h5>
                          <Badge variant={remedialQuiz.status === 'completed' ? 'default' : 'secondary'} data-testid={`badge-remedial-status-${index}`}>
                            {remedialQuiz.status === 'completed' ? 'Completed' : 'Assigned'}
                          </Badge>
                        </div>

                        {remedialQuiz.status === 'completed' ? (
                          <>
                            {/* Remedial Quiz Score Summary */}
                            <div className="grid grid-cols-3 gap-4 mb-6 p-4 bg-white rounded-lg border border-purple-200">
                              <div className="text-center">
                                <div className="text-xl font-bold text-purple-600">{remedialQuiz.studentScore}/{remedialQuiz.totalPoints}</div>
                                <div className="text-xs text-gray-600">Remedial Score</div>
                              </div>
                              <div className="text-center">
                                <div className="text-xl font-bold text-purple-600">{remedialQuiz.studentPercentage.toFixed(1)}%</div>
                                <div className="text-xs text-gray-600">Remedial Percentage</div>
                              </div>
                              <div className="text-center">
                                <div className="text-xs text-gray-600">Completed:</div>
                                <div className="text-sm font-medium">{formatDate(remedialQuiz.dateCompleted)}</div>
                              </div>
                            </div>

                            {/* Learning Gap Closure Analysis */}
                            {remedialQuiz.gapAnalysis && (
                              <div className="bg-white rounded-lg p-4 border border-purple-200 mb-4">
                                <div className="flex items-center gap-2 mb-3">
                                  <div className={`w-3 h-3 rounded-full ${remedialQuiz.learningGapsClosed ? 'bg-green-500' : 'bg-yellow-500'}`}></div>
                                  <h6 className="font-semibold text-gray-900">Learning Gap Analysis</h6>
                                </div>
                                
                                <div className={`p-3 rounded-lg mb-3 ${
                                  remedialQuiz.learningGapsClosed ? 'bg-green-50 border border-green-200' : 'bg-yellow-50 border border-yellow-200'
                                }`}>
                                  <p className={`font-medium ${remedialQuiz.learningGapsClosed ? 'text-green-800' : 'text-yellow-800'}`}>
                                    {remedialQuiz.gapAnalysis.overallMessage}
                                  </p>
                                </div>

                                {/* Summary Statistics */}
                                <div className="grid grid-cols-4 gap-3 text-center text-xs">
                                  <div className="bg-green-100 p-2 rounded">
                                    <div className="font-bold text-green-800">{remedialQuiz.gapAnalysis.summary?.masteryAchieved || 0}</div>
                                    <div className="text-green-600">Mastered</div>
                                  </div>
                                  <div className="bg-blue-100 p-2 rounded">
                                    <div className="font-bold text-blue-800">{remedialQuiz.gapAnalysis.summary?.improved || 0}</div>
                                    <div className="text-blue-600">Improved</div>
                                  </div>
                                  <div className="bg-red-100 p-2 rounded">
                                    <div className="font-bold text-red-800">{remedialQuiz.gapAnalysis.summary?.persistentGaps || 0}</div>
                                    <div className="text-red-600">Need Focus</div>
                                  </div>
                                  <div className="bg-purple-100 p-2 rounded">
                                    <div className="font-bold text-purple-800">{remedialQuiz.gapAnalysis.summary?.improvementRate || 0}%</div>
                                    <div className="text-purple-600">Overall</div>
                                  </div>
                                </div>
                              </div>
                            )}

                            {/* Remedial Quiz Learning Objectives */}
                            <div className="space-y-3">
                              <h6 className="font-medium text-gray-800">Remedial Quiz Performance by Learning Objective:</h6>
                              {remedialQuiz.chapters?.map((chapter) => (
                                <div key={chapter.chapterId} className="bg-white border border-purple-200 rounded-lg p-3">
                                  <h6 className="font-medium text-gray-800 mb-2 text-sm flex items-center gap-2">
                                    <BookOpen className="w-3 h-3" />
                                    {chapter.chapterName}
                                  </h6>
                                  <div className="space-y-2">
                                    {chapter.learningObjectives?.map((objective) => (
                                      <div key={objective.objectiveId} className="flex items-center justify-between p-2 bg-gray-50 border rounded text-sm">
                                        <div className="flex-1">
                                          <div className="font-medium text-xs text-gray-800">{objective.objectiveName}</div>
                                          <div className="text-xs text-gray-500">
                                            {objective.correctAnswers} of {objective.totalQuestions} questions correct
                                          </div>
                                        </div>
                                        <div className="text-right">
                                          <div className={`text-sm font-bold ${
                                            objective.averageScore >= 80 ? 'text-green-600' : 
                                            objective.averageScore >= 60 ? 'text-yellow-600' : 'text-red-600'
                                          }`}>
                                            {objective.averageScore.toFixed(1)}%
                                          </div>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </>
                        ) : (
                          <div className="text-center py-4">
                            <AlertCircle className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
                            <p className="text-gray-600 text-sm">Remedial quiz has been assigned but not yet completed.</p>
                            <p className="text-xs text-gray-500 mt-1">Gap analysis will be available after completion.</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Progress Reports Placeholder */}
      {selectedStudentId && (selectedReportType === "half-year" || selectedReportType === "year-end") && (
        <Card>
          <CardContent className="py-8">
            <div className="text-center">
              <FileText className="w-12 h-12 text-blue-500 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {selectedReportType === "half-year" ? "Half Year Progress Report" : "Year End Progress Report"}
              </h3>
              <p className="text-gray-600">
                {selectedReportType === "half-year" 
                  ? "This feature will show comprehensive half-year learning progress analysis."
                  : "This feature will show comprehensive year-end learning progress analysis."}
              </p>
              <p className="text-sm text-gray-500 mt-2">Coming soon...</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Loading State */}
      {selectedStudentId && selectedReportType === "topical" && isLoading && (
        <Card>
          <CardContent className="py-8">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-gray-600">Loading student performance report...</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* No Data State */}
      {selectedStudentId && selectedReportType === "topical" && !isLoading && !studentReport && (
        <Card>
          <CardContent className="py-8">
            <div className="text-center">
              <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Performance Data Available</h3>
              <p className="text-gray-600">This student hasn't completed any quizzes yet.</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}