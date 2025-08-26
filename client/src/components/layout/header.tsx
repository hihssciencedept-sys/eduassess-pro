import { Link, useLocation } from "wouter";
import { Bell, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const navigation = [
  { name: "Dashboard", href: "/dashboard", id: "dashboard" },
  { name: "Question Bank", href: "/question-bank", id: "question-bank" },
  { name: "Quiz Generator", href: "/quiz-generator", id: "quiz-generator" },
  { name: "Quiz Management", href: "/quiz-management", id: "quiz-management" },
  { name: "Subject Management", href: "/subject-management", id: "subject-management" },
  { name: "Classes", href: "/classes", id: "classes" },
  { name: "Reports", href: "/reports", id: "reports" },
];

export default function Header() {
  const [location] = useLocation();

  return (
    <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-4">
            <Link href="/" className="flex items-center space-x-2" data-testid="link-home">
              <GraduationCap className="h-8 w-8 text-primary" />
              <h1 className="text-xl font-bold text-gray-900">EduAssess Pro</h1>
            </Link>
            <nav className="hidden md:flex space-x-8">
              {navigation.map((item) => {
                const isActive = location === item.href || (item.href === "/dashboard" && location === "/");
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    className={`px-1 pb-4 text-sm font-medium transition-colors ${
                      isActive
                        ? "text-primary border-b-2 border-primary"
                        : "text-muted hover:text-gray-900"
                    }`}
                    data-testid={`link-${item.id}`}
                  >
                    {item.name}
                  </Link>
                );
              })}
            </nav>
          </div>
          <div className="flex items-center space-x-4">
            <Button variant="ghost" size="icon" data-testid="button-notifications">
              <Bell className="h-5 w-5" />
            </Button>
            <div className="flex items-center space-x-2">
              <span className="hidden sm:block text-sm text-gray-700" data-testid="text-user-name">
                Mr. Desmond Chan
              </span>
              <Badge variant="secondary" data-testid="badge-role">Teacher</Badge>
              <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                <span className="text-xs font-medium text-gray-600">DC</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
