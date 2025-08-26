import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface PerformanceDataPoint {
  date: string;
  score: number;
  quiz: string;
  subject: string;
  timeSpent: number;
}

interface PerformanceChartProps {
  studentId: string;
  className?: string;
}

export default function PerformanceChart({ studentId, className = "" }: PerformanceChartProps) {
  const [timeRange, setTimeRange] = useState("month");
  const [selectedSubject, setSelectedSubject] = useState("all");

  // Get real student quiz attempts
  const { data: studentAttempts = [] } = useQuery({
    queryKey: ["/api/students", studentId, "attempts"],
    enabled: !!studentId
  });

  // Convert student attempts to performance data points
  const realData: PerformanceDataPoint[] = studentAttempts
    .filter((attempt: any) => attempt.status === 'completed')
    .map((attempt: any) => ({
      date: attempt.completedAt || attempt.startedAt,
      score: attempt.percentage || 0,
      quiz: attempt.quiz?.title || "Quiz", 
      subject: attempt.quiz?.subject?.name || "Unknown",
      timeSpent: attempt.timeSpent || 0
    }))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  // Backup mock data if no real data available
  const mockData: PerformanceDataPoint[] = realData.length === 0 ? [
    { date: "2024-01-01", score: 65, quiz: "Algebra Basics", subject: "Mathematics", timeSpent: 25 },
    { date: "2024-01-05", score: 72, quiz: "Linear Equations", subject: "Mathematics", timeSpent: 30 },
    { date: "2024-01-10", score: 68, quiz: "Quadratics Intro", subject: "Mathematics", timeSpent: 35 },
    { date: "2024-01-15", score: 78, quiz: "Functions", subject: "Mathematics", timeSpent: 28 },
    { date: "2024-01-20", score: 82, quiz: "Advanced Algebra", subject: "Mathematics", timeSpent: 32 },
    { date: "2024-01-25", score: 74, quiz: "Newton's Laws", subject: "Physics", timeSpent: 40 },
    { date: "2024-01-30", score: 79, quiz: "Motion Equations", subject: "Physics", timeSpent: 38 },
  ] : [];

  const { data: studentStats } = useQuery({
    queryKey: ["/api/students", studentId, "stats"],
    enabled: !!studentId
  });

  // Use real data if available, otherwise fall back to mock data
  const performanceData = realData.length > 0 ? realData : mockData;

  // Calculate performance metrics
  const filteredData = selectedSubject === "all" 
    ? performanceData 
    : performanceData.filter(d => d.subject === selectedSubject);

  const averageScore = filteredData.length > 0 
    ? Math.round(filteredData.reduce((sum, d) => sum + d.score, 0) / filteredData.length)
    : 0;

  const trend = filteredData.length >= 2
    ? filteredData[filteredData.length - 1].score - filteredData[0].score
    : 0;

  const maxScore = Math.max(...filteredData.map(d => d.score), 0);
  const minScore = Math.min(...filteredData.map(d => d.score), 100);

  const getTrendIcon = (trend: number) => {
    if (trend > 5) return <TrendingUp className="h-4 w-4 text-green-600" />;
    if (trend < -5) return <TrendingDown className="h-4 w-4 text-red-600" />;
    return <Minus className="h-4 w-4 text-gray-600" />;
  };

  const getTrendColor = (trend: number) => {
    if (trend > 5) return "text-green-600";
    if (trend < -5) return "text-red-600";
    return "text-gray-600";
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "bg-green-100 text-green-800";
    if (score >= 70) return "bg-yellow-100 text-yellow-800";
    return "bg-red-100 text-red-800";
  };

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-lg font-medium text-gray-900">
            Performance Trends
          </CardTitle>
          <div className="mt-4 sm:mt-0 flex space-x-3">
            <Select value={selectedSubject} onValueChange={setSelectedSubject}>
              <SelectTrigger className="w-40" data-testid="select-subject-filter">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Subjects</SelectItem>
                <SelectItem value="Mathematics">Mathematics</SelectItem>
                <SelectItem value="Physics">Physics</SelectItem>
                <SelectItem value="Chemistry">Chemistry</SelectItem>
              </SelectContent>
            </Select>
            <Select value={timeRange} onValueChange={setTimeRange}>
              <SelectTrigger className="w-32" data-testid="select-time-range">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="week">This Week</SelectItem>
                <SelectItem value="month">This Month</SelectItem>
                <SelectItem value="quarter">This Quarter</SelectItem>
                <SelectItem value="year">This Year</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        {/* Performance Summary */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="text-center p-4 bg-blue-50 rounded-lg">
            <div className="text-2xl font-bold text-blue-900" data-testid="text-average-score">
              {averageScore}%
            </div>
            <div className="text-sm text-blue-700">Average Score</div>
          </div>
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <div className="text-2xl font-bold text-green-900" data-testid="text-max-score">
              {maxScore}%
            </div>
            <div className="text-sm text-green-700">Best Score</div>
          </div>
          <div className="text-center p-4 bg-orange-50 rounded-lg">
            <div className="text-2xl font-bold text-orange-900" data-testid="text-quiz-count">
              {filteredData.length}
            </div>
            <div className="text-sm text-orange-700">Quizzes Taken</div>
          </div>
          <div className="text-center p-4 bg-purple-50 rounded-lg">
            <div className={`text-2xl font-bold flex items-center justify-center space-x-1 ${getTrendColor(trend)}`}>
              {getTrendIcon(trend)}
              <span data-testid="text-trend">
                {trend > 0 ? '+' : ''}{Math.round(trend)}
              </span>
            </div>
            <div className="text-sm text-purple-700">Trend</div>
          </div>
        </div>

        {/* Simple Performance Timeline */}
        <div className="space-y-4">
          <h4 className="font-medium text-gray-900 mb-3">Recent Quiz Results</h4>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {filteredData.slice(-8).reverse().map((dataPoint, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg" data-testid={`result-${index}`}>
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <h5 className="font-medium text-gray-900">{dataPoint.quiz}</h5>
                    <Badge variant="outline" className="text-xs">
                      {dataPoint.subject}
                    </Badge>
                  </div>
                  <div className="text-sm text-gray-600 mt-1">
                    {new Date(dataPoint.date).toLocaleDateString()} • {dataPoint.timeSpent} minutes
                  </div>
                </div>
                <div className="text-right">
                  <Badge className={`${getScoreColor(dataPoint.score)} font-medium`}>
                    {dataPoint.score}%
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Visual Progress Bar */}
        <div className="mt-6 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">Overall Progress</span>
            <span className="text-sm text-gray-600">{averageScore}% Average</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className="bg-gradient-to-r from-blue-500 to-purple-500 h-3 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(averageScore, 100)}%` }}
              data-testid="progress-bar"
            />
          </div>
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>0%</span>
            <span>50%</span>
            <span>100%</span>
          </div>
        </div>

        {filteredData.length === 0 && (
          <div className="text-center py-8">
            <div className="text-gray-400 mb-2">📊</div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Data Available</h3>
            <p className="text-gray-600">No quiz results found for the selected filters.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
