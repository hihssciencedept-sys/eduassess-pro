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
import StudentReports from "@/pages/student-reports";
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

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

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

  return (
    <div className="min-h-screen bg-background">
      <Switch>
        {isLoading || !isAuthenticated ? (
          <>
            <Route path="/" component={Login} />
            <Route component={Login} />
          </>
        ) : (
          <>
            {/* Quiz taking route with no navigation - isolated for students */}
            <Route path="/quiz/:id" component={QuizTaking} />
            
            {/* All other routes with full navigation header */}
            <Route>
              <Header />
              <main>
                <Switch>
                  <Route path="/" component={Home} />
                  <Route path="/dashboard" component={Dashboard} />
                  <Route path="/question-bank" component={QuestionBank} />
                  <Route path="/quiz-generator" component={QuizGenerator} />
                  <Route path="/quiz-management" component={QuizManagement} />
                  <Route path="/quiz-view/:id" component={QuizView} />
                  <Route path="/quiz-edit/:id" component={QuizEdit} />
                  <Route path="/quiz-results/:id" component={QuizResults} />
                  <Route path="/reports" component={StudentReports} />
                  <Route path="/parent-dashboard" component={ParentDashboard} />
                  <Route path="/subject-management" component={SubjectManagement} />
                  <Route path="/classes" component={ClassManagement} />
                  <Route path="/settings" component={Settings} />
                  <Route component={NotFound} />
                </Switch>
              </main>
            </Route>
          </>
        )}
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
