import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import QuestionBank from "@/pages/question-bank";
import QuizGenerator from "@/pages/quiz-generator";
import ReportsMain from "@/pages/reports-main";
import StudentReports from "@/pages/student-reports";
import ClassPerformance from "@/pages/class-performance";
import StudentPerformance from "@/pages/student-performance";
import StudentPerformanceReporting from "@/pages/student-performance-reporting";
import HalfYearPerformance from "@/pages/half-year-performance";
import YearEndPerformance from "@/pages/year-end-performance";
import QuizTaking from "@/pages/quiz-taking";
import QuizManagement from "@/pages/quiz-management";
import QuizView from "@/pages/quiz-view";
import QuizEdit from "@/pages/quiz-edit";
import QuizResults from "@/pages/quiz-results";
import ParentDashboard from "@/pages/parent-dashboard";
import SubjectManagement from "@/pages/subject-management";
import ClassManagement from "@/pages/class-management";
import Header from "@/components/layout/header";
import Login from "@/pages/login";
import Home from "@/pages/home";
import Settings from "@/pages/settings";
import EmailSettings from "@/pages/email-settings";
import SharedReport from "@/pages/shared-report";

function Router() {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background">
        <Switch>
          {/* Shared report route - accessible without authentication */}
          <Route path="/shared-report/:classId">
            <div className="min-h-screen">
              <SharedReport />
            </div>
          </Route>
          
          <Route component={Login} />
        </Switch>
      </div>
    );
  }

  // Check if we have user data and role
  const userRole = (user as any)?.role;

  if (!userRole) {
    // User is authenticated but role is not yet available
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading user data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Switch>
        {/* Quiz taking route with NO navigation - completely isolated */}
        <Route path="/quiz/:id">
          <div className="min-h-screen">
            <QuizTaking />
          </div>
        </Route>
        
        {/* Shared report route - accessible for authenticated users too */}
        <Route path="/shared-report/:classId">
          <div className="min-h-screen">
            <SharedReport />
          </div>
        </Route>
        
        {/* Teacher routes */}
        {userRole === 'teacher' && (
          <>
            <Route path="/">
              <Header />
              <main>
                <Dashboard />
              </main>
            </Route>
            <Route path="/question-bank">
              <Header />
              <main>
                <QuestionBank />
              </main>
            </Route>
            <Route path="/quiz-generator">
              <Header />
              <main>
                <QuizGenerator />
              </main>
            </Route>
            <Route path="/quiz-management">
              <Header />
              <main>
                <QuizManagement />
              </main>
            </Route>
            <Route path="/quiz-view/:id">
              <Header />
              <main>
                <QuizView />
              </main>
            </Route>
            <Route path="/quiz-edit/:id">
              <Header />
              <main>
                <QuizEdit />
              </main>
            </Route>
            <Route path="/quiz-results/:id">
              <Header />
              <main>
                <QuizResults />
              </main>
            </Route>
            <Route path="/reports">
              <Header />
              <main>
                <ReportsMain />
              </main>
            </Route>
            <Route path="/reports/student-reports">
              <Header />
              <main>
                <StudentReports />
              </main>
            </Route>
            <Route path="/reports/student-performance">
              <Header />
              <main>
                <StudentPerformance />
              </main>
            </Route>
            <Route path="/reports/class-performance">
              <Header />
              <main>
                <ClassPerformance />
              </main>
            </Route>
            <Route path="/reports/student-performance-reporting">
              <Header />
              <main>
                <StudentPerformanceReporting />
              </main>
            </Route>
            <Route path="/reports/half-year-performance">
              <Header />
              <main>
                <HalfYearPerformance />
              </main>
            </Route>
            <Route path="/reports/year-end-performance">
              <Header />
              <main>
                <YearEndPerformance />
              </main>
            </Route>
            <Route path="/parent-dashboard">
              <Header />
              <main>
                <ParentDashboard />
              </main>
            </Route>
            <Route path="/subject-management">
              <Header />
              <main>
                <SubjectManagement />
              </main>
            </Route>
            <Route path="/classes">
              <Header />
              <main>
                <ClassManagement />
              </main>
            </Route>
            <Route path="/settings">
              <Header />
              <main>
                <Settings />
              </main>
            </Route>
            <Route path="/email-settings">
              <Header />
              <main>
                <EmailSettings />
              </main>
            </Route>
          </>
        )}
        
        {/* Student routes */}
        {userRole === 'student' && (
          <>
            <Route path="/">
              <div className="p-4 text-center bg-blue-50 border-b">
                <p className="text-blue-800">Student Portal - Access your assigned quizzes</p>
              </div>
              <main>
                <Home />
              </main>
            </Route>
          </>
        )}
        
        {/* Fallback 404 for unmatched routes */}
        <Route component={NotFound} />
      </Switch>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
