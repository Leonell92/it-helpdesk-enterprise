"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { Download, Plus } from "lucide-react";

import { TopNav } from "@/components/layout/top-nav";
import { PriorityBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api } from "@/lib/api";
import { Ticket } from "@/lib/types";

const trendData = [
  { name: "Mon", tickets: 12 },
  { name: "Tue", tickets: 17 },
  { name: "Wed", tickets: 24 },
  { name: "Thu", tickets: 20 },
  { name: "Fri", tickets: 15 },
];

const TrendChart = dynamic(
  async () =>
    function Chart() {
      return (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={trendData}>
            <XAxis dataKey="name" stroke="#a1a1aa" />
            <YAxis stroke="#a1a1aa" />
            <Bar dataKey="tickets" fill="#3b82f6" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      );
    },
  { ssr: false }
);

export default function DashboardPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [activity, setActivity] = useState<Array<{ id: string; action: string; details?: string; created_at: string }>>(
    []
  );
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const filtersRef = useRef({ q: "", st: "" });
  filtersRef.current = { q: search, st: statusFilter };

  const loadTickets = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    const params = new URLSearchParams();
    const { q, st } = filtersRef.current;
    if (q) params.set("q", q);
    if (st) params.set("status_filter", st);
    api
      .get<Ticket[]>(`/tickets?${params.toString()}`)
      .then((res) => setTickets(res.data))
      .catch(() => setTickets([]))
      .finally(() => {
        if (!silent) setLoading(false);
      });
  }, []);

  useEffect(() => {
    loadTickets(false);
  }, [loadTickets]);

  useEffect(() => {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";
    const token = typeof window !== "undefined" ? localStorage.getItem("helpdesk_token") : "";
    const wsUrl = `${baseUrl
      .replace("http://", "ws://")
      .replace("https://", "wss://")
      .replace("/api", "/api/ws/activity")}?token=${encodeURIComponent(token || "")}`;
    const ws = new WebSocket(wsUrl);
    ws.onmessage = (event) => {
      const payload = JSON.parse(event.data);
      if (payload.type === "activity") {
        setActivity(payload.items);
      }
      if (payload.type === "activity" || payload.type === "ticket_update") {
        loadTickets(true);
      }
    };
    return () => ws.close();
  }, [loadTickets]);

  const metrics = useMemo(
    () => ({
      total: tickets.length,
      critical: tickets.filter((t) => t.priority === "critical").length,
      open: tickets.filter((t) => t.status === "open").length,
      resolved: tickets.filter((t) => t.status === "resolved" || t.status === "closed").length,
    }),
    [tickets]
  );

  return (
    <div className="min-h-screen bg-zinc-950">
      <TopNav />
      <main className="mx-auto max-w-7xl space-y-6 px-6 py-8">
        <h1 className="text-2xl font-semibold">Support Command Center</h1>

        <section className="grid gap-4 md:grid-cols-4">
          <Card>Total Tickets: <span className="font-semibold">{metrics.total}</span></Card>
          <Card>Open: <span className="font-semibold text-blue-300">{metrics.open}</span></Card>
          <Card>Resolved: <span className="font-semibold text-emerald-300">{metrics.resolved}</span></Card>
          <Card>Critical: <span className="font-semibold text-red-300">{metrics.critical}</span></Card>
        </section>

        <section className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <h2 className="mb-4 text-sm font-semibold text-zinc-300">Weekly Ticket Trends</h2>
            <div className="h-64">
              <TrendChart />
            </div>
          </Card>
          <Card>
            <h2 className="mb-3 text-sm font-semibold text-zinc-300">SLA Snapshot</h2>
            <p className="text-sm text-zinc-200">First response: 38m avg</p>
            <p className="text-sm text-zinc-200">Resolution: 6.2h avg</p>
            <p className="text-sm text-red-300">Breaches: 3 this week</p>
          </Card>
        </section>

        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-zinc-300">Ticket Workspace</h2>
            <div className="flex gap-2">
              <input
                className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm"
                placeholder="Search ticket title or description"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select
                className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All statuses</option>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="waiting_for_user">Waiting for User</option>
                <option value="escalated">Escalated</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
              <Button variant="secondary" onClick={loadTickets}>Filter</Button>
              <a href={`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api"}/tickets/export/csv`} target="_blank" rel="noreferrer">
                <Button variant="outline"><Download className="mr-2 h-4 w-4" /> CSV</Button>
              </a>
            </div>
          </div>

          <div className="grid gap-3 rounded-lg border border-zinc-800 p-3 md:grid-cols-[1fr_2fr_auto]">
            <input
              className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm"
              placeholder="New ticket title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <input
              className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm"
              placeholder="Issue details"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <Button
              onClick={async () => {
                if (!title.trim() || !description.trim()) return;
                await api.post("/tickets", {
                  title,
                  description,
                  category: "software",
                  priority: "medium",
                });
                setTitle("");
                setDescription("");
                loadTickets();
              }}
            >
              <Plus className="mr-2 h-4 w-4" /> Create
            </Button>
          </div>

          {loading ? (
            <p className="text-zinc-400">Loading tickets...</p>
          ) : (
            <div className="space-y-2">
              {tickets.length === 0 && <p className="text-zinc-400">No tickets found. Login and create your first ticket.</p>}
              {tickets.slice(0, 8).map((ticket) => (
                <div key={ticket.id} className="flex items-center justify-between rounded-lg border border-zinc-800 p-3">
                  <div>
                    <Link href={`/dashboard/tickets/${ticket.id}`} className="font-medium text-blue-300 hover:text-blue-200">
                      {ticket.ticket_number} - {ticket.title}
                    </Link>
                    <p className="text-xs text-zinc-400">{ticket.status.replaceAll("_", " ")}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs"
                      defaultValue={ticket.status}
                      onChange={async (e) => {
                        await api.patch(`/tickets/${ticket.id}`, { status: e.target.value });
                        loadTickets();
                      }}
                    >
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="waiting_for_user">Waiting for User</option>
                      <option value="escalated">Escalated</option>
                      <option value="resolved">Resolved</option>
                      <option value="closed">Closed</option>
                    </select>
                    <PriorityBadge priority={ticket.priority} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h2 className="mb-4 text-sm font-semibold text-zinc-300">Live Activity Timeline</h2>
          <div className="space-y-2">
            {activity.length === 0 && <p className="text-sm text-zinc-400">Waiting for live events...</p>}
            {activity.slice(0, 8).map((entry) => (
              <div key={entry.id} className="rounded-lg border border-zinc-800 p-3">
                <p className="text-sm font-medium capitalize">{entry.action}</p>
                <p className="text-xs text-zinc-400">{entry.details || "No details"}</p>
              </div>
            ))}
          </div>
        </Card>
      </main>
    </div>
  );
}
