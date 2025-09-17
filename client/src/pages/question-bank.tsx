import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { 
  Filter, Plus, Search, Edit, Copy, Trash2,
  ChevronLeft, ChevronRight, Check
} from "lucide-react";
import type { Question } from "@shared/schema";
import QuestionForm from "@/components/quiz/question-form";
import { apiRequest } from "@/lib/queryClient";

export default function QuestionBank() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [filters, setFilters] = useState({
    search: "",
    subjectId: "",
    chapterId: "",
    learningObjectiveId: "",
    difficulty: "",
    bloomLevel: "",
    questionSource: "",
    showIncomplete: false,
    limit: 10,
    offset: 0
  });

  // Chapter overview subject filter with localStorage persistence
  const [chapterOverviewSubjectFilter, setChapterOverviewSubjectFilter] = useState(() => {
    try {
      return localStorage.getItem('questionBank_chapterOverviewSubject') || '';
    } catch {
      return '';
    }
  });

  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [showQuestionForm, setShowQuestionForm] = useState(false);
  const [selectedQuestions, setSelectedQuestions] = useState<string[]>([]);
  const [showBulkActions, setShowBulkActions] = useState(false);

  // Convert filters object to query string for proper API call
  const queryString = new URLSearchParams();
  if (filters.search) queryString.set('search', filters.search);
  if (filters.subjectId) queryString.set('subjectId', filters.subjectId);
  if (filters.chapterId) queryString.set('chapterId', filters.chapterId);
  if (filters.learningObjectiveId) queryString.set('learningObjectiveId', filters.learningObjectiveId);
  if (filters.difficulty) queryString.set('difficulty', filters.difficulty);
  if (filters.bloomLevel) queryString.set('bloomLevel', filters.bloomLevel);
  if (filters.questionSource) queryString.set('questionSource', filters.questionSource);
  if (filters.showIncomplete) queryString.set('showIncomplete', 'true');
  queryString.set('limit', filters.limit.toString());
  queryString.set('offset', filters.offset.toString());
  
  const { data: questionsData, isLoading } = useQuery<{ questions: Question[]; totalCount: number }>({
    queryKey: [`/api/questions?${queryString.toString()}`],
  });

  const questions = questionsData?.questions || [];
  const totalCount = questionsData?.totalCount || 0;

  const { data: subjects = [] } = useQuery<Array<{ id: string; name: string }>>({
    queryKey: ["/api/subjects"],
  });

  const { data: chapters = [] } = useQuery<Array<{ id: string; name: string; subjectId: string }>>({
    queryKey: ['/api/subjects', filters.subjectId, 'chapters'],
    enabled: !!filters.subjectId,
  });

  // Get all chapters for bulk assignment
  const { data: allChapters = [] } = useQuery<Array<{ id: string; name: string; subjectId: string }>>({
    queryKey: ['/api/chapters/all'],
    queryFn: async () => {
      const allChapters = [];
      for (const subject of subjects) {
        const response = await fetch(`/api/subjects/${subject.id}/chapters`);
        if (response.ok) {
          const subjectChapters = await response.json();
          allChapters.push(...subjectChapters);
        }
      }
      return allChapters;
    },
    enabled: subjects.length > 0,
  });

  // Get chapter question counts for the overview display
  const { data: chapterStats = [] } = useQuery<Array<{ id: string; name: string; subjectName: string; questionCount: number }>>({
    queryKey: ['/api/chapters/stats'],
  });

  const { data: learningObjectives = [] } = useQuery<Array<{ id: string; name: string; chapterId: string }>>({
    queryKey: ['/api/chapters', filters.chapterId, 'objectives'],
    enabled: !!filters.chapterId,
  });

  // Delete question mutation
  const deleteQuestionMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/questions/${id}`);
      return response;
    },
    onSuccess: () => {
      toast({
        title: "Question Deleted",
        description: "The question has been successfully removed.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/questions?${queryString.toString()}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/chapters/stats"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete question. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Copy question mutation
  const copyQuestionMutation = useMutation({
    mutationFn: async (question: Question) => {
      const questionData = {
        ...question,
        // title: `${question.questionStem.substring(0, 50)} (Copy)`,
        createdBy: "b6ad4227-b910-4c4a-8315-c81e9bb3eb5a" // Default teacher ID
      };
      delete (questionData as any).id;
      delete (questionData as any).createdAt;
      delete (questionData as any).updatedAt;
      delete (questionData as any).usageCount;
      delete (questionData as any).averageScore;
      
      const response = await apiRequest("POST", "/api/questions", questionData);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Question Copied",
        description: "A copy of the question has been created.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/questions?${queryString.toString()}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/chapters/stats"] });
    },
    onError: () => {
      toast({
        title: "Error", 
        description: "Failed to copy question. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Bulk assignment mutation
  const bulkAssignMutation = useMutation({
    mutationFn: async ({ questionIds, chapterId, subjectId }: { questionIds: string[], chapterId?: string, subjectId?: string }) => {
      const response = await apiRequest("PUT", "/api/questions/bulk", {
        questionIds,
        chapterId,
        subjectId
      });
      return response.json();
    },
    onSuccess: (data: any) => {
      toast({
        title: "Questions Updated",
        description: `Successfully assigned ${data.updatedCount} questions to chapter.`,
      });
      setSelectedQuestions([]);
      setShowBulkActions(false);
      queryClient.invalidateQueries({ queryKey: [`/api/questions?${queryString.toString()}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/chapters/stats"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to assign questions. Please try again.",
        variant: "destructive",
      });
    },
  });

  const difficultyColors = {
    easy: "bg-green-100 text-green-800",
    medium: "bg-yellow-100 text-yellow-800", 
    hard: "bg-red-100 text-red-800"
  };

  const bloomColors = {
    recall: "bg-blue-100 text-blue-800",
    understanding: "bg-purple-100 text-purple-800",
    apply: "bg-green-100 text-green-800"
  };

  const questionSourceColors = {
    other_schools_papers: "bg-orange-100 text-orange-800",
    TYS: "bg-cyan-100 text-cyan-800"
  };

  const handleSearch = (value: string) => {
    setFilters(prev => ({ ...prev, search: value, offset: 0 }));
    // Clear selections when search changes
    setSelectedQuestions([]);
  };

  const handleFilterChange = (key: string, value: string) => {
    const filterValue = value === "all" ? "" : value;
    setFilters(prev => ({ ...prev, [key]: filterValue, offset: 0 }));
    // Clear selections when filters change
    setSelectedQuestions([]);
  };

  const nextPage = () => {
    setFilters(prev => ({ ...prev, offset: prev.offset + prev.limit }));
    // Clear selections when page changes
    setSelectedQuestions([]);
  };

  const prevPage = () => {
    setFilters(prev => ({ ...prev, offset: Math.max(0, prev.offset - prev.limit) }));
    // Clear selections when page changes
    setSelectedQuestions([]);
  };

  const handleEditQuestion = (question: Question) => {
    setEditingQuestion(question);
    setShowQuestionForm(true);
  };

  const handleCopyQuestion = (question: Question) => {
    copyQuestionMutation.mutate(question);
  };

  const handleDeleteQuestion = (id: string) => {
    if (confirm("Are you sure you want to delete this question?")) {
      deleteQuestionMutation.mutate(id);
    }
  };

  const handleAddQuestion = () => {
    setEditingQuestion(null);
    setShowQuestionForm(true);
  };

  const handleCloseQuestionForm = () => {
    setShowQuestionForm(false);
    setEditingQuestion(null);
  };

  const handleQuestionSelect = (questionId: string, checked: boolean) => {
    if (checked) {
      setSelectedQuestions(prev => [...prev, questionId]);
    } else {
      setSelectedQuestions(prev => prev.filter(id => id !== questionId));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedQuestions(questions.map(q => q.id));
    } else {
      setSelectedQuestions([]);
    }
  };

  const handleBulkAssign = (chapterId: string, subjectId: string) => {
    if (selectedQuestions.length === 0) {
      toast({
        title: "No Questions Selected",
        description: "Please select questions to assign.",
        variant: "destructive",
      });
      return;
    }

    bulkAssignMutation.mutate({
      questionIds: selectedQuestions,
      chapterId,
      subjectId
    });
  };

  const resetFilters = () => {
    setFilters({
      search: "",
      subjectId: "",
      chapterId: "",
      learningObjectiveId: "",
      difficulty: "",
      bloomLevel: "",
      questionSource: "",
      showIncomplete: false,
      limit: 10,
      offset: 0
    });
    queryClient.invalidateQueries({ queryKey: ["/api/questions"] });
  };

  // Handle chapter overview subject filter changes with localStorage persistence
  const handleChapterOverviewSubjectChange = (value: string) => {
    const subjectId = value === "all" ? "" : value;
    setChapterOverviewSubjectFilter(subjectId);
    try {
      localStorage.setItem('questionBank_chapterOverviewSubject', subjectId);
    } catch {
      // Handle localStorage errors silently
    }
  };

  // Filter chapter stats based on selected subject
  const filteredChapterStats = chapterOverviewSubjectFilter 
    ? chapterStats.filter(chapter => {
        const subject = subjects.find(s => s.name === chapter.subjectName);
        return subject?.id === chapterOverviewSubjectFilter;
      })
    : chapterStats;

  // Helper function to determine if a question is incomplete
  const isIncomplete = (question: Question) => {
    const hasAnswer = question.correctAnswer || (Array.isArray(question.options) && question.options.length > 0);
    const hasSubject = !!question.subjectId;
    const hasChapter = !!question.chapterId;
    const hasLearningObjective = !!question.learningObjectiveId;
    const hasQuestionSource = !!question.questionSource;
    return !hasAnswer || !hasSubject || !hasChapter || !hasLearningObjective || !hasQuestionSource;
  };

  // Helper function to get incomplete indicators
  const getIncompleteIndicators = (question: Question) => {
    const indicators: string[] = [];
    if (!question.correctAnswer && (!Array.isArray(question.options) || question.options.length === 0)) {
      indicators.push('No Answer');
    }
    if (!question.subjectId) indicators.push('No Subject');
    if (!question.chapterId) indicators.push('No Chapter');
    if (!question.learningObjectiveId) indicators.push('No Learning Objective');
    if (!question.questionSource) indicators.push('No Source');
    return indicators;
  };

  // Auto-reset to page 1 if no results and offset > 0
  if (!isLoading && questions.length === 0 && filters.offset > 0) {
    setFilters(prev => ({ ...prev, offset: 0 }));
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Chapter Overview */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-lg font-semibold text-gray-900">Chapter Overview</CardTitle>
            <div className="mt-2 sm:mt-0">
              <Select 
                value={chapterOverviewSubjectFilter || "all"} 
                onValueChange={handleChapterOverviewSubjectChange}
              >
                <SelectTrigger className="w-48" data-testid="select-chapter-overview-subject">
                  <SelectValue placeholder="All Subjects" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Subjects</SelectItem>
                  {subjects.map((subject) => (
                    <SelectItem key={subject.id} value={subject.id}>
                      {subject.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-3">
            {filteredChapterStats.map((chapter) => (
              <div 
                key={chapter.id} 
                className="bg-gray-50 rounded-lg p-3 text-center hover:bg-gray-100 transition-colors"
                data-testid={`chapter-stat-${chapter.id}`}
              >
                <div className="text-2xl font-bold text-primary mb-1">{chapter.questionCount}</div>
                <div className="text-xs text-gray-600 font-medium mb-1">{chapter.subjectName}</div>
                <div className="text-xs text-gray-900 leading-tight">{chapter.name}</div>
              </div>
            ))}
          </div>
          {filteredChapterStats.length === 0 && chapterStats.length > 0 && (
            <div className="text-center py-4 text-gray-500">
              No chapters found for the selected subject. Try selecting a different subject.
            </div>
          )}
          {chapterStats.length === 0 && (
            <div className="text-center py-4 text-gray-500">
              No chapters found. Add some chapters to see the overview.
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-xl font-semibold text-gray-900">
              Question Bank Management
            </CardTitle>
            <div className="mt-4 sm:mt-0">
              <Button 
                className="bg-primary text-white hover:bg-primary/90" 
                onClick={handleAddQuestion}
                data-testid="button-add-question"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Question
              </Button>
            </div>
          </div>
        </CardHeader>

        {/* Search and Filter Bar */}
        <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
          <div className="flex flex-col lg:flex-row lg:items-center space-y-4 lg:space-y-0 lg:space-x-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  type="text"
                  placeholder="Search questions..."
                  className="pl-10"
                  value={filters.search}
                  onChange={(e) => handleSearch(e.target.value)}
                  data-testid="input-search"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
              <Select value={filters.subjectId} onValueChange={(value) => {
                handleFilterChange('subjectId', value);
                if (value === '' || value === 'all') {
                  handleFilterChange('chapterId', '');
                  handleFilterChange('learningObjectiveId', '');
                }
              }}>
                <SelectTrigger data-testid="select-subject">
                  <SelectValue placeholder="All Subjects" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Subjects</SelectItem>
                  {subjects.map((subject) => (
                    <SelectItem key={subject.id} value={subject.id}>
                      {subject.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={filters.chapterId} onValueChange={(value) => {
                handleFilterChange('chapterId', value);
                if (value === '' || value === 'all') {
                  handleFilterChange('learningObjectiveId', '');
                }
              }} disabled={!filters.subjectId}>
                <SelectTrigger data-testid="select-chapter">
                  <SelectValue placeholder="All Chapters" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Chapters</SelectItem>
                  {chapters.map((chapter) => (
                    <SelectItem key={chapter.id} value={chapter.id}>
                      {chapter.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={filters.learningObjectiveId} onValueChange={(value) => handleFilterChange('learningObjectiveId', value)} disabled={!filters.chapterId}>
                <SelectTrigger data-testid="select-learning-objective">
                  <SelectValue placeholder="All Learning Objectives" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Learning Objectives</SelectItem>
                  {learningObjectives.map((objective) => (
                    <SelectItem key={objective.id} value={objective.id}>
                      {objective.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Select value={filters.difficulty} onValueChange={(value) => handleFilterChange('difficulty', value)}>
                <SelectTrigger data-testid="select-difficulty">
                  <SelectValue placeholder="All Difficulties" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Difficulties</SelectItem>
                  <SelectItem value="easy">Easy</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="hard">Hard</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={filters.bloomLevel} onValueChange={(value) => handleFilterChange('bloomLevel', value)}>
                <SelectTrigger data-testid="select-bloom-level">
                  <SelectValue placeholder="All Bloom Levels" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Bloom Levels</SelectItem>
                  <SelectItem value="recall">Recall</SelectItem>
                  <SelectItem value="understanding">Understanding</SelectItem>
                  <SelectItem value="apply">Apply</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={filters.questionSource} onValueChange={(value) => handleFilterChange('questionSource', value)}>
                <SelectTrigger data-testid="select-question-source">
                  <SelectValue placeholder="All Sources" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sources</SelectItem>
                  <SelectItem value="other_schools_papers">Other Schools Papers</SelectItem>
                  <SelectItem value="TYS">TYS</SelectItem>
                </SelectContent>
              </Select>

              <div className="flex items-center space-x-2 px-3 py-2 border rounded-md">
                <Checkbox 
                  id="show-incomplete" 
                  checked={filters.showIncomplete}
                  onCheckedChange={(checked) => setFilters(prev => ({ ...prev, showIncomplete: !!checked, offset: 0 }))}
                  data-testid="checkbox-show-incomplete"
                />
                <Label htmlFor="show-incomplete" className="text-sm cursor-pointer">
                  Show incomplete only
                </Label>
              </div>
            </div>
          </div>
        </div>

        {/* Bulk Actions */}
        {selectedQuestions.length > 0 && (
          <CardContent className="bg-blue-50 border-b">
            <div className="flex items-center justify-between py-3">
              <div className="text-sm text-blue-800 font-medium">
                {selectedQuestions.length} question{selectedQuestions.length !== 1 ? 's' : ''} selected
              </div>
              <div className="flex items-center gap-3">
                <Select onValueChange={(value) => {
                  const [subjectId, chapterId] = value.split(':');
                  handleBulkAssign(chapterId, subjectId);
                }}>
                  <SelectTrigger className="w-64" data-testid="select-bulk-chapter">
                    <SelectValue placeholder="Assign to Chapter" />
                  </SelectTrigger>
                  <SelectContent>
                    {subjects.map((subject) => 
                      allChapters
                        .filter(chapter => chapter.subjectId === subject.id)
                        .map((chapter) => (
                          <SelectItem key={chapter.id} value={`${subject.id}:${chapter.id}`}>
                            {subject.name} - {chapter.name}
                          </SelectItem>
                        ))
                    )}
                  </SelectContent>
                </Select>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setSelectedQuestions([])}
                  data-testid="button-clear-selection"
                >
                  Clear Selection
                </Button>
              </div>
            </div>
          </CardContent>
        )}

        {/* Questions Table */}
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 text-center">
              <p className="text-muted">Loading questions...</p>
            </div>
          ) : questions.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-muted">No questions found. Try adjusting your filters or add some questions.</p>
              <div className="mt-4">
                <Button 
                  className="bg-primary text-white hover:bg-primary/90" 
                  onClick={handleAddQuestion}
                  data-testid="button-add-first-question"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Your First Question
                </Button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      <Checkbox
                        checked={questions.length > 0 && selectedQuestions.length === questions.length}
                        onCheckedChange={handleSelectAll}
                        data-testid="checkbox-select-all"
                      />
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Question
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Tags
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Difficulty
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Usage
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {questions.map((question: Question) => (
                    <tr key={question.id} className="hover:bg-gray-50" data-testid={`row-question-${question.id}`}>
                      <td className="px-6 py-4">
                        <Checkbox
                          checked={selectedQuestions.includes(question.id)}
                          onCheckedChange={(checked) => handleQuestionSelect(question.id, !!checked)}
                          data-testid={`checkbox-question-${question.id}`}
                        />
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-gray-900">
                          {/* Preserve basic formatting in preview */}
                          <span 
                            dangerouslySetInnerHTML={{ 
                              __html: (question.questionStem || '')
                                .replace(/<\/?(div|p|span|blockquote)[^>]*>/gi, ' ') // Remove block elements but keep content
                                .replace(/<br\s*\/?>/gi, ' ') // Replace br with spaces
                                .replace(/<(?!\/?(?:sup|sub|strong|b|i|em)\b)[^>]*>/gi, '') // Keep only formatting tags
                                .substring(0, 100)
                            }}
                          />
                          {(question.questionStem && question.questionStem.length > 100) && '...'}
                        </div>
                        <div className="text-xs text-muted mt-1">
                          {question.type.replace('_', ' ')} • {question.points} point{question.points !== 1 ? 's' : ''}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1 mb-2">
                          {question.concepts?.map((concept, index) => (
                            <Badge key={index} variant="secondary" className="text-xs">
                              {concept}
                            </Badge>
                          ))}
                          <Badge className={`text-xs ${bloomColors[question.bloomLevel as keyof typeof bloomColors] || 'bg-gray-100 text-gray-800'}`}>
                            {question.bloomLevel}
                          </Badge>
                          {question.questionSource && (
                            <Badge className={`text-xs ${questionSourceColors[question.questionSource as keyof typeof questionSourceColors] || 'bg-gray-100 text-gray-800'}`}>
                              {question.questionSource === 'other_schools_papers' ? 'Other Schools Papers' : question.questionSource}
                            </Badge>
                          )}
                        </div>
                        {isIncomplete(question) && (
                          <div className="flex flex-wrap gap-1">
                            {getIncompleteIndicators(question).map((indicator, index) => (
                              <Badge 
                                key={index} 
                                variant={indicator === 'No Answer' ? 'default' : 'destructive'} 
                                className={`text-[10px] px-1 py-0.5 h-4 leading-none ${
                                  indicator === 'No Answer' ? 'bg-orange-500 text-white hover:bg-orange-600' : ''
                                }`}
                              >
                                ⚠️ {indicator}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <Badge className={`text-xs ${difficultyColors[question.difficulty as keyof typeof difficultyColors] || 'bg-gray-100 text-gray-800'}`}>
                          {question.difficulty}
                        </Badge>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">Used {question.usageCount || 0} times</div>
                        <div className="text-xs text-muted">
                          Avg. score: {Math.round(question.averageScore || 0)}%
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex space-x-2">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            className="text-primary hover:text-primary/80"
                            onClick={() => handleEditQuestion(question)}
                            data-testid={`button-edit-${question.id}`}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            className="text-gray-400 hover:text-gray-600"
                            onClick={() => handleCopyQuestion(question)}
                            disabled={copyQuestionMutation.isPending}
                            data-testid={`button-copy-${question.id}`}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            className="text-red-400 hover:text-red-600"
                            onClick={() => handleDeleteQuestion(question.id)}
                            disabled={deleteQuestionMutation.isPending}
                            data-testid={`button-delete-${question.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {questions.length > 0 && (
            <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
              <div className="text-sm text-muted" data-testid="text-pagination-info">
                Showing {filters.offset + 1} to {Math.min(filters.offset + filters.limit, totalCount)} of {totalCount} questions
              </div>
              <div className="flex items-center space-x-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={prevPage}
                  disabled={filters.offset === 0}
                  data-testid="button-prev-page"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                
                {/* Page Numbers */}
                <div className="flex space-x-1">
                  {(() => {
                    const currentPage = Math.floor(filters.offset / filters.limit) + 1;
                    const totalPages = Math.ceil(totalCount / filters.limit);
                    const startPage = Math.max(1, currentPage - 2);
                    const endPage = Math.min(totalPages, currentPage + 2);
                    
                    const pageButtons = [];
                    
                    // First page
                    if (startPage > 1) {
                      pageButtons.push(
                        <Button
                          key={1}
                          variant={currentPage === 1 ? "default" : "outline"}
                          size="sm"
                          onClick={() => setFilters(prev => ({ ...prev, offset: 0 }))}
                          className="w-8 h-8 p-0"
                        >
                          1
                        </Button>
                      );
                      if (startPage > 2) {
                        pageButtons.push(<span key="ellipsis1" className="px-1">...</span>);
                      }
                    }
                    
                    // Page range
                    for (let page = startPage; page <= endPage; page++) {
                      pageButtons.push(
                        <Button
                          key={page}
                          variant={currentPage === page ? "default" : "outline"}
                          size="sm"
                          onClick={() => setFilters(prev => ({ ...prev, offset: (page - 1) * filters.limit }))}
                          className="w-8 h-8 p-0"
                        >
                          {page}
                        </Button>
                      );
                    }
                    
                    // Last page
                    if (endPage < totalPages) {
                      if (endPage < totalPages - 1) {
                        pageButtons.push(<span key="ellipsis2" className="px-1">...</span>);
                      }
                      pageButtons.push(
                        <Button
                          key={totalPages}
                          variant={currentPage === totalPages ? "default" : "outline"}
                          size="sm"
                          onClick={() => setFilters(prev => ({ ...prev, offset: (totalPages - 1) * filters.limit }))}
                          className="w-8 h-8 p-0"
                        >
                          {totalPages}
                        </Button>
                      );
                    }
                    
                    return pageButtons;
                  })()}
                </div>
                
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={nextPage}
                  disabled={filters.offset + filters.limit >= totalCount}
                  data-testid="button-next-page"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Question Form Modal/Overlay */}
      {showQuestionForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-auto">
            <QuestionForm
              question={editingQuestion}
              onSave={() => {
                handleCloseQuestionForm();
                queryClient.invalidateQueries({ queryKey: [`/api/questions?${queryString.toString()}`] });
              }}
              onCancel={handleCloseQuestionForm}
            />
          </div>
        </div>
      )}
    </div>
  );
}
