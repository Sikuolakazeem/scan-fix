import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Boxes,
  ScanLine,
  QrCode,
  AlertTriangle,
  LogOut,
  Wrench,
  Settings,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { useAuth } from "@/lib/auth";

const adminNav = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/assets", label: "Assets", icon: Boxes },
  { to: "/scan", label: "Scan QR", icon: ScanLine },
  { to: "/issues", label: "Issues", icon: AlertTriangle },
  { to: "/labels", label: "QR Labels", icon: QrCode },
  { to: "/maintenance", label: "Maintenance", icon: Wrench },
  { to: "/settings", label: "Settings", icon: Settings },
];

const staffNav = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/assets", label: "Assets", icon: Boxes },
  { to: "/scan", label: "Scan QR", icon: ScanLine },
  { to: "/issues", label: "My Reports", icon: AlertTriangle },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function AppSidebar() {
  const { state, toggleSidebar } = useSidebar();
  const collapsed = state === "collapsed";
  const path = useRouterState({ select: (r) => r.location.pathname });
  const { isAdmin, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const items = isAdmin ? adminNav : staffNav;

  const isActive = (to: string) => path === to || (to !== "/dashboard" && path.startsWith(to));

  const handleNavClick = () => {
    if (window.innerWidth < 768) {
      toggleSidebar();
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate({ to: "/auth" });
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-4 px-2 py-3">
          <div className="h-12 w-12 rounded-3xl bg-primary grid place-items-center text-primary-foreground shrink-0">
            <QrCode className="h-7 w-7" />
          </div>
          {!collapsed && (
            <div className="leading-tight min-w-0">
              <div className="text-lg font-semibold">ScanFix</div>
              <div className="text-xs text-muted-foreground truncate">
                {profile?.full_name || profile?.email}
              </div>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.to}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.to)}
                    tooltip={item.label}
                    className="h-11 text-base"
                    onClick={handleNavClick}
                  >
                    <Link to={item.to} className="flex items-center gap-3">
                      <item.icon className="h-7 w-7 shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <SidebarMenuButton tooltip="Sign out" className="h-11 text-destructive text-base">
                  <LogOut className="h-7 w-7 shrink-0" />
                  {!collapsed && <span>Sign out</span>}
                </SidebarMenuButton>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Confirm sign out</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to sign out? You can log in again anytime.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleLogout}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Sign out
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </SidebarMenuItem>
          {!collapsed && profile && (
            <div className="px-2 pt-1 text-[10px] uppercase tracking-wide text-muted-foreground">
              {profile.role}
            </div>
          )}
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
