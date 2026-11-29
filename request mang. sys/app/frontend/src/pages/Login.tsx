import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Activity, ArrowRight, RadioTower, ShieldCheck, Zap } from "lucide-react";
import { ApiError, apiPost } from "@/lib/api";
import { apiErrorMessage } from "@/lib/errors";
import { beginSession, useMe } from "@/lib/session";
import type { User } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const DEMO_ACCOUNTS = [
  { label: "Admin / Supervisor", email: "admin@dtl.gov.in", password: "admin123", testid: "demo-login-admin-button" },
  { label: "Maintenance Staff", email: "tech@dtl.gov.in", password: "tech123", testid: "demo-login-technician-button" },
  { label: "Field Employee", email: "employee@dtl.gov.in", password: "emp123", testid: "demo-login-employee-button" },
];

export default function Login() {
  const { data: me, isPending: meLoading } = useMe();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const login = useMutation({
    mutationFn: (creds: { email: string; password: string }) => apiPost<User>("/auth/login", creds),
    onSuccess: async () => {
      await beginSession();
      toast.success("Signed in — grid console ready");
      navigate("/", { replace: true });
    },
    onError: (err) =>
      toast.error(
        err instanceof ApiError && err.status === 401 ? "Invalid email or password" : apiErrorMessage(err, "Sign-in failed — is the backend reachable?"),
      ),
  });

  if (meLoading) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-[#F4F6F9]" data-testid="login-loading">
        <Zap className="h-8 w-8 animate-pulse text-orange-600" />
      </div>
    );
  }
  if (me) return <Navigate to="/" replace />;

  const submit = (creds: { email: string; password: string }) => login.mutate({ email: creds.email.trim(), password: creds.password });

  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      {/* Control-room panel */}
      <div className="relative hidden overflow-hidden bg-[#0A1120] lg:flex lg:flex-col">
        <img
          src="https://images.unsplash.com/photo-1508791136092-7b45f941bac4?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NTYxOTB8MHwxfHNlYXJjaHwzfHxwb3dlciUyMHRyYW5zbWlzc2lvbiUyMHN1YnN0YXRpb258ZW58MHx8fHwxNzkzNTU5Njg2fDA&ixlib=rb-4.1.0&q=85"
          alt="High voltage transmission towers"
          className="absolute inset-0 h-full w-full object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#0A1120]/70 via-[#0A1120]/85 to-[#0A1120]/95" />
        <div className="grid-lines relative flex flex-1 flex-col justify-between p-10 text-slate-100">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-orange-600">
              <Zap className="h-6 w-6 text-white" />
            </div>
            <div>
              <p className="font-heading text-lg font-bold tracking-tight">Delhi Transco Ltd.</p>
              <p className="font-mono text-[11px] text-slate-400">O&amp;M WING · MAINTENANCE REQUEST SYSTEM</p>
            </div>
          </div>

          <div className="space-y-6">
            <h1 className="max-w-md font-heading text-4xl font-bold leading-tight tracking-tight">
              Report. Assign. Track.<br />
              <span className="text-amber-400">Keep the grid alive.</span>
            </h1>
            <div className="flex gap-2 font-mono text-xs">
              {["400 kV", "220 kV", "66 kV", "33 kV"].map((v) => (
                <span key={v} className="rounded border border-white/20 bg-white/5 px-2.5 py-1">{v}</span>
              ))}
            </div>
            <ul className="space-y-3 text-sm text-slate-300">
              <li className="flex items-center gap-3"><RadioTower className="h-4 w-4 text-amber-400" />Report faults from any of 11 DTL substations</li>
              <li className="flex items-center gap-3"><ShieldCheck className="h-4 w-4 text-amber-400" />Role-based workflow — Employee → Technician → Admin</li>
              <li className="flex items-center gap-3"><Activity className="h-4 w-4 text-amber-400" />Live status tracking &amp; full maintenance history</li>
            </ul>
          </div>

          <p className="font-mono text-[11px] text-slate-500">PENDING → ASSIGNED → IN PROGRESS → COMPLETED</p>
        </div>
      </div>

      {/* Sign-in card */}
      <div className="flex items-center justify-center bg-[#F4F6F9] px-4 py-10">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="font-heading text-2xl font-bold tracking-tight">Sign in to the O&amp;M console</CardTitle>
            <CardDescription>Use your DTL employee credentials or a demo account below.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <form
              className="space-y-4"
              data-testid="login-form"
              onSubmit={(e) => {
                e.preventDefault();
                submit({ email, password });
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="login-email">Email</Label>
                <Input
                  id="login-email"
                  data-testid="login-email-input"
                  type="email"
                  autoComplete="email"
                  placeholder="you@dtl.gov.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="login-password">Password</Label>
                <Input
                  id="login-password"
                  data-testid="login-password-input"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={login.isPending} data-testid="login-submit-button">
                {login.isPending ? "Signing in…" : "Sign in"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </form>

            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Demo accounts — one click</p>
              <div className="grid gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <Button
                    key={acc.testid}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="justify-between"
                    disabled={login.isPending}
                    data-testid={acc.testid}
                    onClick={() => submit({ email: acc.email, password: acc.password })}
                  >
                    {acc.label}
                    <span className="font-mono text-[10px] text-muted-foreground">{acc.email}</span>
                  </Button>
                ))}
              </div>
            </div>

            <p className="text-center text-sm text-muted-foreground">
              No account?{" "}
              <Link to="/register" data-testid="login-register-link" className="font-medium text-orange-600 hover:underline">
                Register here
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
