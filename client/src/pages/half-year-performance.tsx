import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { 
  ArrowLeft, User, BookOpen, TrendingUp, AlertTriangle, 
  CheckCircle, ChevronDown, Target, Calendar, BarChart3,
  Trophy, Brain, Clock
} from "lucide-react";
import { Link } from "wouter";

interface StudentOverview {
  studentName: string;
  className: string;
  subject: string;
  quizzesTaken: number;
  averageScore: number;
  classAverageScore: number;
  learningGapsCount: number;
}

interface QuizReport {
  quizId: string;
  quizName: string;
  marks: string; // "12/24" format
  percentage: number;
  classAveragePercentage: number;
  dateCompleted: string;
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
  learningObjectives: LearningObjectiveGap[];
}

interface LearningObjectiveGap {
  objectiveId: string;
  objectiveName: string;
  averageScore: number;
  questionsAnswered: number;
}

export default function HalfYearPerformance() {

  // Get half-year performance data - this would come from real API
  const { data: performanceData, isLoading } = useQuery({
    queryKey: ["/api/reports/half-year-performance"],
  });

  // Mock data for demonstration - in real app this would come from API
  const mockOverview: StudentOverview = {
    studentName: "Sarah Johnson",
    className: "Grade 8A",
    subject: "Mathematics",
    quizzesTaken: 12,
    averageScore: 78.5,
    classAverageScore: 72.3,
    learningGapsCount: 3
  };

  const mockQuizzes: QuizReport[] = [
    {
      quizId: "1",
      quizName: "Linear Equations Basics",
      marks: "18/20",
      percentage: 90,
      classAveragePercentage: 75,
      dateCompleted: "2024-07-15"
    },
    {
      quizId: "2", 
      quizName: "Quadratic Functions",
      marks: "14/20",
      percentage: 70,
      classAveragePercentage: 68,
      dateCompleted: "2024-08-02"
    },
    {
      quizId: "3",
      quizName: "Geometry Fundamentals",
      marks: "16/20",
      percentage: 80,
      classAveragePercentage: 77,
      dateCompleted: "2024-08-18"
    },
    {
      quizId: "4",
      quizName: "Probability and Statistics",
      marks: "15/25",
      percentage: 60,
      classAveragePercentage: 65,
      dateCompleted: "2024-09-05"
    }
  ];

  const mockStrengths: ChapterStrength[] = [
    {
      chapterId: "1",
      chapterName: "Linear Equations",
      averageScore: 85.5,
      quizCount: 3
    },
    {
      chapterId: "2",
      chapterName: "Basic Geometry",
      averageScore: 78.2,
      quizCount: 2
    },
    {
      chapterId: "3",
      chapterName: "Number Operations",
      averageScore: 82.1,
      quizCount: 4
    }
  ];

  const mockLearningGaps: LearningGap[] = [
    {
      chapterId: "4",
      chapterName: "Quadratic Functions",
      averageScore: 35.5,
      learningObjectives: [
        {
          objectiveId: "1",
          objectiveName: "Solve quadratic equations using factoring",
          averageScore: 25,
          questionsAnswered: 8
        },
        {
          objectiveId: "2", 
          objectiveName: "Graph quadratic functions",
          averageScore: 40,
          questionsAnswered: 6
        },
        {
          objectiveId: "3",
          objectiveName: "Find vertex and axis of symmetry",
          averageScore: 30,
          questionsAnswered: 5
        }
      ]
    },
    {
      chapterId: "5",
      chapterName: "Probability Concepts",
      averageScore: 38.2,
      learningObjectives: [
        {
          objectiveId: "4",
          objectiveName: "Calculate compound probability",
          averageScore: 35,
          questionsAnswered: 7
        },
        {
          objectiveId: "5",
          objectiveName: "Apply conditional probability",
          averageScore: 42,
          questionsAnswered: 4
        }
      ]
    },
    {
      chapterId: "6",
      chapterName: "Advanced Geometry",
      averageScore: 32.8,
      learningObjectives: [
        {
          objectiveId: "6",
          objectiveName: "Calculate area of complex shapes",
          averageScore: 28,
          questionsAnswered: 9
        },
        {
          objectiveId: "7",
          objectiveName: "Apply Pythagorean theorem in 3D",
          averageScore: 38,
          questionsAnswered: 6
        }
      ]
    }
  ];


  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <div className="flex items-center space-x-4 mb-2">
            <Link href="/reports">
              <Button variant="ghost" size="sm" data-testid="button-back-reports">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Reports
              </Button>
            </Link>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center" data-testid="text-half-year-header">
            <Calendar className="h-8 w-8 mr-3 text-indigo-600" />
            Half-Year Performance Report
          </h1>
          <p className="text-gray-600 mt-2">
            Comprehensive 6-month student performance analysis with detailed insights
          </p>
        </div>
      </div>

      {/* Student Overview */}
      <Card className="mb-8">
            <CardHeader>
              <CardTitle className="flex items-center">
                <User className="h-5 w-5 mr-2 text-indigo-600" />
                Student Overview
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-900" data-testid="text-student-name">
                    {mockOverview.studentName}
                  </div>
                  <div className="text-sm text-gray-600">
                    {mockOverview.className} • {mockOverview.subject}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600" data-testid="text-quizzes-taken">
                    {mockOverview.quizzesTaken}
                  </div>
                  <div className="text-sm text-gray-600">Quizzes Taken</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600" data-testid="text-average-score">
                    {mockOverview.averageScore}%
                  </div>
                  <div className="text-sm text-gray-600">
                    Average Score (Class: {mockOverview.classAverageScore}%)
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-red-600" data-testid="text-learning-gaps">
                    {mockOverview.learningGapsCount}
                  </div>
                  <div className="text-sm text-gray-600">Learning Gaps</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quiz Results Listing */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="flex items-center">
                <BarChart3 className="h-5 w-5 mr-2 text-blue-600" />
                Quiz Performance Details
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
                    {mockQuizzes.map((quiz) => (
                      <tr key={quiz.quizId} className="hover:bg-gray-50" data-testid={`row-quiz-${quiz.quizId}`}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {quiz.quizName}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {quiz.marks}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          <span className={`font-semibold ${
                            quiz.percentage >= 80 ? 'text-green-600' :
                            quiz.percentage >= 70 ? 'text-blue-600' :
                            quiz.percentage >= 60 ? 'text-yellow-600' : 'text-red-600'
                          }`}>
                            {quiz.percentage}%
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {quiz.classAveragePercentage}%
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {formatDate(quiz.dateCompleted)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getPerformanceBadge(quiz.percentage)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

    </div>
  );
}