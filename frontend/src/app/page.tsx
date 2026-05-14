import Link from "next/link";
import { ArrowRight, Bot, ChartPie, ShieldCheck, Ticket } from "lucide-react";

import { TopNav } from "@/components/layout/top-nav";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <TopNav />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-6 py-14">
        <section className="grid gap-10 lg:grid-cols-2">
          <div className="space-y-6">
            <p className="inline-flex items-center gap-2 rounded-full border border-blue-400/40 bg-blue-500/10 px-4 py-1 text-xs font-semibold text-blue-300">
              <ShieldCheck className="h-4 w-4" /> Enterprise IT Service Platform
            </p>
            <h1 className="text-4xl font-bold tracking-tight text-zinc-100 md:text-5xl">
              Internal IT Helpdesk built for fast, reliable technical support.
            </h1>
            <p className="max-w-xl text-zinc-300">
              Create, prioritize, assign, and resolve IT incidents with SLA tracking, AI assistance, secure workflows, and role-based dashboards.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/dashboard">
                <Button>
                  Open Dashboard <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="outline">Login</Button>
              </Link>
            </div>
          </div>
          <Card className="grid gap-4">
            <h3 className="text-lg font-semibold">Platform Highlights</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="border-zinc-700 p-4"><Ticket className="mb-3 h-4 w-4 text-blue-300" /> Ticket workflow and threaded conversations</Card>
              <Card className="border-zinc-700 p-4"><Bot className="mb-3 h-4 w-4 text-violet-300" /> Groq AI triage and troubleshooting suggestions</Card>
              <Card className="border-zinc-700 p-4"><ChartPie className="mb-3 h-4 w-4 text-emerald-300" /> SLA, trends, and team performance analytics</Card>
              <Card className="border-zinc-700 p-4"><ShieldCheck className="mb-3 h-4 w-4 text-amber-300" /> JWT auth and role-based security controls</Card>
            </div>
          </Card>
        </section>
      </main>
    </div>
  );
}
