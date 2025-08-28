import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { 
  FileText, Share, Calendar, Target, Lightbulb, CalendarDays,
  TrendingUp, Users, Clock, CheckCircle, AlertCircle, CircleOff
} from "lucide-react";
import PerformanceChart from "@/components/analytics/performance-chart";
import LearningGaps from "@/components/analytics/learning-gaps";

interface StudentData {
  id: string;
  name: string;
  email: string;
  overallScore: number;
  improvement: number;
  completedQuizzes: number;
  totalTimeSpent: number;
}

function StudentReports() {
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("math-subject-id");

  // Get real students from the database
  const { data: allStudents = [] } = useQuery({
    queryKey: ["/api/students"],
  });

  // Convert to expected format
  const students: StudentData[] = (allStudents as any[]).map((student: any) => ({
    id: student.id,
    name: student.name,
    email: student.email,
    overallScore: 0, // Will be calculated from real data
    improvement: 0, // Will be calculated from real data  
    completedQuizzes: 0, // Will be calculated from real data
    totalTimeSpent: 0 // Will be calculated from real data
  }));

  const { data: subjects = [] } = useQuery({
    queryKey: ["/api/subjects"],
  });

  const { data: studentStats } = useQuery({
    queryKey: ["/api/students", selectedStudentId, "stats"],
    enabled: !!selectedStudentId
  });

  // Get real student performance data
  const { data: studentAttempts = [] } = useQuery({
    queryKey: ["/api/students", selectedStudentId, "attempts"],
    enabled: !!selectedStudentId
  });

  // Fetch real learning gaps data
  const { data: learningGapsData = [] } = useQuery({
    queryKey: ["/api/students", selectedStudentId, "learning-gaps"],
    enabled: !!selectedStudentId,
    queryFn: () => {
      if (!selectedStudentId) return Promise.resolve([]);
      // For now, we'll use Mathematics subject ID, but this should be dynamic
      const mathSubjectId = "ff46324d-eb92-463b-914b-04325b8ffc87";
      return fetch(`/api/students/${selectedStudentId}/learning-gaps?subjectId=${mathSubjectId}`)
        .then(res => res.json());
    }
  });

  const selectedStudent = students.find(s => s.id === selectedStudentId);
  
  // Calculate real statistics from quiz attempts
  if (selectedStudent && (studentAttempts as any[]).length > 0) {
    const completedAttempts = (studentAttempts as any[]).filter((attempt: any) => attempt.status === 'completed');
    selectedStudent.completedQuizzes = completedAttempts.length;
    selectedStudent.overallScore = completedAttempts.length > 0 
      ? Math.round(completedAttempts.reduce((sum: number, attempt: any) => sum + attempt.percentage, 0) / completedAttempts.length)
      : 0;
    selectedStudent.totalTimeSpent = completedAttempts.reduce((sum: number, attempt: any) => sum + (attempt.timeSpent || 0), 0);
    
    // Calculate improvement trend
    if (completedAttempts.length >= 2) {
      const recent = completedAttempts.slice(-3);
      const older = completedAttempts.slice(0, -3);
      const recentAvg = recent.reduce((sum: number, attempt: any) => sum + attempt.percentage, 0) / recent.length;
      const olderAvg = older.length > 0 ? older.reduce((sum: number, attempt: any) => sum + attempt.percentage, 0) / older.length : recentAvg;
      selectedStudent.improvement = Math.round(recentAvg - olderAvg);
    }
  }

  // Process real learning gaps data using pre-defined templates
  const processedLearningGaps = learningGapsData
    .filter((gap: any) => gap.hasGap) // Only show learning gaps identified by the system
    .map((gap: any) => {
      const questionsCorrect = gap.questionsCorrect || 0;
      const questionsAttempted = gap.questionsAttempted || 0;
      const questionsIncorrect = questionsAttempted - questionsCorrect;
      const masteryPercentage = questionsAttempted > 0 ? (questionsCorrect / questionsAttempted) * 100 : 0;
      
      let severity: 'critical' | 'moderate' | 'strong';
      
      if (questionsAttempted === 0) {
        // No attempts yet - show as area to focus on
        severity = 'moderate';
      } else if (masteryPercentage < 40) {
        severity = 'critical';
      } else if (masteryPercentage < (gap.masteryThreshold || 60)) {
        severity = 'moderate';
      } else {
        severity = 'strong';
      }
      
      return {
        id: gap.learningObjectiveId,
        title: gap.objectiveName,
        severity,
        description: gap.gapDescription || `Needs improvement in ${gap.objectiveName.toLowerCase()}.`,
        questionsIncorrect,
        totalQuestions: questionsAttempted,
        questionsCorrect,
        masteryThreshold: gap.masteryThreshold,
        recommendations: gap.gapRecommendations || [],
        color: severity === 'critical' ? 'red' : severity === 'moderate' ? 'yellow' : 'green'
      };
    });

  // Generate personalized learning plan from learning gap recommendations
  const generatePersonalizedPlan = () => {
    const criticalGaps = processedLearningGaps.filter((gap: any) => gap.severity === 'critical');
    const moderateGaps = processedLearningGaps.filter((gap: any) => gap.severity === 'moderate');
    
    const focusAreas: string[] = [];
    const resources: string[] = [];
    
    // Use pre-defined recommendations from critical gaps
    criticalGaps.forEach((gap: any) => {
      focusAreas.push(`🔴 ${gap.title} - Critical Priority`);
      if (gap.recommendations && gap.recommendations.length > 0) {
        resources.push(...gap.recommendations.slice(0, 2)); // Take first 2 recommendations
      }
    });
    
    // Use pre-defined recommendations from moderate gaps
    moderateGaps.forEach((gap: any) => {
      focusAreas.push(`🟡 ${gap.title} - Needs Attention`);
      if (gap.recommendations && gap.recommendations.length > 0) {
        resources.push(...gap.recommendations.slice(0, 1)); // Take first recommendation
      }
    });
    
    // Add message if no specific gaps identified
    if (focusAreas.length === 0) {
      focusAreas.push("🟢 No significant learning gaps identified - continue current study plan");
      resources.push("Work on advanced problems to challenge understanding");
      resources.push("Help classmates who are struggling with basic concepts");
    }
    
    return { focusAreas, resources };
  };

  const personalizedPlan = generatePersonalizedPlan();

  const generateReport = () => {
    // Implementation for generating PDF report
    console.log("Generating report for student:", selectedStudent?.name);
  };

  const shareWithParent = () => {
    // Implementation for sharing report with parent
    console.log("Sharing report with parent for student:", selectedStudent?.name);
  };

  const scheduleFollowup = () => {
    // Implementation for scheduling follow-up
    console.log("Scheduling follow-up for student:", selectedStudent?.name);
  };

  if (!selectedStudentId) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl font-semibold text-gray-900">
              Student Performance Analytics
            </CardTitle>
            <p className="text-muted mt-1">
              Detailed learning gap analysis and personalized feedback
            </p>
          </CardHeader>
          <CardContent>
            <div className="text-center py-12">
              <Users className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Select a Student</h3>
              <p className="text-muted mb-6">Choose a student to view their detailed performance analytics</p>
              <Select value={selectedStudentId} onValueChange={setSelectedStudentId}>
                <SelectTrigger className="w-64 mx-auto" data-testid="select-student">
                  <SelectValue placeholder="Select Student" />
                </SelectTrigger>
                <SelectContent>
                  {students.map((student) => (
                    <SelectItem key={student.id} value={student.id}>
                      {student.name}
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Student Performance Analytics</h2>
          <p className="text-muted mt-1">Detailed learning gap analysis and personalized feedback</p>
        </div>
        <div className="mt-4 sm:mt-0">
          <Select value={selectedStudentId} onValueChange={setSelectedStudentId}>
            <SelectTrigger className="w-64" data-testid="select-student-header">
              <SelectValue placeholder="Select Student" />
            </SelectTrigger>
            <SelectContent>
              {students.map((student) => (
                <SelectItem key={student.id} value={student.id}>
                  {student.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Student Overview Card */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-6 mb-6">
        <div className="flex items-center space-x-4 mb-4">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
            <span className="text-xl font-semibold text-primary">
              {selectedStudent?.name.split(' ').map(n => n[0]).join('')}
            </span>
          </div>
          <div>
            <h4 className="text-lg font-semibold text-gray-900" data-testid="text-student-name">
              {selectedStudent?.name}
            </h4>
            <p className="text-sm text-muted">Grade 9 • Mathematics</p>
            <p className="text-sm text-gray-600">Last assessment: 2 days ago</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-900" data-testid="text-overall-score">
              {selectedStudent?.overallScore}%
            </div>
            <div className="text-sm text-muted">Overall Score</div>
          </div>
          <div className="text-center">
            <div className={`text-2xl font-bold ${selectedStudent && selectedStudent.improvement > 0 ? 'text-secondary' : 'text-red-500'}`} data-testid="text-improvement">
              {selectedStudent && selectedStudent.improvement > 0 ? '+' : ''}{selectedStudent?.improvement}%
            </div>
            <div className="text-sm text-muted">Improvement</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-accent" data-testid="text-completed-quizzes">
              {selectedStudent?.completedQuizzes}
            </div>
            <div className="text-sm text-muted">Quizzes Taken</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Learning Gaps Analysis */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-medium text-gray-900">
              Learning Gaps Identified
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {processedLearningGaps.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <p>No learning gap data available.</p>
                  <p className="text-sm mt-1">Student needs to complete quizzes to generate learning gap analysis.</p>
                </div>
              ) : (
                processedLearningGaps.map((gap: any) => {
                const severityConfig = {
                  critical: { 
                    bg: "bg-red-50", 
                    border: "border-red-200", 
                    text: "text-red-800",
                    badge: "bg-red-200 text-red-800",
                    icon: AlertCircle
                  },
                  moderate: { 
                    bg: "bg-yellow-50", 
                    border: "border-yellow-200", 
                    text: "text-yellow-800",
                    badge: "bg-yellow-200 text-yellow-800",
                    icon: AlertCircle
                  },
                  strong: { 
                    bg: "bg-green-50", 
                    border: "border-green-200", 
                    text: "text-green-800",
                    badge: "bg-green-200 text-green-800",
                    icon: CheckCircle
                  }
                };
                
                const config = severityConfig[gap.severity as keyof typeof severityConfig];
                const IconComponent = config.icon;

                return (
                  <div key={gap.id} className={`${config.bg} ${config.border} border rounded-lg p-4`}>
                    <div className="flex items-start justify-between mb-2">
                      <h5 className={`font-medium ${config.text}`}>{gap.title}</h5>
                      <Badge className={`text-xs ${config.badge} capitalize`}>
                        {gap.severity}
                      </Badge>
                    </div>
                    <p className={`text-sm ${config.text} mb-3`}>{gap.description}</p>
                    <div className={`flex items-center text-xs ${config.text}`}>
                      <IconComponent className="w-3 h-3 mr-1" />
                      <span data-testid={`text-gap-stats-${gap.id}`}>
                        {gap.totalQuestions > 0 
                          ? `${gap.questionsIncorrect} out of ${gap.totalQuestions} questions ${gap.severity === 'strong' ? 'correct' : 'incorrect'}`
                          : `No questions attempted yet - Review threshold: ${gap.masteryThreshold}%`
                        }
                      </span>
                    </div>
                  </div>
                );
                })
              )}
            </div>
          </CardContent>
        </Card>

        {/* Personalized Recommendations */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-medium text-gray-900">
              Personalized Learning Plan
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h5 className="font-medium text-blue-800 mb-2">
                  <Target className="w-4 h-4 inline mr-2" />
                  Priority Focus Areas
                </h5>
                <ul className="space-y-2 text-sm text-blue-700">
                  {personalizedPlan.focusAreas.map((area: string, index: number) => (
                    <li key={index} className="flex items-start space-x-2">
                      <span className="text-blue-500 mt-1">•</span>
                      <span>{area}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h5 className="font-medium text-green-800 mb-2">
                  <Lightbulb className="w-4 h-4 inline mr-2" />
                  Recommended Resources
                </h5>
                <ul className="space-y-2 text-sm text-green-700">
                  {personalizedPlan.resources.map((resource: string, index: number) => (
                    <li key={index} className="flex items-start space-x-2">
                      <span className="text-green-500 mt-1">•</span>
                      <span>{resource}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                <h5 className="font-medium text-purple-800 mb-2">
                  <CalendarDays className="w-4 h-4 inline mr-2" />
                  Study Schedule
                </h5>
                <div className="space-y-2 text-sm text-purple-700">
                  <div className="flex justify-between">
                    <span>Week 1: Coefficient identification</span>
                    <Badge className="text-xs bg-purple-200 text-purple-800">15 min/day</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span>Week 2: Formula application</span>
                    <Badge className="text-xs bg-purple-200 text-purple-800">20 min/day</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span>Week 3: Mixed practice</span>
                    <Badge className="text-xs bg-purple-200 text-purple-800">25 min/day</Badge>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Performance Chart */}
      <div className="mb-6">
        <PerformanceChart studentId={selectedStudentId} />
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-3">
        <Button 
          className="bg-primary text-white hover:bg-primary/90"
          onClick={generateReport}
          data-testid="button-generate-report"
        >
          <FileText className="w-4 h-4 mr-2" />
          Generate Full Report
        </Button>
        <Button 
          className="bg-secondary text-white hover:bg-secondary/90"
          onClick={shareWithParent}
          data-testid="button-share-parent"
        >
          <Share className="w-4 h-4 mr-2" />
          Share with Parent
        </Button>
        <Button 
          variant="outline"
          onClick={scheduleFollowup}
          data-testid="button-schedule-followup"
        >
          <Calendar className="w-4 h-4 mr-2" />
          Schedule Follow-up
        </Button>
      </div>
    </div>
  );
}

export default StudentReports;
