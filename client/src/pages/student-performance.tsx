import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { 
  Users, Clock, BookOpen, TrendingUp, AlertTriangle, 
  CheckCircle, ChevronDown, ChevronRight, Target, Calendar, ArrowLeft,
  User, FileText
} from "lucide-react";
import { useLocation } from "wouter";

interface StudentPerformanceData {
  studentId: string;
  studentName: string;
  className: string;
  subject: string;
  lastAssessment: string;
  quizzesTaken: number;
  overallScore: number;
  improvement: number;
  quizAttempts: QuizAttempt[];
  strengths: ChapterStrength[];
  learningGaps: LearningGap[];
}

interface QuizAttempt {
  quizId: string;
  quizName: string;
  dateAssigned: string;
  dateCompleted: string;
  timeTaken: string;
  score: number;
  classAverageScore: number;
}

interface ChapterStrength {
  chapterId: string;
  chapterName: string;
  averageScore: number;
  questionCount: number;
}

interface LearningGap {
  chapterId: string;
  chapterName: string;
  averageScore: number;
  questionCount: number;
  objectives?: LearningObjectiveGap[];
}

interface LearningObjectiveGap {
  objectiveId: string;
  objectiveName: string;
  averageScore: number | null;
  questionCount: number;
  status: string;
}

