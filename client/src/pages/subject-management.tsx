import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Plus, Edit2, Trash2, Upload, Download } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { Subject, Chapter, LearningObjective } from "@shared/schema";

export default function SubjectManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'subjects' | 'chapters' | 'objectives'>('subjects');
  const [editingItem, setEditingItem] = useState<any>(null);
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
    enabled: activeTab !== 'subjects'
  });

  const { data: objectives = [] } = useQuery<LearningObjective[]>({
    queryKey: ["/api/objectives"],
    enabled: activeTab === 'objectives'
  });

  // Subject mutations
  const createSubjectMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/subjects", {
        ...data,
        createdBy: "b6ad4227-b910-4c4a-8315-c81e9bb3eb5a" // Default teacher ID
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/subjects"] });
      toast({ title: "Success", description: "Subject created successfully" });
      setNewItem({});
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
    }
  });

  // Update mutations
  const updateSubjectMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await apiRequest("PUT", `/api/subjects/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/subjects"] });
      toast({ title: "Success", description: "Subject updated successfully" });
      setEditingItem(null);
      setIsEditing(false);
    }
  });

  const updateChapterMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await apiRequest("PUT", `/api/chapters/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chapters"] });
      toast({ title: "Success", description: "Chapter updated successfully" });
      setEditingItem(null);
      setIsEditing(false);
    }
  });

  const updateObjectiveMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await apiRequest("PUT", `/api/objectives/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/objectives"] });
      toast({ title: "Success", description: "Learning objective updated successfully" });
      setEditingItem(null);
      setIsEditing(false);
    }
  });

  // Delete mutations
  const deleteSubjectMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/subjects/${id}`);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/subjects"] });
      toast({ title: "Success", description: "Subject deleted successfully" });
    }
  });

  const deleteChapterMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/chapters/${id}`);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chapters"] });
      toast({ title: "Success", description: "Chapter deleted successfully" });
    }
  });

  const deleteObjectiveMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/objectives/${id}`);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/objectives"] });
      toast({ title: "Success", description: "Learning objective deleted successfully" });
    }
  });


  const unifiedImportMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch("/api/curriculum/import", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) {
        throw new Error("Failed to import curriculum data");
      }
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/subjects"] });
      queryClient.invalidateQueries({ queryKey: ["/api/chapters"] });
      queryClient.invalidateQueries({ queryKey: ["/api/objectives"] });
      toast({
        title: "Import Successful", 
        description: `Successfully imported ${data.subjectCount || 0} subjects, ${data.chapterCount || 0} chapters, and ${data.objectiveCount || 0} learning objectives`,
      });
    },
    onError: (error: Error) => {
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
      if (activeTab === 'subjects') {
        updateSubjectMutation.mutate({ id: editingItem.id, data: newItem });
      } else if (activeTab === 'chapters') {
        updateChapterMutation.mutate({ id: editingItem.id, data: newItem });
      } else if (activeTab === 'objectives') {
        updateObjectiveMutation.mutate({ id: editingItem.id, data: newItem });
      }
    } else {
      // Create new item
      if (activeTab === 'subjects') {
        if (!newItem.name || !newItem.description) {
          toast({ title: "Error", description: "Please fill in all fields", variant: "destructive" });
          return;
        }
        createSubjectMutation.mutate(newItem);
      } else if (activeTab === 'chapters') {
        if (!newItem.name || !newItem.subjectId || !newItem.description) {
          toast({ title: "Error", description: "Please fill in all fields", variant: "destructive" });
          return;
        }
        createChapterMutation.mutate({
          ...newItem,
          orderIndex: chapters.filter(c => c.subjectId === newItem.subjectId).length + 1
        });
      } else if (activeTab === 'objectives') {
        if (!newItem.name || !newItem.chapterId || !newItem.bloomLevel || !newItem.description) {
          toast({ title: "Error", description: "Please fill in all fields", variant: "destructive" });
          return;
        }
        createObjectiveMutation.mutate(newItem);
      }
    }
  };

  const handleEdit = (item: any) => {
    setEditingItem(item);
    setNewItem(item);
    setIsEditing(true);
  };

  const handleDelete = (id: string, type: 'subject' | 'chapter' | 'objective') => {
    if (!confirm(`Are you sure you want to delete this ${type}?`)) return;
    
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
    setNewItem({});
    setIsEditing(false);
  };

  const handleUnifiedImport = (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    unifiedImportMutation.mutate(formData);
  };

  const downloadUnifiedTemplate = () => {
    const csvContent = 'subjectName,chapterName,chapterDescription,learningObjective,bloomLevel\n' +
      '"Mathematics","Algebra","Study of mathematical symbols and equations","Solve linear equations","apply"\n' +
      '"Mathematics","Algebra","Study of mathematical symbols and equations","Identify algebraic expressions","recall"\n' +
      '"Mathematics","Geometry","Study of shapes and spatial relationships","Calculate area of shapes","apply"\n' +
      '"Mathematics","Geometry","Study of shapes and spatial relationships","Find perimeter of shapes","recall"\n' +
      '"Science","Physics","Study of matter and energy","Understand Newton\'s first law","understanding"\n' +
      '"Science","Physics","Study of matter and energy","Apply force equations","apply"\n' +
      '"Science","Chemistry","Study of matter and its properties","Identify chemical elements","recall"\n' +
      '"English","Grammar","Rules and structure of language","Apply proper punctuation","apply"\n';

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

  const renderSubjectsTab = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{isEditing ? "Edit Subject" : "Add New Subject"}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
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
          <div className="flex space-x-2">
            <Button 
              onClick={handleCreate}
              disabled={createSubjectMutation.isPending || updateSubjectMutation.isPending}
              data-testid="button-create-subject"
            >
              <Plus className="w-4 h-4 mr-2" />
              {isEditing ? "Update Subject" : "Add Subject"}
            </Button>
            {isEditing && (
              <Button 
                variant="outline"
                onClick={handleCancelEdit}
                data-testid="button-cancel-edit"
              >
                Cancel
              </Button>
            )}
          </div>
        </CardContent>
      </Card>


      <Card>
        <CardHeader>
          <CardTitle>Existing Subjects</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {subjects.map((subject) => (
              <div key={subject.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex-1">
                  <h4 className="font-medium" data-testid={`text-subject-${subject.name.toLowerCase()}`}>
                    {subject.name}
                  </h4>
                </div>
                <div className="flex space-x-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEdit(subject)}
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
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderChaptersTab = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{isEditing ? "Edit Chapter" : "Add New Chapter"}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="chapter-subject">Subject</Label>
            <Select 
              value={newItem.subjectId || ""} 
              onValueChange={(value) => setNewItem({ ...newItem, subjectId: value })}
            >
              <SelectTrigger data-testid="select-chapter-subject">
                <SelectValue placeholder="Select subject" />
              </SelectTrigger>
              <SelectContent>
                {subjects.map((subject) => (
                  <SelectItem key={subject.id} value={subject.id}>
                    {subject.name}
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
          <div>
            <Label htmlFor="chapter-description">Description</Label>
            <Textarea
              id="chapter-description"
              value={newItem.description || ""}
              onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
              placeholder="Brief description of the chapter"
              data-testid="textarea-chapter-description"
            />
          </div>
          <div className="flex space-x-2">
            <Button 
              onClick={handleCreate}
              disabled={createChapterMutation.isPending || updateChapterMutation.isPending}
              data-testid="button-create-chapter"
            >
              <Plus className="w-4 h-4 mr-2" />
              {isEditing ? "Update Chapter" : "Add Chapter"}
            </Button>
            {isEditing && (
              <Button 
                variant="outline"
                onClick={handleCancelEdit}
                data-testid="button-cancel-edit-chapter"
              >
                Cancel
              </Button>
            )}
          </div>
        </CardContent>
      </Card>


      <Card>
        <CardHeader>
          <CardTitle>Existing Chapters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {subjects.map((subject) => {
              const subjectChapters = chapters.filter(c => c.subjectId === subject.id);
              return (
                <div key={subject.id} className="mb-4">
                  <h4 className="font-medium text-lg mb-2">{subject.name}</h4>
                  {subjectChapters.length === 0 ? (
                    <p className="text-gray-500 text-sm">No chapters yet</p>
                  ) : (
                    <div className="space-y-1 ml-4">
                      {subjectChapters.map((chapter) => (
                        <div key={chapter.id} className="flex items-center justify-between p-2 border rounded">
                          <div>
                            <h5 className="font-medium" data-testid={`text-chapter-${chapter.name.toLowerCase()}`}>
                              {chapter.name}
                            </h5>
                            <p className="text-sm text-gray-600">{chapter.description}</p>
                          </div>
                          <div className="flex space-x-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(chapter)}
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
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderObjectivesTab = () => {
    const chapterMap = new Map(chapters.map(c => [c.id, c]));
    const subjectMap = new Map(subjects.map(s => [s.id, s]));
    
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>{isEditing ? "Edit Learning Objective" : "Add New Learning Objective"}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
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
                    const subject = subjectMap.get(chapter.subjectId);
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
              <Input
                id="objective-name"
                value={newItem.name || ""}
                onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                placeholder="e.g., Solve linear equations"
                data-testid="input-objective-name"
              />
            </div>
            <div>
              <Label htmlFor="objective-bloom">Bloom's Taxonomy Level</Label>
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
            <div className="flex space-x-2">
              <Button 
                onClick={handleCreate}
                disabled={createObjectiveMutation.isPending || updateObjectiveMutation.isPending}
                data-testid="button-create-objective"
              >
                <Plus className="w-4 h-4 mr-2" />
                {isEditing ? "Update Learning Objective" : "Add Learning Objective"}
              </Button>
              {isEditing && (
                <Button 
                  variant="outline"
                  onClick={handleCancelEdit}
                  data-testid="button-cancel-edit-objective"
                >
                  Cancel
                </Button>
              )}
            </div>
          </CardContent>
        </Card>


        <Card>
          <CardHeader>
            <CardTitle>Existing Learning Objectives</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {subjects.map((subject) => {
                const subjectChapters = chapters.filter(c => c.subjectId === subject.id);
                return (
                  <div key={subject.id} className="mb-6">
                    <h4 className="font-medium text-lg mb-2">{subject.name}</h4>
                    {subjectChapters.map((chapter) => {
                      const chapterObjectives = objectives.filter(o => o.chapterId === chapter.id);
                      return (
                        <div key={chapter.id} className="mb-4 ml-4">
                          <h5 className="font-medium text-md mb-1">{chapter.name}</h5>
                          {chapterObjectives.length === 0 ? (
                            <p className="text-gray-500 text-sm ml-4">No learning objectives yet</p>
                          ) : (
                            <div className="space-y-1 ml-4">
                              {chapterObjectives.map((objective) => (
                                <div key={objective.id} className="flex items-center justify-between p-2 border rounded">
                                  <div>
                                    <h6 className="font-medium" data-testid={`text-objective-${objective.name.toLowerCase().replace(/\s+/g, '-')}`}>
                                      {objective.name}
                                    </h6>
                                    <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                                      {objective.bloomLevel}
                                    </span>
                                  </div>
                                  <div className="flex space-x-2">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleEdit(objective)}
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
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Subject Management</h1>
        <p className="text-gray-600 mt-2">
          Manage subjects, chapters, and learning objectives for your question bank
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
              Import Curriculum CSV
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

      <div className="mb-6">
        <div className="flex space-x-1 bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setActiveTab('subjects')}
            className={`px-4 py-2 rounded-md transition-colors ${
              activeTab === 'subjects' 
                ? 'bg-white text-primary shadow-sm' 
                : 'text-gray-600 hover:text-gray-900'
            }`}
            data-testid="tab-subjects"
          >
            Subjects
          </button>
          <button
            onClick={() => setActiveTab('chapters')}
            className={`px-4 py-2 rounded-md transition-colors ${
              activeTab === 'chapters' 
                ? 'bg-white text-primary shadow-sm' 
                : 'text-gray-600 hover:text-gray-900'
            }`}
            data-testid="tab-chapters"
          >
            Chapters
          </button>
          <button
            onClick={() => setActiveTab('objectives')}
            className={`px-4 py-2 rounded-md transition-colors ${
              activeTab === 'objectives' 
                ? 'bg-white text-primary shadow-sm' 
                : 'text-gray-600 hover:text-gray-900'
            }`}
            data-testid="tab-objectives"
          >
            Learning Objectives
          </button>
        </div>
      </div>

      <div>
        {activeTab === 'subjects' && renderSubjectsTab()}
        {activeTab === 'chapters' && renderChaptersTab()}
        {activeTab === 'objectives' && renderObjectivesTab()}
      </div>
    </div>
  );
}