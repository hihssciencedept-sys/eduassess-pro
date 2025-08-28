import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { 
  Calendar, CheckCircle, Clock, BookOpen, User,
  AlertCircle, ArrowLeft
} from "lucide-react";
import { Link } from "wouter";

interface StudentReportData {
  studentId: string;
  studentName: string;
  className: string;
  subject: string;
  quizzes: QuizReport[];
}

interface QuizReport {
  quizId: string;
  quizName: string;
  dateAssigned: string;
  dateCompleted: string;
  timeTaken: number;
  studentScore: number;
  totalPoints: number;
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
  correctAnswers: number;
  totalQuestions: number;
  averageScore: number;
}

export default function SharedReport() {
  const [, params] = useRoute("/shared-report/:classId");
  const [studentEmail, setStudentEmail] = useState("");
  const [accessAttempted, setAccessAttempted] = useState(false);
  const { toast } = useToast();

  const classId = params?.classId;
  const urlParams = new URLSearchParams(window.location.search);
  const quizId = urlParams.get("quizId");

  // Get student report when email is provided
  const { data: studentReport, isLoading, error } = useQuery<StudentReportData>({
    queryKey: ["/api/shared-report", classId, studentEmail, quizId],
    queryFn: async () => {
      const url = `/api/shared-report/${classId}?email=${encodeURIComponent(studentEmail)}${quizId ? `&quizId=${quizId}` : ''}`;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('Student not found or access denied');
      }
      return response.json();
    },
    enabled: !!classId && !!studentEmail && accessAttempted,
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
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
        <Link href="/">
          <Button variant="outline" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Main
          </Button>
        </Link>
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