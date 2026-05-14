"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@company.com");
  const [password, setPassword] = useState("Admin@123");
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const res = await api.post("/auth/login", { email, password });
      localStorage.setItem("helpdesk_token", res.data.access_token);
      router.push("/dashboard");
    } catch (err) {
      if (axios.isAxiosError(err)) {
        if (!err.response) {
          setError(
            `Cannot reach API (${api.defaults.baseURL}). Start the backend (uvicorn) and set NEXT_PUBLIC_API_URL in frontend/.env, then restart npm run dev.`
          );
          return;
        }
        const detail = err.response.data?.detail;
        const message =
          typeof detail === "string"
            ? detail
            : Array.isArray(detail)
              ? detail.map((d: { msg?: string }) => d.msg).filter(Boolean).join(", ")
              : null;
        setError(
          message ||
            "Invalid email or password. If this is a fresh database, run backend seed or register at /register."
        );
        return;
      }
      setError("Something went wrong. Try again.");
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-950 px-4">
      <Card className="w-full max-w-md space-y-4">
        <h1 className="text-xl font-semibold">Login to Helpdesk</h1>
        <form className="space-y-4" onSubmit={onSubmit}>
          <input className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
          <input className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" />
          {error && <p className="text-sm text-red-300">{error}</p>}
          <Button className="w-full" type="submit">Login</Button>
        </form>
      </Card>
    </main>
  );
}
