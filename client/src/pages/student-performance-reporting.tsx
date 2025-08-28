import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { 
  Users, Clock, BookOpen, Mail, ChevronLeft, ChevronRight, 
  Calendar, FileText, Send, CheckCircle, AlertCircle, User,
  ArrowLeft, MessageCircle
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
  studentPercentage: number;
  classAveragePercentage: number;
  chapters: ChapterReport[];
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
  const [selectedStudents, setSelectedStudents] = useState<Set<string>>(new Set());
  const [selectedReportType, setSelectedReportType] = useState<string>("topical");
  const [selectedQuizId, setSelectedQuizId] = useState<string>("all");
  const [currentStudentIndex, setCurrentStudentIndex] = useState(0);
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

  // Email sending mutation
  const sendEmailMutation = useMutation({
    mutationFn: async (emailData: { studentIds: string[]; recipients: 'students' | 'parents' | 'both' }) => {
      const response = await apiRequest("POST", "/api/reports/send-email", emailData);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Reports Sent Successfully",
        description: "Performance reports have been sent via email.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to send reports. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleStudentSelect = (studentId: string) => {
    setSelectedStudentId(studentId);
    const index = (classStudents as any[]).findIndex((s: any) => s.id === studentId);
    setCurrentStudentIndex(index);
  };

  const navigateStudent = (direction: 'prev' | 'next') => {
    const newIndex = direction === 'prev' 
      ? Math.max(0, currentStudentIndex - 1)
      : Math.min((classStudents as any[]).length - 1, currentStudentIndex + 1);
    
    if (newIndex !== currentStudentIndex) {
      setCurrentStudentIndex(newIndex);
      setSelectedStudentId((classStudents as any[])[newIndex]?.id);
    }
  };

  const handleStudentSelection = (studentId: string, checked: boolean) => {
    const newSelected = new Set(selectedStudents);
    if (checked) {
      newSelected.add(studentId);
    } else {
      newSelected.delete(studentId);
    }
    setSelectedStudents(newSelected);
  };

  const handleMassSelect = (selectAll: boolean) => {
    if (selectAll) {
      setSelectedStudents(new Set((classStudents as any[]).map((s: any) => s.id)));
    } else {
      setSelectedStudents(new Set());
    }
  };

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
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Student
              </label>
              <Select 
                value={selectedStudentId} 
                onValueChange={handleStudentSelect}
                disabled={!selectedClassId}
                data-testid="select-student"
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose a student..." />
                </SelectTrigger>
                <SelectContent>
                  {(classStudents as any[]).map((student: any) => (
                    <SelectItem key={student.id} value={student.id}>
                      {student.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {selectedClassId && (classStudents as any[]).length > 0 && (
        <>
          {/* Student Navigation & Email Actions */}
          <Card className="mb-8">
            <CardContent className="py-4">
              <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                {/* Student Navigation */}
                {selectedStudentId && (
                  <div className="flex items-center gap-4">
                    <Button
                      variant="outline"
                      onClick={() => navigateStudent('prev')}
                      disabled={currentStudentIndex === 0}
                      data-testid="button-prev-student"
                    >
                      <ChevronLeft className="w-4 h-4 mr-2" />
                      Previous Student
                    </Button>
                    <span className="text-sm text-gray-600">
                      Student {currentStudentIndex + 1} of {(classStudents as any[]).length}
                    </span>
                    <Button
                      variant="outline"
                      onClick={() => navigateStudent('next')}
                      disabled={currentStudentIndex === (classStudents as any[]).length - 1}
                      data-testid="button-next-student"
                    >
                      Next Student
                      <ChevronRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                )}

                {/* Email Actions */}
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={selectedStudents.size === (classStudents as any[]).length}
                      onCheckedChange={handleMassSelect}
                      data-testid="checkbox-select-all"
                    />
                    <label className="text-sm font-medium">Select All Students</label>
                  </div>
                  <Button
                    onClick={() => sendEmailMutation.mutate({ 
                      studentIds: Array.from(selectedStudents), 
                      recipients: 'students' 
                    })}
                    disabled={selectedStudents.size === 0 || sendEmailMutation.isPending}
                    data-testid="button-email-students"
                  >
                    <Mail className="w-4 h-4 mr-2" />
                    Email Students ({selectedStudents.size})
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => sendEmailMutation.mutate({ 
                      studentIds: Array.from(selectedStudents), 
                      recipients: 'parents' 
                    })}
                    disabled={selectedStudents.size === 0 || sendEmailMutation.isPending}
                    data-testid="button-email-parents"
                  >
                    <MessageCircle className="w-4 h-4 mr-2" />
                    Email Parents ({selectedStudents.size})
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Student List with Selection */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="text-lg font-semibold">Students in {(classes as any[]).find((c: any) => c.id === selectedClassId)?.name}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {(classStudents as any[]).map((student: any) => (
                  <div
                    key={student.id}
                    className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                      selectedStudentId === student.id 
                        ? 'border-blue-500 bg-blue-50' 
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    onClick={() => handleStudentSelect(student.id)}
                    data-testid={`card-student-${student.id}`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-gray-400" />
                        <span className="font-medium text-sm">{student.name}</span>
                      </div>
                      <Checkbox
                        checked={selectedStudents.has(student.id)}
                        onCheckedChange={(checked) => handleStudentSelection(student.id, checked as boolean)}
                        onClick={(e) => e.stopPropagation()}
                        data-testid={`checkbox-student-${student.id}`}
                      />
                    </div>
                    <div className="text-xs text-gray-500">
                      {student.email}
                    </div>
                    {student.parentEmail && (
                      <div className="text-xs text-green-600 mt-1">
                        Parent: {student.parentEmail}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* Student Performance Report */}
      {selectedStudentId && selectedReportType === "topical" && studentReport && !isLoading && (
        <div className="space-y-8">
          {/* Student Info Header */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-xl font-bold text-gray-900">
                  Performance Report: {studentReport.studentName}
                </CardTitle>
                <Badge variant="secondary">{studentReport.className}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-blue-600">{studentReport.quizzes?.length || 0}</div>
                  <div className="text-sm text-gray-600">Quizzes Taken</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-green-600">
                    {studentReport.quizzes?.length > 0 
                      ? (studentReport.quizzes.reduce((acc, q) => acc + q.studentPercentage, 0) / studentReport.quizzes.length).toFixed(1)
                      : '0.0'}%
                  </div>
                  <div className="text-sm text-gray-600">Average Score</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-purple-600">{studentReport.subject}</div>
                  <div className="text-sm text-gray-600">Subject</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-orange-600">
                    {studentReport.quizzes?.length > 0 
                      ? Math.floor(studentReport.quizzes.reduce((acc, q) => acc + q.timeTaken, 0) / 60)
                      : 0} min
                  </div>
                  <div className="text-sm text-gray-600">Total Study Time</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quiz Reports */}
          {studentReport.quizzes?.map((quiz) => (
            <Card key={quiz.quizId} className="border-l-4 border-l-blue-500">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-semibold">{quiz.quizName}</CardTitle>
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
              </CardHeader>
              <CardContent>
                {/* Quiz Score Summary */}
                <div className="grid grid-cols-3 gap-6 mb-6 p-4 bg-gray-50 rounded-lg">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">{quiz.studentScore}</div>
                    <div className="text-sm text-gray-600">Points Earned</div>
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

                {/* Chapters and Learning Objectives */}
                <div className="space-y-6">
                  <h4 className="font-semibold text-gray-900 mb-4">Chapters Assessed in This Quiz:</h4>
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