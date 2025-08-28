import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { 
  Clock, CheckCircle, ArrowLeft, ArrowRight, Flag, 
  AlertTriangle, BookOpen, User, Calendar
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { Quiz, Question, StudentQuizAttempt, StudentAnswer } from "@shared/schema";

export default function QuizTaking() {
  const params = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const quizId = params.id;
  
  // Email input state management
  const [emailInput, setEmailInput] = useState("");
  const [studentData, setStudentData] = useState<{
    id: string;
    name: string;
    email: string;
  } | null>(null);
  const [emailValidated, setEmailValidated] = useState(false);
  const [isValidatingEmail, setIsValidatingEmail] = useState(false);
  
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [attemptId, setAttemptId] = useState<string>("");
  const [quizStarted, setQuizStarted] = useState(false);
  const [quizCompleted, setQuizCompleted] = useState(false);

  const { data: quiz, isLoading: quizLoading } = useQuery<Quiz & { questions: Array<{ question: Question; points: number }> }>({
    queryKey: ["/api/quizzes", quizId, "questions"],
    enabled: !!quizId && emailValidated
  });

  // Email validation function
  const validateStudentEmail = async () => {
    if (!emailInput.trim()) {
      toast({
        title: "Email Required",
        description: "Please enter your email address",
        variant: "destructive",
      });
      return;
    }

    setIsValidatingEmail(true);
    try {
      const response = await apiRequest("POST", `/api/quizzes/${quizId}/validate-student`, {
        email: emailInput.trim()
      });
      const data = await response.json();

      if (response.ok && data.success) {
        setStudentData(data.student);
        setEmailValidated(true);
        toast({
          title: "Welcome!",
          description: `Hello ${data.student.name}, you can now start the quiz.`,
        });
      } else {
        toast({
          title: "Access Denied",
          description: data.message || "Your email is not registered for this quiz",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to validate email. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsValidatingEmail(false);
    }
  };

  const createAttemptMutation = useMutation({
    mutationFn: async (attemptData: any) => {
      const response = await apiRequest("POST", "/api/attempts", attemptData);
      return response.json();
    },
    onSuccess: (attempt: StudentQuizAttempt) => {
      setAttemptId(attempt.id);
      setQuizStarted(true);
      if (quiz?.timeLimit) {
        setTimeRemaining(quiz.timeLimit * 60); // Convert minutes to seconds
      }
    }
  });

  const submitAnswerMutation = useMutation({
    mutationFn: async (answerData: any) => {
      const response = await apiRequest("POST", "/api/answers", answerData);
      return response.json();
    }
  });

  const completeQuizMutation = useMutation({
    mutationFn: async ({ attemptId, updateData }: { attemptId: string, updateData: any }) => {
      console.log("Making PUT request to:", `/api/attempts/${attemptId}`);
      console.log("With data:", updateData);
      
      const response = await apiRequest("PUT", `/api/attempts/${attemptId}`, updateData);
      console.log("Response status:", response.status);
      
      if (!response.ok) {
        const errorData = await response.text();
        console.error("Response error:", errorData);
        throw new Error(`HTTP ${response.status}: ${errorData}`);
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      console.log("Quiz submission successful:", data);
      setQuizCompleted(true);
      
      // Immediate cache clearing - no delay needed
      // Clear all quiz-related cache aggressively
      queryClient.clear(); // Nuclear option - clear entire cache
      
      // Then refetch the quiz data
      setTimeout(() => {
        queryClient.refetchQueries({ queryKey: ["/api/quizzes"] });
        
        if (quiz?.id) {
          queryClient.refetchQueries({ queryKey: ["/api/quizzes", quiz.id, "students"] });
          queryClient.refetchQueries({ queryKey: ["/api/quizzes", quiz.id, "attempts"] });
        }
      }, 500); // Short delay
      
      toast({
        title: "Quiz Completed",
        description: "Your answers have been submitted successfully.",
      });
    },
    onError: (error: any) => {
      console.error("Quiz submission error:", error);
      toast({
        title: "Submission Failed",
        description: `Failed to submit quiz: ${error.message || error}`,
        variant: "destructive",
      });
    }
  });

  // Timer effect
  useEffect(() => {
    if (!quizStarted || timeRemaining <= 0 || quizCompleted) return;

    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          // Auto-submit when time runs out
          handleSubmitQuiz();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [quizStarted, timeRemaining, quizCompleted]);

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const startQuiz = async () => {
    if (!quiz || !studentData) return;

    // First check if student already has an attempt for this quiz
    try {
      const response = await apiRequest("GET", `/api/students/${studentData.id}/attempts?quizId=${quiz.id}`);
      const existingAttempts = await response.json();
      
      if (existingAttempts.length > 0) {
        // Use existing attempt
        const existingAttempt = existingAttempts[0];
        setAttemptId(existingAttempt.id);
        setQuizStarted(true);
        if (quiz?.timeLimit) {
          setTimeRemaining(quiz.timeLimit * 60);
        }
        toast({
          title: "Continuing Quiz",
          description: "Resuming your previous attempt.",
        });
        return;
      }
    } catch (error) {
      console.error("Error checking existing attempts:", error);
    }

    // Create new attempt if none exists
    const attemptData = {
      studentId: studentData.id,
      quizId: quiz.id,
      status: "in_progress",
      totalPoints: quiz.totalPoints || 0
    };

    createAttemptMutation.mutate(attemptData);
  };

  const handleAnswerChange = (questionId: string, answer: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: answer }));
  };

  const saveCurrentAnswer = () => {
    if (!quiz || !attemptId) return;
    
    const currentQuestion = quiz.questions[currentQuestionIndex];
    const answer = answers[currentQuestion.question.id];
    
    if (!answer) return;

    // Check if answer is correct
    const isCorrect = answer === currentQuestion.question.correctAnswer;
    const pointsEarned = isCorrect ? (currentQuestion.points || 1) : 0;

    const answerData = {
      attemptId,
      questionId: currentQuestion.question.id,
      answer,
      isCorrect,
      pointsEarned,
      timeSpent: 0 // Could track time per question
    };

    submitAnswerMutation.mutate(answerData);
  };

  const nextQuestion = () => {
    saveCurrentAnswer();
    if (currentQuestionIndex < quiz!.questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };

  const previousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const goToQuestion = (index: number) => {
    saveCurrentAnswer();
    setCurrentQuestionIndex(index);
  };

  const handleSubmitQuiz = () => {
    console.log("handleSubmitQuiz called", { attemptId, quiz: !!quiz, answers });
    
    if (!attemptId || !quiz) {
      console.log("Missing attemptId or quiz", { attemptId, quiz: !!quiz });
      toast({
        title: "Submission Error",
        description: "Missing quiz or attempt data. Please refresh and try again.",
        variant: "destructive",
      });
      return;
    }

    // Save current answer before submitting
    saveCurrentAnswer();

    // Calculate total score
    const totalQuestions = quiz.questions.length;
    const correctAnswers = Object.entries(answers).filter(([questionId, answer]) => {
      const question = quiz.questions.find(q => q.question.id === questionId);
      return question && answer === question.question.correctAnswer;
    }).length;

    const percentage = totalQuestions > 0 ? (correctAnswers / totalQuestions) * 100 : 0;
    const totalScore = correctAnswers;

    const updateData = {
      completedAt: new Date().toISOString(),
      totalScore,
      percentage,
      status: "completed" as const,
      timeSpent: quiz.timeLimit ? (quiz.timeLimit * 60) - timeRemaining : 0
    };

    console.log("Submitting quiz with data:", { attemptId, updateData });
    completeQuizMutation.mutate({ attemptId, updateData });
  };

  // Show email input screen first
  if (!emailValidated) {
    return (
      <div className="max-w-md mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold text-gray-900">
              Access Quiz
            </CardTitle>
            <p className="text-gray-600 mt-2">
              Please enter your email address to access the quiz
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="email-input">Email Address</Label>
              <Input
                id="email-input"
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && validateStudentEmail()}
                placeholder="student@school.edu"
                className="mt-1"
                data-testid="input-student-email"
              />
            </div>
            <Button
              onClick={validateStudentEmail}
              disabled={isValidatingEmail || !emailInput.trim()}
              className="w-full"
              data-testid="button-validate-email"
            >
              {isValidatingEmail ? "Validating..." : "Access Quiz"}
            </Button>
            <div className="text-center">
              <p className="text-sm text-gray-500">
                Need help? Contact your teacher for assistance.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (quizLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Card>
          <CardContent className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted">Loading quiz...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Card>
          <CardContent className="p-8 text-center">
            <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Quiz Not Found</h3>
            <p className="text-muted mb-4">The quiz you're looking for doesn't exist or has been removed.</p>
            <p className="text-sm text-gray-500">
              Please contact your teacher if you need assistance.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (quizCompleted) {
    const totalQuestions = quiz.questions.length;
    const answeredQuestions = Object.keys(answers).length;
    const correctAnswers = Object.entries(answers).filter(([questionId, answer]) => {
      const question = quiz.questions.find(q => q.question.id === questionId);
      return question && answer === question.question.correctAnswer;
    }).length;
    const percentage = totalQuestions > 0 ? (correctAnswers / totalQuestions) * 100 : 0;

    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Card>
          <CardContent className="p-8 text-center">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-6" />
            <h2 className="text-2xl font-bold text-gray-900 mb-4" data-testid="text-quiz-completed">
              Quiz Completed!
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div>
                <div className="text-3xl font-bold text-primary" data-testid="text-final-score">
                  {percentage.toFixed(1)}%
                </div>
                <div className="text-sm text-muted">Final Score</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-secondary" data-testid="text-correct-answers">
                  {correctAnswers}/{totalQuestions}
                </div>
                <div className="text-sm text-muted">Correct Answers</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-accent" data-testid="text-time-spent">
                  {quiz.timeLimit ? formatTime((quiz.timeLimit * 60) - timeRemaining) : 'N/A'}
                </div>
                <div className="text-sm text-muted">Time Spent</div>
              </div>
            </div>
            <div className="text-center">
              <p className="text-lg text-gray-700 mb-4">
                Thank you for completing the quiz!
              </p>
              <p className="text-sm text-gray-500">
                Your results have been submitted to your teacher.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!quizStarted) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl font-bold text-gray-900" data-testid="text-quiz-title">
              {quiz.title}
            </CardTitle>
            <p className="text-muted">{quiz.description}</p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <BookOpen className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <div className="text-lg font-semibold" data-testid="text-question-count">
                    {quiz.questions.length}
                  </div>
                  <div className="text-sm text-muted">Questions</div>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <Clock className="h-6 w-6 text-secondary" />
                </div>
                <div>
                  <div className="text-lg font-semibold" data-testid="text-time-limit">
                    {quiz.timeLimit || 'No'} {quiz.timeLimit ? 'minutes' : 'time limit'}
                  </div>
                  <div className="text-sm text-muted">Time Limit</div>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-orange-100 rounded-lg">
                  <Flag className="h-6 w-6 text-accent" />
                </div>
                <div>
                  <div className="text-lg font-semibold" data-testid="text-passing-score">
                    {quiz.passingScore || 60}%
                  </div>
                  <div className="text-sm text-muted">Passing Score</div>
                </div>
              </div>
            </div>

            {quiz.instructions && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="font-medium text-blue-800 mb-2">Instructions</h3>
                <p className="text-blue-700 text-sm" data-testid="text-instructions">
                  {quiz.instructions}
                </p>
              </div>
            )}

            <div className="text-center">
              <Button 
                size="lg"
                className="bg-primary text-white hover:bg-primary/90"
                onClick={startQuiz}
                disabled={createAttemptMutation.isPending}
                data-testid="button-start-quiz"
              >
                {createAttemptMutation.isPending ? "Starting..." : "Start Quiz"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const currentQuestion = quiz.questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / quiz.questions.length) * 100;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Quiz Header */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h2 className="text-lg font-semibold text-gray-900" data-testid="text-quiz-header-title">
              {quiz.title}
            </h2>
            <Badge variant="outline" data-testid="text-question-progress">
              Question {currentQuestionIndex + 1} of {quiz.questions.length}
            </Badge>
            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
              <User className="w-4 h-4" />
              <span data-testid="text-student-info">{studentData?.name} ({studentData?.email})</span>
            </div>
          </div>
          {quiz.timeLimit && (
            <div className="flex items-center space-x-2">
              <Clock className="h-4 w-4 text-muted" />
              <span className={`font-medium ${timeRemaining < 300 ? 'text-red-600' : 'text-gray-900'}`} data-testid="text-time-remaining">
                {formatTime(timeRemaining)}
              </span>
            </div>
          )}
        </div>
        <Progress value={progress} className="mt-3" data-testid="progress-quiz" />
      </div>

      {/* Question Card */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <CardTitle className="text-lg text-gray-900 mb-2" data-testid="text-question-title">
                Question {currentQuestionIndex + 1}
              </CardTitle>
              <div 
                className="text-gray-700" 
                data-testid="text-question-content"
                dangerouslySetInnerHTML={{ __html: currentQuestion.question.questionStem }}
              />
              {/* Display question image if it exists */}
              {currentQuestion.question.imageUrl && (
                <div className="mt-4">
                  <img 
                    src={currentQuestion.question.imageUrl} 
                    alt="Question image" 
                    className="max-w-full h-auto rounded-lg border shadow-sm"
                    data-testid="question-image"
                  />
                </div>
              )}
            </div>
            <div className="ml-4">
              <Badge variant="secondary" data-testid="text-question-points">
                {currentQuestion.points || 1} point{(currentQuestion.points || 1) !== 1 ? 's' : ''}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {currentQuestion.question.type === 'multiple_choice' && currentQuestion.question.options ? (
            <RadioGroup
              value={(() => {
                // Find the index of the selected answer to set the radio value
                const selectedAnswer = answers[currentQuestion.question.id];
                const selectedIndex = (currentQuestion.question.options as string[]).findIndex(opt => opt === selectedAnswer);
                return selectedIndex >= 0 ? selectedIndex.toString() : "";
              })()}
              onValueChange={(value) => {
                // Find the option text by index and set that as the answer
                const optionIndex = parseInt(value);
                const optionText = (currentQuestion.question.options as string[])[optionIndex];
                handleAnswerChange(currentQuestion.question.id, optionText);
              }}
              data-testid="radio-group-options"
            >
              {(currentQuestion.question.options as string[]).map((option, index) => {
                const isSelected = answers[currentQuestion.question.id] === option;
                return (
                  <div key={index} className="flex items-center space-x-2">
                    <RadioGroupItem value={index.toString()} id={`option-${index}`} />
                    <Label htmlFor={`option-${index}`} className="flex-1 cursor-pointer">
                      <span dangerouslySetInnerHTML={{ __html: option }} />
                    </Label>
                  </div>
                );
              })}
            </RadioGroup>
          ) : (
            <Textarea
              placeholder="Type your answer here..."
              value={answers[currentQuestion.question.id] || ""}
              onChange={(e) => handleAnswerChange(currentQuestion.question.id, e.target.value)}
              className="min-h-[100px]"
              data-testid="textarea-answer"
            />
          )}
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex items-center justify-between mb-6">
        <Button
          variant="outline"
          onClick={previousQuestion}
          disabled={currentQuestionIndex === 0}
          data-testid="button-previous"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Previous
        </Button>

        <div className="flex items-center space-x-2">
          {quiz.questions.map((_, index) => (
            <Button
              key={index}
              variant={index === currentQuestionIndex ? "default" : "outline"}
              size="sm"
              className="w-8 h-8 p-0"
              onClick={() => goToQuestion(index)}
              data-testid={`button-question-${index}`}
            >
              {index + 1}
            </Button>
          ))}
        </div>

        {currentQuestionIndex === quiz.questions.length - 1 ? (
          <Button
            className="bg-secondary text-white hover:bg-secondary/90"
            onClick={handleSubmitQuiz}
            disabled={completeQuizMutation.isPending}
            data-testid="button-submit-quiz"
          >
            {completeQuizMutation.isPending ? "Submitting..." : "Submit Quiz"}
          </Button>
        ) : (
          <Button
            onClick={nextQuestion}
            data-testid="button-next"
          >
            Next
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        )}
      </div>

      {/* Question Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium text-gray-900">
            Question Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
            {quiz.questions.map((_, index) => {
              const isAnswered = !!answers[quiz.questions[index].question.id];
              const isCurrent = index === currentQuestionIndex;
              
              return (
                <button
                  key={index}
                  onClick={() => goToQuestion(index)}
                  className={`
                    w-8 h-8 rounded text-xs font-medium transition-colors
                    ${isCurrent 
                      ? 'bg-primary text-white' 
                      : isAnswered 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }
                  `}
                  data-testid={`overview-question-${index}`}
                >
                  {index + 1}
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-center space-x-6 mt-4 text-xs text-muted">
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 bg-green-100 rounded"></div>
              <span>Answered</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 bg-gray-100 rounded"></div>
              <span>Not Answered</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 bg-primary rounded"></div>
              <span>Current</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
