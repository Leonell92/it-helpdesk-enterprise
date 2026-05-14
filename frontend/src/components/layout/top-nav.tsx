"use client";

import Link from "next/link";
import { Bell, ShieldCheck, Ticket } from "lucide-react";

export function TopNav() {
  return (
    <header className="sticky top-0 z-20 border-b border-zinc-800 bg-zinc-950/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2 text-zinc-100">
          <ShieldCheck className="h-5 w-5 text-blue-400" />
          <span className="font-semibold">IT Helpdesk Pro</span>
        </Link>
        <nav className="flex items-center gap-5 text-sm text-zinc-300">
          <Link href="/dashboard" className="flex items-center gap-2 hover:text-white">
            <Ticket className="h-4 w-4" /> Dashboard
          </Link>
          <button className="rounded-md p-2 hover:bg-zinc-800">
            <Bell className="h-4 w-4" />
          </button>
        </nav>
      </div>
    </header>
  );
}
