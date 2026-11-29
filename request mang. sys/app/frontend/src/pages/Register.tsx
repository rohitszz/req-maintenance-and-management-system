import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { ClipboardList, ShieldCheck, Wrench, Zap } from "lucide-react";
import { apiPost } from "@/lib/api";
import { apiErrorMessage } from "@/lib/errors";
import { DEPARTMENTS, ROLE_LABELS } from "@/lib/format";
import { beginSession } from "@/lib/session";
import type { Role, User } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const ROLE_INTRO: Record<Role, { icon: typeof ClipboardList; blurb: string }> = {
  employee: { icon: ClipboardList, blurb: "Report issues, track their progress, cancel own open requests." },
  maintenance_staff: { icon: Wrench, blurb: "See assigned jobs, start work, log remarks, mark completion." },
  admin: { icon: ShieldCheck, blurb: "Supervise everything: assign technicians, override status, view stats." },
};

export default function Register() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("employee");
  const [department, setDepartment] = useState(DEPARTMENTS[0]);

  const register = useMutation({
    mutationFn: (body: { name: string; email: string; password: string; role: Role; department: string }) =>
      apiPost<User>("/auth/register", body),
    onSuccess: async (_u, vars) => {
      await beginSession();
      toast.success(`Welcome to the grid, ${vars.name.split(" ")[0]}!`);
      navigate("/", { replace: true });
    },
    onError: (err) => toast.error(apiErrorMessage(err, "Registration failed — please retry")),
  });

  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      {/* Role explainer panel */}
      <div className="relative hidden overflow-hidden bg-[#0A1120] lg:flex lg:flex-col">
        <img
          src="https://images.unsplash.com/photo-1777734794648-2bd10e93f0b2?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NTYxOTB8MHwxfHNlYXJjaHwxfHxwb3dlciUyMHRyYW5zbWlzc2lvbiUyMHN1YnN0YXRpb258ZW58MHx8fHwxNzkzNTU5Njg2fDA&ixlib=rb-4.1.0&q=85"
          alt="DTL electrical substation"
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

          <div className="space-y-5">
            <h1 className="font-heading text-3xl font-bold tracking-tight">One system, three roles</h1>
            {(Object.keys(ROLE_INTRO) as Role[]).map((r) => {
              const Item = ROLE_INTRO[r].icon;
              return (
                <div key={r} className="flex items-start gap-3" data-testid={`register-role-explainer-${r}`}>
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white/10">
                    <Item className="h-4 w-4 text-amber-400" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">{ROLE_LABELS[r]}</p>
                    <p className="text-sm text-slate-400">{ROLE_INTRO[r].blurb}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="font-mono text-[11px] text-slate-500">11 SUBSTATIONS · 400/220 kV NETWORK · NEW DELHI</p>
        </div>
      </div>

      {/* Registration form */}
      <div className="flex items-center justify-center bg-[#F4F6F9] px-4 py-10">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="font-heading text-2xl font-bold tracking-tight">Create your account</CardTitle>
            <CardDescription>Register with your DTL division and role.</CardDescription>
          </CardHeader>
          <CardContent>
            <form
              className="space-y-4"
              data-testid="register-form"
              onSubmit={(e) => {
                e.preventDefault();
                register.mutate({ name: name.trim(), email: email.trim(), password, role, department });
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="register-name">Full name</Label>
                <Input
                  id="register-name"
                  data-testid="register-name-input"
                  placeholder="e.g. Arjun Mehta"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  minLength={2}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="register-email">Email</Label>
                <Input
                  id="register-email"
                  data-testid="register-email-input"
                  type="email"
                  autoComplete="email"
                  placeholder="you@dtl.gov.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Role</Label>
                  <Select value={role} onValueChange={(v: string) => setRole(v as Role)}>
                    <SelectTrigger data-testid="register-role-select" className="w-full">
                      <SelectValue>{ROLE_LABELS[role]}</SelectValue>
                    </SelectTrigger>
                    <SelectContent data-testid="register-role-options">
                      {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
                        <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Department</Label>
                  <Select value={department} onValueChange={(v: string) => setDepartment(v)}>
                    <SelectTrigger data-testid="register-department-select" className="w-full">
                      <SelectValue>{department}</SelectValue>
                    </SelectTrigger>
                    <SelectContent data-testid="register-department-options">
                      {DEPARTMENTS.map((d) => (
                        <SelectItem key={d} value={d}>{d}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="register-password">Password</Label>
                <Input
                  id="register-password"
                  data-testid="register-password-input"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>
              <Button type="submit" className="w-full" disabled={register.isPending} data-testid="register-submit-button">
                {register.isPending ? "Creating account…" : "Create account"}
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                Already registered?{" "}
                <Link to="/login" data-testid="register-login-link" className="font-medium text-orange-600 hover:underline">
                  Sign in
                </Link>
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
