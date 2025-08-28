import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRoute, Link, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { 
  ArrowLeft, Save, Trash2, AlertTriangle, Clock, 
  CheckCircle, XCircle, Edit3, Lock, Unlock, Info
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { Quiz, Question } from "@shared/schema";

interface QuizWithQuestions extends Quiz {
  questions: Array<{
    id: string;
    questionId: string;
    orderIndex: number;
    points: number;
    question: Question;
  }>;
}

interface StudentWithAttempt {
  student: {
    id: string;
    name: string;
    email: string;
  };
  attempt?: {
    id: string;
    status: string;
  };
}

export default function QuizEdit() {
  const [match, params] = useRoute("/quiz-edit/:id");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const quizId = params?.id;
  const [editingQuestion, setEditingQuestion] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [questionToDelete, setQuestionToDelete] = useState<string | null>(null);

  const { data: quiz, isLoading: quizLoading } = useQuery<QuizWithQuestions>({
    queryKey: ["/api/quizzes", quizId, "questions"],
    enabled: !!quizId,
    staleTime: 0,
    gcTime: 0,
  });

  const { data: studentsWithAttempts = [], isLoading: studentsLoading } = useQuery<StudentWithAttempt[]>({
    queryKey: ["/api/quizzes", quizId, "students"],
    enabled: !!quizId,
    staleTime: 0,
    gcTime: 0,
  });

  // Check if any students have completed the quiz
  const hasAttempts = studentsWithAttempts.some(s => s.attempt?.status === 'completed');
  const totalAttempts = studentsWithAttempts.filter(s => s.attempt).length;

  const [quizData, setQuizData] = useState({
    title: "",
    description: "",
    timeLimit: 30,
    passingScore: 60,
    instructions: ""
  });

  const [questionEdits, setQuestionEdits] = useState<Record<string, {
    questionStem: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
  }>>({});

  useEffect(() => {
    if (quiz) {
      setQuizData({
        title: quiz.title,
        description: quiz.description || "",
        timeLimit: quiz.timeLimit || 30,
        passingScore: quiz.passingScore || 60,
        instructions: quiz.instructions || ""
      });

      // Initialize question edits
      const edits: Record<string, any> = {};
      quiz.questions.forEach((q, index) => {
        // Clean up correctAnswer - ensure it's a valid option index
        let currentCorrectAnswer = "0"; // default
        if (q.question.correctAnswer !== null && q.question.correctAnswer !== undefined) {
          const answerStr = q.question.correctAnswer.toString().trim();
          // Check if it's a valid numeric index
          const answerNum = parseInt(answerStr);
          if (!isNaN(answerNum) && answerNum >= 0 && answerNum < (q.question.options?.length || 4)) {
            currentCorrectAnswer = answerNum.toString();
          } else {
            // Invalid data - reset to first option
            currentCorrectAnswer = "0";
            console.warn(`Question ${index + 1} has invalid correctAnswer "${answerStr}", defaulting to 0`);
          }
        }
        
        edits[q.questionId] = {
          questionStem: q.question.questionStem,
          options: q.question.options,
          correctAnswer: currentCorrectAnswer,
          explanation: q.question.explanation || ""
        };
      });
      setQuestionEdits(edits);
    }
  }, [quiz]);

  const updateQuizMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("PUT", `/api/quizzes/${quizId}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quizzes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/quizzes", quizId] });
      toast({
        title: "Quiz Updated",
        description: "Quiz settings have been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Failed to update quiz. Please try again.",
        variant: "destructive",
      });
    }
  });

  const updateQuestionMutation = useMutation({
    mutationFn: async ({ questionId, data }: { questionId: string; data: any }) => {
      const response = await apiRequest("PUT", `/api/questions/${questionId}`, data);
      return response.json();
    },
    onSuccess: (result, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/quizzes", quizId, "questions"] });
      setEditingQuestion(null);
      
      // Check if this was a correct answer change that might trigger re-grading
      const originalQuestion = quiz?.questions.find(q => q.questionId === variables.questionId);
      const correctAnswerChanged = originalQuestion && 
        variables.data.correctAnswer !== undefined &&
        variables.data.correctAnswer !== originalQuestion.question.correctAnswer;
      
      if (correctAnswerChanged && totalAttempts > 0) {
        toast({
          title: "✅ Question updated & scores recalculated",
          description: `Question saved successfully. All ${totalAttempts} submitted quizzes have been automatically re-graded with the new correct answer.`,
          duration: 5000,
        });
      } else {
        toast({
          title: "Question Updated",
          description: "Question has been updated successfully.",
        });
      }
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Failed to update question. Please try again.",
        variant: "destructive",
      });
    }
  });

  const deleteQuestionMutation = useMutation({
    mutationFn: async (questionId: string) => {
      await apiRequest("DELETE", `/api/quizzes/${quizId}/questions/${questionId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quizzes", quizId, "questions"] });
      setDeleteDialogOpen(false);
      setQuestionToDelete(null);
      toast({
        title: "Question Deleted",
        description: "Question has been removed from the quiz.",
      });
    },
    onError: () => {
      toast({
        title: "Delete Failed",
        description: "Failed to delete question. Please try again.",
        variant: "destructive",
      });
    }
  });

  const handleSaveQuiz = () => {
    updateQuizMutation.mutate(quizData);
  };

  const handleSaveQuestion = (questionId: string) => {
    const edits = questionEdits[questionId];
    if (!edits) return;

    // Get original question data to preserve required fields
    const originalQuestion = quiz?.questions.find(q => q.questionId === questionId)?.question;
    if (!originalQuestion) return;

    updateQuestionMutation.mutate({
      questionId,
      data: {
        questionStem: edits.questionStem,
        type: originalQuestion.type,
        options: edits.options,
        correctAnswer: edits.correctAnswer,
        explanation: edits.explanation,
        difficulty: originalQuestion.difficulty,
        bloomLevel: originalQuestion.bloomLevel,
        subjectId: originalQuestion.subjectId,
        chapterId: originalQuestion.chapterId,
        learningObjectiveId: originalQuestion.learningObjectiveId,
        concepts: originalQuestion.concepts,
        createdBy: originalQuestion.createdBy
      }
    });
  };

  const handleDeleteQuestion = (questionId: string) => {
    setQuestionToDelete(questionId);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (questionToDelete) {
      deleteQuestionMutation.mutate(questionToDelete);
    }
  };

  const updateQuestionEdit = (questionId: string, field: string, value: any) => {
    setQuestionEdits(prev => ({
      ...prev,
      [questionId]: {
        ...prev[questionId],
        [field]: value
      }
    }));
  };

  const updateQuestionOption = (questionId: string, optionIndex: number, value: string) => {
    setQuestionEdits(prev => ({
      ...prev,
      [questionId]: {
        ...prev[questionId],
        options: prev[questionId].options.map((option, index) => 
          index === optionIndex ? value : option
        )
      }
    }));
  };

  if (quizLoading || studentsLoading) {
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
            <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Quiz Not Found</h3>
            <p className="text-gray-600 mb-4">The quiz you're trying to edit doesn't exist.</p>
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
          <Link href={`/quiz-view/${quizId}`}>
            <Button variant="ghost" size="sm" data-testid="button-back">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to View
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900" data-testid="text-page-title">
              Edit Quiz: {quiz.title}
            </h1>
            <div className="flex items-center space-x-4 mt-2">
              {hasAttempts ? (
                <Badge variant="destructive" className="flex items-center space-x-1">
                  <Lock className="w-3 h-3" />
                  <span>Limited Editing ({totalAttempts} attempts)</span>
                </Badge>
              ) : (
                <Badge variant="default" className="flex items-center space-x-1">
                  <Unlock className="w-3 h-3" />
                  <span>Full Editing (No attempts)</span>
                </Badge>
              )}
            </div>
          </div>
        </div>
        
        <div className="mt-4 sm:mt-0">
          <Button 
            onClick={handleSaveQuiz}
            disabled={updateQuizMutation.isPending}
            data-testid="button-save-quiz"
          >
            <Save className="w-4 h-4 mr-2" />
            Save Quiz Settings
          </Button>
        </div>
      </div>

      {/* Editing Restrictions Notice */}
      {hasAttempts && (
        <Card className="mb-6 border-orange-200 bg-orange-50">
          <CardContent className="p-4">
            <div className="flex items-start space-x-3">
              <AlertTriangle className="w-5 h-5 text-orange-600 mt-0.5" />
              <div>
                <h4 className="font-medium text-orange-900">Limited Editing Mode</h4>
                <p className="text-sm text-orange-700 mt-1">
                  This quiz has been attempted by students. You can only edit:
                </p>
                <ul className="text-sm text-orange-700 mt-2 ml-4 list-disc">
                  <li>Quiz settings (time limit, passing score, instructions)</li>
                  <li>Correct answers and explanations</li>
                  <li>Question options (but not question text)</li>
                </ul>
                <p className="text-sm text-orange-700 mt-2">
                  Question text and stems cannot be modified to maintain test integrity.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quiz Settings */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Edit3 className="w-5 h-5" />
            <span>Quiz Settings</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="title">Quiz Title</Label>
              <Input
                id="title"
                value={quizData.title}
                onChange={(e) => setQuizData(prev => ({ ...prev, title: e.target.value }))}
                disabled={hasAttempts}
                data-testid="input-quiz-title"
              />
              {hasAttempts && (
                <p className="text-xs text-gray-500 mt-1">Cannot edit title after attempts</p>
              )}
            </div>
            
            <div>
              <Label htmlFor="timeLimit">Time Limit (minutes)</Label>
              <Input
                id="timeLimit"
                type="number"
                value={quizData.timeLimit.toString()}
                onChange={(e) => setQuizData(prev => ({ ...prev, timeLimit: e.target.value === '' ? 0 : parseInt(e.target.value) }))}
                data-testid="input-time-limit"
              />
            </div>

            <div>
              <Label htmlFor="passingScore">Passing Score (%)</Label>
              <Input
                id="passingScore"
                type="number"
                value={quizData.passingScore.toString()}
                onChange={(e) => setQuizData(prev => ({ ...prev, passingScore: e.target.value === '' ? 0 : parseInt(e.target.value) }))}
                data-testid="input-passing-score"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={quizData.description}
              onChange={(e) => setQuizData(prev => ({ ...prev, description: e.target.value }))}
              disabled={hasAttempts}
              data-testid="textarea-description"
            />
          </div>

          <div>
            <Label htmlFor="instructions">Instructions</Label>
            <Textarea
              id="instructions"
              value={quizData.instructions}
              onChange={(e) => setQuizData(prev => ({ ...prev, instructions: e.target.value }))}
              data-testid="textarea-instructions"
            />
          </div>
        </CardContent>
      </Card>

      {/* Questions */}
      <div className="space-y-6">
        <h2 className="text-2xl font-bold text-gray-900">Questions ({quiz.questions.length})</h2>
        
        {quiz.questions.map((q, index) => {
          const questionData = questionEdits[q.questionId] || {};
          const isEditing = editingQuestion === q.questionId;
          
          return (
            <Card key={q.questionId} className="relative">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-lg">
                  Question {index + 1}
                  {hasAttempts && (
                    <Badge variant="outline" className="ml-2 text-xs">
                      Limited Edit
                    </Badge>
                  )}
                </CardTitle>
                <div className="flex space-x-2">
                  {isEditing ? (
                    <>
                      <Button
                        size="sm"
                        onClick={() => handleSaveQuestion(q.questionId)}
                        disabled={updateQuestionMutation.isPending}
                        data-testid={`button-save-question-${index}`}
                      >
                        <Save className="w-3 h-3 mr-1" />
                        Save
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setEditingQuestion(null)}
                        data-testid={`button-cancel-question-${index}`}
                      >
                        Cancel
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setEditingQuestion(q.questionId)}
                        data-testid={`button-edit-question-${index}`}
                      >
                        <Edit3 className="w-3 h-3 mr-1" />
                        Edit
                      </Button>
                      {!hasAttempts && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDeleteQuestion(q.questionId)}
                          className="text-red-600 hover:text-red-700"
                          data-testid={`button-delete-question-${index}`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </CardHeader>
              
              <CardContent className="space-y-4">
                {/* Question Text */}
                <div>
                  <Label>Question Text</Label>
                  {isEditing && !hasAttempts ? (
                    <Textarea
                      value={questionData.questionStem || ""}
                      onChange={(e) => updateQuestionEdit(q.questionId, 'questionStem', e.target.value)}
                      data-testid={`textarea-question-text-${index}`}
                    />
                  ) : (
                    <div className="p-3 bg-gray-50 rounded border min-h-[60px]">
                      <div 
                        dangerouslySetInnerHTML={{ 
                          __html: questionData.questionStem || q.question.questionStem 
                        }}
                      />
                      {hasAttempts && isEditing && (
                        <p className="text-xs text-gray-500 mt-2">
                          <Lock className="w-3 h-3 inline mr-1" />
                          Question text cannot be edited after attempts
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Options */}
                <div>
                  <Label>Answer Options</Label>
                  <div className="space-y-2">
                    {isEditing ? (
                      <RadioGroup 
                        value={questionData.correctAnswer || "0"}
                        onValueChange={(value) => updateQuestionEdit(q.questionId, 'correctAnswer', value)}
                      >
                        {(questionData.options || q.question.options).map((option: string, optionIndex: number) => (
                          <div key={optionIndex} className="flex items-center space-x-3">
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem 
                                value={optionIndex.toString()}
                              />
                              <span className="text-sm font-medium">
                                {String.fromCharCode(65 + optionIndex)}.
                              </span>
                            </div>
                            
                            <div className="flex-1 flex items-center space-x-2">
                              <div 
                                className="flex-1 p-2 bg-gray-50 border rounded min-h-[40px] flex items-center"
                                dangerouslySetInnerHTML={{ __html: option }}
                              />
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  const newValue = prompt("Edit option:", option.replace(/<[^>]*>/g, ''));
                                  if (newValue !== null) {
                                    updateQuestionOption(q.questionId, optionIndex, newValue);
                                  }
                                }}
                                className="text-blue-600 hover:text-blue-700"
                              >
                                <Edit3 className="h-4 w-4" />
                              </Button>
                            </div>
                            
                            {optionIndex.toString() === questionData.correctAnswer && (
                              <CheckCircle className="w-4 h-4 text-green-600" />
                            )}
                          </div>
                        ))}
                      </RadioGroup>
                    ) : (
                      <div className="space-y-2">
                        {(q.question.options || []).map((option: string, optionIndex: number) => (
                          <div key={optionIndex} className="flex items-center space-x-3">
                            <div className="flex items-center space-x-2">
                              <div className={`w-4 h-4 rounded-full border-2 ${
                                optionIndex.toString() === (q.question.correctAnswer?.toString() || "0") 
                                  ? 'bg-blue-600 border-blue-600' 
                                  : 'border-gray-300'
                              }`}>
                                {optionIndex.toString() === (q.question.correctAnswer?.toString() || "0") && (
                                  <div className="w-2 h-2 bg-white rounded-full m-0.5" />
                                )}
                              </div>
                              <span className="text-sm font-medium">
                                {String.fromCharCode(65 + optionIndex)}.
                              </span>
                            </div>
                            
                            <span 
                              className="flex-1 p-2 bg-gray-50 rounded"
                              dangerouslySetInnerHTML={{ __html: option }}
                            />
                            
                            {optionIndex.toString() === (q.question.correctAnswer?.toString() || "0") && (
                              <CheckCircle className="w-4 h-4 text-green-600" />
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Explanation */}
                <div>
                  <Label>Explanation (Optional)</Label>
                  {isEditing ? (
                    <Textarea
                      value={questionData.explanation || ""}
                      onChange={(e) => updateQuestionEdit(q.questionId, 'explanation', e.target.value)}
                      placeholder="Explain why this is the correct answer..."
                      data-testid={`textarea-explanation-${index}`}
                    />
                  ) : (
                    <div className="p-3 bg-gray-50 rounded border min-h-[60px]">
                      {questionData.explanation || q.question.explanation || "No explanation provided"}
                    </div>
                  )}
                </div>

                {/* Question Metadata */}
                <div className="flex flex-wrap gap-2 pt-2 border-t">
                  <Badge variant="outline">
                    {q.question.difficulty}
                  </Badge>
                  <Badge variant="outline">
                    {q.question.bloomLevel}
                  </Badge>
                  <Badge variant="outline">
                    {q.points} points
                  </Badge>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Question</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this question? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={confirmDelete}
              disabled={deleteQuestionMutation.isPending}
            >
              Delete Question
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}