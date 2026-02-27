"use client";

import {
  SignedIn,
  SignedOut,
  SignInButton,
  useAuth,
  useUser,
} from "@clerk/nextjs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";

type Role = "admin" | "user";

type RoleApiOk = { ok: true; role: Role };
type RoleApiErr = { ok?: false; error?: string };
type RoleApiResponse = RoleApiOk | RoleApiErr;

async function safeJson<T>(resp: Response): Promise<T | null> {
  try {
    const text = await resp.text();
    if (!text) return null;
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

function getErrorMessage(data: RoleApiResponse | null): string | undefined {
  if (!data) return undefined;
  if ("error" in data && typeof data.error === "string") return data.error;
  return undefined;
}

function isOk(data: RoleApiResponse | null): data is RoleApiOk {
  return (
    !!data &&
    data.ok === true &&
    (data.role === "admin" || data.role === "user")
  );
}

export default function AdminPage() {
  return (
    <main className="min-h-screen bg-black text-zinc-100">
      <div className="mx-auto max-w-xl px-6 py-12">
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-zinc-500 underline underline-offset-4 hover:text-zinc-300"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to HypeShelf
          </Link>
        </div>

        <h1 className="text-2xl font-semibold text-white">Admin Toggle</h1>
        <p className="mt-2 text-sm text-zinc-400">
          Dev-only page: toggle your role using a password.
        </p>

        <SignedOut>
          <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
            <p className="text-sm text-zinc-300">Sign in to continue.</p>
            <div className="mt-4">
              <SignInButton mode="modal">
                <button className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm hover:border-purple-500">
                  Sign in
                </button>
              </SignInButton>
            </div>
          </div>
        </SignedOut>

        <SignedIn>
          <ToggleCard />
        </SignedIn>
      </div>
    </main>
  );
}

function ToggleCard() {
  const { user, isLoaded } = useUser();
  const { getToken } = useAuth();
  const router = useRouter();

  const serverRole = (user?.publicMetadata?.role as Role | undefined) ?? "user";

  const [roleOverride, setRoleOverride] = useState<Role | null>(null);
  const currentRole = roleOverride ?? serverRole;

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    setRoleOverride(null);
  }, [serverRole]);

  async function setRole(makeAdmin: boolean) {
    setMsg("");
    setBusy(true);

    try {
      const resp = await fetch("/api/admin/role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ makeAdmin, password }),
      });

      const data = await safeJson<RoleApiResponse>(resp);

      if (!resp.ok) {
        setMsg(getErrorMessage(data) ?? "Failed to update role");
        return;
      }

      if (!isOk(data)) {
        setMsg("Unexpected response from server");
        return;
      }

      setRoleOverride(data.role);

      await user?.reload();
      await getToken({ skipCache: true });
      router.refresh();
      setPassword("");
      setMsg(
        data.role === "admin" ? "You are now admin." : "Admin removed (user)."
      );
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Network error");
    } finally {
      setBusy(false);
    }
  }

  if (!isLoaded) {
    return (
      <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-950 p-5 text-sm text-zinc-400">
        Loading…
      </div>
    );
  }

  const isAdmin = currentRole === "admin";
  const disabled = busy || password.trim().length === 0;

  return (
    <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-zinc-400">Signed in as</p>
          <p className="mt-1 text-sm font-medium text-white">
            {user?.primaryEmailAddress?.emailAddress ?? "—"}
          </p>
          <p className="mt-2 text-sm text-zinc-400">
            Current role:{" "}
            <span className="font-semibold text-white">{currentRole}</span>
          </p>
        </div>

        <span
          className={[
            "rounded-full border px-3 py-1 text-xs",
            isAdmin
              ? "border-purple-500/40 bg-purple-500/10 text-purple-300"
              : "border-zinc-700 bg-zinc-900 text-zinc-300",
          ].join(" ")}
        >
          {isAdmin ? "Admin" : "User"}
        </span>
      </div>

      <div className="mt-5 space-y-2">
        <label className="text-sm text-zinc-300">Password</label>

        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password…"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 pr-10 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-purple-500"
          />

          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-zinc-400 hover:text-zinc-200"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {msg ? (
        <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-200">
          {msg}
        </div>
      ) : null}

      <div className="mt-5 flex flex-wrap gap-2">
        {isAdmin ? (
          <button
            disabled={disabled}
            onClick={() => setRole(false)}
            className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-200 hover:border-zinc-500 disabled:opacity-60"
          >
            {busy ? "Updating..." : "Remove admin"}
          </button>
        ) : (
          <button
            disabled={disabled}
            onClick={() => setRole(true)}
            className="rounded-xl border border-purple-500/40 bg-purple-600 px-4 py-2 text-sm font-semibold text-white hover:bg-purple-500 disabled:opacity-60"
          >
            {busy ? "Updating..." : "Make me admin"}
          </button>
        )}
      </div>
    </div>
  );
}
