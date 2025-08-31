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
import type { Quiz, Subject, Chapter, LearningObjective } from "@shared/schema";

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
    hardPercentage: 20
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
    queryKey: ["/api/questions", config.subjectId, config.selectedChapters, config.selectedObjectives],
    queryFn: async () => {
      try {
        const params = new URLSearchParams();
        if (config.subjectId) params.append('subjectId', config.subjectId);
        
        // If specific chapters selected, filter by those
        if (config.selectedChapters.length > 0) {
          const allQuestions = [];
          
          // If learning objectives are selected, query by objectives instead of chapters
          if (config.selectedObjectives.length > 0) {
            for (const objectiveId of config.selectedObjectives) {
              const objectiveParams = new URLSearchParams();
              if (config.subjectId) objectiveParams.append('subjectId', config.subjectId);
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
          response = await fetch('/api/questions'); // Get all questions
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
        hardPercentage: 20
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

  // Update preview whenever config or available questions change
  useEffect(() => {
    updatePreview(config);
  }, [config, availableQuestions]);

  const updatePreview = (currentConfig: QuizConfig) => {
    const { questionCount, easyPercentage, mediumPercentage, hardPercentage } = currentConfig;
    
    // Convert to numbers, defaulting to current values if empty
    const numQuestionCount = typeof questionCount === 'string' ? 10 : questionCount;
    const numEasyPercentage = typeof easyPercentage === 'string' ? 30 : easyPercentage;
    const numMediumPercentage = typeof mediumPercentage === 'string' ? 50 : mediumPercentage;
    const numHardPercentage = typeof hardPercentage === 'string' ? 20 : hardPercentage;
    
    // Calculate available questions by difficulty if we have data
    let actualTotal = availableQuestions.length;
    let easyCount = availableQuestions.filter((q: any) => q.difficulty === 'easy').length;
    let mediumCount = availableQuestions.filter((q: any) => q.difficulty === 'medium').length;  
    let hardCount = availableQuestions.filter((q: any) => q.difficulty === 'hard').length;

    // If no available questions, show 0
    if (actualTotal === 0) {
      setPreview({
        totalQuestions: 0,
        easyQuestions: 0,
        mediumQuestions: 0,
        hardQuestions: 0,
        bloomCoverage: { recall: 0, understanding: 0, apply: 0 }
      });
      return;
    }

    // Show the minimum between requested and available
    const maxPossible = Math.min(numQuestionCount, actualTotal);
    
    setPreview({
      totalQuestions: maxPossible,
      easyQuestions: Math.min(Math.round((maxPossible * numEasyPercentage) / 100), easyCount),
      mediumQuestions: Math.min(Math.round((maxPossible * numMediumPercentage) / 100), mediumCount),
      hardQuestions: Math.min(Math.round((maxPossible * numHardPercentage) / 100), hardCount),
      bloomCoverage: {
        recall: Math.round((availableQuestions.filter((q: any) => q.bloomLevel === 'recall').length / actualTotal) * 100),
        understanding: Math.round((availableQuestions.filter((q: any) => q.bloomLevel === 'understanding').length / actualTotal) * 100),
        apply: Math.round((availableQuestions.filter((q: any) => q.bloomLevel === 'apply').length / actualTotal) * 100)
      }
    });
  };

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
            </div>

            {/* Quiz Preview */}
            <div className="bg-gray-50 rounded-lg p-6">
              <h4 className="text-lg font-medium text-gray-900 mb-4">Quiz Preview</h4>
              <div className="space-y-4">
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-medium text-gray-900">Available Questions</span>
                      <span className={`text-sm font-medium ${availableQuestions.length === 0 ? 'text-red-500' : 'text-primary'}`} data-testid="text-total-selected">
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
                      <div className="bg-blue-50 border border-blue-200 rounded-md p-3 mb-3">
                        <p className="text-sm text-blue-700">
                          ℹ️ Showing {availableQuestions.filter((q: any) => !q.subjectId).length} unassigned questions. You can use these or assign them to subjects first.
                        </p>
                      </div>
                    )}
                    <div className="space-y-2 text-sm text-gray-600">
                      <div className="flex justify-between">
                        <span>Easy questions:</span>
                        <span data-testid="text-easy-count">{availableQuestions.filter((q: any) => q.difficulty === 'easy').length}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Medium questions:</span>
                        <span data-testid="text-medium-count">{availableQuestions.filter((q: any) => q.difficulty === 'medium').length}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Hard questions:</span>
                        <span data-testid="text-hard-count">{availableQuestions.filter((q: any) => q.difficulty === 'hard').length}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <div className="text-sm font-medium text-gray-900 mb-3">
                      Bloom's Taxonomy Coverage
                    </div>
                    <div className="space-y-2">
                      {Object.entries(preview.bloomCoverage).map(([level, percentage]) => (
                        <div key={level} className="flex items-center justify-between text-sm">
                          <span className="text-gray-600 capitalize">{level}</span>
                          <div className="w-20 bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-blue-500 h-2 rounded-full transition-all"
                              style={{ width: `${percentage}%` }}
                              data-testid={`bar-bloom-${level}`}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <div className="flex space-x-3">
                  <Button 
                    variant="outline" 
                    className="flex-1"
                    onClick={regenerateQuiz}
                    data-testid="button-regenerate"
                  >
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Regenerate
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
