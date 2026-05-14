"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!fullName.trim() || !email.trim() || !password) {
      setError("Please fill in all fields.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters (API requirement).");
      return;
    }
    setSubmitting(true);
    try {
      await api.post("/auth/register", {
        full_name: fullName.trim(),
        email: email.trim(),
        password,
        role: "employee",
      });
      router.push("/login");
    } catch (err) {
      if (axios.isAxiosError(err)) {
        if (!err.response) {
          setError(
            `Cannot reach API (${api.defaults.baseURL}). Start the backend and set NEXT_PUBLIC_API_URL, then restart npm run dev.`
          );
          return;
        }
        const detail = err.response.data?.detail;
        if (typeof detail === "string") {
          setError(
            detail === "Email already exists"
              ? "That email is already registered. Use a different email or log in. (admin@company.com is reserved if you ran seed.)"
              : detail
          );
          return;
        }
        if (Array.isArray(detail)) {
          setError(
            detail
              .map((d: { msg?: string }) => d.msg)
              .filter(Boolean)
              .join(" ") || "Invalid input. Check email format and password length."
          );
          return;
        }
      }
      setError("Registration failed. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-950 px-4">
      <Card className="w-full max-w-md space-y-4">
        <h1 className="text-xl font-semibold">Create your account</h1>
        <form className="space-y-4" onSubmit={onSubmit}>
          <input className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name" />
          <input className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" type="email" autoComplete="email" />
          <div>
            <input className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (min. 8 characters)" autoComplete="new-password" />
            <p className="mt-1 text-xs text-zinc-500">The API rejects passwords shorter than 8 characters.</p>
          </div>
          {error && <p className="text-sm text-red-300">{error}</p>}
          <Button className="w-full" type="submit" disabled={submitting}>
            {submitting ? "Creating account…" : "Register"}
          </Button>
        </form>
        <p className="text-center text-sm text-zinc-400">
          Already have an account?{" "}
          <Link href="/login" className="text-blue-400 hover:underline">
            Log in
          </Link>
        </p>
      </Card>
    </main>
  );
}