export default function StudentPerformance() {
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [expandedGaps, setExpandedGaps] = useState<Set<string>>(new Set());
  const [, setLocation] = useLocation();

  // Get all classes
  const { data: classes = [] } = useQuery({
    queryKey: ["/api/classes"],
  });

  // Get students for selected class
  const { data: allStudents = [] } = useQuery({
    queryKey: ["/api/students"],
  });

  // Filter students by selected class
  const classStudents = selectedClassId ? 
    (allStudents as any[]).filter((student: any) => {
      // For now, we'll show all students. In a real app, you'd filter by class enrollment
      return true;
    }) : [];

  // Get student performance data
  const { data: studentPerformance, isLoading } = useQuery<StudentPerformanceData>({
    queryKey: ["/api/students", selectedStudentId, "performance"],
    enabled: !!selectedStudentId,
    queryFn: () => {
      const url = selectedClassId 
        ? `/api/students/${selectedStudentId}/performance?classId=${selectedClassId}`
        : `/api/students/${selectedStudentId}/performance`;
      return fetch(url).then(res => res.json());
    }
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

  const formatDate = (dateString: string) => {
    if (!dateString) return "Not completed";
    const date = new Date(dateString);
    const now = new Date();
    const diffInDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffInDays === 0) return "Today";
    if (diffInDays === 1) return "Yesterday";
    if (diffInDays < 7) return `${diffInDays} days ago`;
    if (diffInDays < 30) return `${Math.floor(diffInDays / 7)} weeks ago`;
    return date.toLocaleDateString();
  };

  // Show filter selection screen if no class or student selected
  if (!selectedClassId || !selectedStudentId) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Back Button */}
        <div className="flex items-center gap-4 mb-6">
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

        <Card>
          <CardHeader>
            <CardTitle className="text-xl font-semibold text-gray-900">
              Student Performance Analytics
            </CardTitle>
            <p className="text-gray-600 mt-1">
              Analyze individual student performance across quizzes and chapters
            </p>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {/* Class Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Class
                </label>
                <Select value={selectedClassId} onValueChange={(value) => {
                  setSelectedClassId(value);
                  setSelectedStudentId(""); // Reset student selection
                }}>
                  <SelectTrigger className="w-full" data-testid="select-class">
                    <SelectValue placeholder="Choose a class" />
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

              {/* Student Selection */}
              {selectedClassId && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select Student
                  </label>
                  <Select value={selectedStudentId} onValueChange={setSelectedStudentId}>
                    <SelectTrigger className="w-full" data-testid="select-student">
                      <SelectValue placeholder="Choose a student" />
                    </SelectTrigger>
                    <SelectContent>
                      {classStudents.map((student: any) => (
                        <SelectItem key={student.id} value={student.id}>
                          {student.name || `${student.firstName || ''} ${student.lastName || ''}`.trim() || student.email}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {!selectedClassId && (
                <div className="text-center py-12 text-gray-500">
                  <Users className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Select a Class First</h3>
                  <p className="text-gray-600">Choose a class to see students and their performance data</p>
                </div>
              )}

              {selectedClassId && !selectedStudentId && (
                <div className="text-center py-12 text-gray-500">
                  <User className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Select a Student</h3>
                  <p className="text-gray-600">Choose a student to view their detailed performance analytics</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
          <div className="h-48 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (!studentPerformance) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="text-center py-12 text-red-500">
          <AlertTriangle className="mx-auto h-12 w-12 mb-4" />
          <h3 className="text-lg font-medium mb-2">No Performance Data Found</h3>
          <p>Unable to load performance data for this student.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Back Button */}
      <div className="flex items-center gap-4 mb-6">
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

      {/* Header with Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Student Performance Analytics</h2>
          <p className="text-gray-600 mt-1">Detailed performance analysis for individual student</p>
        </div>
        <div className="mt-4 sm:mt-0 flex gap-4">
          <Select value={selectedClassId} onValueChange={(value) => {
            setSelectedClassId(value);
            setSelectedStudentId("");
          }}>
            <SelectTrigger className="w-48" data-testid="select-class-header">
              <SelectValue placeholder="Select Class" />
            </SelectTrigger>
            <SelectContent>
              {(classes as any[]).map((cls: any) => (
                <SelectItem key={cls.id} value={cls.id}>
                  {cls.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={selectedStudentId} onValueChange={setSelectedStudentId}>
            <SelectTrigger className="w-48" data-testid="select-student-header">
              <SelectValue placeholder="Select Student" />
            </SelectTrigger>
            <SelectContent>
              {classStudents.map((student: any) => (
                <SelectItem key={student.id} value={student.id}>
                  {student.name || `${student.firstName || ''} ${student.lastName || ''}`.trim() || student.email}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Student Overview Card */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6 mb-6">
        <div className="flex items-center space-x-4 mb-4">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
            <User className="h-8 w-8 text-blue-600" />
          </div>
          <div>
            <h4 className="text-lg font-semibold text-gray-900" data-testid="text-student-name">
              {studentPerformance.studentName}
            </h4>
            <p className="text-sm text-gray-600">
              <span className="mr-4">{studentPerformance.className}</span>
              <span className="mr-4">{studentPerformance.subject}</span>
            </p>
            <p className="text-sm text-gray-600">
              <Calendar className="w-4 h-4 inline mr-1" />
              Last assessment: {formatDate(studentPerformance.lastAssessment)}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-900" data-testid="text-quizzes-taken">
              {studentPerformance.quizzesTaken}
            </div>
            <div className="text-sm text-gray-600">Quizzes Taken</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600" data-testid="text-overall-score">
              {studentPerformance.overallScore.toFixed(1)}%
            </div>
            <div className="text-sm text-gray-600">Overall Score</div>
          </div>
          <div className="text-center">
            <div className={`text-2xl font-bold ${studentPerformance.improvement >= 0 ? 'text-green-600' : 'text-red-600'}`} data-testid="text-improvement">
              {studentPerformance.improvement >= 0 ? '+' : ''}{studentPerformance.improvement.toFixed(1)}%
            </div>
            <div className="text-sm text-gray-600">Improvement</div>
          </div>
        </div>
      </div>

      {/* Quiz Attempts Overview */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-lg font-medium text-gray-900 flex items-center">
            <FileText className="w-5 h-5 text-blue-600 mr-2" />
            Quiz Attempts
          </CardTitle>
          <p className="text-sm text-gray-600">All quizzes taken by this student with performance details</p>
        </CardHeader>
        <CardContent>
          {studentPerformance.quizAttempts.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <FileText className="w-8 h-8 mx-auto mb-2 text-gray-400" />
              <p>No quiz attempts found for this student.</p>
              <p className="text-sm mt-1">Quiz attempts will appear here once the student starts taking quizzes.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Quiz Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date Assigned
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date Completed
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Time Taken
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Student Score
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Class Average
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {studentPerformance.quizAttempts.map((quiz) => (
                    <tr key={quiz.quizId} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900" data-testid={`text-quiz-${quiz.quizId}`}>
                        {quiz.quizName}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(quiz.dateAssigned)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(quiz.dateCompleted)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {quiz.timeTaken}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Badge 
                          className={
                            quiz.score >= 70 ? "bg-green-200 text-green-800" : 
                            quiz.score >= 50 ? "bg-yellow-200 text-yellow-800" : 
                            "bg-red-200 text-red-800"
                          }
                          data-testid={`badge-score-${quiz.quizId}`}
                        >
                          {quiz.score.toFixed(1)}%
                        </Badge>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {quiz.classAverageScore.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Student Strengths */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-medium text-gray-900 flex items-center">
              <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
              Strengths
            </CardTitle>
            <p className="text-sm text-gray-600">Chapters with average score above 65%</p>
          </CardHeader>
          <CardContent>
            {studentPerformance.strengths.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                <p>No chapter strengths identified at the moment.</p>
                <p className="text-sm mt-1">Student needs to achieve 65%+ average in chapters to show strengths.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {studentPerformance.strengths.map((strength) => (
                  <div key={strength.chapterId} className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <h5 className="font-medium text-green-800" data-testid={`text-strength-${strength.chapterId}`}>
                        {strength.chapterName}
                      </h5>
                      <Badge className="bg-green-200 text-green-800">
                        {strength.averageScore.toFixed(1)}%
                      </Badge>
                    </div>
                    <div className="flex items-center mt-2 text-sm text-green-700">
                      <Target className="w-4 h-4 mr-1" />
                      <span>{strength.questionCount} question{strength.questionCount !== 1 ? 's' : ''} answered</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Learning Gaps */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-medium text-gray-900 flex items-center">
              <AlertTriangle className="w-5 h-5 text-red-600 mr-2" />
              Learning Gaps Identified
            </CardTitle>
            <p className="text-sm text-gray-600">Chapters with average score below 40%</p>
          </CardHeader>
          <CardContent>
            {studentPerformance.learningGaps.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <CheckCircle className="w-8 h-8 mx-auto mb-2 text-green-400" />
                <p>No significant learning gaps identified.</p>
                <p className="text-sm mt-1">Student is performing well across all chapters.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {studentPerformance.learningGaps.map((gap) => (
                  <Collapsible key={gap.chapterId}>
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                      <CollapsibleTrigger asChild>
                        <Button
                          variant="ghost"
                          className="w-full justify-between p-0 h-auto hover:bg-transparent"
                          onClick={() => toggleGapExpansion(gap.chapterId)}
                          data-testid={`button-expand-gap-${gap.chapterId}`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <div className="text-left">
                              <h5 className="font-medium text-red-800" data-testid={`text-gap-${gap.chapterId}`}>
                                {gap.chapterName}
                              </h5>
                              <div className="flex items-center mt-1 text-sm text-red-700">
                                <Target className="w-4 h-4 mr-1" />
                                <span>{gap.questionCount} question{gap.questionCount !== 1 ? 's' : ''} answered</span>
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Badge className="bg-red-200 text-red-800">
                                {gap.averageScore.toFixed(1)}%
                              </Badge>
                              {expandedGaps.has(gap.chapterId) ? 
                                <ChevronDown className="w-4 h-4 text-red-600" /> : 
                                <ChevronRight className="w-4 h-4 text-red-600" />
                              }
                            </div>
                          </div>
                        </Button>
                      </CollapsibleTrigger>
                      <CollapsibleContent className="mt-3">
                        <div className="border-t border-red-200 pt-3">
                          <p className="text-sm text-red-700 mb-3 font-medium">Learning Objectives:</p>
                          {gap.objectives && gap.objectives.length > 0 ? (
                            <div className="space-y-2">
                              {gap.objectives.map((objective) => (
                                <div key={objective.objectiveId} className="flex items-center justify-between text-sm">
                                  <span className="text-red-800" data-testid={`text-objective-${objective.objectiveId}`}>
                                    {objective.objectiveName}
                                  </span>
                                  <Badge 
                                    variant="outline" 
                                    className="text-xs border-red-300 text-red-700"
                                    data-testid={`badge-objective-${objective.objectiveId}`}
                                  >
                                    {objective.status}
                                  </Badge>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-sm text-red-600">No learning objectives data available</p>
                          )}
                        </div>
                      </CollapsibleContent>
                    </div>
                  </Collapsible>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}