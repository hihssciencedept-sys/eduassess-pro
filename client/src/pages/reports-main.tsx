import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, BarChart3, TrendingUp, BookOpen } from "lucide-react";
import { Link } from "wouter";

export default function ReportsMain() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900" data-testid="text-reports-header">
          Performance Analytics & Reports
        </h1>
        <p className="text-gray-600 mt-2">
          Comprehensive analytics for class and individual student performance tracking
        </p>
      </div>

      {/* Analytics Options */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8">
        {/* Student Performance Reporting */}
        <Card className="hover:shadow-lg transition-shadow cursor-pointer group">
          <CardHeader className="text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="h-8 w-8 text-green-600" />
            </div>
            <CardTitle className="text-xl font-semibold text-gray-900">
              Student Performance Reporting
            </CardTitle>
            <p className="text-gray-600 mt-2">
              Detailed individual student reports with quiz performance, learning objectives analysis, and parent communication
            </p>
          </CardHeader>
          <CardContent className="text-center">
            <div className="grid grid-cols-3 gap-4 mb-6 text-sm text-gray-600">
              <div>
                <BarChart3 className="h-5 w-5 mx-auto mb-1 text-green-600" />
                <span>Quiz Reports</span>
              </div>
              <div>
                <BookOpen className="h-5 w-5 mx-auto mb-1 text-blue-600" />
                <span>Learning Objectives</span>
              </div>
              <div>
                <TrendingUp className="h-5 w-5 mx-auto mb-1 text-purple-600" />
                <span>Parent Communication</span>
              </div>
            </div>
            <Link href="/reports/student-performance-reporting">
              <Button className="w-full bg-green-600 hover:bg-green-700 text-white" data-testid="button-student-reporting">
                View Student Reports
              </Button>
            </Link>
          </CardContent>
        </Card>

        {/* Class Performance Analytics */}
        <Card className="hover:shadow-lg transition-shadow cursor-pointer group">
          <CardHeader className="text-center">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="h-8 w-8 text-blue-600" />
            </div>
            <CardTitle className="text-xl font-semibold text-gray-900">
              Class Performance Analytics
            </CardTitle>
            <p className="text-gray-600 mt-2">
              Analyze overall class performance, identify strengths and learning gaps by chapter
            </p>
          </CardHeader>
          <CardContent className="text-center">
            <div className="grid grid-cols-3 gap-4 mb-6 text-sm text-gray-600">
              <div>
                <TrendingUp className="h-5 w-5 mx-auto mb-1 text-green-600" />
                <span>Class Trends</span>
              </div>
              <div>
                <BookOpen className="h-5 w-5 mx-auto mb-1 text-blue-600" />
                <span>Chapter Analysis</span>
              </div>
              <div>
                <BarChart3 className="h-5 w-5 mx-auto mb-1 text-purple-600" />
                <span>Learning Gaps</span>
              </div>
            </div>
            <Link href="/reports/class-performance">
              <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white" data-testid="button-class-analytics">
                View Class Analytics
              </Button>
            </Link>
          </CardContent>
        </Card>

        {/* Student Performance Analytics */}
        <Card className="hover:shadow-lg transition-shadow cursor-pointer group">
          <CardHeader className="text-center">
            <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <BarChart3 className="h-8 w-8 text-purple-600" />
            </div>
            <CardTitle className="text-xl font-semibold text-gray-900">
              Student Performance Analytics
            </CardTitle>
            <p className="text-gray-600 mt-2">
              Individual student reports with detailed learning gap analysis and recommendations
            </p>
          </CardHeader>
          <CardContent className="text-center">
            <div className="grid grid-cols-3 gap-4 mb-6 text-sm text-gray-600">
              <div>
                <Users className="h-5 w-5 mx-auto mb-1 text-green-600" />
                <span>Individual Progress</span>
              </div>
              <div>
                <TrendingUp className="h-5 w-5 mx-auto mb-1 text-blue-600" />
                <span>Learning Plans</span>
              </div>
              <div>
                <BookOpen className="h-5 w-5 mx-auto mb-1 text-purple-600" />
                <span>Recommendations</span>
              </div>
            </div>
            <Link href="/reports/student-performance">
              <Button className="w-full bg-purple-600 hover:bg-purple-700 text-white" data-testid="button-student-analytics">
                View Student Analytics
              </Button>
            </Link>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}