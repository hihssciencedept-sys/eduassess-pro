import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { 
  Users, Clock, BookOpen, TrendingUp, AlertTriangle, 
  CheckCircle, ChevronDown, ChevronRight, Target, Calendar, ArrowLeft
} from "lucide-react";
import { useLocation } from "wouter";

interface ClassPerformanceData {
  classId: string;
  className: string;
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
  submissionCount: number;
  totalStudents: number;
  averageScore: number;
}

interface ChapterStrength {
  chapterId: string;
  chapterName: string;
  averageScore: number;
  quizCount: number;
  objectives?: LearningObjectiveGap[];
}

interface LearningObjectiveGap {
  objectiveId: string;
  objectiveName: string;
  averageScore: number | null;
  questionCount: number;
  status: string;
}

interface LearningGap {
  chapterId: string;
  chapterName: string;
  averageScore: number;
  quizCount: number;
  objectives?: LearningObjectiveGap[];
}

interface LearningObjectiveGap {
  objectiveId: string;
  objectiveName: string;
  averageScore: number | null;
  questionCount: number;
  status: string;
}

export default function ClassPerformance() {
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [expandedGaps, setExpandedGaps] = useState<Set<string>>(new Set());
  const [, setLocation] = useLocation();


  // Get all classes
  const { data: classes = [] } = useQuery({
    queryKey: ["/api/classes"],
  });

  // Get class performance data
  const { data: classPerformance, isLoading } = useQuery<ClassPerformanceData>({
    queryKey: ["/api/classes", selectedClassId, "performance"],
    enabled: !!selectedClassId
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
    if (!dateString) return "No assessments yet";
    const date = new Date(dateString);
    const now = new Date();
    const diffInDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffInDays === 0) return "Today";
    if (diffInDays === 1) return "Yesterday";
    if (diffInDays < 7) return `${diffInDays} days ago`;
    if (diffInDays < 30) return `${Math.floor(diffInDays / 7)} weeks ago`;
    return date.toLocaleDateString();
  };

  if (!selectedClassId) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl font-semibold text-gray-900">
              Class Performance Analytics
            </CardTitle>
            <p className="text-gray-600 mt-1">
              Analyze class performance, strengths, and learning gaps by chapter
            </p>
          </CardHeader>
          <CardContent>
            <div className="text-center py-12">
              <Users className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Select a Class</h3>
              <p className="text-gray-600 mb-6">Choose a class to view performance analytics</p>
              <Select value={selectedClassId} onValueChange={setSelectedClassId}>
                <SelectTrigger className="w-64 mx-auto" data-testid="select-class">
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

      {/* Header with Class Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Class Performance Analytics</h2>
          <p className="text-gray-600 mt-1">Analyze class performance, strengths, and learning gaps</p>
        </div>
        <div className="mt-4 sm:mt-0">
          <Select value={selectedClassId} onValueChange={setSelectedClassId}>
            <SelectTrigger className="w-64" data-testid="select-class-header">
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
        </div>
      </div>

      {classPerformance && (
        <>
          {/* Class Overview Card */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6 mb-6">
            <div className="flex items-center space-x-4 mb-4">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                <Users className="h-8 w-8 text-blue-600" />
              </div>
              <div>
                <h4 className="text-lg font-semibold text-gray-900" data-testid="text-class-name">
                  {classPerformance.className}
                </h4>
                <p className="text-sm text-gray-600">
                  <Calendar className="w-4 h-4 inline mr-1" />
                  Last assessment: {formatDate(classPerformance.lastAssessment)}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900" data-testid="text-quizzes-taken">
                  {classPerformance.quizzesTaken}
                </div>
                <div className="text-sm text-gray-600">Quizzes Taken</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600" data-testid="text-overall-score">
                  {classPerformance.overallScore}%
                </div>
                <div className="text-sm text-gray-600">Overall Score</div>
              </div>
              <div className="text-center">
                <div className={`text-2xl font-bold ${classPerformance.improvement >= 0 ? 'text-green-600' : 'text-red-600'}`} data-testid="text-improvement">
                  {classPerformance.improvement >= 0 ? '+' : ''}{classPerformance.improvement}%
                </div>
                <div className="text-sm text-gray-600">Improvement</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600" data-testid="text-learning-gaps">
                  {classPerformance.learningGaps.length}
                </div>
                <div className="text-sm text-gray-600">Learning Gaps</div>
              </div>
            </div>
          </div>

          {/* Quiz Attempts Overview */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-lg font-medium text-gray-900 flex items-center">
                <BookOpen className="w-5 h-5 text-blue-600 mr-2" />
                Quiz Attempts Overview
              </CardTitle>
              <p className="text-sm text-gray-600">All quizzes attempted by this class, sorted by latest first</p>
            </CardHeader>
            <CardContent>
              {classPerformance.quizAttempts.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <BookOpen className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                  <p>No quiz attempts found for this class.</p>
                  <p className="text-sm mt-1">Quizzes will appear here once students start taking them.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {classPerformance.quizAttempts.map((quiz) => (
                    <div key={quiz.quizId} className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <h5 className="font-medium text-gray-900" data-testid={`text-quiz-${quiz.quizId}`}>
                            {quiz.quizName}
                          </h5>
                          <div className="flex items-center mt-1 text-sm text-gray-600">
                            <Calendar className="w-4 h-4 mr-1" />
                            <span>Assigned: {formatDate(quiz.dateAssigned)}</span>
                          </div>
                        </div>
                        <div className="flex items-center space-x-4">
                          <div className="text-center">
                            <div className="text-sm font-medium text-gray-900" data-testid={`text-submissions-${quiz.quizId}`}>
                              {quiz.submissionCount}/{quiz.totalStudents}
                            </div>
                            <div className="text-xs text-gray-500">Submissions</div>
                          </div>
                          <Badge 
                            className={
                              quiz.averageScore >= 70 ? "bg-green-200 text-green-800" : 
                              quiz.averageScore >= 50 ? "bg-yellow-200 text-yellow-800" : 
                              "bg-red-200 text-red-800"
                            }
                            data-testid={`badge-average-${quiz.quizId}`}
                          >
                            {quiz.averageScore}% avg
                          </Badge>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Class Strengths */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-medium text-gray-900 flex items-center">
                  <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
                  Class Strengths
                </CardTitle>
                <p className="text-sm text-gray-600">Chapters with average score above 65%</p>
              </CardHeader>
              <CardContent>
                {classPerformance.strengths.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                    <p>No chapter strengths identified at the moment.</p>
                    <p className="text-sm mt-1">Class needs to achieve 65%+ average in chapters to show strengths.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {classPerformance.strengths.map((strength) => (
                      <div key={strength.chapterId} className="bg-green-50 border border-green-200 rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <h5 className="font-medium text-green-800" data-testid={`text-strength-${strength.chapterId}`}>
                            {strength.chapterName}
                          </h5>
                          <Badge className="bg-green-200 text-green-800">
                            {strength.averageScore}%
                          </Badge>
                        </div>
                        <div className="flex items-center mt-2 text-sm text-green-700">
                          <BookOpen className="w-4 h-4 mr-1" />
                          <span>{strength.quizCount} quiz{strength.quizCount !== 1 ? 'zes' : ''} completed</span>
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
                {classPerformance.learningGaps.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <CheckCircle className="w-8 h-8 mx-auto mb-2 text-green-400" />
                    <p>No significant learning gaps identified.</p>
                    <p className="text-sm mt-1">Class is performing well across all chapters.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {classPerformance.learningGaps.map((gap) => (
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
                                    <BookOpen className="w-4 h-4 mr-1" />
                                    <span>{gap.quizCount} quiz{gap.quizCount !== 1 ? 'zes' : ''} • Average: {gap.averageScore}%</span>
                                  </div>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <Badge className="bg-red-200 text-red-800">
                                    {gap.averageScore}%
                                  </Badge>
                                  {expandedGaps.has(gap.chapterId) ? (
                                    <ChevronDown className="w-4 h-4 text-red-600" />
                                  ) : (
                                    <ChevronRight className="w-4 h-4 text-red-600" />
                                  )}
                                </div>
                              </div>
                            </Button>
                          </CollapsibleTrigger>
                          <CollapsibleContent className="mt-3">
                            <div className="border-t border-red-200 pt-3 space-y-2">
                              <h6 className="text-sm font-medium text-red-800 mb-2">Learning Objectives:</h6>
                              {gap.objectives?.map((objective) => (
                                <div key={objective.objectiveId} className="bg-white rounded p-3 border border-red-100">
                                  <div className="flex items-center justify-between">
                                    <span className="text-sm text-gray-700" data-testid={`text-objective-${objective.objectiveId}`}>
                                      {objective.objectiveName}
                                    </span>
                                    <div className="flex items-center space-x-2">
                                      <span className="text-xs text-gray-500">
                                        {objective.questionCount} questions
                                      </span>
                                      <Badge 
                                        className={
                                          objective.status === 'not attempted' ? "bg-gray-200 text-gray-800" : objective.averageScore! >= 60 ? "bg-yellow-200 text-yellow-800" : "bg-red-200 text-red-800"
                                        }
                                      >
                                        {objective.status === 'not attempted' ? 'Not Attempted' : `${objective.averageScore}%`}
                                      </Badge>
                                    </div>
                                  </div>
                                </div>
                              ))}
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
        </>
      )}
    </div>
  );
}