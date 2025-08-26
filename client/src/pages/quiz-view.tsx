import { useQuery } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  ArrowLeft, Clock, Target, Users, BookOpen, 
  CheckCircle, Edit3, AlertCircle, Eye
} from "lucide-react";
import type { Quiz, Question } from "@shared/schema";

interface QuizWithQuestions extends Quiz {
  questions: Array<{
    question: Question;
    points: number;
  }>;
}

export default function QuizView() {
  const [match, params] = useRoute("/quiz-view/:id");
  const quizId = params?.id;

  const { data: quiz, isLoading } = useQuery<QuizWithQuestions>({
    queryKey: ["/api/quizzes", quizId, "questions"],
    enabled: !!quizId
  });

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty?.toLowerCase()) {
      case 'easy': return 'bg-green-100 text-green-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'hard': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getBloomColor = (level: string) => {
    switch (level?.toLowerCase()) {
      case 'remember': return 'bg-blue-100 text-blue-800';
      case 'understand': return 'bg-purple-100 text-purple-800';
      case 'apply': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-48 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Card>
          <CardContent className="p-8 text-center">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Quiz Not Found</h3>
            <p className="text-gray-600 mb-4">The quiz you're looking for doesn't exist.</p>
            <Link href="/quiz-management">
              <Button>Back to Quiz Management</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
        <div className="flex items-center space-x-4">
          <Link href="/quiz-management">
            <Button variant="ghost" size="sm" data-testid="button-back">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900" data-testid="text-quiz-title">
              {quiz.title}
            </h1>
            <p className="text-gray-600 mt-1">{quiz.description}</p>
          </div>
        </div>
        
        <div className="mt-4 sm:mt-0 flex space-x-3">
          <Link href={`/quiz-edit/${quiz.id}`}>
            <Button data-testid="button-edit-quiz">
              <Edit3 className="w-4 h-4 mr-2" />
              Edit Quiz
            </Button>
          </Link>
        </div>
      </div>

      {/* Quiz Details */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Eye className="w-5 h-5" />
            <span>Quiz Overview</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <BookOpen className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Questions</p>
                <p className="text-lg font-semibold" data-testid="text-question-count">
                  {quiz.questions?.length || 0}
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <Target className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Points</p>
                <p className="text-lg font-semibold" data-testid="text-total-points">
                  {quiz.totalPoints}
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-orange-100 rounded-lg">
                <Clock className="w-6 h-6 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Time Limit</p>
                <p className="text-lg font-semibold" data-testid="text-time-limit">
                  {quiz.timeLimit ? `${quiz.timeLimit} min` : 'No limit'}
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <CheckCircle className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Passing Score</p>
                <p className="text-lg font-semibold" data-testid="text-passing-score">
                  {quiz.passingScore}%
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center space-x-4">
            <Badge variant={quiz.isActive ? "default" : "secondary"}>
              {quiz.isActive ? "Active" : "Inactive"}
            </Badge>
            <div className="text-sm text-gray-600">
              Created on {new Date(quiz.createdAt).toLocaleDateString()}
            </div>
          </div>

          {quiz.instructions && (
            <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <h3 className="font-medium text-blue-900 mb-2">Instructions</h3>
              <p className="text-blue-800 text-sm">{quiz.instructions}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Questions List */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">Quiz Questions</h2>
          <div className="text-sm text-gray-600">
            {quiz.questions?.length || 0} question{(quiz.questions?.length || 0) !== 1 ? 's' : ''}
          </div>
        </div>

        {quiz.questions && quiz.questions.length > 0 ? (
          quiz.questions.map((item, index) => (
            <Card key={item.question.id} data-testid={`question-card-${index}`}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <Badge variant="outline" className="text-xs">
                        Question {index + 1}
                      </Badge>
                      <Badge className={getDifficultyColor(item.question.difficulty)}>
                        {item.question.difficulty}
                      </Badge>
                      <Badge className={getBloomColor(item.question.bloomLevel)}>
                        {item.question.bloomLevel}
                      </Badge>
                      <Badge variant="secondary">
                        {item.points} point{item.points !== 1 ? 's' : ''}
                      </Badge>
                    </div>
                    <CardTitle className="text-lg text-gray-900">
                      {item.question.type === 'multiple_choice' ? 'Multiple Choice' : 
                       item.question.type === 'true_false' ? 'True/False' :
                       item.question.type === 'short_answer' ? 'Short Answer' : 'Essay'}
                    </CardTitle>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent>
                <div className="space-y-4">
                  {/* Question Content */}
                  <div>
                    <div 
                      className="prose max-w-none text-gray-900"
                      dangerouslySetInnerHTML={{ __html: item.question.questionStem }}
                    />
                  </div>

                  {/* Question Image */}
                  {item.question.imageUrl && (
                    <div className="flex justify-center">
                      <img 
                        src={item.question.imageUrl} 
                        alt="Question image" 
                        className="max-w-sm rounded-lg border"
                      />
                    </div>
                  )}

                  {/* Multiple Choice Options */}
                  {item.question.type === 'multiple_choice' && item.question.options && (
                    <div className="space-y-2">
                      <h4 className="font-medium text-gray-900">Answer Options:</h4>
                      <div className="space-y-2">
                        {(item.question.options as string[]).map((option, optionIndex) => (
                          <div 
                            key={optionIndex} 
                            className={`p-3 rounded-lg border ${
                              option === item.question.correctAnswer 
                                ? 'bg-green-50 border-green-200' 
                                : 'bg-gray-50 border-gray-200'
                            }`}
                          >
                            <div className="flex items-center space-x-2">
                              <span className="font-medium text-gray-600">
                                {String.fromCharCode(65 + optionIndex)}.
                              </span>
                              <span 
                                className={option === item.question.correctAnswer ? 'text-green-800 font-medium' : 'text-gray-900'}
                                dangerouslySetInnerHTML={{ __html: option }}
                              />
                              {option === item.question.correctAnswer && (
                                <CheckCircle className="w-4 h-4 text-green-600 ml-auto" />
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* True/False Answer */}
                  {item.question.type === 'true_false' && (
                    <div className="space-y-2">
                      <h4 className="font-medium text-gray-900">Correct Answer:</h4>
                      <div className="p-3 rounded-lg bg-green-50 border border-green-200">
                        <div className="flex items-center space-x-2">
                          <CheckCircle className="w-4 h-4 text-green-600" />
                          <span className="text-green-800 font-medium capitalize">
                            {item.question.correctAnswer}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Text Answer */}
                  {(item.question.type === 'short_answer' || item.question.type === 'essay') && item.question.correctAnswer && (
                    <div className="space-y-2">
                      <h4 className="font-medium text-gray-900">Sample Answer:</h4>
                      <div className="p-3 rounded-lg bg-green-50 border border-green-200">
                        <p className="text-green-800">{item.question.correctAnswer}</p>
                      </div>
                    </div>
                  )}

                  {/* Learning Objective and Tags */}
                  <div className="flex flex-wrap gap-2 pt-3 border-t">
                    {item.question.subjectName && (
                      <Badge variant="outline" className="text-xs">
                        Subject: {item.question.subjectName}
                      </Badge>
                    )}
                    {item.question.chapterName && (
                      <Badge variant="outline" className="text-xs">
                        Chapter: {item.question.chapterName}
                      </Badge>
                    )}
                    {item.question.objectiveName && (
                      <Badge variant="outline" className="text-xs">
                        Objective: {item.question.objectiveName}
                      </Badge>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <Card>
            <CardContent className="p-8 text-center">
              <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Questions</h3>
              <p className="text-gray-600 mb-4">This quiz doesn't have any questions yet.</p>
              <Link href={`/quiz-generator?edit=${quiz.id}`}>
                <Button>Add Questions</Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}