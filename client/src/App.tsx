import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import QuestionBank from "@/pages/question-bank";
import QuizGenerator from "@/pages/quiz-generator";
import StudentReports from "@/pages/student-reports";
import QuizTaking from "@/pages/quiz-taking";
import QuizManagement from "@/pages/quiz-management";
import QuizView from "@/pages/quiz-view";
import QuizResults from "@/pages/quiz-results";
import ParentDashboard from "@/pages/parent-dashboard";
import SubjectManagement from "@/pages/subject-management";
import ClassManagement from "@/pages/class-management";
import Header from "@/components/layout/header";

function Router() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <Switch>
          <Route path="/" component={Dashboard} />
          <Route path="/dashboard" component={Dashboard} />
          <Route path="/question-bank" component={QuestionBank} />
          <Route path="/quiz-generator" component={QuizGenerator} />
          <Route path="/quiz-management" component={QuizManagement} />
          <Route path="/quiz-view/:id" component={QuizView} />
          <Route path="/quiz-results/:id" component={QuizResults} />
          <Route path="/reports" component={StudentReports} />
          <Route path="/quiz/:id" component={QuizTaking} />
          <Route path="/parent-dashboard" component={ParentDashboard} />
          <Route path="/subject-management" component={SubjectManagement} />
          <Route path="/classes" component={ClassManagement} />
          <Route component={NotFound} />
        </Switch>
      </main>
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
