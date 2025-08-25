import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  Play, Users, BarChart3, Search, Share2, Settings,
  Calendar, Clock, Target, TrendingUp
} from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { Quiz } from "@shared/schema";

export default function QuizManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");

  const { data: quizzes = [], isLoading } = useQuery<Quiz[]>({
    queryKey: ["/api/quizzes"],
  });

  const toggleQuizStatus = useMutation({
    mutationFn: async ({ quizId, isActive }: { quizId: string; isActive: boolean }) => {
      const response = await apiRequest("PUT", `/api/quizzes/${quizId}`, { isActive });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quizzes"] });
      toast({
        title: "Quiz Updated",
        description: "Quiz status has been updated successfully.",
      });
    },
  });

  const copyQuizLink = (quizId: string) => {
    const quizUrl = `${window.location.origin}/quiz/${quizId}`;
    navigator.clipboard.writeText(quizUrl);
    toast({
      title: "Link Copied",
      description: "Quiz link has been copied to clipboard.",
    });
  };

  const filteredQuizzes = quizzes.filter(quiz =>
    quiz.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-64 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900" data-testid="text-page-title">
            Quiz Management
          </h1>
          <p className="text-muted mt-1">Manage your quizzes and monitor student progress</p>
        </div>
        
        <div className="mt-4 sm:mt-0 flex space-x-3">
          <Link href="/quiz-generator">
            <Button className="bg-primary text-white hover:bg-primary/90" data-testid="button-create-quiz">
              Create New Quiz
            </Button>
          </Link>
        </div>
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Search quizzes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
            data-testid="input-search-quizzes"
          />
        </div>
      </div>

      {/* Quiz Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <BarChart3 className="w-6 h-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Total Quizzes</p>
                <p className="text-2xl font-semibold text-gray-900" data-testid="text-total-quizzes">
                  {quizzes.length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <Play className="w-6 h-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Active Quizzes</p>
                <p className="text-2xl font-semibold text-gray-900" data-testid="text-active-quizzes">
                  {quizzes.filter(q => q.isActive).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Users className="w-6 h-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Total Attempts</p>
                <p className="text-2xl font-semibold text-gray-900" data-testid="text-total-attempts">
                  0
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-orange-100 rounded-lg">
                <TrendingUp className="w-6 h-6 text-orange-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Avg. Score</p>
                <p className="text-2xl font-semibold text-gray-900" data-testid="text-average-score">
                  0%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quiz List */}
      {filteredQuizzes.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <BarChart3 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No quizzes found</h3>
            <p className="text-muted mb-4">
              {quizzes.length === 0 
                ? "Get started by creating your first quiz."
                : "No quizzes match your search criteria."
              }
            </p>
            {quizzes.length === 0 && (
              <Link href="/quiz-generator">
                <Button className="bg-primary text-white hover:bg-primary/90">
                  Create Your First Quiz
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredQuizzes.map((quiz) => (
            <Card key={quiz.id} className="hover:shadow-lg transition-shadow" data-testid={`card-quiz-${quiz.id}`}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-lg font-semibold text-gray-900 mb-1 truncate">
                      {quiz.title}
                    </CardTitle>
                    <p className="text-sm text-gray-600 line-clamp-2">
                      {quiz.description}
                    </p>
                  </div>
                  <Badge 
                    variant={quiz.isActive ? "default" : "secondary"}
                    className="ml-2 flex-shrink-0"
                  >
                    {quiz.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="pt-0">
                <div className="space-y-3 mb-4">
                  <div className="flex items-center text-sm text-gray-600">
                    <Clock className="w-4 h-4 mr-2" />
                    {quiz.timeLimit} minutes
                  </div>
                  
                  <div className="flex items-center text-sm text-gray-600">
                    <Target className="w-4 h-4 mr-2" />
                    {quiz.totalPoints} points
                  </div>
                  
                  <div className="flex items-center text-sm text-gray-600">
                    <Calendar className="w-4 h-4 mr-2" />
                    {new Date(quiz.createdAt).toLocaleDateString()}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link href={`/quiz-view/${quiz.id}`}>
                    <Button size="sm" variant="outline" data-testid={`button-view-${quiz.id}`}>
                      <Settings className="w-3 h-3 mr-1" />
                      View Quiz
                    </Button>
                  </Link>
                  
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyQuizLink(quiz.id)}
                    data-testid={`button-share-${quiz.id}`}
                  >
                    <Share2 className="w-3 h-3 mr-1" />
                    Share
                  </Button>
                  
                  <Link href={`/quiz-results/${quiz.id}`}>
                    <Button size="sm" variant="outline" data-testid={`button-results-${quiz.id}`}>
                      <BarChart3 className="w-3 h-3 mr-1" />
                      Results
                    </Button>
                  </Link>
                  
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => toggleQuizStatus.mutate({ 
                      quizId: quiz.id, 
                      isActive: !quiz.isActive 
                    })}
                    disabled={toggleQuizStatus.isPending}
                    data-testid={`button-toggle-${quiz.id}`}
                  >
                    <Settings className="w-3 h-3 mr-1" />
                    {quiz.isActive ? "Deactivate" : "Activate"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}