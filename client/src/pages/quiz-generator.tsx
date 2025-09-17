import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { RotateCcw, Save } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { Quiz, Subject, Chapter, LearningObjective, Question } from "@shared/schema";

interface QuizConfig {
  title: string;
  subjectId: string;
  selectedChapters: string[];
  selectedObjectives: string[];
  questionCount: number | string;
  timeLimit: number | string;
  easyPercentage: number | string;
  mediumPercentage: number | string;
  hardPercentage: number | string;
  questionSource: string;
}

export default function QuizGenerator() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [config, setConfig] = useState<QuizConfig>({
    title: "",
    subjectId: "",
    selectedChapters: [],
    selectedObjectives: [],
    questionCount: 10,
    timeLimit: 30,
    easyPercentage: 30,
    mediumPercentage: 50,
    hardPercentage: 20,
    questionSource: "all"
  });

  const [preview, setPreview] = useState({
    totalQuestions: 0,
    easyQuestions: 0,
    mediumQuestions: 0,
    hardQuestions: 0,
    bloomCoverage: {
      recall: 30,
      understanding: 40,
      apply: 30
    }
  });

  const [previewQuestions, setPreviewQuestions] = useState<Question[]>([]);

  const { data: subjects = [] } = useQuery<Subject[]>({
    queryKey: ["/api/subjects"],
  });

  const { data: chapters = [] } = useQuery<Chapter[]>({
    queryKey: ["/api/subjects", config.subjectId, "chapters"],
    enabled: !!config.subjectId,
    retry: false, // Don't retry on failure
  });

  const { data: objectives = [] } = useQuery<LearningObjective[]>({
    queryKey: ["/api/chapters", config.selectedChapters, "objectives"],
    queryFn: async () => {
      if (config.selectedChapters.length === 0) return [];
      
      const allObjectives = [];
      for (const chapterId of config.selectedChapters) {
        const response = await fetch(`/api/chapters/${chapterId}/objectives`);
        if (response.ok) {
          const chapterObjectives = await response.json();
          allObjectives.push(...chapterObjectives);
        }
      }
      return allObjectives;
    },
    enabled: config.selectedChapters.length > 0,
    retry: false,
  });

  // Query to get available questions count for preview
  const { data: availableQuestions = [] } = useQuery({
    queryKey: ["/api/questions", config.subjectId, config.selectedChapters, config.selectedObjectives, config.questionSource],
    queryFn: async () => {
      try {
        const params = new URLSearchParams();
        if (config.subjectId) params.append('subjectId', config.subjectId);
        if (config.questionSource && config.questionSource !== 'all') params.append('questionSource', config.questionSource);
        
        // If specific chapters selected, filter by those
        if (config.selectedChapters.length > 0) {
          const allQuestions = [];
          
          // If learning objectives are selected, query by objectives instead of chapters
          if (config.selectedObjectives.length > 0) {
            for (const objectiveId of config.selectedObjectives) {
              const objectiveParams = new URLSearchParams();
              if (config.subjectId) objectiveParams.append('subjectId', config.subjectId);
              if (config.questionSource && config.questionSource !== 'all') objectiveParams.append('questionSource', config.questionSource);
              objectiveParams.append('learningObjectiveId', objectiveId);
              
              const response = await fetch(`/api/questions?${objectiveParams}`);
              if (response.ok) {
                const data = await response.json();
                const questions = Array.isArray(data.questions) ? data.questions : data;
                allQuestions.push(...questions);
              }
            }
          } else {
            // No learning objectives selected, query by chapters
            for (const chapterId of config.selectedChapters) {
              const chapterParams = new URLSearchParams();
              if (config.subjectId) chapterParams.append('subjectId', config.subjectId);
              if (config.questionSource && config.questionSource !== 'all') chapterParams.append('questionSource', config.questionSource);
              chapterParams.append('chapterId', chapterId);
              
              const response = await fetch(`/api/questions?${chapterParams}`);
              if (response.ok) {
                const data = await response.json();
                const questions = Array.isArray(data.questions) ? data.questions : data;
                allQuestions.push(...questions);
              }
            }
          }
          return allQuestions;
        }
        
        let response = await fetch(`/api/questions?${params}`);
        if (!response.ok) {
          console.error('Questions API failed:', response.status, response.statusText);
          return []; 
        }
        let data = await response.json();
        let questions = Array.isArray(data.questions) ? data.questions : data;
        
        // If no questions found with subject filter, try getting unassigned questions
        if (questions.length === 0 && config.subjectId && config.selectedChapters.length === 0) {
          console.log('No questions found for subject, checking unassigned questions...');
          const fallbackParams = new URLSearchParams();
          if (config.questionSource && config.questionSource !== 'all') fallbackParams.append('questionSource', config.questionSource);
          response = await fetch(`/api/questions?${fallbackParams}`); // Get all questions with source filter
          if (response.ok) {
            data = await response.json();
            const allQuestions = Array.isArray(data.questions) ? data.questions : data;
            // Filter to only show unassigned questions (subjectId is null)
            questions = allQuestions.filter((q: any) => !q.subjectId);
            console.log(`Found ${questions.length} unassigned questions`);
          }
        }
        
        return questions;
      } catch (error) {
        console.error('Error fetching questions:', error);
        return []; 
      }
    },
    enabled: !!config.subjectId,
    retry: false,
  });

  const createQuizMutation = useMutation({
    mutationFn: async (quizData: any) => {
      const response = await apiRequest("POST", "/api/quizzes", quizData);
      return response.json();
    },
    onSuccess: (quiz: Quiz) => {
      toast({
        title: "Quiz Created",
        description: `Quiz "${quiz.title}" has been created successfully.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/quizzes"] });
      // Reset form
      setConfig({
        title: "",
        subjectId: "",
        selectedChapters: [],
        selectedObjectives: [],
        questionCount: 10,
        timeLimit: 30,
        easyPercentage: 30,
        mediumPercentage: 50,
        hardPercentage: 20,
        questionSource: "all"
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create quiz. Please try again.",
        variant: "destructive",
      });
    }
  });

  const updateConfig = (field: keyof QuizConfig, value: any) => {
    setConfig(prev => ({ ...prev, [field]: value }));
  };

  const generatePreviewQuestions = (currentConfig: QuizConfig) => {
    const { questionCount, easyPercentage, mediumPercentage, hardPercentage } = currentConfig;
    
    // Convert to numbers
    const numQuestionCount = typeof questionCount === 'string' ? parseInt(questionCount) || 10 : questionCount;
    const numEasyPercentage = typeof easyPercentage === 'string' ? parseInt(easyPercentage) || 30 : easyPercentage;
    const numMediumPercentage = typeof mediumPercentage === 'string' ? parseInt(mediumPercentage) || 50 : mediumPercentage;
    const numHardPercentage = typeof hardPercentage === 'string' ? parseInt(hardPercentage) || 20 : hardPercentage;
    
    if (availableQuestions.length === 0 || numQuestionCount === 0) {
      setPreviewQuestions([]);
      return;
    }

    // Use the same filtering logic as the available questions
    let filteredQuestions = [...availableQuestions];
    
    // Separate by difficulty
    const easyQuestions = filteredQuestions.filter((q: any) => q.difficulty === 'easy');
    const mediumQuestions = filteredQuestions.filter((q: any) => q.difficulty === 'medium');
    const hardQuestions = filteredQuestions.filter((q: any) => q.difficulty === 'hard');
    
    // Calculate target counts
    const easyCount = Math.round((numQuestionCount * numEasyPercentage) / 100);
    const mediumCount = Math.round((numQuestionCount * numMediumPercentage) / 100);
    const hardCount = Math.round((numQuestionCount * numHardPercentage) / 100);
    
    // Select questions (shuffle for variety)
    const selectedQuestions: any[] = [];
    
    // Select easy questions
    const shuffledEasy = [...easyQuestions].sort(() => Math.random() - 0.5);
    selectedQuestions.push(...shuffledEasy.slice(0, Math.min(easyCount, easyQuestions.length)));
    
    // Select medium questions
    const shuffledMedium = [...mediumQuestions].sort(() => Math.random() - 0.5);
    selectedQuestions.push(...shuffledMedium.slice(0, Math.min(mediumCount, mediumQuestions.length)));
    
    // Select hard questions
    const shuffledHard = [...hardQuestions].sort(() => Math.random() - 0.5);
    selectedQuestions.push(...shuffledHard.slice(0, Math.min(hardCount, hardQuestions.length)));
    
    // Fill remaining slots with any available questions
    const remaining = numQuestionCount - selectedQuestions.length;
    if (remaining > 0) {
      const unusedQuestions = filteredQuestions.filter(q => !selectedQuestions.find(sq => sq.id === q.id));
      const shuffledUnused = [...unusedQuestions].sort(() => Math.random() - 0.5);
      selectedQuestions.push(...shuffledUnused.slice(0, remaining));
    }
    
    const finalQuestions = selectedQuestions.slice(0, numQuestionCount);
    setPreviewQuestions(finalQuestions);
  };

  const updatePreview = (currentConfig: QuizConfig) => {
    // Update preview based on available questions
    if (availableQuestions.length === 0) {
      setPreview({
        totalQuestions: 0,
        easyQuestions: 0,
        mediumQuestions: 0,
        hardQuestions: 0,
        bloomCoverage: {
          recall: 0,
          understanding: 0,
          apply: 0
        }
      });
      return;
    }

    // Calculate available questions by difficulty
    const easyCount = availableQuestions.filter((q: any) => q.difficulty === 'easy').length;
    const mediumCount = availableQuestions.filter((q: any) => q.difficulty === 'medium').length;
    const hardCount = availableQuestions.filter((q: any) => q.difficulty === 'hard').length;
    
    setPreview({
      totalQuestions: availableQuestions.length,
      easyQuestions: easyCount,
      mediumQuestions: mediumCount,
      hardQuestions: hardCount,
      bloomCoverage: {
        recall: 30,
        understanding: 40,
        apply: 30
      }
    });
  };

  const replaceQuestion = (questionToReplace: Question) => {
    // Find available questions that can replace this one (same difficulty, not already selected)
    const availableReplacements = availableQuestions.filter((q: any) => 
      q.difficulty === questionToReplace.difficulty && 
      !previewQuestions.find(pq => pq.id === q.id)
    );
    
    if (availableReplacements.length === 0) {
      toast({
        title: "No Replacement Available",
        description: `No other ${questionToReplace.difficulty} questions available to replace this one.`,
        variant: "destructive",
      });
      return;
    }
    
    // Select a random replacement
    const replacement = availableReplacements[Math.floor(Math.random() * availableReplacements.length)];
    
    // Replace the question in preview
    setPreviewQuestions(prev => 
      prev.map(q => q.id === questionToReplace.id ? replacement : q)
    );
    
    toast({
      title: "Question Replaced",
      description: `Replaced with another ${replacement.difficulty} question.`,
    });
  };

  // Update preview whenever config or available questions change
  useEffect(() => {
    updatePreview(config);
    generatePreviewQuestions(config);
  }, [config, availableQuestions]);

  const handleChapterToggle = (chapterId: string, checked: boolean) => {
    const newChapters = checked
      ? [...config.selectedChapters, chapterId]
      : config.selectedChapters.filter(id => id !== chapterId);
    
    updateConfig('selectedChapters', newChapters);
    
    // Clear selected objectives when chapters change
    if (!checked) {
      // Remove objectives that belong to this chapter
      const objectivesToRemove = objectives
        .filter(obj => obj.chapterId === chapterId)
        .map(obj => obj.id);
      const updatedObjectives = config.selectedObjectives.filter(
        id => !objectivesToRemove.includes(id)
      );
      updateConfig('selectedObjectives', updatedObjectives);
    }
  };

  const handleObjectiveToggle = (objectiveId: string, checked: boolean) => {
    const newObjectives = checked
      ? [...config.selectedObjectives, objectiveId]
      : config.selectedObjectives.filter(id => id !== objectiveId);
    
    updateConfig('selectedObjectives', newObjectives);
  };

  const handleSelectAllObjectives = () => {
    if (config.selectedObjectives.length === objectives.length) {
      // Deselect all
      updateConfig('selectedObjectives', []);
    } else {
      // Select all
      updateConfig('selectedObjectives', objectives.map(obj => obj.id));
    }
  };

  const handlePercentageChange = (field: 'easyPercentage' | 'mediumPercentage' | 'hardPercentage', value: number) => {
    setConfig(prev => ({ ...prev, [field]: value }));
  };

  const regenerateQuiz = () => {
    updatePreview(config);
    toast({
      title: "Quiz Regenerated",
      description: "Quiz configuration has been updated with new parameters.",
    });
  };

  const createQuiz = () => {
    if (!config.title.trim()) {
      toast({
        title: "Error",
        description: "Please enter a quiz title.",
        variant: "destructive",
      });
      return;
    }

    if (!config.subjectId) {
      toast({
        title: "Error", 
        description: "Please select a subject.",
        variant: "destructive",
      });
      return;
    }

    // Check if there are any available questions
    if (!availableQuestions || availableQuestions.length === 0) {
      toast({
        title: "No Questions Available",
        description: "There are no questions available for the selected criteria. Please add questions or change your selection.",
        variant: "destructive",
      });
      return;
    }

    // Check if we can generate the requested number of questions
    if (preview.totalQuestions === 0) {
      toast({
        title: "Cannot Generate Quiz",
        description: "No questions match your criteria. Please adjust your selection or add more questions to the question bank.",
        variant: "destructive",
      });
      return;
    }

    // Convert percentages to numbers for validation
    const numEasy = typeof config.easyPercentage === 'string' ? 30 : config.easyPercentage;
    const numMedium = typeof config.mediumPercentage === 'string' ? 50 : config.mediumPercentage;
    const numHard = typeof config.hardPercentage === 'string' ? 20 : config.hardPercentage;
    
    // Validate difficulty percentages add up to 100%
    if (numEasy + numMedium + numHard !== 100) {
      toast({
        title: "Error",
        description: "Difficulty percentages must add up to 100%.",
        variant: "destructive",
      });
      return;
    }

    const quizData = {
      title: config.title,
      description: `Generated quiz for ${config.questionCount} questions`,
      subjectId: config.subjectId,
      chapterId: config.selectedChapters.length === 1 ? config.selectedChapters[0] : null, // Only set if single chapter
      timeLimit: config.timeLimit,
      totalPoints: config.questionCount,
      passingScore: 60,
      isActive: true,
      instructions: "Read each question carefully and select the best answer.",
      easyPercentage: config.easyPercentage,
      mediumPercentage: config.mediumPercentage,
      hardPercentage: config.hardPercentage,
      createdBy: "b6ad4227-b910-4c4a-8315-c81e9bb3eb5a", // Default teacher ID
      selectedChapters: config.selectedChapters,
      selectedObjectives: config.selectedObjectives
    };

    createQuizMutation.mutate(quizData);
  };

  // Initialize preview
  useState(() => {
    updatePreview(config);
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl font-semibold text-gray-900">
            Smart Quiz Generator
          </CardTitle>
          <p className="text-muted mt-1">
            Create targeted quizzes based on learning objectives and difficulty levels
          </p>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Quiz Configuration */}
            <div className="space-y-6">
              <div>
                <Label htmlFor="title" className="text-sm font-medium text-gray-700">
                  Quiz Title
                </Label>
                <Input
                  id="title"
                  type="text"
                  placeholder="Enter quiz title..."
                  value={config.title}
                  onChange={(e) => updateConfig('title', e.target.value)}
                  data-testid="input-quiz-title"
                />
              </div>

              <div>
                <Label className="text-sm font-medium text-gray-700 mb-2 block">
                  Subject
                </Label>
                <Select value={config.subjectId} onValueChange={(value) => {
                  updateConfig('subjectId', value);
                  updateConfig('selectedChapters', []); // Clear chapters when subject changes
                  updateConfig('selectedObjectives', []); // Clear objectives when subject changes
                }}>
                  <SelectTrigger data-testid="select-subject">
                    <SelectValue placeholder="Select Subject" />
                  </SelectTrigger>
                  <SelectContent>
                    {subjects.map((subject: Subject) => (
                      <SelectItem key={subject.id} value={subject.id}>
                        {subject.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-sm font-medium text-gray-700 mb-2 block">
                  Chapters
                </Label>
                <div className="space-y-2 max-h-40 overflow-y-auto border border-gray-200 rounded-lg p-3">
                  {chapters.length === 0 ? (
                    <p className="text-sm text-muted">Select a subject to see chapters</p>
                  ) : (
                    chapters.map((chapter: Chapter) => (
                      <div key={chapter.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={chapter.id}
                          checked={config.selectedChapters.includes(chapter.id)}
                          onCheckedChange={(checked) => handleChapterToggle(chapter.id, !!checked)}
                          data-testid={`checkbox-chapter-${chapter.id}`}
                        />
                        <Label htmlFor={chapter.id} className="text-sm text-gray-700 cursor-pointer">
                          {chapter.name}
                        </Label>
                      </div>
                    ))
                  )}
                </div>
                {config.selectedChapters.length > 0 && (
                  <div className="text-xs text-blue-600 mt-1">
                    {config.selectedChapters.length} chapter{config.selectedChapters.length !== 1 ? 's' : ''} selected
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-sm font-medium text-gray-700">
                    Learning Objectives
                  </Label>
                  {objectives.length > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleSelectAllObjectives}
                      className="text-xs px-2 py-1 h-6"
                      data-testid="button-select-all-objectives"
                    >
                      {config.selectedObjectives.length === objectives.length ? 'Clear All' : 'Select All'}
                    </Button>
                  )}
                </div>
                <div className="space-y-2 max-h-32 overflow-y-auto border border-gray-200 rounded-lg p-3">
                  {objectives.length === 0 ? (
                    <p className="text-sm text-muted">Select chapters to see learning objectives</p>
                  ) : (
                    objectives.map((objective: LearningObjective) => (
                      <div key={objective.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={objective.id}
                          checked={config.selectedObjectives.includes(objective.id)}
                          onCheckedChange={(checked) => handleObjectiveToggle(objective.id, !!checked)}
                          data-testid={`checkbox-objective-${objective.id}`}
                        />
                        <Label htmlFor={objective.id} className="text-sm text-gray-700 cursor-pointer">
                          {objective.name}
                        </Label>
                      </div>
                    ))
                  )}
                </div>
                {config.selectedObjectives.length > 0 && (
                  <div className="text-xs text-green-600 mt-1">
                    {config.selectedObjectives.length} objective{config.selectedObjectives.length !== 1 ? 's' : ''} selected
                  </div>
                )}
              </div>

              {/* Available Questions Summary */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-blue-900">Available Questions</span>
                  <span className={`text-sm font-medium ${availableQuestions.length === 0 ? 'text-red-500' : 'text-blue-600'}`} data-testid="text-total-selected">
                    {availableQuestions.length === 0 ? 'No questions available' : `${availableQuestions.length} available`}
                  </span>
                </div>
                {availableQuestions.length === 0 && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3 mb-3">
                    <p className="text-sm text-yellow-700">
                      💡 No questions assigned to this subject yet. Import questions and assign them to subjects, or check the Question Bank for unassigned questions.
                    </p>
                  </div>
                )}
                {availableQuestions.length > 0 && availableQuestions.some((q: any) => !q.subjectId) && (
                  <div className="bg-blue-100 border border-blue-300 rounded-md p-3 mb-3">
                    <p className="text-sm text-blue-700">
                      ℹ️ Including {availableQuestions.filter((q: any) => !q.subjectId).length} unassigned questions. You can use these or assign them to subjects first.
                    </p>
                  </div>
                )}
                <div className="grid grid-cols-3 gap-4 text-sm text-blue-700">
                  <div className="flex items-center space-x-1">
                    <span>Easy:</span>
                    <span className="font-medium" data-testid="text-easy-count">{availableQuestions.filter((q: any) => q.difficulty === 'easy').length}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <span>Medium:</span>
                    <span className="font-medium" data-testid="text-medium-count">{availableQuestions.filter((q: any) => q.difficulty === 'medium').length}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <span>Hard:</span>
                    <span className="font-medium" data-testid="text-hard-count">{availableQuestions.filter((q: any) => q.difficulty === 'hard').length}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="questionCount" className="text-sm font-medium text-gray-700">
                    Number of Questions
                  </Label>
                  <Input
                    id="questionCount"
                    type="number"
                    min="1"
                    max="50"
                    value={config.questionCount}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (value === '') {
                        updateConfig('questionCount', '');
                      } else {
                        const num = parseInt(value);
                        if (!isNaN(num) && num >= 1) {
                          updateConfig('questionCount', num);
                        }
                      }
                    }}
                    onBlur={(e) => {
                      if (e.target.value === '' || parseInt(e.target.value) < 1) {
                        updateConfig('questionCount', 1);
                      }
                    }}
                    data-testid="input-question-count"
                  />
                </div>
                <div>
                  <Label htmlFor="timeLimit" className="text-sm font-medium text-gray-700">
                    Time Limit (minutes)
                  </Label>
                  <Input
                    id="timeLimit"
                    type="number"
                    min="5"
                    max="180"
                    value={config.timeLimit}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (value === '') {
                        updateConfig('timeLimit', '');
                      } else {
                        const num = parseInt(value);
                        if (!isNaN(num)) {
                          updateConfig('timeLimit', num);
                        }
                      }
                    }}
                    onBlur={(e) => {
                      if (e.target.value === '' || parseInt(e.target.value) < 5) {
                        updateConfig('timeLimit', 5);
                      }
                    }}
                    data-testid="input-time-limit"
                  />
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium text-gray-700 mb-3 block">
                  Difficulty Distribution
                </Label>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-sm text-gray-600">Easy</label>
                    <div className="flex items-center space-x-2">
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        value={config.easyPercentage}
                        onChange={(e) => {
                          const value = e.target.value;
                          if (value === '') {
                            updateConfig('easyPercentage', '');
                          } else {
                            const num = parseInt(value);
                            if (!isNaN(num) && num >= 0 && num <= 100) {
                              updateConfig('easyPercentage', num);
                            }
                          }
                        }}
                        onBlur={(e) => {
                          if (e.target.value === '' || parseInt(e.target.value) < 0) {
                            updateConfig('easyPercentage', 0);
                          }
                        }}
                        className="w-16 text-center"
                        data-testid="input-easy-percentage"
                      />
                      <span className="text-sm text-gray-600">%</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <label className="text-sm text-gray-600">Medium</label>
                    <div className="flex items-center space-x-2">
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        value={config.mediumPercentage}
                        onChange={(e) => {
                          const value = e.target.value;
                          if (value === '') {
                            updateConfig('mediumPercentage', '');
                          } else {
                            const num = parseInt(value);
                            if (!isNaN(num) && num >= 0 && num <= 100) {
                              updateConfig('mediumPercentage', num);
                            }
                          }
                        }}
                        onBlur={(e) => {
                          if (e.target.value === '' || parseInt(e.target.value) < 0) {
                            updateConfig('mediumPercentage', 0);
                          }
                        }}
                        className="w-16 text-center"
                        data-testid="input-medium-percentage"
                      />
                      <span className="text-sm text-gray-600">%</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <label className="text-sm text-gray-600">Hard</label>
                    <div className="flex items-center space-x-2">
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        value={config.hardPercentage}
                        onChange={(e) => {
                          const value = e.target.value;
                          if (value === '') {
                            updateConfig('hardPercentage', '');
                          } else {
                            const num = parseInt(value);
                            if (!isNaN(num) && num >= 0 && num <= 100) {
                              updateConfig('hardPercentage', num);
                            }
                          }
                        }}
                        onBlur={(e) => {
                          if (e.target.value === '' || parseInt(e.target.value) < 0) {
                            updateConfig('hardPercentage', 0);
                          }
                        }}
                        className="w-16 text-center"
                        data-testid="input-hard-percentage"
                      />
                      <span className="text-sm text-gray-600">%</span>
                    </div>
                  </div>
                  <div className="text-xs text-gray-500 mt-2">
                    Total: {(typeof config.easyPercentage === 'string' ? 0 : config.easyPercentage) + (typeof config.mediumPercentage === 'string' ? 0 : config.mediumPercentage) + (typeof config.hardPercentage === 'string' ? 0 : config.hardPercentage)}%
                    {(typeof config.easyPercentage === 'string' ? 0 : config.easyPercentage) + (typeof config.mediumPercentage === 'string' ? 0 : config.mediumPercentage) + (typeof config.hardPercentage === 'string' ? 0 : config.hardPercentage) !== 100 && (
                      <span className="text-red-500 ml-2">Must add up to 100%</span>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium text-gray-700 mb-3 block">
                  Question Source
                </Label>
                <div className="space-y-2">
                  <div className="flex flex-col space-y-2">
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        name="questionSource"
                        value="all"
                        checked={config.questionSource === "all"}
                        onChange={(e) => updateConfig('questionSource', e.target.value)}
                        className="w-4 h-4 text-blue-600"
                        data-testid="radio-question-source-all"
                      />
                      <span className="text-sm text-gray-700">All Sources</span>
                    </label>
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        name="questionSource"
                        value="other_schools_papers"
                        checked={config.questionSource === "other_schools_papers"}
                        onChange={(e) => updateConfig('questionSource', e.target.value)}
                        className="w-4 h-4 text-blue-600"
                        data-testid="radio-question-source-other-schools"
                      />
                      <span className="text-sm text-gray-700">Other Schools Papers</span>
                    </label>
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        name="questionSource"
                        value="TYS"
                        checked={config.questionSource === "TYS"}
                        onChange={(e) => updateConfig('questionSource', e.target.value)}
                        className="w-4 h-4 text-blue-600"
                        data-testid="radio-question-source-tys"
                      />
                      <span className="text-sm text-gray-700">TYS</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Quiz Preview */}
            <div className="bg-gray-50 rounded-lg p-6">
              <h4 className="text-lg font-medium text-gray-900 mb-4">Quiz Preview</h4>
              <div className="space-y-4">
                {/* Quiz Composition Analysis */}
                <div className="grid grid-cols-2 gap-4">
                  <Card>
                    <CardContent className="p-4">
                      <div className="text-sm font-medium text-gray-900 mb-3">
                        Difficulty Distribution
                      </div>
                      <div className="space-y-2">
                        {previewQuestions.length > 0 ? (
                          <>
                            <div className="flex justify-between items-center text-sm">
                              <span className="text-green-600">Easy</span>
                              <span className="font-medium">
                                {previewQuestions.filter(q => q.difficulty === 'easy').length} 
                                ({Math.round((previewQuestions.filter(q => q.difficulty === 'easy').length / previewQuestions.length) * 100)}%)
                              </span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                              <span className="text-yellow-600">Medium</span>
                              <span className="font-medium">
                                {previewQuestions.filter(q => q.difficulty === 'medium').length} 
                                ({Math.round((previewQuestions.filter(q => q.difficulty === 'medium').length / previewQuestions.length) * 100)}%)
                              </span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                              <span className="text-red-600">Hard</span>
                              <span className="font-medium">
                                {previewQuestions.filter(q => q.difficulty === 'hard').length} 
                                ({Math.round((previewQuestions.filter(q => q.difficulty === 'hard').length / previewQuestions.length) * 100)}%)
                              </span>
                            </div>
                          </>
                        ) : (
                          <p className="text-sm text-gray-500">No questions selected</p>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4">
                      <div className="text-sm font-medium text-gray-900 mb-3">
                        Bloom's Taxonomy Distribution
                      </div>
                      <div className="space-y-2">
                        {previewQuestions.length > 0 ? (
                          <>
                            <div className="flex justify-between items-center text-sm">
                              <span className="text-blue-600">Recall</span>
                              <span className="font-medium">
                                {previewQuestions.filter(q => q.bloomLevel === 'recall').length} 
                                ({Math.round((previewQuestions.filter(q => q.bloomLevel === 'recall').length / previewQuestions.length) * 100)}%)
                              </span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                              <span className="text-purple-600">Understanding</span>
                              <span className="font-medium">
                                {previewQuestions.filter(q => q.bloomLevel === 'understanding').length} 
                                ({Math.round((previewQuestions.filter(q => q.bloomLevel === 'understanding').length / previewQuestions.length) * 100)}%)
                              </span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                              <span className="text-green-600">Apply</span>
                              <span className="font-medium">
                                {previewQuestions.filter(q => q.bloomLevel === 'apply').length} 
                                ({Math.round((previewQuestions.filter(q => q.bloomLevel === 'apply').length / previewQuestions.length) * 100)}%)
                              </span>
                            </div>
                          </>
                        ) : (
                          <p className="text-sm text-gray-500">No questions selected</p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Selected Questions Display */}
                {previewQuestions.length > 0 && (
                  <Card>
                    <CardContent className="p-4">
                      <div className="text-sm font-medium text-gray-900 mb-3">
                        Selected Questions ({previewQuestions.length})
                      </div>
                      <div className="space-y-3 max-h-96 overflow-y-auto">
                        {previewQuestions.map((question, index) => (
                          <div key={question.id} className="border rounded-lg p-3 bg-white">
                            <div className="flex justify-between items-start mb-2">
                              <div className="flex items-center space-x-2">
                                <span className="text-xs font-medium px-2 py-1 rounded-full bg-gray-100">
                                  Q{index + 1}
                                </span>
                                <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                                  question.difficulty === 'easy' ? 'bg-green-100 text-green-700' :
                                  question.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                                  'bg-red-100 text-red-700'
                                }`}>
                                  {question.difficulty}
                                </span>
                                <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                                  question.bloomLevel === 'recall' ? 'bg-blue-100 text-blue-700' :
                                  question.bloomLevel === 'understanding' ? 'bg-purple-100 text-purple-700' :
                                  'bg-green-100 text-green-700'
                                }`}>
                                  {question.bloomLevel}
                                </span>
                              </div>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                onClick={() => replaceQuestion(question)}
                                className="text-blue-600 hover:text-blue-700"
                                data-testid={`button-replace-question-${index}`}
                              >
                                <RotateCcw className="w-4 h-4 mr-1" />
                                Replace
                              </Button>
                            </div>
                            <div className="text-sm text-gray-700 mb-2">
                              <div className="font-medium">{question.questionStem}</div>
                              {question.options && (
                                <div className="mt-1 text-xs text-gray-500 space-y-0.5">
                                  {Array.isArray(question.options) ? (
                                    question.options.map((option: any, idx: number) => (
                                      <div key={idx}>{String.fromCharCode(65 + idx)}) {option}</div>
                                    ))
                                  ) : typeof question.options === 'object' && question.options ? (
                                    Object.entries(question.options as any).map(([key, value]) => (
                                      <div key={key}>{key.toUpperCase()}) {value as string}</div>
                                    ))
                                  ) : null}
                                  <div className="font-medium text-green-600">Answer: {question.correctAnswer}</div>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                <div className="flex space-x-3">
                  <Button 
                    variant="outline" 
                    className="flex-1"
                    onClick={() => generatePreviewQuestions(config)}
                    data-testid="button-regenerate"
                  >
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Regenerate Preview
                  </Button>
                  <Button 
                    className="flex-1 bg-primary text-white hover:bg-primary/90"
                    onClick={createQuiz}
                    disabled={createQuizMutation.isPending}
                    data-testid="button-create-quiz"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {createQuizMutation.isPending ? "Creating..." : "Create Quiz"}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
