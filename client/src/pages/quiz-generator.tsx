import { useState } from "react";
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
  chapterId: string;
  selectedObjectives: string[];
  questionCount: number;
  timeLimit: number;
  easyPercentage: number;
  mediumPercentage: number;
  hardPercentage: number;
}

export default function QuizGenerator() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [config, setConfig] = useState<QuizConfig>({
    title: "",
    subjectId: "",
    chapterId: "",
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
    enabled: !!config.subjectId
  });

  const { data: objectives = [] } = useQuery<LearningObjective[]>({
    queryKey: ["/api/chapters", config.chapterId, "objectives"],
    enabled: !!config.chapterId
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
        chapterId: "",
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
    
    // Update preview when question count or difficulty percentages change
    if (field === 'questionCount' || field.includes('Percentage')) {
      const newConfig = { ...config, [field]: value };
      updatePreview(newConfig);
    }
  };

  const updatePreview = (currentConfig: QuizConfig) => {
    const { questionCount, easyPercentage, mediumPercentage, hardPercentage } = currentConfig;
    
    setPreview({
      totalQuestions: questionCount,
      easyQuestions: Math.round((questionCount * easyPercentage) / 100),
      mediumQuestions: Math.round((questionCount * mediumPercentage) / 100),
      hardQuestions: Math.round((questionCount * hardPercentage) / 100),
      bloomCoverage: {
        remember: 20,
        understand: 40,
        apply: 30,
        analyze: 10
      }
    });
  };

  const handleObjectiveToggle = (objectiveId: string, checked: boolean) => {
    const newObjectives = checked
      ? [...config.selectedObjectives, objectiveId]
      : config.selectedObjectives.filter(id => id !== objectiveId);
    
    updateConfig('selectedObjectives', newObjectives);
  };

  const handleSliderChange = (field: 'easyPercentage' | 'mediumPercentage' | 'hardPercentage', value: number[]) => {
    setConfig(prev => {
      const newConfig = { ...prev, [field]: value[0] };
      
      // Ensure total difficulty percentages add up to 100%
      const total = newConfig.easyPercentage + newConfig.mediumPercentage + newConfig.hardPercentage;
      
      if (total !== 100) {
        // Adjust other difficulty levels proportionally to maintain 100% total
        const currentField = field.replace('Percentage', '');
        const otherFields = ['easy', 'medium', 'hard'].filter(f => f !== currentField);
        const remaining = 100 - value[0];
        const otherTotal = otherFields.reduce((sum, f) => sum + prev[`${f}Percentage`], 0);
        
        if (otherTotal > 0) {
          otherFields.forEach(f => {
            const proportion = prev[`${f}Percentage`] / otherTotal;
            newConfig[`${f}Percentage`] = Math.max(0, Math.round(remaining * proportion));
          });
          
          // Ensure exactly 100% by adjusting the first other field if needed
          const finalTotal = newConfig.easyPercentage + newConfig.mediumPercentage + newConfig.hardPercentage;
          if (finalTotal !== 100) {
            const diff = 100 - finalTotal;
            newConfig[`${otherFields[0]}Percentage`] += diff;
          }
        }
      }
      
      return newConfig;
    });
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

    const quizData = {
      title: config.title,
      description: `Generated quiz for ${config.questionCount} questions`,
      subjectId: config.subjectId,
      chapterId: config.chapterId || null,
      timeLimit: config.timeLimit,
      totalPoints: config.questionCount,
      passingScore: 60,
      isActive: true,
      instructions: "Read each question carefully and select the best answer.",
      createdBy: "user-1" // Mock current user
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
                  Subject & Chapter
                </Label>
                <div className="grid grid-cols-2 gap-3">
                  <Select value={config.subjectId} onValueChange={(value) => updateConfig('subjectId', value)}>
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
                  
                  <Select 
                    value={config.chapterId} 
                    onValueChange={(value) => updateConfig('chapterId', value)}
                    disabled={!config.subjectId}
                  >
                    <SelectTrigger data-testid="select-chapter">
                      <SelectValue placeholder="Select Chapter" />
                    </SelectTrigger>
                    <SelectContent>
                      {chapters.map((chapter: Chapter) => (
                        <SelectItem key={chapter.id} value={chapter.id}>
                          {chapter.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium text-gray-700 mb-2 block">
                  Learning Objectives
                </Label>
                <div className="space-y-2 max-h-32 overflow-y-auto border border-gray-200 rounded-lg p-3">
                  {objectives.length === 0 ? (
                    <p className="text-sm text-muted">Select a chapter to see learning objectives</p>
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
                    onChange={(e) => updateConfig('questionCount', parseInt(e.target.value) || 10)}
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
                    onChange={(e) => updateConfig('timeLimit', parseInt(e.target.value) || 30)}
                    data-testid="input-time-limit"
                  />
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium text-gray-700 mb-3 block">
                  Difficulty Distribution
                </Label>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Easy</span>
                    <div className="flex items-center space-x-3">
                      <Slider
                        value={[config.easyPercentage]}
                        onValueChange={(value) => handleSliderChange('easyPercentage', value)}
                        max={100}
                        step={5}
                        className="w-24"
                        data-testid="slider-easy"
                      />
                      <span className="text-sm text-gray-600 w-12" data-testid="text-easy-percentage">
                        {config.easyPercentage}%
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Medium</span>
                    <div className="flex items-center space-x-3">
                      <Slider
                        value={[config.mediumPercentage]}
                        onValueChange={(value) => handleSliderChange('mediumPercentage', value)}
                        max={100}
                        step={5}
                        className="w-24"
                        data-testid="slider-medium"
                      />
                      <span className="text-sm text-gray-600 w-12" data-testid="text-medium-percentage">
                        {config.mediumPercentage}%
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Hard</span>
                    <div className="flex items-center space-x-3">
                      <Slider
                        value={[config.hardPercentage]}
                        onValueChange={(value) => handleSliderChange('hardPercentage', value)}
                        max={100}
                        step={5}
                        className="w-24"
                        data-testid="slider-hard"
                      />
                      <span className="text-sm text-gray-600 w-12" data-testid="text-hard-percentage">
                        {config.hardPercentage}%
                      </span>
                    </div>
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
                      <span className="text-sm font-medium text-gray-900">Generated Questions</span>
                      <span className="text-sm text-primary font-medium" data-testid="text-total-selected">
                        {preview.totalQuestions} selected
                      </span>
                    </div>
                    <div className="space-y-2 text-sm text-gray-600">
                      <div className="flex justify-between">
                        <span>Easy questions:</span>
                        <span data-testid="text-easy-count">{preview.easyQuestions}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Medium questions:</span>
                        <span data-testid="text-medium-count">{preview.mediumQuestions}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Hard questions:</span>
                        <span data-testid="text-hard-count">{preview.hardQuestions}</span>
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
