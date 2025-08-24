import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { 
  TrendingUp, BookOpen, Clock, CheckCircle, AlertCircle, CircleOff,
  Calendar, FileText, MessageCircle, Award, Target
} from "lucide-react";
import PerformanceChart from "@/components/analytics/performance-chart";

interface ChildData {
  id: string;
  name: string;
  grade: string;
  subjects: string[];
  overallPerformance: number;
  totalQuizzes: number;
  completedQuizzes: number;
  studyTime: number; // in hours
  lastActivity: string;
  strengths: string[];
  improvements: string[];
}

export default function ParentDashboard() {
  const [selectedChildId, setSelectedChildId] = useState<string>("student-1");

  // Mock children data - in real app this would come from parent's account
  const children: ChildData[] = [
    {
      id: "student-1",
      name: "Alex Johnson",
      grade: "Grade 9",
      subjects: ["Mathematics", "Physics", "Chemistry"],
      overallPerformance: 74,
      totalQuizzes: 10,
      completedQuizzes: 8,
      studyTime: 2.5,
      lastActivity: "2 hours ago",
      strengths: ["Basic Algebra Operations", "Linear Equations", "Problem-solving approach"],
      improvements: ["Quadratic Formula", "Complex Factoring", "More practice recommended"]
    },
    {
      id: "student-2",
      name: "Emma Johnson", 
      grade: "Grade 7",
      subjects: ["Mathematics", "Science", "English"],
      overallPerformance: 86,
      totalQuizzes: 12,
      completedQuizzes: 11,
      studyTime: 3.2,
      lastActivity: "1 day ago",
      strengths: ["Reading Comprehension", "Basic Math", "Scientific Method"],
      improvements: ["Writing Skills", "Advanced Math", "Time Management"]
    }
  ];

  const selectedChild = children.find(child => child.id === selectedChildId) || children[0];

  const { data: childStats } = useQuery({
    queryKey: ["/api/students", selectedChildId, "stats"],
    enabled: !!selectedChildId
  });

  const { data: subjects = [] } = useQuery({
    queryKey: ["/api/subjects"],
  });

  const viewDetailedReport = () => {
    console.log("Viewing detailed report for:", selectedChild.name);
  };

  const scheduleParentTeacher = () => {
    console.log("Scheduling parent-teacher meeting for:", selectedChild.name);
  };

  const contactTeacher = () => {
    console.log("Contacting teacher about:", selectedChild.name);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Parent Dashboard</h1>
          <p className="text-muted mt-1">Monitor your child's learning progress and achievements</p>
        </div>
        <div className="mt-4 sm:mt-0">
          <Select value={selectedChildId} onValueChange={setSelectedChildId}>
            <SelectTrigger className="w-64" data-testid="select-child">
              <SelectValue placeholder="Select Child" />
            </SelectTrigger>
            <SelectContent>
              {children.map((child) => (
                <SelectItem key={child.id} value={child.id}>
                  {child.name} - {child.grade}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Child Overview Card */}
      <Card className="mb-8">
        <CardContent className="p-8">
          <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-lg p-6">
            <div className="text-center mb-6">
              <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-primary">
                  {selectedChild.name.split(' ').map(n => n[0]).join('')}
                </span>
              </div>
              <h2 className="text-2xl font-bold text-gray-900" data-testid="text-child-name">
                {selectedChild.name}'s Learning Progress
              </h2>
              <p className="text-muted">
                {selectedChild.grade} • {selectedChild.subjects.join(", ")} • This Month
              </p>
              <p className="text-sm text-gray-600 mt-1">
                Last activity: {selectedChild.lastActivity}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              <div className="text-center">
                <div className="w-20 h-20 mx-auto mb-3 bg-green-100 rounded-full flex items-center justify-center">
                  <TrendingUp className="h-8 w-8 text-secondary" />
                </div>
                <div className="text-3xl font-bold text-gray-900" data-testid="text-average-score">
                  {selectedChild.overallPerformance}%
                </div>
                <div className="text-sm text-muted">Average Score</div>
              </div>
              <div className="text-center">
                <div className="w-20 h-20 mx-auto mb-3 bg-blue-100 rounded-full flex items-center justify-center">
                  <BookOpen className="h-8 w-8 text-primary" />
                </div>
                <div className="text-3xl font-bold text-gray-900" data-testid="text-quiz-completion">
                  {selectedChild.completedQuizzes}/{selectedChild.totalQuizzes}
                </div>
                <div className="text-sm text-muted">Quizzes Completed</div>
              </div>
              <div className="text-center">
                <div className="w-20 h-20 mx-auto mb-3 bg-orange-100 rounded-full flex items-center justify-center">
                  <Clock className="h-8 w-8 text-accent" />
                </div>
                <div className="text-3xl font-bold text-gray-900" data-testid="text-study-time">
                  {selectedChild.studyTime}h
                </div>
                <div className="text-sm text-muted">Study Time</div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <Card>
                <CardContent className="p-4">
                  <h3 className="font-medium text-gray-900 mb-3 flex items-center">
                    <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
                    Strengths
                  </h3>
                  <ul className="space-y-2 text-sm text-gray-600">
                    {selectedChild.strengths.map((strength, index) => (
                      <li key={index} className="flex items-start space-x-2">
                        <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                        <span data-testid={`text-strength-${index}`}>{strength}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <h3 className="font-medium text-gray-900 mb-3 flex items-center">
                    <Target className="w-5 h-5 text-orange-500 mr-2" />
                    Areas for Improvement
                  </h3>
                  <ul className="space-y-2 text-sm text-gray-600">
                    {selectedChild.improvements.map((improvement, index) => (
                      <li key={index} className="flex items-start space-x-2">
                        <AlertCircle className="w-4 h-4 text-orange-500 mt-0.5 flex-shrink-0" />
                        <span data-testid={`text-improvement-${index}`}>{improvement}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>

            <div className="text-center space-x-4">
              <Button 
                className="bg-primary text-white hover:bg-primary/90"
                onClick={viewDetailedReport}
                data-testid="button-view-detailed-report"
              >
                <FileText className="w-4 h-4 mr-2" />
                View Detailed Report
              </Button>
              <Button 
                variant="outline"
                onClick={scheduleParentTeacher}
                data-testid="button-schedule-meeting"
              >
                <Calendar className="w-4 h-4 mr-2" />
                Schedule Parent-Teacher Meeting
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Performance Trends */}
      <div className="mb-8">
        <PerformanceChart studentId={selectedChildId} />
      </div>

      {/* Recent Activity & Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-medium text-gray-900">
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-start space-x-3 p-3 bg-green-50 rounded-lg">
                <div className="p-1 bg-green-100 rounded">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">
                    Completed "Algebra Basics" quiz
                  </p>
                  <p className="text-xs text-muted">Score: 85% • 2 hours ago</p>
                </div>
              </div>
              <div className="flex items-start space-x-3 p-3 bg-blue-50 rounded-lg">
                <div className="p-1 bg-blue-100 rounded">
                  <BookOpen className="w-4 h-4 text-blue-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">
                    Started "Quadratic Equations" practice
                  </p>
                  <p className="text-xs text-muted">1 day ago</p>
                </div>
              </div>
              <div className="flex items-start space-x-3 p-3 bg-orange-50 rounded-lg">
                <div className="p-1 bg-orange-100 rounded">
                  <Award className="w-4 h-4 text-orange-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">
                    Achieved "Problem Solver" badge
                  </p>
                  <p className="text-xs text-muted">3 days ago</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Teacher Notifications */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-medium text-gray-900">
              Teacher Updates
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="border border-blue-200 bg-blue-50 rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <CircleOff className="w-5 h-5 text-blue-600 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-blue-800 mb-1">
                      Progress Update from Ms. Chen
                    </p>
                    <p className="text-sm text-blue-700">
                      {selectedChild.name} is showing excellent improvement in problem-solving skills. 
                      Continue practicing quadratic equations.
                    </p>
                    <p className="text-xs text-blue-600 mt-2">2 days ago</p>
                  </div>
                </div>
              </div>
              
              <div className="border border-green-200 bg-green-50 rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-green-800 mb-1">
                      Assignment Completed
                    </p>
                    <p className="text-sm text-green-700">
                      Great work on the algebra homework! {selectedChild.name} demonstrated 
                      strong understanding of the concepts.
                    </p>
                    <p className="text-xs text-green-600 mt-2">1 week ago</p>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="mt-4 pt-4 border-t border-gray-200">
              <Button 
                variant="outline" 
                className="w-full"
                onClick={contactTeacher}
                data-testid="button-contact-teacher"
              >
                <MessageCircle className="w-4 h-4 mr-2" />
                Contact Teacher
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-medium text-gray-900">
            Quick Actions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Button variant="outline" className="flex flex-col items-center p-6 h-auto" data-testid="button-view-grades">
              <Award className="w-8 h-8 text-primary mb-2" />
              <span className="text-sm font-medium">View All Grades</span>
            </Button>
            <Button variant="outline" className="flex flex-col items-center p-6 h-auto" data-testid="button-attendance">
              <Calendar className="w-8 h-8 text-secondary mb-2" />
              <span className="text-sm font-medium">Attendance Record</span>
            </Button>
            <Button variant="outline" className="flex flex-col items-center p-6 h-auto" data-testid="button-study-materials">
              <BookOpen className="w-8 h-8 text-accent mb-2" />
              <span className="text-sm font-medium">Study Materials</span>
            </Button>
            <Button variant="outline" className="flex flex-col items-center p-6 h-auto" data-testid="button-parent-resources">
              <CircleOff className="w-8 h-8 text-purple-600 mb-2" />
              <span className="text-sm font-medium">Parent Resources</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
