import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  Users, 
  CalendarCheck, 
  FileText, 
  UserCircle,
  LogOut,
  Building2
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

interface NavItem {
  title: string;
  href: string;
  icon: React.ElementType;
  adminOnly?: boolean;
  employeeOnly?: boolean;
}

const navItems: NavItem[] = [
  {
    title: "Admin Dashboard",
    href: "/admin/dashboard",
    icon: LayoutDashboard,
    adminOnly: true,
  },
  {
    title: "Employees",
    href: "/admin/employees",
    icon: Users,
    adminOnly: true,
  },
  {
    title: "Attendance Management",
    href: "/admin/attendance",
    icon: CalendarCheck,
    adminOnly: true,
  },
  {
    title: "Payroll Processing",
    href: "/admin/payroll",
    icon: FileText,
    adminOnly: true,
  },
  {
    title: "My Dashboard",
    href: "/employee/dashboard",
    icon: LayoutDashboard,
    employeeOnly: true,
  },
  {
    title: "My Profile",
    href: "/employee/profile",
    icon: UserCircle,
    employeeOnly: true,
  },
  {
    title: "My Attendance",
    href: "/employee/attendance",
    icon: CalendarCheck,
    employeeOnly: true,
  },
  {
    title: "My Payslips",
    href: "/employee/payroll",
    icon: FileText,
    employeeOnly: true,
  },
];

export function Sidebar() {
  const [location] = useLocation();
  const { user, logout } = useAuth();

  if (!user) return null;

  const filteredNavItems = navItems.filter((item) => {
    if (user.role === "admin" && item.employeeOnly) return false;
    if (user.role === "employee" && item.adminOnly) return false;
    return true;
  });

  return (
    <div className="flex h-screen w-72 flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border/50 shadow-xl transition-all duration-300 z-20">
      <div className="flex h-20 items-center px-8 border-b border-sidebar-border/30 bg-black/10">
        <Building2 className="w-8 h-8 text-sidebar-primary mr-3" />
        <span className="text-xl font-display font-bold tracking-tight text-white">
          PaySphere
        </span>
      </div>

      <div className="px-6 py-6 border-b border-sidebar-border/30 bg-black/5">
        <p className="text-xs uppercase tracking-wider text-sidebar-foreground/50 font-semibold mb-1">
          Logged in as
        </p>
        <div className="flex items-center mt-2 gap-3">
          <div className="w-10 h-10 rounded-full bg-sidebar-primary flex items-center justify-center font-bold text-white shadow-inner">
            {user.username.substring(0, 2).toUpperCase()}
          </div>
          <div>
            <p className="text-sm font-semibold text-white">{user.username}</p>
            <p className="text-xs text-sidebar-foreground/70 capitalize">
              {user.role}
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-1">
        <p className="px-4 text-xs font-semibold text-sidebar-foreground/40 uppercase tracking-wider mb-4 mt-2">
          Menu
        </p>
        {filteredNavItems.map((item) => {
          const isActive = location === item.href || location.startsWith(item.href + '/');
          return (
            <Link key={item.href} href={item.href} className="block">
              <div
                className={cn(
                  "group flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-medium transition-all duration-200 cursor-pointer relative overflow-hidden",
                  isActive
                    ? "text-white bg-sidebar-primary shadow-lg shadow-sidebar-primary/20"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-white"
                )}
              >
                {isActive && (
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-white rounded-r-full" />
                )}
                <item.icon className={cn("h-5 w-5 transition-transform duration-200", isActive ? "scale-110" : "group-hover:scale-110")} />
                {item.title}
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-sidebar-border/30">
        <button
          onClick={() => logout()}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-medium text-sidebar-foreground/70 transition-colors hover:bg-destructive/10 hover:text-destructive active:scale-[0.98]"
        >
          <LogOut className="h-5 w-5" />
          Log Out
        </button>
      </div>
    </div>
  );
}
