"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Bot, Paperclip, Send } from "lucide-react";

import { TopNav } from "@/components/layout/top-nav";
import { PriorityBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api } from "@/lib/api";
import { TicketDetail } from "@/lib/types";

export default function TicketDetailPage() {
  const params = useParams<{ id: string }>();
  const ticketId = typeof params.id === "string" ? params.id : params.id?.[0] ?? "";
  const ticketIdRef = useRef(ticketId);
  ticketIdRef.current = ticketId;

  const [detail, setDetail] = useState<TicketDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState("");
  const [internalNote, setInternalNote] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [aiDraft, setAiDraft] = useState("");

  const loadDetail = useCallback((silent = false) => {
    const id = ticketIdRef.current;
    if (!id) return;
    if (!silent) setLoading(true);
    api
      .get<TicketDetail>(`/tickets/${id}`)
      .then((res) => setDetail(res.data))
      .catch(() => setDetail(null))
      .finally(() => {
        if (!silent) setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!ticketId) return;
    loadDetail(false);
  }, [ticketId, loadDetail]);

  useEffect(() => {
    if (!ticketId) return;
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";
    const token = typeof window !== "undefined" ? localStorage.getItem("helpdesk_token") : "";
    const wsUrl = `${baseUrl
      .replace("http://", "ws://")
      .replace("https://", "wss://")
      .replace("/api", "/api/ws/activity")}?token=${encodeURIComponent(token || "")}`;
    const ws = new WebSocket(wsUrl);
    ws.onmessage = (event) => {
      const p = JSON.parse(event.data) as {
        type?: string;
        ticket_id?: string | null;
        items?: Array<{ entity_id?: string; details?: string }>;
      };
      const tid = ticketIdRef.current;
      if (p.type === "ticket_update") {
        if (!p.ticket_id || p.ticket_id === tid) {
          void loadDetail(true);
        }
      } else if (p.type === "activity" && Array.isArray(p.items)) {
        const relevant = p.items.some(
          (i) => i.entity_id === tid || (i.details && i.details.includes(tid))
        );
        if (relevant) void loadDetail(true);
      }
    };
    return () => ws.close();
  }, [ticketId, loadDetail]);

  async function submitComment(e: FormEvent) {
    e.preventDefault();
    if (!comment.trim()) return;
    await api.post(`/tickets/${ticketId}/comments`, {
      content: comment,
      is_internal_note: internalNote,
    });
    setComment("");
    setInternalNote(false);
    loadDetail(true);
  }

  async function generateAiDraft() {
    if (!detail) return;
    const conversation = detail.comments.map((c) => c.content).join("\n");
    const res = await api.post("/ai/reply-draft", {
      title: detail.ticket.title,
      description: detail.ticket.description,
      conversation,
    });
    setAiDraft(res.data.reply_draft || "");
  }

  async function uploadFile(file: File) {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      await api.post(`/tickets/${ticketId}/attachments`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      loadDetail(true);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950">
      <TopNav />
      <main className="mx-auto max-w-6xl space-y-5 px-6 py-8">
        <Link href="/dashboard" className="text-sm text-blue-300 hover:text-blue-200">
          Back to dashboard
        </Link>
        {loading || !detail ? (
          <Card>Loading ticket...</Card>
        ) : (
          <>
            <Card className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-xl font-semibold">
                  {detail.ticket.ticket_number} - {detail.ticket.title}
                </h1>
                <PriorityBadge priority={detail.ticket.priority} />
              </div>
              <p className="text-sm text-zinc-300">{detail.ticket.description}</p>
              <p className="text-xs text-zinc-400">
                Status: {detail.ticket.status.replaceAll("_", " ")} | Category: {detail.ticket.category}
              </p>
            </Card>

            <div className="grid gap-5 lg:grid-cols-3">
              <Card className="space-y-3 lg:col-span-2">
                <h2 className="text-sm font-semibold text-zinc-300">Conversation Thread</h2>
                <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
                  {detail.comments.length === 0 && (
                    <p className="text-sm text-zinc-400">No replies yet.</p>
                  )}
                  {detail.comments.map((entry) => (
                    <div key={entry.id} className="rounded-lg border border-zinc-800 p-3">
                      <p className="text-sm text-zinc-100">{entry.content}</p>
                      <p className="mt-2 text-xs text-zinc-400">
                        {entry.is_internal_note ? "Internal note" : "Reply"} -{" "}
                        {new Date(entry.created_at).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>

                <form onSubmit={submitComment} className="space-y-2">
                  <textarea
                    className="min-h-24 w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Write a reply or note..."
                  />
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-2 text-xs text-zinc-300">
                      <input
                        type="checkbox"
                        checked={internalNote}
                        onChange={(e) => setInternalNote(e.target.checked)}
                      />
                      Mark as internal note
                    </label>
                    <Button type="submit" size="sm">
                      <Send className="mr-2 h-4 w-4" /> Post
                    </Button>
                    <Button type="button" size="sm" variant="secondary" onClick={generateAiDraft}>
                      <Bot className="mr-2 h-4 w-4" /> AI Draft
                    </Button>
                  </div>
                </form>

                {aiDraft && (
                  <div className="rounded-md border border-blue-500/40 bg-blue-500/10 p-3 text-sm text-blue-100">
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide">AI Suggested Reply</p>
                    <p>{aiDraft}</p>
                    <button
                      type="button"
                      className="mt-2 text-xs underline"
                      onClick={() => setComment(aiDraft)}
                    >
                      Use this draft
                    </button>
                  </div>
                )}
              </Card>

              <Card className="space-y-3">
                <h2 className="text-sm font-semibold text-zinc-300">Attachments</h2>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-zinc-700 px-3 py-2 text-sm hover:bg-zinc-800">
                  <Paperclip className="h-4 w-4" />
                  {uploading ? "Uploading..." : "Upload file"}
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) uploadFile(file);
                    }}
                  />
                </label>
                <div className="space-y-2">
                  {detail.attachments.length === 0 && (
                    <p className="text-xs text-zinc-400">No attachments yet.</p>
                  )}
                  {detail.attachments.map((file) => (
                    <div key={file.id} className="rounded-md border border-zinc-800 p-2">
                      <p className="text-sm">{file.file_name}</p>
                      <p className="text-xs text-zinc-400">
                        {(file.file_size / 1024).toFixed(1)} KB
                      </p>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
