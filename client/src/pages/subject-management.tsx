import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { RichText } from "@/components/ui/rich-text";
import { useToast } from "@/hooks/use-toast";
import { Plus, Edit2, Trash2, Upload, Download, ChevronDown, ChevronRight } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { Subject, Chapter, LearningObjective } from "@shared/schema";

export default function SubjectManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [expandedSubjects, setExpandedSubjects] = useState<Set<string>>(new Set());
  const [expandedChapters, setExpandedChapters] = useState<Set<string>>(new Set());
  const [editingItem, setEditingItem] = useState<any>(null);
  const [editingType, setEditingType] = useState<'subject' | 'chapter' | 'objective' | null>(null);
  const [newItem, setNewItem] = useState<any>({});
  const [isEditing, setIsEditing] = useState(false);
  
  // File upload ref for unified import
  const unifiedFileRef = useRef<HTMLInputElement>(null);

  // Fetch data
  const { data: subjects = [] } = useQuery<Subject[]>({
    queryKey: ["/api/subjects"],
  });

  const { data: chapters = [] } = useQuery<Chapter[]>({
    queryKey: ["/api/chapters"],
  });

  const { data: objectives = [] } = useQuery<LearningObjective[]>({
    queryKey: ["/api/objectives"],
  });

  // Toggle expand/collapse
  const toggleSubject = (subjectId: string) => {
    const newExpanded = new Set(expandedSubjects);
    if (newExpanded.has(subjectId)) {
      newExpanded.delete(subjectId);
    } else {
      newExpanded.add(subjectId);
    }
    setExpandedSubjects(newExpanded);
  };

  const toggleChapter = (chapterId: string) => {
    const newExpanded = new Set(expandedChapters);
    if (newExpanded.has(chapterId)) {
      newExpanded.delete(chapterId);
    } else {
      newExpanded.add(chapterId);
    }
    setExpandedChapters(newExpanded);
  };

  // Subject mutations
  const createSubjectMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/subjects", {
        ...data,
        createdBy: "b6ad4227-b910-4c4a-8315-c81e9bb3eb5a"
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/subjects"] });
      toast({ title: "Success", description: "Subject created successfully" });
      setNewItem({});
      setEditingType(null);
      setIsEditing(false);
    }
  });

  const updateSubjectMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string, data: any }) => {
      const response = await apiRequest("PUT", `/api/subjects/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/subjects"] });
      toast({ title: "Success", description: "Subject updated successfully" });
      setEditingItem(null);
      setNewItem({});
      setIsEditing(false);
    }
  });

  const deleteSubjectMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/subjects/${id}`);
    },
    onSuccess: () => {
      // Force immediate refetch to ensure UI updates
      queryClient.refetchQueries({ queryKey: ["/api/subjects"] });
      queryClient.refetchQueries({ queryKey: ["/api/chapters"] });
      queryClient.refetchQueries({ queryKey: ["/api/objectives"] });
      toast({ title: "Success", description: "Subject deleted successfully" });
    }
  });

  // Chapter mutations
  const createChapterMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/chapters", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chapters"] });
      toast({ title: "Success", description: "Chapter created successfully" });
      setNewItem({});
      setEditingType(null);
      setIsEditing(false);
    }
  });

  const updateChapterMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string, data: any }) => {
      const response = await apiRequest("PUT", `/api/chapters/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chapters"] });
      toast({ title: "Success", description: "Chapter updated successfully" });
      setEditingItem(null);
      setNewItem({});
      setIsEditing(false);
    }
  });

  const deleteChapterMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/chapters/${id}`);
    },
    onSuccess: () => {
      // Force immediate refetch to ensure UI updates
      queryClient.refetchQueries({ queryKey: ["/api/chapters"] });
      queryClient.refetchQueries({ queryKey: ["/api/objectives"] });
      toast({ title: "Success", description: "Chapter deleted successfully" });
    }
  });

  // Learning objective mutations
  const createObjectiveMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/objectives", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/objectives"] });
      toast({ title: "Success", description: "Learning objective created successfully" });
      setNewItem({});
      setEditingType(null);
      setIsEditing(false);
    }
  });

  const updateObjectiveMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string, data: any }) => {
      const response = await apiRequest("PUT", `/api/objectives/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/objectives"] });
      toast({ title: "Success", description: "Learning objective updated successfully" });
      setEditingItem(null);
      setNewItem({});
      setIsEditing(false);
    }
  });

  const deleteObjectiveMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/objectives/${id}`);
    },
    onSuccess: () => {
      // Force immediate refetch to ensure UI updates
      queryClient.refetchQueries({ queryKey: ["/api/objectives"] });
      toast({ title: "Success", description: "Learning objective deleted successfully" });
    }
  });

  // Unified import mutation
  const unifiedImportMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      console.log("Starting curriculum import...");
      const response = await fetch("/api/curriculum/import", {
        method: "POST",
        body: formData,
      });
      console.log("Response status:", response.status);
      
      const responseText = await response.text();
      console.log("Response text:", responseText);
      
      if (!response.ok) {
        let errorMessage = "Failed to import curriculum data";
        try {
          const errorData = JSON.parse(responseText);
          errorMessage = errorData.message || errorMessage;
          if (errorData.details) {
            errorMessage += ` - ${errorData.details}`;
          }
        } catch (e) {
          errorMessage = responseText || errorMessage;
        }
        throw new Error(errorMessage);
      }
      
      return JSON.parse(responseText);
    },
    onSuccess: (data) => {
      console.log("Import successful:", data);
      queryClient.invalidateQueries({ queryKey: ["/api/subjects"] });
      queryClient.invalidateQueries({ queryKey: ["/api/chapters"] });
      queryClient.invalidateQueries({ queryKey: ["/api/objectives"] });
      toast({
        title: "Import Successful", 
        description: `Successfully imported ${data.subjectCount || 0} subjects, ${data.chapterCount || 0} chapters, and ${data.objectiveCount || 0} learning objectives`,
      });
      
      if (data.errors && data.errors.length > 0) {
        console.warn("Import had errors:", data.errors);
        toast({
          title: "Import completed with warnings",
          description: `${data.errors.length} rows had issues. Check console for details.`,
          variant: "destructive",
        });
      }
    },
    onError: (error: Error) => {
      console.error("Import failed:", error);
      toast({
        title: "Import Failed",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleCreate = () => {
    if (isEditing && editingItem) {
      // Update existing item
      const updateData = { ...newItem };
      if (editingType === 'subject') {
        updateSubjectMutation.mutate({ id: editingItem.id, data: updateData });
      } else if (editingType === 'chapter') {
        updateChapterMutation.mutate({ id: editingItem.id, data: updateData });
      } else if (editingType === 'objective') {
        updateObjectiveMutation.mutate({ id: editingItem.id, data: updateData });
      }
    } else {
      // Create new item
      if (editingType === 'subject') {
        createSubjectMutation.mutate(newItem);
      } else if (editingType === 'chapter') {
        createChapterMutation.mutate(newItem);
      } else if (editingType === 'objective') {
        createObjectiveMutation.mutate(newItem);
      }
    }
  };

  const handleEdit = (item: any, type: 'subject' | 'chapter' | 'objective') => {
    setEditingItem(item);
    setEditingType(type);
    setNewItem({ ...item }); // Spread to avoid mutation
    setIsEditing(true);
    
    // Scroll to the edit form for better UX
    setTimeout(() => {
      const editForm = document.querySelector('[data-testid="edit-form"]');
      if (editForm) {
        editForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);
  };

  const handleDelete = (id: string, type: 'subject' | 'chapter' | 'objective') => {
    if (type === 'subject') {
      deleteSubjectMutation.mutate(id);
    } else if (type === 'chapter') {
      deleteChapterMutation.mutate(id);
    } else if (type === 'objective') {
      deleteObjectiveMutation.mutate(id);
    }
  };

  const handleCancelEdit = () => {
    setEditingItem(null);
    setEditingType(null);
    setNewItem({});
    setIsEditing(false);
  };

  const handleStartCreate = (type: 'subject' | 'chapter' | 'objective') => {
    setEditingType(type);
    setNewItem({});
    setIsEditing(false);
  };

  const handleUnifiedImport = (file: File) => {
    console.log("Handling file upload:", file.name, file.size, "bytes");
    const formData = new FormData();
    formData.append("file", file);
    
    // Show a loading toast
    toast({
      title: "Processing Upload",
      description: `Processing ${file.name}...`,
    });
    
    unifiedImportMutation.mutate(formData);
  };

  const downloadUnifiedTemplate = () => {
    const csvContent = 'subjectName,chapterName,learningObjective,bloomLevel\n' +
      '"Mathematics","Algebra","Solve linear equations","apply"\n' +
      '"Mathematics","Algebra","Identify algebraic expressions","recall"\n' +
      '"Mathematics","Geometry","Calculate area of shapes","apply"\n' +
      '"Mathematics","Geometry","Find perimeter of shapes","recall"\n' +
      '"Science","Physics","Understand Newton\'s first law","understanding"\n' +
      '"Science","Physics","Apply force equations","apply"\n' +
      '"Science","Chemistry","Identify chemical elements","recall"\n' +
      '"English","Grammar","Apply proper punctuation","apply"\n';

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'curriculum-template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  // Helper functions to organize data
  const getChaptersBySubject = (subjectId: string) => {
    return chapters.filter(c => c.subjectId === subjectId);
  };

  const getObjectivesByChapter = (chapterId: string) => {
    return objectives.filter(o => o.chapterId === chapterId);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Subject Management</h1>
        <p className="text-gray-600 mt-2">
          Manage subjects, chapters, and learning objectives in an organized hierarchy
        </p>
      </div>

      {/* Unified Import Section */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Import Complete Curriculum</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-gray-600">
            Import subjects, chapters, and learning objectives all at once using a single CSV file. 
            <Button 
              variant="link" 
              onClick={downloadUnifiedTemplate}
              className="p-0 h-auto text-blue-600"
              data-testid="button-download-unified-template"
            >
              Download template
            </Button>
          </p>
          <div className="flex space-x-2">
            <Input
              type="file"
              ref={unifiedFileRef}
              accept=".csv"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUnifiedImport(file);
              }}
              className="hidden"
            />
            <Button
              variant="outline"
              onClick={() => unifiedFileRef.current?.click()}
              disabled={unifiedImportMutation.isPending}
              data-testid="button-import-unified"
            >
              <Upload className="w-4 h-4 mr-2" />
              {unifiedImportMutation.isPending ? "Processing..." : "Import Curriculum CSV"}
            </Button>
            <Button
              variant="outline"
              onClick={downloadUnifiedTemplate}
              data-testid="button-template-unified"
            >
              <Download className="w-4 h-4 mr-2" />
              Template
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Hierarchical Subject View */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Curriculum Hierarchy</span>
            {editingType && (
              <span className="text-sm text-orange-600 bg-orange-100 px-3 py-1 rounded-full">
                {isEditing ? "✏️ Editing" : "➕ Adding"} {editingType}
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {subjects.map((subject) => {
              const subjectChapters = getChaptersBySubject(subject.id);
              const isSubjectExpanded = expandedSubjects.has(subject.id);
              
              return (
                <div key={subject.id} className="border rounded-lg">
                  {/* Subject Header */}
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-t-lg">
                    <div className="flex items-center flex-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleSubject(subject.id)}
                        className="p-1 mr-2"
                      >
                        {isSubjectExpanded ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </Button>
                      <h3 className="text-lg font-medium" data-testid={`text-subject-${subject.name.toLowerCase()}`}>
                        {subject.name}
                      </h3>
                      <span className="ml-2 text-sm text-gray-500">
                        ({subjectChapters.length} chapters)
                      </span>
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(subject, 'subject')}
                        data-testid={`button-edit-subject-${subject.id}`}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-400 hover:text-red-600"
                        onClick={() => handleDelete(subject.id, 'subject')}
                        data-testid={`button-delete-subject-${subject.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Subject Chapters (when expanded) */}
                  {isSubjectExpanded && (
                    <div className="p-4 space-y-2">
                      {subjectChapters.length === 0 ? (
                        <p className="text-gray-500 ml-6">No chapters yet</p>
                      ) : (
                        subjectChapters.map((chapter) => {
                          const chapterObjectives = getObjectivesByChapter(chapter.id);
                          const isChapterExpanded = expandedChapters.has(chapter.id);
                          
                          return (
                            <div key={chapter.id} className="border rounded ml-6">
                              {/* Chapter Header */}
                              <div className="flex items-center justify-between p-3 bg-blue-50 rounded-t">
                                <div className="flex items-center flex-1">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => toggleChapter(chapter.id)}
                                    className="p-1 mr-2"
                                  >
                                    {isChapterExpanded ? (
                                      <ChevronDown className="w-4 h-4" />
                                    ) : (
                                      <ChevronRight className="w-4 h-4" />
                                    )}
                                  </Button>
                                  <h4 className="font-medium" data-testid={`text-chapter-${chapter.name.toLowerCase()}`}>
                                    {chapter.name}
                                  </h4>
                                  <span className="ml-2 text-sm text-gray-500">
                                    ({chapterObjectives.length} objectives)
                                  </span>
                                </div>
                                <div className="flex space-x-2">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleEdit(chapter, 'chapter')}
                                    data-testid={`button-edit-chapter-${chapter.id}`}
                                  >
                                    <Edit2 className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-red-400 hover:text-red-600"
                                    onClick={() => handleDelete(chapter.id, 'chapter')}
                                    data-testid={`button-delete-chapter-${chapter.id}`}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>

                              {/* Chapter Objectives (when expanded) */}
                              {isChapterExpanded && (
                                <div className="p-3 space-y-1">
                                  {chapterObjectives.length === 0 ? (
                                    <p className="text-gray-500 ml-6">No learning objectives yet</p>
                                  ) : (
                                    chapterObjectives.map((objective) => (
                                      <div key={objective.id} className="flex items-center justify-between p-2 border rounded ml-6 bg-green-50">
                                        <div className="flex items-center">
                                          <RichText 
                                            content={objective.name}
                                            className="font-medium"
                                            data-testid={`text-objective-${objective.name.toLowerCase().replace(/\s+/g, '-')}`}
                                          />
                                          <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                                            {objective.bloomLevel}
                                          </span>
                                        </div>
                                        <div className="flex space-x-2">
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => handleEdit(objective, 'objective')}
                                            data-testid={`button-edit-objective-${objective.id}`}
                                          >
                                            <Edit2 className="w-4 h-4" />
                                          </Button>
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            className="text-red-400 hover:text-red-600"
                                            onClick={() => handleDelete(objective.id, 'objective')}
                                            data-testid={`button-delete-objective-${objective.id}`}
                                          >
                                            <Trash2 className="w-4 h-4" />
                                          </Button>
                                        </div>
                                      </div>
                                    ))
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Create/Edit Form - Now appears after hierarchy */}
      {editingType && (
        <Card className="mb-6 border-2 border-blue-200 bg-blue-50/20" data-testid="edit-form">
          <CardHeader className="bg-blue-50">
            <CardTitle className="flex items-center space-x-2">
              <Plus className="w-5 h-5 text-blue-600" />
              <span>{isEditing ? `Edit ${editingType}` : `Add New ${editingType.charAt(0).toUpperCase() + editingType.slice(1)}`}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {editingType === 'subject' && (
              <div>
                <Label htmlFor="subject-name">Subject Name</Label>
                <Input
                  id="subject-name"
                  value={newItem.name || ""}
                  onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                  placeholder="e.g., Mathematics"
                  data-testid="input-subject-name"
                />
              </div>
            )}

            {editingType === 'chapter' && (
              <>
                <div>
                  <Label htmlFor="chapter-subject" className="flex items-center space-x-2">
                    <span>Select Subject</span>
                    <span className="text-xs text-gray-500">(Choose from {subjects.length} available subjects)</span>
                  </Label>
                  <Select
                    value={newItem.subjectId || ""}
                    onValueChange={(value) => setNewItem({ ...newItem, subjectId: value })}
                  >
                    <SelectTrigger data-testid="select-chapter-subject">
                      <SelectValue placeholder="Select subject for this chapter" />
                    </SelectTrigger>
                    <SelectContent>
                      {subjects.map((subject) => (
                        <SelectItem key={subject.id} value={subject.id}>
                          📚 {subject.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="chapter-name">Chapter Name</Label>
                  <Input
                    id="chapter-name"
                    value={newItem.name || ""}
                    onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                    placeholder="e.g., Algebra"
                    data-testid="input-chapter-name"
                  />
                </div>
              </>
            )}

            {editingType === 'objective' && (
              <>
                <div>
                  <Label htmlFor="objective-chapter">Chapter</Label>
                  <Select
                    value={newItem.chapterId || ""}
                    onValueChange={(value) => setNewItem({ ...newItem, chapterId: value })}
                  >
                    <SelectTrigger data-testid="select-objective-chapter">
                      <SelectValue placeholder="Select chapter" />
                    </SelectTrigger>
                    <SelectContent>
                      {chapters.map((chapter) => {
                        const subject = subjects.find(s => s.id === chapter.subjectId);
                        return (
                          <SelectItem key={chapter.id} value={chapter.id}>
                            {subject?.name} - {chapter.name}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="objective-name">Learning Objective</Label>
                  <RichTextEditor
                    content={newItem.name || ""}
                    onChange={(content) => setNewItem({ ...newItem, name: content })}
                    placeholder="e.g., Solve linear equations with x² + 2x = 0 or calculate H₂O molecular weight"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Use the toolbar for formatting like superscript (x²) and subscript (H₂O)
                  </p>
                </div>
                <div>
                  <Label htmlFor="objective-bloom">Bloom's Level</Label>
                  <Select
                    value={newItem.bloomLevel || ""}
                    onValueChange={(value) => setNewItem({ ...newItem, bloomLevel: value })}
                  >
                    <SelectTrigger data-testid="select-objective-bloom">
                      <SelectValue placeholder="Select Bloom's level" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="recall">Recall</SelectItem>
                      <SelectItem value="understanding">Understanding</SelectItem>
                      <SelectItem value="apply">Apply</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            <div className="flex space-x-2">
              <Button 
                onClick={handleCreate}
                disabled={createSubjectMutation.isPending || createChapterMutation.isPending || createObjectiveMutation.isPending}
                data-testid="button-create-item"
              >
                {isEditing ? "Update" : "Create"} {editingType}
              </Button>
              <Button 
                variant="outline"
                onClick={handleCancelEdit}
                data-testid="button-cancel-edit"
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Add New Items Section */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Add New Items</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex space-x-2">
            <Button
              variant="outline"
              onClick={() => handleStartCreate('subject')}
              data-testid="button-add-subject"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Subject
            </Button>
            <Button
              variant="outline"
              onClick={() => handleStartCreate('chapter')}
              data-testid="button-add-chapter"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Chapter
            </Button>
            <Button
              variant="outline"
              onClick={() => handleStartCreate('objective')}
              data-testid="button-add-objective"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Learning Objective
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Hierarchical Subject View */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Curriculum Hierarchy</span>
            {editingType && (
              <span className="text-sm text-orange-600 bg-orange-100 px-3 py-1 rounded-full">
                {isEditing ? "✏️ Editing" : "➕ Adding"} {editingType}
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {subjects.map((subject) => {
              const subjectChapters = getChaptersBySubject(subject.id);
              const isSubjectExpanded = expandedSubjects.has(subject.id);
              
              return (
                <div key={subject.id} className="border rounded-lg">
                  {/* Subject Header */}
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-t-lg">
                    <div className="flex items-center flex-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleSubject(subject.id)}
                        className="p-1 mr-2"
                      >
                        {isSubjectExpanded ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </Button>
                      <h3 className="text-lg font-medium" data-testid={`text-subject-${subject.name.toLowerCase()}`}>
                        {subject.name}
                      </h3>
                      <span className="ml-2 text-sm text-gray-500">
                        ({subjectChapters.length} chapters)
                      </span>
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(subject, 'subject')}
                        data-testid={`button-edit-subject-${subject.id}`}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-400 hover:text-red-600"
                        onClick={() => handleDelete(subject.id, 'subject')}
                        data-testid={`button-delete-subject-${subject.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Subject Chapters (when expanded) */}
                  {isSubjectExpanded && (
                    <div className="p-4 space-y-2">
                      {subjectChapters.length === 0 ? (
                        <p className="text-gray-500 ml-6">No chapters yet</p>
                      ) : (
                        subjectChapters.map((chapter) => {
                          const chapterObjectives = getObjectivesByChapter(chapter.id);
                          const isChapterExpanded = expandedChapters.has(chapter.id);
                          
                          return (
                            <div key={chapter.id} className="border rounded ml-6">
                              {/* Chapter Header */}
                              <div className="flex items-center justify-between p-3 bg-blue-50 rounded-t">
                                <div className="flex items-center flex-1">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => toggleChapter(chapter.id)}
                                    className="p-1 mr-2"
                                  >
                                    {isChapterExpanded ? (
                                      <ChevronDown className="w-4 h-4" />
                                    ) : (
                                      <ChevronRight className="w-4 h-4" />
                                    )}
                                  </Button>
                                  <h4 className="font-medium" data-testid={`text-chapter-${chapter.name.toLowerCase()}`}>
                                    {chapter.name}
                                  </h4>
                                  <span className="ml-2 text-sm text-gray-500">
                                    ({chapterObjectives.length} objectives)
                                  </span>
                                </div>
                                <div className="flex space-x-2">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleEdit(chapter, 'chapter')}
                                    data-testid={`button-edit-chapter-${chapter.id}`}
                                  >
                                    <Edit2 className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-red-400 hover:text-red-600"
                                    onClick={() => handleDelete(chapter.id, 'chapter')}
                                    data-testid={`button-delete-chapter-${chapter.id}`}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>

                              {/* Chapter Learning Objectives (when expanded) */}
                              {isChapterExpanded && (
                                <div className="p-3 space-y-2">
                                  {chapterObjectives.length === 0 ? (
                                    <p className="text-gray-500 ml-6">No learning objectives yet</p>
                                  ) : (
                                    chapterObjectives.map((objective) => (
                                      <div key={objective.id} className="flex items-center justify-between p-2 border rounded ml-6 bg-green-50">
                                        <div className="flex items-center">
                                          <RichText 
                                            content={objective.name}
                                            className="font-medium"
                                            data-testid={`text-objective-${objective.name.toLowerCase().replace(/\s+/g, '-')}`}
                                          />
                                          <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                                            {objective.bloomLevel}
                                          </span>
                                        </div>
                                        <div className="flex space-x-2">
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => handleEdit(objective, 'objective')}
                                            data-testid={`button-edit-objective-${objective.id}`}
                                          >
                                            <Edit2 className="w-4 h-4" />
                                          </Button>
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            className="text-red-400 hover:text-red-600"
                                            onClick={() => handleDelete(objective.id, 'objective')}
                                            data-testid={`button-delete-objective-${objective.id}`}
                                          >
                                            <Trash2 className="w-4 h-4" />
                                          </Button>
                                        </div>
                                      </div>
                                    ))
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            
            {subjects.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <p>No subjects yet. Create your first subject or import from CSV.</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}