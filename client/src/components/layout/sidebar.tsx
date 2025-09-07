import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, HelpCircle, Zap, BarChart3, Users,
  Settings, LogOut, GraduationCap, ChevronLeft, ChevronRight, Mail
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface SidebarProps {
  userRole?: 'teacher' | 'student' | 'parent';
}

const teacherNavigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Question Bank", href: "/question-bank", icon: HelpCircle },
  { name: "Quiz Generator", href: "/quiz-generator", icon: Zap },
  { name: "Student Reports", href: "/reports", icon: BarChart3 },
  { name: "Class Management", href: "/classes", icon: Users },
  { name: "Email Settings", href: "/email-settings", icon: Mail },
];

const studentNavigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Available Quizzes", href: "/quizzes", icon: HelpCircle },
  { name: "My Results", href: "/results", icon: BarChart3 },
  { name: "Study Materials", href: "/materials", icon: GraduationCap },
];

const parentNavigation = [
  { name: "Dashboard", href: "/parent-dashboard", icon: LayoutDashboard },
  { name: "Child Progress", href: "/progress", icon: BarChart3 },
  { name: "Teacher Communication", href: "/messages", icon: Users },
];

export default function Sidebar({ userRole = 'teacher' }: SidebarProps) {
  const [location] = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  const navigation = userRole === 'teacher' 
    ? teacherNavigation 
    : userRole === 'student' 
      ? studentNavigation 
      : parentNavigation;

  const userInfo = {
    teacher: { name: "Mr. Desmond Chan", email: "desmond.chan@school.edu" },
    student: { name: "Alex Johnson", email: "alex.johnson@school.edu" },
    parent: { name: "David Johnson", email: "david.johnson@email.com" }
  };

  const currentUser = userInfo[userRole];

  return (
    <div className={`bg-white border-r border-gray-200 flex flex-col transition-all duration-300 ${collapsed ? 'w-16' : 'w-64'}`}>
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className={`flex items-center ${collapsed ? 'justify-center' : ''}`}>
            <div 
              style={{
                width: collapsed ? '40px' : '120px',
                height: '40px',
                backgroundImage: 'url(/logo.png)',
                backgroundSize: 'contain',
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'center'
              }}
            />
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCollapsed(!collapsed)}
            className="p-1.5"
            data-testid="button-toggle-sidebar"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {/* User Info */}
      {!collapsed && (
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
              <span className="text-sm font-semibold text-primary">
                {currentUser.name.split(' ').map(n => n[0]).join('')}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-900 truncate" data-testid="text-user-name">
                {currentUser.name}
              </p>
              <div className="flex items-center space-x-2">
                <Badge variant="secondary" className="text-xs capitalize">
                  {userRole}
                </Badge>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 p-2">
        <ul className="space-y-1">
          {navigation.map((item) => {
            const isActive = location === item.href || (item.href === "/dashboard" && location === "/");
            const IconComponent = item.icon;
            
            return (
              <li key={item.name}>
                <Link href={item.href}>
                  <a className={`
                    flex items-center px-3 py-2 rounded-lg text-sm font-medium transition-colors
                    ${collapsed ? 'justify-center' : 'space-x-3'}
                    ${isActive 
                      ? 'bg-primary text-white' 
                      : 'text-gray-700 hover:bg-gray-100'
                    }
                  `}
                  data-testid={`link-${item.name.toLowerCase().replace(/\s+/g, '-')}`}>
                    <IconComponent className="h-5 w-5 flex-shrink-0" />
                    {!collapsed && <span>{item.name}</span>}
                  </a>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Footer */}
      <div className="p-2 border-t border-gray-200">
        <ul className="space-y-1">
          <li>
            <Button
              variant="ghost"
              className={`
                w-full justify-start text-gray-700 hover:bg-gray-100
                ${collapsed ? 'px-3' : 'px-3'}
              `}
              data-testid="button-settings"
            >
              <Settings className="h-5 w-5 flex-shrink-0" />
              {!collapsed && <span className="ml-3">Settings</span>}
            </Button>
          </li>
          <li>
            <Button
              variant="ghost"
              className={`
                w-full justify-start text-red-600 hover:bg-red-50
                ${collapsed ? 'px-3' : 'px-3'}
              `}
              data-testid="button-logout"
            >
              <LogOut className="h-5 w-5 flex-shrink-0" />
              {!collapsed && <span className="ml-3">Logout</span>}
            </Button>
          </li>
        </ul>
      </div>
    </div>
  );
}
