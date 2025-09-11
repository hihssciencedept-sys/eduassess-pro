import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Play, Users, BarChart3, Search, Share2, Settings, Mail,
  Calendar, Clock, Target, TrendingUp, GraduationCap, CheckCircle, UserPlus, Trash2, RefreshCw, Archive, User
} from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { Quiz, Class } from "@shared/schema";

// Extended quiz type with class and submission info
type QuizWithStats = Quiz & {
  class?: {
    id: string;
    name: string;
    subject: { name: string };
  };
  submissionCount: number;
  totalStudents: number;
  assignedStudents?: Array<{ id: string; name: string; email: string }>;
};

export default function QuizManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [selectedQuizForAssignment, setSelectedQuizForAssignment] = useState<QuizWithStats | null>(null);
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedQuizForDeletion, setSelectedQuizForDeletion] = useState<QuizWithStats | null>(null);
  const [showArchivedQuizzes, setShowArchivedQuizzes] = useState(false);
  const [includeRemedialQuizzes, setIncludeRemedialQuizzes] = useState(true);

  const { data: quizzes = [], isLoading, refetch } = useQuery<QuizWithStats[]>({
    queryKey: showArchivedQuizzes 
      ? ["/api/quizzes/archived"] 
      : ["/api/quizzes", `includeRemedial=${includeRemedialQuizzes}`],
    refetchInterval: 30000, // Auto-refresh every 30 seconds
    staleTime: 0, // Always consider data stale
    gcTime: 0, // Don't cache data in memory
  });

  const { data: remedialQuizzes = [], isLoading: isLoadingRemedial } = useQuery<QuizWithStats[]>({
    queryKey: ["/api/quizzes/remedial"],
    refetchInterval: 30000, // Auto-refresh every 30 seconds
    staleTime: 0, // Always consider data stale
    gcTime: 0, // Don't cache data in memory
  });

  const { data: classes = [] } = useQuery<Class[]>({
    queryKey: ["/api/classes"],
  });

  const toggleQuizStatus = useMutation({
    mutationFn: async ({ quizId, isActive }: { quizId: string; isActive: boolean }) => {
      const response = await apiRequest("PUT", `/api/quizzes/${quizId}`, { isActive });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quizzes"] });
      toast({
        title: "Quiz Updated",
        description: "Quiz status has been updated successfully.",
      });
    },
  });

  const assignQuizToClass = useMutation({
    mutationFn: async ({ quizId, classId }: { quizId: string; classId: string }) => {
      const response = await apiRequest("POST", `/api/quizzes/${quizId}/assign`, { classId });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quizzes"] });
      setAssignDialogOpen(false);
      setSelectedQuizForAssignment(null);
      setSelectedClassId("");
      toast({
        title: "Quiz Assigned",
        description: "Quiz has been successfully assigned to the class.",
      });
    },
    onError: () => {
      toast({
        title: "Assignment Failed",
        description: "Failed to assign quiz to class. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteQuiz = useMutation({
    mutationFn: async (quizId: string) => {
      const response = await apiRequest("DELETE", `/api/quizzes/${quizId}`);
      return response;
    },
    onSuccess: () => {
      // Invalidate all quiz-related caches for real-time data synchronization
      queryClient.invalidateQueries({ queryKey: ["/api/quizzes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/quizzes/archived"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/activities"] });
      queryClient.invalidateQueries({ queryKey: ["/api/classes"] }); // Class assignment data
      queryClient.invalidateQueries({ queryKey: ["/api/subjects"] }); // Subject statistics
      queryClient.invalidateQueries({ queryKey: ["/api/chapters/stats"] }); // Chapter question counts
      setDeleteDialogOpen(false);
      setSelectedQuizForDeletion(null);
      toast({
        title: "Quiz Deleted",
        description: "Quiz and all related data have been successfully deleted.",
      });
    },
    onError: () => {
      toast({
        title: "Delete Failed",
        description: "Failed to delete quiz. Please try again.",
        variant: "destructive",
      });
    },
  });

  const archiveQuiz = useMutation({
    mutationFn: async (quizId: string) => {
      const response = await apiRequest("PUT", `/api/quizzes/${quizId}/archive`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quizzes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/quizzes/archived"] });
      toast({
        title: "Quiz Archived",
        description: "Quiz has been moved to archive. Data remains active for reporting.",
      });
    },
    onError: () => {
      toast({
        title: "Archive Failed",
        description: "Failed to archive quiz. Please try again.",
        variant: "destructive",
      });
    },
  });

  const unarchiveQuiz = useMutation({
    mutationFn: async (quizId: string) => {
      const response = await apiRequest("PUT", `/api/quizzes/${quizId}/unarchive`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quizzes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/quizzes/archived"] });
      toast({
        title: "Quiz Restored",
        description: "Quiz has been restored from archive.",
      });
    },
    onError: () => {
      toast({
        title: "Restore Failed",
        description: "Failed to restore quiz from archive. Please try again.",
        variant: "destructive",
      });
    },
  });

  const copyQuizLink = (quizId: string) => {
    const quizUrl = `${window.location.origin}/quiz/${quizId}`;
    navigator.clipboard.writeText(quizUrl);
    toast({
      title: "Link Copied",
      description: "Quiz link has been copied to clipboard.",
    });
  };

  const sendQuizToStudents = useMutation({
    mutationFn: async (quizId: string) => {
      const response = await apiRequest("POST", `/api/quizzes/${quizId}/send-student-notifications`);
      return response.json();
    },
    onSuccess: (data: any) => {
      toast({
        title: "Quiz Invitations Sent!",
        description: `Quiz invitations sent to ${data.emailsSent} students. ${data.emailsFailed > 0 ? `${data.emailsFailed} failed to send.` : ""}`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Send Invitations",
        description: error.message || "Failed to send quiz invitations to students.",
        variant: "destructive",
      });
    },
  });

  const handleAssignClick = (quiz: QuizWithStats) => {
    setSelectedQuizForAssignment(quiz);
    setSelectedClassId(quiz.class?.id || "");
    setAssignDialogOpen(true);
  };

  const handleAssignConfirm = () => {
    if (selectedQuizForAssignment && selectedClassId) {
      assignQuizToClass.mutate({
        quizId: selectedQuizForAssignment.id,
        classId: selectedClassId,
      });
    }
  };

  const handleDeleteClick = (quiz: QuizWithStats) => {
    setSelectedQuizForDeletion(quiz);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (selectedQuizForDeletion) {
      deleteQuiz.mutate(selectedQuizForDeletion.id);
    }
  };

  const filteredQuizzes = quizzes.filter(quiz =>
    quiz.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-64 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900" data-testid="text-page-title">
              {showArchivedQuizzes ? "Archived Quizzes" : "Quiz Management"}
            </h1>
            <p className="text-muted mt-1">
              {showArchivedQuizzes 
                ? "View archived quizzes - data remains active for reporting" 
                : "Manage your quizzes and monitor student progress"
              }
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowArchivedQuizzes(!showArchivedQuizzes)}
            data-testid="button-toggle-archive"
            className="flex items-center gap-2"
          >
            <Archive className="w-4 h-4" />
            {showArchivedQuizzes ? "Show Active" : "View Archive"}
          </Button>
        </div>
        
        <div className="mt-4 sm:mt-0 flex space-x-3">
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isLoading}
            data-testid="button-refresh-quizzes"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          {!showArchivedQuizzes && (
            <Link href="/quiz-generator">
              <Button className="bg-primary text-white hover:bg-primary/90" data-testid="button-create-quiz">
                Create New Quiz
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Search - Only show for active quizzes */}
      {!showArchivedQuizzes && (
        <div className="mb-6">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Search quizzes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="input-search-quizzes"
            />
          </div>
        </div>
      )}

      {/* Quiz Stats - Only show for active quizzes */}
      {!showArchivedQuizzes && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <BarChart3 className="w-6 h-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Total Quizzes</p>
                <p className="text-2xl font-semibold text-gray-900" data-testid="text-total-quizzes">
                  {quizzes.length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <Play className="w-6 h-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Active Quizzes</p>
                <p className="text-2xl font-semibold text-gray-900" data-testid="text-active-quizzes">
                  {quizzes.filter(q => q.isActive).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Users className="w-6 h-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Total Submissions</p>
                <p className="text-2xl font-semibold text-gray-900" data-testid="text-total-submissions">
                  {quizzes.reduce((sum, quiz) => sum + quiz.submissionCount, 0)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-orange-100 rounded-lg">
                <GraduationCap className="w-6 h-6 text-orange-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Assigned Quizzes</p>
                <p className="text-2xl font-semibold text-gray-900" data-testid="text-assigned-quizzes">
                  {quizzes.filter(quiz => quiz.class).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        </div>
      )}

      {/* Quiz List */}
      {filteredQuizzes.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <BarChart3 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No quizzes found</h3>
            <p className="text-muted mb-4">
              {quizzes.length === 0 
                ? "Get started by creating your first quiz."
                : "No quizzes match your search criteria."
              }
            </p>
            {quizzes.length === 0 && (
              <Link href="/quiz-generator">
                <Button className="bg-primary text-white hover:bg-primary/90">
                  Create Your First Quiz
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="space-y-1">
              {filteredQuizzes.map((quiz) => (
                <div 
                  key={quiz.id} 
                  className="flex flex-col lg:flex-row lg:items-center lg:justify-between p-4 border-b last:border-b-0 hover:bg-gray-50 transition-colors" 
                  data-testid={`row-quiz-${quiz.id}`}
                >
                  {/* Left section - Quiz info */}
                  <div className="flex-1 min-w-0 mb-4 lg:mb-0">
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="font-semibold text-gray-900 truncate" data-testid={`text-quiz-title-${quiz.id}`}>
                        {quiz.title}
                      </h3>
                      <Badge 
                        variant={quiz.isActive ? "default" : "secondary"}
                        className="flex-shrink-0"
                      >
                        {quiz.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                    
                    <div className="flex flex-wrap items-center gap-4 md:gap-6 text-sm text-gray-600">
                      <div className="flex items-center">
                        <Clock className="w-4 h-4 mr-1" />
                        {quiz.timeLimit}min
                      </div>
                      <div className="flex items-center">
                        <Target className="w-4 h-4 mr-1" />
                        {quiz.totalPoints}pts
                      </div>
                      <div className="flex items-center">
                        <Calendar className="w-4 h-4 mr-1" />
                        {new Date(quiz.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    
                    {/* Class Assignment and Submission Info */}
                    <div className="flex flex-wrap items-center gap-4 mt-2 text-sm">
                      {quiz.class ? (
                        <div className="flex flex-wrap items-center gap-4">
                          <div className="flex items-center text-green-600">
                            <GraduationCap className="w-4 h-4 mr-1" />
                            <span className="font-medium">{quiz.class.name}</span>
                            <span className="text-gray-500 ml-1">({quiz.class.subject.name})</span>
                          </div>
                          <div className="flex items-center">
                            <CheckCircle className="w-4 h-4 mr-1 text-blue-600" />
                            <span className="text-blue-600 font-medium">
                              {quiz.submissionCount} / {quiz.totalStudents} submitted
                            </span>
                          </div>
                        </div>
                      ) : quiz.isRemedial && quiz.assignedStudents && quiz.assignedStudents.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-4">
                          <div className="flex items-center text-purple-600">
                            <User className="w-4 h-4 mr-1" />
                            <span className="font-medium">
                              Assigned to: {quiz.assignedStudents.map(student => student.name).join(', ')}
                            </span>
                          </div>
                          <div className="flex items-center">
                            <CheckCircle className="w-4 h-4 mr-1 text-blue-600" />
                            <span className="text-blue-600 font-medium">
                              {quiz.submissionCount} / {quiz.assignedStudents.length} completed
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="text-gray-400">
                          <span>Not assigned to any class</span>
                        </div>
                      )}
                      {quiz.description && (
                        <span className="truncate max-w-md text-gray-500">{quiz.description}</span>
                      )}
                    </div>
                  </div>

                  {/* Right section - Actions */}
                  <div className="flex flex-wrap items-center gap-2 lg:ml-4">
                    {/* Primary actions - always visible */}
                    <Link href={`/quiz-view/${quiz.id}`}>
                      <Button size="sm" variant="outline" data-testid={`button-view-${quiz.id}`}>
                        <Settings className="w-3 h-3 mr-1" />
                        <span className="hidden sm:inline">View</span>
                      </Button>
                    </Link>
                    
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => copyQuizLink(quiz.id)}
                      data-testid={`button-share-${quiz.id}`}
                    >
                      <Share2 className="w-3 h-3 mr-1" />
                      <span className="hidden sm:inline">Share</span>
                    </Button>
                    
                    {(quiz.class || (quiz.isRemedial && quiz.assignedStudents && quiz.assignedStudents.length > 0)) && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => sendQuizToStudents.mutate(quiz.id)}
                        disabled={sendQuizToStudents.isPending}
                        data-testid={`button-email-students-${quiz.id}`}
                      >
                        <Mail className="w-3 h-3 mr-1" />
                        <span className="hidden sm:inline">
                          {sendQuizToStudents.isPending ? "Sending..." : "Email Students"}
                        </span>
                      </Button>
                    )}
                    
                    {!showArchivedQuizzes && !quiz.isRemedial && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleAssignClick(quiz)}
                        data-testid={`button-assign-${quiz.id}`}
                      >
                        <UserPlus className="w-3 h-3 mr-1" />
                        <span className="hidden sm:inline">{quiz.class ? "Reassign" : "Assign"}</span>
                      </Button>
                    )}
                    
                    <Link href={`/quiz-results/${quiz.id}`}>
                      <Button size="sm" variant="outline" data-testid={`button-results-${quiz.id}`}>
                        <BarChart3 className="w-3 h-3 mr-1" />
                        <span className="hidden sm:inline">Results</span>
                      </Button>
                    </Link>
                    
                    {/* Secondary actions - may wrap to new line on smaller screens */}
                    {!showArchivedQuizzes && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => toggleQuizStatus.mutate({ 
                          quizId: quiz.id, 
                          isActive: !quiz.isActive 
                        })}
                        disabled={toggleQuizStatus.isPending}
                        data-testid={`button-toggle-${quiz.id}`}
                        className="w-auto"
                      >
                        <span className="sm:hidden">{quiz.isActive ? "Off" : "On"}</span>
                        <span className="hidden sm:inline">{quiz.isActive ? "Deactivate" : "Activate"}</span>
                      </Button>
                    )}

                    {showArchivedQuizzes ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => unarchiveQuiz.mutate(quiz.id)}
                        disabled={unarchiveQuiz.isPending}
                        data-testid={`button-unarchive-${quiz.id}`}
                        className="w-auto"
                      >
                        <RefreshCw className="w-3 h-3 mr-1" />
                        <span className="hidden sm:inline">Restore</span>
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => archiveQuiz.mutate(quiz.id)}
                        disabled={archiveQuiz.isPending}
                        data-testid={`button-archive-${quiz.id}`}
                        className="w-auto"
                      >
                        <Archive className="w-3 h-3 mr-1" />
                        <span className="hidden sm:inline">Archive</span>
                      </Button>
                    )}
                    
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDeleteClick(quiz)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      data-testid={`button-delete-${quiz.id}`}
                    >
                      <Trash2 className="w-3 h-3 mr-1" />
                      <span className="hidden sm:inline">Delete</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Assignment Dialog */}
      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Assign Quiz to Class</DialogTitle>
            <DialogDescription>
              Select a class to assign "{selectedQuizForAssignment?.title}" quiz to.
              {selectedQuizForAssignment?.class && (
                <span className="block mt-1 text-sm font-medium text-blue-600">
                  Currently assigned to: {selectedQuizForAssignment.class.name}
                </span>
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            <Select value={selectedClassId} onValueChange={setSelectedClassId}>
              <SelectTrigger data-testid="select-class-assignment">
                <SelectValue placeholder="Select a class" />
              </SelectTrigger>
              <SelectContent>
                {classes.map((classItem) => (
                  <SelectItem key={classItem.id} value={classItem.id}>
                    {classItem.name} - {classItem.academicYear}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleAssignConfirm}
              disabled={!selectedClassId || assignQuizToClass.isPending}
              data-testid="button-confirm-assignment"
            >
              {assignQuizToClass.isPending ? "Assigning..." : "Assign Quiz"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Delete Quiz</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{selectedQuizForDeletion?.title}"? 
              This action cannot be undone and will permanently remove:
              <ul className="list-disc list-inside mt-2 space-y-1 text-sm">
                <li>The quiz and all its questions</li>
                <li>All student attempts and submissions</li>
                <li>All quiz analytics and reports</li>
              </ul>
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteConfirm}
              disabled={deleteQuiz.isPending}
              data-testid="button-confirm-delete"
            >
              {deleteQuiz.isPending ? "Deleting..." : "Delete Quiz"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}