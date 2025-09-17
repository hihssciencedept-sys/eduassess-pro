import { useState, useEffect } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { RichText } from "@/components/ui/rich-text";
import { Plus, Trash2, Save, X } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import TagSelector from "./tag-selector";
import type { Question, InsertQuestion } from "@shared/schema";

interface QuestionFormProps {
  question?: Question;
  open?: boolean;
  onSave?: (question: Question) => void;
  onCancel?: () => void;
}

interface QuestionData extends Omit<InsertQuestion, 'options'> {
  options?: string[];
  questionStem: string;
  imageUrl?: string;
}

export default function QuestionForm({ question, open = false, onSave, onCancel }: QuestionFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState<QuestionData>({
    questionStem: "",
    type: "multiple_choice",
    options: ["", "", "", ""],
    correctAnswer: "",
    explanation: "",
    difficulty: "medium",
    points: 1,
    timeLimit: null,
    imageUrl: "",
    subjectId: "",
    chapterId: null,
    learningObjectiveId: null,
    bloomLevel: "understanding",
    concepts: [],
    questionSource: null,
    createdBy: "b6ad4227-b910-4c4a-8315-c81e9bb3eb5a" // Default teacher ID
  });

  // Update form data when question prop changes
  useEffect(() => {
    if (question) {
      setFormData({
        questionStem: question?.questionStem || "",
        type: question?.type || "multiple_choice",
        options: question?.options as string[] || ["", "", "", ""],
        correctAnswer: question?.correctAnswer || "",
        explanation: question?.explanation || "",
        difficulty: question?.difficulty || "medium",
        points: question?.points || 1,
        timeLimit: question?.timeLimit || null,
        imageUrl: (question as any)?.imageUrl || "",
        subjectId: question?.subjectId || "",
        chapterId: question?.chapterId || null,
        learningObjectiveId: question?.learningObjectiveId || null,
        bloomLevel: question?.bloomLevel || "understanding",
        concepts: question?.concepts || [],
        questionSource: question?.questionSource as "other_schools_papers" | "TYS" | null || null,
        createdBy: question?.createdBy || "b6ad4227-b910-4c4a-8315-c81e9bb3eb5a"
      });
    } else {
      // Reset form for new question
      setFormData({
        questionStem: "",
        type: "multiple_choice",
        options: ["", "", "", ""],
        correctAnswer: "",
        explanation: "",
        difficulty: "medium",
        points: 1,
        timeLimit: null,
        imageUrl: "",
        subjectId: "",
        chapterId: null,
        learningObjectiveId: null,
        bloomLevel: "understanding",
        concepts: [],
        questionSource: null,
        createdBy: "b6ad4227-b910-4c4a-8315-c81e9bb3eb5a"
      });
    }
  }, [question]);

  const { data: subjects = [] } = useQuery({
    queryKey: ["/api/subjects"],
  });

  const { data: chapters = [] } = useQuery({
    queryKey: ["/api/subjects", formData.subjectId, "chapters"],
    enabled: !!formData.subjectId
  });

  const { data: objectives = [] } = useQuery({
    queryKey: ["/api/chapters", formData.chapterId, "objectives"],
    enabled: !!formData.chapterId
  });

  const createQuestionMutation = useMutation({
    mutationFn: async (questionData: InsertQuestion) => {
      const response = await apiRequest("POST", "/api/questions", questionData);
      return response.json();
    },
    onSuccess: (newQuestion: Question) => {
      toast({
        title: "Question Created",
        description: "Question has been created successfully.",
      });
      queryClient.invalidateQueries({ 
        predicate: (query) => String(query.queryKey[0]).startsWith("/api/questions")
      });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/chapters/stats"] });
      onSave?.(newQuestion);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create question. Please try again.",
        variant: "destructive",
      });
    }
  });

  const updateQuestionMutation = useMutation({
    mutationFn: async ({ id, questionData }: { id: string, questionData: Partial<Question> }) => {
      const response = await apiRequest("PUT", `/api/questions/${id}`, questionData);
      return response.json();
    },
    onSuccess: (updatedQuestion: Question) => {
      toast({
        title: "Question Updated",
        description: "Question has been updated successfully.",
      });
      queryClient.invalidateQueries({ 
        predicate: (query) => String(query.queryKey[0]).startsWith("/api/questions")
      });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/chapters/stats"] });
      onSave?.(updatedQuestion);
    },
    onError: (error: any) => {
      // Extract more specific error message from API response
      let errorMessage = "Failed to update question. Please try again.";
      if (error?.message) {
        errorMessage = error.message;
      } else if (error?.response) {
        try {
          const responseData = JSON.parse(error.response);
          if (responseData?.error) {
            errorMessage = responseData.error;
          }
        } catch (e) {
          // Ignore parsing errors
        }
      }
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
      console.error("Question update error:", error);
    }
  });

  // Image upload functionality
  const uploadImageMutation = useMutation({
    mutationFn: async (file: File) => {
      // Get upload URL
      const response = await apiRequest("POST", "/api/objects/upload");
      const { uploadURL } = await response.json();
      
      // Upload file to signed URL
      const uploadResponse = await fetch(uploadURL, {
        method: "PUT",
        body: file,
        headers: {
          "Content-Type": file.type,
        },
      });
      
      if (!uploadResponse.ok) {
        throw new Error("Upload failed");
      }
      
      // Set ACL policy and get object path
      const aclResponse = await apiRequest("PUT", "/api/question-images", {
        imageURL: uploadURL,
      });
      const { objectPath } = await aclResponse.json();
      
      return objectPath;
    },
    onError: () => {
      toast({
        title: "Upload Failed",
        description: "Failed to upload image. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleImageUpload = async (file: File): Promise<string> => {
    const objectPath = await uploadImageMutation.mutateAsync(file);
    setFormData(prev => ({ ...prev, imageUrl: objectPath }));
    return objectPath;
  };

  const updateField = (field: keyof QuestionData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const updateOption = (index: number, value: string) => {
    const newOptions = [...(formData.options || [])];
    newOptions[index] = value;
    setFormData(prev => ({ ...prev, options: newOptions }));
  };

  const addOption = () => {
    const newOptions = [...(formData.options || []), ""];
    setFormData(prev => ({ ...prev, options: newOptions }));
  };

  const removeOption = (index: number) => {
    const newOptions = (formData.options || []).filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, options: newOptions }));
  };

  const handleSave = () => {
    if (!formData.questionStem.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter the question content.",
        variant: "destructive",
      });
      return;
    }

    if (!formData.subjectId) {
      toast({
        title: "Validation Error", 
        description: "Please select a subject.",
        variant: "destructive",
      });
      return;
    }

    if (formData.type === "multiple_choice" && (!formData.options || formData.options.length < 2)) {
      toast({
        title: "Validation Error",
        description: "Multiple choice questions need at least 2 options.",
        variant: "destructive",
      });
      return;
    }

    const questionData: InsertQuestion = {
      ...formData,
      options: formData.type === "multiple_choice" ? formData.options : null,
      createdBy: "b6ad4227-b910-4c4a-8315-c81e9bb3eb5a", // Default teacher ID
    };

    if (question?.id) {
      updateQuestionMutation.mutate({ id: question.id, questionData });
    } else {
      createQuestionMutation.mutate(questionData);
    }
  };

  const isLoading = createQuestionMutation.isPending || updateQuestionMutation.isPending;

  if (!open) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={(open) => !open && onCancel?.()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto p-0">
        <DialogHeader className="px-6 pt-6">
          <DialogTitle>{question ? "Edit Question" : "Create New Question"}</DialogTitle>
        </DialogHeader>
        <Card className="w-full border-0 shadow-none">
          <CardHeader className="hidden">
          </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Basic Information */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <Label htmlFor="questionStem" className="text-sm font-medium">
                Question
              </Label>
              <RichTextEditor
                content={formData.questionStem}
                onChange={(content) => updateField('questionStem', content)}
                onImageUpload={handleImageUpload}
                placeholder="Enter your question with rich formatting..."
              />
              {formData.imageUrl && (
                <div className="mt-2 relative inline-block">
                  <img 
                    src={formData.imageUrl} 
                    alt="Question image" 
                    className="max-w-xs rounded-lg border"
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setFormData(prev => ({ ...prev, imageUrl: "" }))}
                    className="absolute top-1 right-1 bg-red-500 text-white hover:bg-red-600 rounded-full w-6 h-6 p-0"
                    data-testid="button-remove-question-image"
                  >
                    <X className="w-3 h-3" />
                  </Button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="type" className="text-sm font-medium">
                  Question Type
                </Label>
                <Select value={formData.type} onValueChange={(value) => updateField('type', value)}>
                  <SelectTrigger data-testid="select-question-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="multiple_choice">Multiple Choice</SelectItem>
                    <SelectItem value="short_answer">Short Answer</SelectItem>
                    <SelectItem value="essay">Essay</SelectItem>
                    <SelectItem value="true_false">True/False</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="points" className="text-sm font-medium">
                  Points
                </Label>
                <Input
                  id="points"
                  type="number"
                  min="1"
                  max="10"
                  value={formData.points}
                  onChange={(e) => updateField('points', parseInt(e.target.value) || 1)}
                  data-testid="input-points"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="subject" className="text-sm font-medium">
                Subject
              </Label>
              <Select value={formData.subjectId} onValueChange={(value) => updateField('subjectId', value)}>
                <SelectTrigger data-testid="select-subject">
                  <SelectValue placeholder="Select subject" />
                </SelectTrigger>
                <SelectContent>
                  {subjects.map((subject: any) => (
                    <SelectItem key={subject.id} value={subject.id}>
                      {subject.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="chapter" className="text-sm font-medium">
                Chapter (Optional)
              </Label>
              <Select 
                value={formData.chapterId || "none"} 
                onValueChange={(value) => updateField('chapterId', value === "none" ? null : value)}
                disabled={!formData.subjectId}
              >
                <SelectTrigger data-testid="select-chapter">
                  <SelectValue placeholder="Select chapter" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No specific chapter</SelectItem>
                  {chapters.map((chapter: any) => (
                    <SelectItem key={chapter.id} value={chapter.id}>
                      {chapter.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="objective" className="text-sm font-medium">
                Learning Objective (Optional)
              </Label>
              <Select 
                value={formData.learningObjectiveId || "none"} 
                onValueChange={(value) => updateField('learningObjectiveId', value === "none" ? null : value)}
                disabled={!formData.chapterId}
              >
                <SelectTrigger data-testid="select-objective">
                  <SelectValue placeholder="Select learning objective" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No specific objective</SelectItem>
                  {objectives.map((objective: any) => (
                    <SelectItem key={objective.id} value={objective.id}>
                      {objective.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Options for Multiple Choice */}
        {formData.type === "multiple_choice" && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <Label className="text-sm font-medium">Answer Options</Label>
              <Button
                variant="outline"
                size="sm"
                onClick={addOption}
                data-testid="button-add-option"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Option
              </Button>
            </div>
            <div className="space-y-3">
              {(formData.options || []).map((option, index) => (
                <div key={index} className="flex items-center space-x-3">
                  <div className="flex-1">
                    <div className="space-y-2">
                      <Input
                        value={option}
                        onChange={(e) => updateOption(index, e.target.value)}
                        placeholder={`Option ${index + 1}`}
                        data-testid={`input-option-${index}`}
                      />
                      {/* Preview of formatted option */}
                      {option && (
                        <div className="px-3 py-2 bg-gray-50 rounded-md border text-sm">
                          <span className="text-gray-500 text-xs block mb-1">Preview:</span>
                          <RichText content={option} />
                        </div>
                      )}
                    </div>
                  </div>
                  {(formData.options?.length || 0) > 2 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeOption(index)}
                      className="text-red-600 hover:text-red-700"
                      data-testid={`button-remove-option-${index}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Correct Answer */}
        <div>
          <Label htmlFor="correctAnswer" className="text-sm font-medium">
            Correct Answer
          </Label>
          {formData.type === "multiple_choice" ? (
            <Select 
              value={(() => {
                // Find the index of the correct answer to set the select value
                const correctIndex = (formData.options || []).findIndex(opt => opt === formData.correctAnswer);
                return correctIndex >= 0 ? correctIndex.toString() : "";
              })()} 
              onValueChange={(value) => {
                // Find the option text by index and set that as the correct answer
                const optionIndex = parseInt(value);
                const optionText = (formData.options || [])[optionIndex];
                updateField('correctAnswer', optionText);
              }}
            >
              <SelectTrigger data-testid="select-correct-answer">
                <SelectValue placeholder="Select correct answer">
                  {formData.correctAnswer && <RichText content={formData.correctAnswer} />}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {(formData.options || []).filter(opt => opt.trim()).map((option, index) => (
                  <SelectItem key={index} value={index.toString()}>
                    <span dangerouslySetInnerHTML={{ __html: option }} />
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <Textarea
              id="correctAnswer"
              value={formData.correctAnswer}
              onChange={(e) => updateField('correctAnswer', e.target.value)}
              placeholder="Enter the correct answer or key points..."
              data-testid="textarea-correct-answer"
            />
          )}
        </div>

        {/* Explanation */}
        <div>
          <Label htmlFor="explanation" className="text-sm font-medium">
            Explanation (Optional)
          </Label>
          <Textarea
            id="explanation"
            value={formData.explanation}
            onChange={(e) => updateField('explanation', e.target.value)}
            placeholder="Provide an explanation for the correct answer..."
            data-testid="textarea-explanation"
          />
        </div>

        {/* Tags and Metadata */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <Label htmlFor="difficulty" className="text-sm font-medium">
                Difficulty Level
              </Label>
              <Select value={formData.difficulty} onValueChange={(value) => updateField('difficulty', value)}>
                <SelectTrigger data-testid="select-difficulty">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="easy">Easy</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="hard">Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="bloomLevel" className="text-sm font-medium">
                Bloom's Taxonomy Level
              </Label>
              <Select value={formData.bloomLevel} onValueChange={(value) => updateField('bloomLevel', value)}>
                <SelectTrigger data-testid="select-bloom-level">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="recall">Recall</SelectItem>
                  <SelectItem value="understanding">Understanding</SelectItem>
                  <SelectItem value="apply">Apply</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="questionSource" className="text-sm font-medium">
                Question Source
              </Label>
              <Select 
                value={formData.questionSource || "not_specified"} 
                onValueChange={(value) => updateField('questionSource', value === "not_specified" ? null : value)}
              >
                <SelectTrigger data-testid="select-questionSource">
                  <SelectValue placeholder="Select source..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="not_specified">Not specified</SelectItem>
                  <SelectItem value="TYS">TYS</SelectItem>
                  <SelectItem value="other_schools_papers">Other Schools Papers</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label className="text-sm font-medium mb-2 block">
              Concepts (Tags)
            </Label>
            <TagSelector
              selectedTags={formData.concepts}
              onTagsChange={(tags) => updateField('concepts', tags)}
              placeholder="Add concept tags..."
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end space-x-3 pt-6 border-t border-gray-200">
          {onCancel && (
            <Button
              variant="outline"
              onClick={onCancel}
              disabled={isLoading}
              data-testid="button-cancel-form"
            >
              Cancel
            </Button>
          )}
          <Button
            onClick={handleSave}
            disabled={isLoading}
            className="bg-primary text-white hover:bg-primary/90"
            data-testid="button-save-question"
          >
            <Save className="h-4 w-4 mr-2" />
            {isLoading ? "Saving..." : question ? "Update Question" : "Create Question"}
          </Button>
        </div>
      </CardContent>
    </Card>
      </DialogContent>
    </Dialog>
  );
}
