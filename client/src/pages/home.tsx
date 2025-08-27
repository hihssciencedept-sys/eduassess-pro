import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookOpen, Users, FileText, BarChart3, GraduationCap, Clock } from "lucide-react";
import { Link } from "wouter";
import TopNavigation from "@/components/TopNavigation";

export default function Home() {
  // Fetch dashboard statistics
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/dashboard/stats"],
  });

  const { data: activities, isLoading: activitiesLoading } = useQuery({
    queryKey: ["/api/dashboard/activities"],
  });

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <TopNavigation />

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Dashboard
          </h2>
          <p className="text-gray-600 dark:text-gray-300">
            Overview of your educational assessment system
          </p>
        </div>

        {/* Statistics Cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-blue-700 dark:text-blue-300">
                  Total Questions
                </CardTitle>
                <FileText className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-900 dark:text-blue-100" data-testid="stat-total-questions">
                {statsLoading ? "..." : stats?.totalQuestions || "0"}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-green-700 dark:text-green-300">
                  Active Quizzes
                </CardTitle>
                <GraduationCap className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-900 dark:text-green-100" data-testid="stat-total-quizzes">
                {statsLoading ? "..." : stats?.totalQuizzes || "0"}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-purple-700 dark:text-purple-300">
                  Total Classes
                </CardTitle>
                <Users className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-purple-900 dark:text-purple-100" data-testid="stat-total-classes">
                {statsLoading ? "..." : stats?.totalClasses || "0"}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-orange-700 dark:text-orange-300">
                  Avg Performance
                </CardTitle>
                <BarChart3 className="h-5 w-5 text-orange-600 dark:text-orange-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-orange-900 dark:text-orange-100" data-testid="stat-avg-performance">
                {statsLoading ? "..." : `${stats?.averagePerformance || "0"}%`}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions Navigation */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <Link href="/subject-management">
            <Card className="hover:shadow-lg transition-shadow cursor-pointer border-2 hover:border-blue-300 dark:hover:border-blue-700" data-testid="card-subject-management">
              <CardHeader>
                <BookOpen className="h-8 w-8 text-blue-600 mb-2" />
                <CardTitle>Subject Management</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 dark:text-gray-300">
                  Manage subjects, chapters, and learning objectives
                </p>
              </CardContent>
            </Card>
          </Link>

          <Link href="/question-bank">
            <Card className="hover:shadow-lg transition-shadow cursor-pointer border-2 hover:border-green-300 dark:hover:border-green-700" data-testid="card-question-bank">
              <CardHeader>
                <FileText className="h-8 w-8 text-green-600 mb-2" />
                <CardTitle>Question Bank</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 dark:text-gray-300">
                  Create and manage questions across subjects
                </p>
              </CardContent>
            </Card>
          </Link>

          <Link href="/quiz-management">
            <Card className="hover:shadow-lg transition-shadow cursor-pointer border-2 hover:border-purple-300 dark:hover:border-purple-700" data-testid="card-quiz-management">
              <CardHeader>
                <GraduationCap className="h-8 w-8 text-purple-600 mb-2" />
                <CardTitle>Quiz Management</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 dark:text-gray-300">
                  Create, assign, and manage student quizzes
                </p>
              </CardContent>
            </Card>
          </Link>

          <Link href="/class-management">
            <Card className="hover:shadow-lg transition-shadow cursor-pointer border-2 hover:border-orange-300 dark:hover:border-orange-700" data-testid="card-class-management">
              <CardHeader>
                <Users className="h-8 w-8 text-orange-600 mb-2" />
                <CardTitle>Class Management</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 dark:text-gray-300">
                  Manage classes and student enrollments
                </p>
              </CardContent>
            </Card>
          </Link>

          <Link href="/analytics">
            <Card className="hover:shadow-lg transition-shadow cursor-pointer border-2 hover:border-red-300 dark:hover:border-red-700" data-testid="card-analytics">
              <CardHeader>
                <BarChart3 className="h-8 w-8 text-red-600 mb-2" />
                <CardTitle>Analytics</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 dark:text-gray-300">
                  View performance reports and analytics
                </p>
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* Recent Activities */}
        {activities && activities.length > 0 && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-gray-600" />
                <CardTitle>Recent Activities</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {activitiesLoading ? (
                  <p>Loading activities...</p>
                ) : (
                  activities.slice(0, 5).map((activity: any, index: number) => (
                    <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <div className="text-sm">
                        <p className="font-medium">{activity.description}</p>
                        <p className="text-gray-500 dark:text-gray-400 text-xs">
                          {new Date(activity.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}