import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { 
  Plus, Edit2, Trash2, Upload, Download, Users, BookOpen, 
  GraduationCap, Calendar, X, Search, Filter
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
  const [editingStudent, setEditingStudent] = useState<any>(null);
  const [deletingStudent, setDeletingStudent] = useState<User | null>(null);
  
  // Student filtering states
  const [studentSearchQuery, setStudentSearchQuery] = useState("");
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>("all");
  
  // File upload refs
  const studentFileRef = useRef<HTMLInputElement>(null);

  // Fetch data
  const { data: classes = [] } = useQuery<ClassWithDetails[]>({
    queryKey: ["/api/classes"],
  });

  const { data: subjects = [] } = useQuery<Subject[]>({
    queryKey: ["/api/subjects"],
  });

  const { data: students = [] } = useQuery<any[]>({
    queryKey: ["/api/students"],
  });

  const { data: classStudents = [] } = useQuery<User[]>({
    queryKey: ["/api/classes", selectedClass, "students"],
    enabled: !!selectedClass,
  });

  // Class mutations
  const createClassMutation = useMutation({
    mutationFn: async (data: any) => {
      // Get current user info to use as teacher
      const userResponse = await apiRequest("GET", "/api/auth/user");
      const user = userResponse.json ? await userResponse.json() : userResponse;
      
      if (!user || !user.id) {
        throw new Error("User not authenticated");
      }
      
      const response = await apiRequest("POST", "/api/classes", {
        ...data,
        teacherId: user.id // Use authenticated user's ID
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/classes"] });
      toast({ title: "Success", description: "Class created successfully" });
      setNewClass({});
      setIsEditing(false);
    },
    onError: (error: any) => {
      console.error('Create class error:', error);
      toast({ 
        title: "Failed to create class", 
        description: error.message || "Please try again", 
        variant: "destructive" 
      });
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
    },
    onError: (error: any) => {
      console.error('Update class error:', error);
      toast({ 
        title: "Failed to update class", 
        description: error.message || "Please try again", 
        variant: "destructive" 
      });
    }
  });

  const deleteClassMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/classes/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/classes"] });
      toast({ title: "Success", description: "Class deleted successfully" });
    },
    onError: (error: any) => {
      console.error('Delete class error:', error);
      toast({ 
        title: "Failed to delete class", 
        description: error.message || "Please try again", 
        variant: "destructive" 
      });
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
      queryClient.invalidateQueries({ queryKey: ["/api/classes"] }); // This will refresh the enrollment count
      queryClient.invalidateQueries({ queryKey: ["/api/students"] }); // This will refresh student enrollments
      toast({ title: "Success", description: "Student enrolled successfully" });
    }
  });

  const unenrollStudentMutation = useMutation({
    mutationFn: async ({ classId, studentId }: { classId: string, studentId: string }) => {
      await apiRequest("DELETE", "/api/classes/unenroll", { classId, studentId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/classes", selectedClass, "students"] });
      queryClient.invalidateQueries({ queryKey: ["/api/classes"] }); // This will refresh the enrollment count
      queryClient.invalidateQueries({ queryKey: ["/api/students"] }); // This will refresh student enrollments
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

  const updateStudentMutation = useMutation({
    mutationFn: async (data: { id: string; name: string; email: string; parentEmail?: string; parentPhone?: string; currentClassId?: string }) => {
      // Handle class changes - first update student info, then handle enrollment
      const response = await apiRequest("PUT", `/api/students/${data.id}`, {
        name: data.name,
        email: data.email,
        parentEmail: data.parentEmail,
        parentPhone: data.parentPhone
      });
      
      // If class changed, handle enrollment changes
      if (data.currentClassId !== undefined) {
        // Get current student data to compare
        const currentStudent = students.find(s => s.id === data.id);
        const currentClassId = currentStudent?.enrollments?.[0]?.class.id;
        
        // If class changed
        if (currentClassId !== data.currentClassId) {
          // First unenroll from current class if any
          if (currentClassId) {
            await apiRequest("DELETE", "/api/classes/unenroll", { 
              classId: currentClassId, 
              studentId: data.id 
            });
          }
          
          // Then enroll in new class if selected
          if (data.currentClassId) {
            await apiRequest("POST", "/api/classes/enroll", { 
              classId: data.currentClassId, 
              studentId: data.id 
            });
          }
        }
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/students"] });
      queryClient.invalidateQueries({ queryKey: ["/api/classes"] });
      if (selectedClass) {
        queryClient.invalidateQueries({ queryKey: ["/api/classes", selectedClass, "students"] });
      }
      setEditingStudent(null);
      toast({ title: "Student updated successfully" });
    },
    onError: (error) => {
      console.error('Update student error:', error);
      toast({ title: "Failed to update student", variant: "destructive" });
    }
  });

  const deleteStudentMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/students/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/students"] });
      setDeletingStudent(null);
      toast({ title: "Student deleted successfully" });
    },
    onError: (error) => {
      console.error('Delete student error:', error);
      toast({ title: "Failed to delete student", variant: "destructive" });
    }
  });

  const handleCreateClass = () => {
    console.log('handleCreateClass called', { newClass, isEditing, editingClass });
    
    // Validate required fields
    if (!newClass.name?.trim()) {
      toast({
        title: "Validation Error",
        description: "Class name is required",
        variant: "destructive",
      });
      return;
    }
    
    if (!newClass.subjectId) {
      toast({
        title: "Validation Error", 
        description: "Please select a subject",
        variant: "destructive",
      });
      return;
    }
    
    if (!newClass.academicYear?.trim()) {
      toast({
        title: "Validation Error",
        description: "Academic year is required", 
        variant: "destructive",
      });
      return;
    }

    if (isEditing && editingClass) {
      // Only send the fields we want to update, excluding timestamps and IDs
      const cleanData = {
        name: newClass.name,
        subjectId: newClass.subjectId,
        academicYear: newClass.academicYear,
        isActive: newClass.isActive !== undefined ? newClass.isActive : true
      };
      console.log('Updating class with data:', cleanData);
      updateClassMutation.mutate({ id: editingClass.id, data: cleanData });
    } else {
      console.log('Creating class with data:', newClass);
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
    const studentData = {
      ...newStudent,
      password: newStudent.email, // Default password as email
      classId: newStudent.classId === "none" ? undefined : newStudent.classId
    };
    createStudentMutation.mutate(studentData);
  };

  const handleStudentImport = (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    importStudentsMutation.mutate(formData);
  };

  const downloadStudentTemplate = () => {
    const csvContent = 'name,email,parent_email,parent_phone,class_name\n' +
      'John Smith,john.smith@school.edu,parent.smith@email.com,+1-555-123-4567,Class 10A\n' +
      'Jane Doe,jane.doe@school.edu,parent.doe@email.com,+1-555-234-5678,Class 10B\n' +
      'Alice Johnson,alice.johnson@school.edu,parent.johnson@email.com,+1-555-345-6789,Class 10A\n';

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

  // Filter students based on search query and class filter
  const filteredStudents = students.filter((student: any) => {
    // Search by name filter
    const matchesSearch = student.name.toLowerCase().includes(studentSearchQuery.toLowerCase());
    
    // Class filter
    let matchesClassFilter = true;
    if (selectedClassFilter === "all") {
      matchesClassFilter = true;
    } else if (selectedClassFilter === "unassigned") {
      matchesClassFilter = !student.enrollments || student.enrollments.length === 0;
    } else {
      matchesClassFilter = student.enrollments?.some((e: any) => e.class.id === selectedClassFilter) || false;
    }
    
    return matchesSearch && matchesClassFilter;
  });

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
                <div className="space-y-2">
                  {classes.map((classItem) => (
                    <div key={classItem.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors" data-testid={`row-class-${classItem.id}`}>
                      <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <h3 className="font-semibold text-gray-900 truncate" data-testid={`text-class-name-${classItem.id}`}>
                            {classItem.name}
                          </h3>
                          <p className="text-sm text-gray-500">
                            {classItem.subject?.name || 'No Subject'}
                          </p>
                        </div>
                        <div className="flex items-center text-sm text-gray-600">
                          <Calendar className="w-4 h-4 mr-2" />
                          <span>{classItem.academicYear}</span>
                        </div>
                        <div className="flex items-center text-sm text-gray-600">
                          <Users className="w-4 h-4 mr-2" />
                          <span>{classItem.enrollmentCount || 0} students</span>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2 ml-4">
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
                    </div>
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
                              {student.name} ({student.email})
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
                              {student.name} ({student.email})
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
                    <Label htmlFor="student-name">Full Name</Label>
                    <Input
                      id="student-name"
                      value={newStudent.name || ""}
                      onChange={(e) => setNewStudent({ ...newStudent, name: e.target.value })}
                      placeholder="John Smith"
                      data-testid="input-student-name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="student-email">Student Email</Label>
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
                    <Label htmlFor="parent-email">Parent Email</Label>
                    <Input
                      id="parent-email"
                      type="email"
                      value={newStudent.parentEmail || ""}
                      onChange={(e) => setNewStudent({ ...newStudent, parentEmail: e.target.value })}
                      placeholder="parent@email.com"
                      data-testid="input-parent-email"
                    />
                  </div>
                  <div>
                    <Label htmlFor="parent-phone">Parent Phone (Optional)</Label>
                    <Input
                      id="parent-phone"
                      type="tel"
                      value={newStudent.parentPhone || ""}
                      onChange={(e) => setNewStudent({ ...newStudent, parentPhone: e.target.value })}
                      placeholder="+1-555-123-4567"
                      data-testid="input-parent-phone"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Label htmlFor="student-class">Class (Optional)</Label>
                    <Select
                      value={newStudent.classId || ""}
                      onValueChange={(value) => setNewStudent({ ...newStudent, classId: value })}
                    >
                      <SelectTrigger data-testid="select-student-class">
                        <SelectValue placeholder="Select class" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No class (enroll later)</SelectItem>
                        {classes.map((classItem) => (
                          <SelectItem key={classItem.id} value={classItem.id}>
                            {classItem.name} - {classItem.subject?.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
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
              <div className="flex flex-col space-y-4">
                <div className="flex items-center justify-between">
                  <CardTitle>All Students ({students.length})</CardTitle>
                </div>
                
                {/* Search and Filter Controls */}
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex-1">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <Input
                        placeholder="Search students by name..."
                        value={studentSearchQuery}
                        onChange={(e) => setStudentSearchQuery(e.target.value)}
                        className="pl-10"
                        data-testid="input-search-students"
                      />
                    </div>
                  </div>
                  
                  <div className="w-full sm:w-48">
                    <Select
                      value={selectedClassFilter}
                      onValueChange={setSelectedClassFilter}
                    >
                      <SelectTrigger data-testid="select-class-filter">
                        <div className="flex items-center">
                          <Filter className="w-4 h-4 mr-2" />
                          <SelectValue placeholder="Filter by class" />
                        </div>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Classes</SelectItem>
                        <SelectItem value="unassigned">Unassigned Students</SelectItem>
                        {classes.map((classItem) => (
                          <SelectItem key={classItem.id} value={classItem.id}>
                            {classItem.name} - {classItem.subject?.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {students.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Users className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>No students yet. Add students using the forms above.</p>
                </div>
              ) : filteredStudents.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Search className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>No students found matching your search criteria.</p>
                  <p className="text-sm mt-2">Try adjusting your search or filter settings.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-sm text-gray-600 mb-4">
                    Showing {filteredStudents.length} of {students.length} students
                  </p>
                  {filteredStudents.map((student: any) => (
                    <div key={student.id} className="flex items-center justify-between p-3 border rounded hover:bg-gray-50">
                      <div>
                        <p className="font-medium" data-testid={`text-student-${student.id}`}>
                          {student.name}
                        </p>
                        <p className="text-sm text-gray-500">
                          {student.email}
                        </p>
                        {student.parentEmail && (
                          <p className="text-xs text-green-600">
                            Parent: {student.parentEmail}
                          </p>
                        )}
                        {student.enrollments && student.enrollments.length > 0 && (
                          <p className="text-xs text-blue-600 mt-1">
                            Classes: {student.enrollments.map((e: any) => `${e.class.name} (${e.class.subject.name})`).join(', ')}
                          </p>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingStudent({
                            ...student,
                            currentClassId: student.enrollments?.[0]?.class.id
                          })}
                          data-testid={`button-edit-student-${student.id}`}
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setDeletingStudent(student)}
                          data-testid={`button-delete-student-${student.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
      
      {/* Edit Student Dialog */}
      {editingStudent && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Edit Student</h3>
            <div className="space-y-4">
              <div>
                <Label htmlFor="edit-student-name">Full Name</Label>
                <Input
                  id="edit-student-name"
                  value={editingStudent.name}
                  onChange={(e) => setEditingStudent({ ...editingStudent, name: e.target.value })}
                  data-testid="input-edit-student-name"
                />
              </div>
              <div>
                <Label htmlFor="edit-student-email">Student Email</Label>
                <Input
                  id="edit-student-email"
                  type="email"
                  value={editingStudent.email}
                  onChange={(e) => setEditingStudent({ ...editingStudent, email: e.target.value })}
                  data-testid="input-edit-student-email"
                />
              </div>
              <div>
                <Label htmlFor="edit-parent-email">Parent Email</Label>
                <Input
                  id="edit-parent-email"
                  type="email"
                  value={editingStudent.parentEmail || ""}
                  onChange={(e) => setEditingStudent({ ...editingStudent, parentEmail: e.target.value })}
                  data-testid="input-edit-parent-email"
                />
              </div>
              <div>
                <Label htmlFor="edit-parent-phone">Parent Phone</Label>
                <Input
                  id="edit-parent-phone"
                  type="tel"
                  value={editingStudent.parentPhone || ""}
                  onChange={(e) => setEditingStudent({ ...editingStudent, parentPhone: e.target.value })}
                  data-testid="input-edit-parent-phone"
                />
              </div>
              <div>
                <Label htmlFor="edit-student-class">Class</Label>
                <Select
                  value={editingStudent.currentClassId || "none"}
                  onValueChange={(value) => setEditingStudent({ 
                    ...editingStudent, 
                    currentClassId: value === "none" ? "" : value 
                  })}
                >
                  <SelectTrigger data-testid="select-edit-student-class">
                    <SelectValue placeholder="Select class" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No class</SelectItem>
                    {classes.map((classItem) => (
                      <SelectItem key={classItem.id} value={classItem.id}>
                        {classItem.name} - {classItem.subject?.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex space-x-2 mt-6">
              <Button
                onClick={() => updateStudentMutation.mutate({
                  id: editingStudent.id,
                  name: editingStudent.name,
                  email: editingStudent.email,
                  parentEmail: editingStudent.parentEmail?.trim() || null,
                  parentPhone: editingStudent.parentPhone?.trim() || null,
                  currentClassId: editingStudent.currentClassId
                })}
                disabled={updateStudentMutation.isPending}
                data-testid="button-update-student"
              >
                Update Student
              </Button>
              <Button
                variant="outline"
                onClick={() => setEditingStudent(null)}
                data-testid="button-cancel-edit-student"
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Student Confirmation Dialog */}
      {deletingStudent && (
        <AlertDialog open={!!deletingStudent} onOpenChange={() => setDeletingStudent(null)}>
          <AlertDialogContent data-testid="dialog-delete-student">
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Student</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete {deletingStudent.name}? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel data-testid="button-cancel-delete-student">Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => deleteStudentMutation.mutate(deletingStudent.id)}
                className="bg-red-600 hover:bg-red-700"
                data-testid="button-confirm-delete-student"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}