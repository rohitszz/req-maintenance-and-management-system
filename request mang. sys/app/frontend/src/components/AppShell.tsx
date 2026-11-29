import { NavLink, Navigate, Outlet, useNavigate } from "react-router-dom";
import { ClipboardList, History, LayoutDashboard, LogOut, Plus, Zap } from "lucide-react";
import { useIstClock } from "@/lib/format";
import { endSession, useMe } from "@/lib/session";
import { RoleBadge } from "@/components/badges";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, testid: "nav-dashboard" },
  { to: "/requests", label: "Requests", icon: ClipboardList, testid: "nav-requests" },
  { to: "/requests/new", label: "New Request", icon: Plus, testid: "nav-new-request" },
  { to: "/history", label: "History", icon: History, testid: "nav-history" },
];

// Gate for every authed route: resolve the session before rendering the shell.
export function RequireAuth() {
  const { data, isPending } = useMe();
  if (isPending) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-[#F4F6F9]" data-testid="auth-loading">
        <Zap className="h-8 w-8 animate-pulse text-orange-600" />
      </div>
    );
  }
  if (!data) return <Navigate to="/login" replace />;
  return <Outlet />;
}

export default function AppShell() {
  const { data: user } = useMe();
  const navigate = useNavigate();
  const clock = useIstClock();

  const handleLogout = async () => {
    await endSession();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-svh bg-[#F4F6F9]">
      {/* Control-room sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-[#0A1120] text-slate-100 md:flex">
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-600">
            <Zap className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="font-heading text-sm font-bold tracking-tight">DTL O&M Console</p>
            <p className="text-[11px] text-slate-400">Power Transmission · Delhi</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4" data-testid="sidebar-nav">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              data-testid={item.testid}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors duration-150",
                  isActive
                    ? "border-l-2 border-amber-400 bg-white/10 pl-2.5 font-medium text-amber-400"
                    : "border-l-2 border-transparent pl-2.5 text-slate-300 hover:bg-white/5 hover:text-white",
                )
              }
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4" data-testid="sidebar-user-card">
          <p className="truncate text-sm font-medium text-white">{user?.name ?? "—"}</p>
          <p className="truncate text-[11px] text-slate-400">{user?.department}</p>
          <div className="mt-2 flex items-center justify-between">
            {user && <RoleBadge role={user.role} />}
            <button
              type="button"
              onClick={handleLogout}
              data-testid="logout-button"
              className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-slate-400 transition-colors hover:bg-white/5 hover:text-red-400"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </aside>

      <div className="md:pl-60">
        {/* Utility status ribbon */}
        <header className="sticky top-0 z-20 flex h-11 items-center justify-between bg-[#1E293B] px-4 text-slate-200">
          <div className="flex items-center gap-2 font-mono text-[11px] tracking-wide">
            <span className="signal-pulse h-2 w-2 rounded-full bg-green-400" />
            GRID STATUS: <span className="text-green-400">400/220 kV NETWORK NOMINAL</span>
          </div>
          <div className="font-mono text-[11px]" data-testid="ist-clock">{clock} IST</div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 md:px-8">
          <Outlet />
        </main>
      </div>

      {/* Mobile tab bar */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-slate-200 bg-white py-2 md:hidden"
        data-testid="mobile-nav"
      >
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            data-testid={`${item.testid}-mobile`}
            className={({ isActive }) =>
              cn("flex flex-col items-center gap-0.5 px-3 text-[10px]", isActive ? "text-orange-600" : "text-slate-500")
            }
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
