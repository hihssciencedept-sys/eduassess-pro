import { Link, useLocation } from "wouter";
import { GraduationCap, LogOut, Settings, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuTrigger, 
  DropdownMenuItem 
} from "@/components/ui/dropdown-menu";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

const navigation = [
  { name: "Dashboard", href: "/", id: "dashboard" },
  { name: "Question Bank", href: "/question-bank", id: "question-bank" },
  { name: "Quiz Generator", href: "/quiz-generator", id: "quiz-generator" },
  { name: "Quiz Management", href: "/quiz-management", id: "quiz-management" },
  { name: "Subject Management", href: "/subject-management", id: "subject-management" },
  { name: "Classes", href: "/classes", id: "classes" },
  { name: "Reports", href: "/reports", id: "reports" },
];

export default function Header() {
  const [location] = useLocation();
  const { toast } = useToast();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await apiRequest("POST", "/api/auth/logout");
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Success",
        description: "Logged out successfully!",
      });
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  return (
    <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-4">
            <div className="flex items-center bg-gray-100 p-2 rounded" data-testid="logo">
              <img 
                src="/logo.png" 
                alt="LoopLearn Logo" 
                style={{ 
                  width: '80px',
                  height: '40px',
                  objectFit: 'contain',
                  border: '1px solid red'
                }}
                onError={(e) => {
                  console.error('Header logo failed to load:', e);
                  console.error('Image src:', (e.target as HTMLImageElement).src);
                  console.error('Natural dimensions:', (e.target as HTMLImageElement).naturalWidth, 'x', (e.target as HTMLImageElement).naturalHeight);
                }}
                onLoad={(e) => {
                  console.log('Header logo loaded successfully - FIXED');
                  console.log('Natural dimensions:', (e.target as HTMLImageElement).naturalWidth, 'x', (e.target as HTMLImageElement).naturalHeight);
                  console.log('Display dimensions:', (e.target as HTMLImageElement).width, 'x', (e.target as HTMLImageElement).height);
                }}
              />
            </div>
            {/* Desktop Navigation */}
            <nav className="hidden md:flex space-x-8">
              {navigation.map((item) => {
                const isActive = location === item.href;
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
            {/* Mobile Menu Button */}
            <Button
              variant="ghost"
              className="md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              data-testid="button-mobile-menu"
            >
              {mobileMenuOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </Button>

            {/* User Menu Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center space-x-2 hover:bg-gray-100" data-testid="button-user-menu">
                  <span className="hidden sm:block text-sm text-gray-700" data-testid="text-user-name">
                    Mr. Desmond Chan
                  </span>
                  <Badge variant="secondary" data-testid="badge-role">Teacher</Badge>
                  <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                    <span className="text-xs font-medium text-gray-600">DC</span>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <Link href="/settings">
                  <DropdownMenuItem className="cursor-pointer" data-testid="menu-settings">
                    <Settings className="h-4 w-4 mr-2" />
                    Account Settings
                  </DropdownMenuItem>
                </Link>
                <DropdownMenuItem 
                  onClick={handleLogout}
                  className="cursor-pointer text-red-600 dark:text-red-400"
                  data-testid="menu-logout"
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Mobile Navigation Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden">
            <div className="pt-2 pb-3 space-y-1 border-t border-gray-200">
              {navigation.map((item) => {
                const isActive = location === item.href;
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    className={`block px-3 py-2 text-base font-medium rounded-md transition-colors ${
                      isActive
                        ? "bg-primary/10 text-primary border-l-4 border-primary"
                        : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                    }`}
                    onClick={() => setMobileMenuOpen(false)}
                    data-testid={`mobile-link-${item.id}`}
                  >
                    {item.name}
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
