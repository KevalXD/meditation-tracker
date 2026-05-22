"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { readApiError } from "@/lib/client-api";

export function RegisterForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const form = new FormData(e.currentTarget);
    const payload = {
      email: String(form.get("email")),
      password: String(form.get("password")),
      name: String(form.get("name")),
    };

    let res: Response;
    try {
      res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch {
      setError("Registration is temporarily unavailable");
      setLoading(false);
      return;
    }

    if (!res.ok) {
      setError(await readApiError(res, "Registration failed"));
      setLoading(false);
      return;
    }

    let signInResult;
    try {
      signInResult = await signIn("credentials", {
        email: payload.email,
        password: payload.password,
        redirect: false,
      });
    } catch {
      setError("Account created but sign-in is temporarily unavailable");
      setLoading(false);
      return;
    }

    setLoading(false);
    if (signInResult?.error) {
      setError("Account created but sign-in failed. Please sign in.");
      router.push("/login");
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6">
      <Input id="name" name="name" label="Your name" required autoComplete="name" />
      <Input
        id="email"
        name="email"
        type="email"
        label="Email"
        required
        autoComplete="email"
      />
      <Input
        id="password"
        name="password"
        type="password"
        label="Password (8+ characters)"
        required
        minLength={8}
        autoComplete="new-password"
      />
      {error && (
        <p className="text-lg font-semibold text-[var(--color-danger)]" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" disabled={loading} className="w-full">
        {loading ? "Creating account..." : "Create account"}
      </Button>
    </form>
  );
}
