import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { 
  Plus, Edit2, Trash2, Upload, Download, Users, BookOpen, 
  GraduationCap, Calendar, X 
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { Class, User, Subject } from "@shared/schema";

interface ClassWithDetails extends Class {
  teacher: User;
  subject: Subject;
  enrollmentCount: number;
}

export default function ClassManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'classes' | 'students'>('classes');
  const [editingClass, setEditingClass] = useState<Class | null>(null);
  const [newClass, setNewClass] = useState<any>({});
  const [isEditing, setIsEditing] = useState(false);
  const [selectedClass, setSelectedClass] = useState<string>("");
  const [showStudentForm, setShowStudentForm] = useState(false);
  const [newStudent, setNewStudent] = useState<any>({});
  
  // File upload refs
  const studentFileRef = useRef<HTMLInputElement>(null);

  // Fetch data
  const { data: classes = [] } = useQuery<ClassWithDetails[]>({
    queryKey: ["/api/classes"],
  });

  const { data: subjects = [] } = useQuery<Subject[]>({
    queryKey: ["/api/subjects"],
  });

  const { data: students = [] } = useQuery<User[]>({
    queryKey: ["/api/students"],
  });

  const { data: classStudents = [] } = useQuery<User[]>({
    queryKey: ["/api/classes", selectedClass, "students"],
    enabled: !!selectedClass,
  });

  // Class mutations
  const createClassMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/classes", {
        ...data,
        teacherId: "b6ad4227-b910-4c4a-8315-c81e9bb3eb5a" // Default teacher ID
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/classes"] });
      toast({ title: "Success", description: "Class created successfully" });
      setNewClass({});
      setIsEditing(false);
    }
  });

  const updateClassMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string, data: any }) => {
      const response = await apiRequest("PUT", `/api/classes/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/classes"] });
      toast({ title: "Success", description: "Class updated successfully" });
      setEditingClass(null);
      setNewClass({});
      setIsEditing(false);
    }
  });

  const deleteClassMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/classes/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/classes"] });
      toast({ title: "Success", description: "Class deleted successfully" });
    }
  });

  // Student mutations
  const createStudentMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/students", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/students"] });
      toast({ title: "Success", description: "Student created successfully" });
      setNewStudent({});
      setShowStudentForm(false);
    }
  });

  const enrollStudentMutation = useMutation({
    mutationFn: async ({ classId, studentId }: { classId: string, studentId: string }) => {
      const response = await apiRequest("POST", "/api/classes/enroll", { classId, studentId });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/classes", selectedClass, "students"] });
      toast({ title: "Success", description: "Student enrolled successfully" });
    }
  });

  const unenrollStudentMutation = useMutation({
    mutationFn: async ({ classId, studentId }: { classId: string, studentId: string }) => {
      await apiRequest("DELETE", "/api/classes/unenroll", { classId, studentId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/classes", selectedClass, "students"] });
      toast({ title: "Success", description: "Student unenrolled successfully" });
    }
  });

  // Student import mutation
  const importStudentsMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch("/api/students/import", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) {
        throw new Error("Failed to import students");
      }
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/students"] });
      toast({
        title: "Import Successful",
        description: `Successfully imported ${data.studentCount || 0} students`,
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

  const handleCreateClass = () => {
    if (isEditing && editingClass) {
      updateClassMutation.mutate({ id: editingClass.id, data: newClass });
    } else {
      createClassMutation.mutate(newClass);
    }
  };

  const handleEditClass = (classItem: Class) => {
    setEditingClass(classItem);
    setNewClass(classItem);
    setIsEditing(true);
  };

  const handleDeleteClass = (id: string) => {
    deleteClassMutation.mutate(id);
  };

  const handleCancelEdit = () => {
    setEditingClass(null);
    setNewClass({});
    setIsEditing(false);
  };

  const handleCreateStudent = () => {
    createStudentMutation.mutate({
      ...newStudent,
      password: newStudent.email // Default password as email
    });
  };

  const handleStudentImport = (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    importStudentsMutation.mutate(formData);
  };

  const downloadStudentTemplate = () => {
    const csvContent = 'firstName,lastName,email,username\n' +
      'John,Smith,john.smith@school.edu,john.smith\n' +
      'Jane,Doe,jane.doe@school.edu,jane.doe\n' +
      'Alice,Johnson,alice.johnson@school.edu,alice.johnson\n';

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'students-template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Class Management</h1>
        <p className="text-gray-600 mt-2">
          Manage classes and student enrollment
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="mb-6">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('classes')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'classes'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
              data-testid="tab-classes"
            >
              <BookOpen className="w-4 h-4 inline mr-2" />
              Classes
            </button>
            <button
              onClick={() => setActiveTab('students')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'students'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
              data-testid="tab-students"
            >
              <Users className="w-4 h-4 inline mr-2" />
              Students
            </button>
          </nav>
        </div>
      </div>

      {activeTab === 'classes' && (
        <>
          {/* Create/Edit Class Form */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>
                {isEditing ? "Edit Class" : "Create New Class"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="class-name">Class Name</Label>
                <Input
                  id="class-name"
                  value={newClass.name || ""}
                  onChange={(e) => setNewClass({ ...newClass, name: e.target.value })}
                  placeholder="e.g., Mathematics Grade 9A"
                  data-testid="input-class-name"
                />
              </div>

              <div>
                <Label htmlFor="class-description">Description</Label>
                <Textarea
                  id="class-description"
                  value={newClass.description || ""}
                  onChange={(e) => setNewClass({ ...newClass, description: e.target.value })}
                  placeholder="Optional class description"
                  data-testid="input-class-description"
                />
              </div>

              <div>
                <Label htmlFor="class-subject">Subject</Label>
                <Select
                  value={newClass.subjectId || ""}
                  onValueChange={(value) => setNewClass({ ...newClass, subjectId: value })}
                >
                  <SelectTrigger data-testid="select-class-subject">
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
                <Label htmlFor="academic-year">Academic Year</Label>
                <Input
                  id="academic-year"
                  value={newClass.academicYear || ""}
                  onChange={(e) => setNewClass({ ...newClass, academicYear: e.target.value })}
                  placeholder="e.g., 2024-25"
                  data-testid="input-academic-year"
                />
              </div>

              <div className="flex space-x-2">
                <Button 
                  onClick={handleCreateClass}
                  disabled={createClassMutation.isPending || updateClassMutation.isPending}
                  data-testid="button-create-class"
                >
                  {isEditing ? "Update" : "Create"} Class
                </Button>
                <Button 
                  variant="outline"
                  onClick={handleCancelEdit}
                  data-testid="button-cancel-class-edit"
                >
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Classes List */}
          <Card>
            <CardHeader>
              <CardTitle>All Classes</CardTitle>
            </CardHeader>
            <CardContent>
              {classes.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <GraduationCap className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>No classes yet. Create your first class above.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {classes.map((classItem) => (
                    <Card key={classItem.id} className="hover:shadow-lg transition-shadow" data-testid={`card-class-${classItem.id}`}>
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <CardTitle className="text-lg font-semibold text-gray-900 mb-1 truncate">
                              {classItem.name}
                            </CardTitle>
                            <p className="text-sm text-gray-600">
                              {classItem.subject?.name}
                            </p>
                          </div>
                        </div>
                      </CardHeader>

                      <CardContent className="pt-0">
                        <div className="space-y-2 mb-4">
                          <div className="flex items-center text-sm text-gray-600">
                            <Calendar className="w-4 h-4 mr-2" />
                            {classItem.academicYear}
                          </div>
                          <div className="flex items-center text-sm text-gray-600">
                            <Users className="w-4 h-4 mr-2" />
                            {classItem.enrollmentCount || 0} students
                          </div>
                          {classItem.description && (
                            <p className="text-sm text-gray-500 line-clamp-2">
                              {classItem.description}
                            </p>
                          )}
                        </div>

                        <div className="flex space-x-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedClass(classItem.id)}
                            data-testid={`button-manage-students-${classItem.id}`}
                          >
                            <Users className="w-3 h-3 mr-1" />
                            Students
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEditClass(classItem)}
                            data-testid={`button-edit-class-${classItem.id}`}
                          >
                            <Edit2 className="w-3 h-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-red-600 hover:text-red-700"
                            onClick={() => handleDeleteClass(classItem.id)}
                            data-testid={`button-delete-class-${classItem.id}`}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Student Management Modal */}
          {selectedClass && (
            <Card className="mt-6">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>
                    Manage Students - {classes.find(c => c.id === selectedClass)?.name}
                  </CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedClass("")}
                    data-testid="button-close-student-management"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <Label>Enroll Students</Label>
                    <Select onValueChange={(studentId) => {
                      enrollStudentMutation.mutate({ classId: selectedClass, studentId });
                    }}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a student to enroll" />
                      </SelectTrigger>
                      <SelectContent>
                        {students
                          .filter(s => !classStudents.some(cs => cs.id === s.id))
                          .map((student) => (
                            <SelectItem key={student.id} value={student.id}>
                              {student.firstName} {student.lastName} ({student.email})
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Enrolled Students</Label>
                    {classStudents.length === 0 ? (
                      <p className="text-sm text-gray-500 py-4">No students enrolled yet.</p>
                    ) : (
                      <div className="space-y-2 max-h-60 overflow-y-auto">
                        {classStudents.map((student) => (
                          <div key={student.id} className="flex items-center justify-between p-2 border rounded">
                            <span className="text-sm">
                              {student.firstName} {student.lastName} ({student.email})
                            </span>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-red-600 hover:text-red-700"
                              onClick={() => unenrollStudentMutation.mutate({ 
                                classId: selectedClass, 
                                studentId: student.id 
                              })}
                              data-testid={`button-unenroll-${student.id}`}
                            >
                              <X className="w-3 h-3" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {activeTab === 'students' && (
        <>
          {/* Student Import Section */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Import Students</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-gray-600">
                Import students using a CSV file.{" "}
                <Button 
                  variant="link" 
                  onClick={downloadStudentTemplate}
                  className="p-0 h-auto text-blue-600"
                  data-testid="button-download-student-template"
                >
                  Download template
                </Button>
              </p>
              <div className="flex space-x-2">
                <Input
                  type="file"
                  ref={studentFileRef}
                  accept=".csv"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleStudentImport(file);
                  }}
                  className="hidden"
                />
                <Button
                  variant="outline"
                  onClick={() => studentFileRef.current?.click()}
                  disabled={importStudentsMutation.isPending}
                  data-testid="button-import-students"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Import Students CSV
                </Button>
                <Button
                  variant="outline"
                  onClick={downloadStudentTemplate}
                  data-testid="button-student-template"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Template
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Add Individual Student */}
          <Card className="mb-6">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Add Individual Student</CardTitle>
                <Button
                  variant="outline"
                  onClick={() => setShowStudentForm(!showStudentForm)}
                  data-testid="button-toggle-student-form"
                >
                  {showStudentForm ? "Cancel" : "Add Student"}
                </Button>
              </div>
            </CardHeader>
            {showStudentForm && (
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="student-firstname">First Name</Label>
                    <Input
                      id="student-firstname"
                      value={newStudent.firstName || ""}
                      onChange={(e) => setNewStudent({ ...newStudent, firstName: e.target.value })}
                      placeholder="John"
                      data-testid="input-student-firstname"
                    />
                  </div>
                  <div>
                    <Label htmlFor="student-lastname">Last Name</Label>
                    <Input
                      id="student-lastname"
                      value={newStudent.lastName || ""}
                      onChange={(e) => setNewStudent({ ...newStudent, lastName: e.target.value })}
                      placeholder="Smith"
                      data-testid="input-student-lastname"
                    />
                  </div>
                  <div>
                    <Label htmlFor="student-email">Email</Label>
                    <Input
                      id="student-email"
                      type="email"
                      value={newStudent.email || ""}
                      onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })}
                      placeholder="john.smith@school.edu"
                      data-testid="input-student-email"
                    />
                  </div>
                  <div>
                    <Label htmlFor="student-username">Username</Label>
                    <Input
                      id="student-username"
                      value={newStudent.username || ""}
                      onChange={(e) => setNewStudent({ ...newStudent, username: e.target.value })}
                      placeholder="john.smith"
                      data-testid="input-student-username"
                    />
                  </div>
                </div>
                <Button 
                  onClick={handleCreateStudent}
                  disabled={createStudentMutation.isPending}
                  data-testid="button-create-student"
                >
                  Create Student
                </Button>
              </CardContent>
            )}
          </Card>

          {/* Students List */}
          <Card>
            <CardHeader>
              <CardTitle>All Students ({students.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {students.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Users className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>No students yet. Add students using the forms above.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {students.map((student) => (
                    <div key={student.id} className="flex items-center justify-between p-3 border rounded hover:bg-gray-50">
                      <div>
                        <p className="font-medium" data-testid={`text-student-${student.username}`}>
                          {student.firstName} {student.lastName}
                        </p>
                        <p className="text-sm text-gray-500">
                          {student.email} • {student.username}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}