"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function TopBarActions() {
  const [dark, setDark] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("ft-dark") === "1";
  });
  const [open, setOpen] = useState(false);

  const toggleClass = (enable: boolean) => {
    if (typeof document === "undefined") return;
    document.documentElement.classList.toggle("dark-mode", enable);
    localStorage.setItem("ft-dark", enable ? "1" : "0");
  };

  const handleDarkToggle = () => {
    const next = !dark;
    setDark(next);
    toggleClass(next);
  };

  useEffect(() => {
    toggleClass(dark);
  }, [dark]);

  return (
    <div className="relative flex items-center gap-4">
      <nav className="hidden items-center gap-6 font-headline text-sm font-bold lg:flex">
        <Link href="/map" className="text-slate-200 transition-colors hover:text-white">
          Live Map
        </Link>
        <Link href="/reports" className="text-slate-200 transition-colors hover:text-white">
          Reports
        </Link>
      </nav>

      <div className="relative">
        <button
          className="relative rounded-full p-2 opacity-85 transition hover:opacity-100"
          onClick={() => setOpen((v) => !v)}
          aria-label="Notifications"
        >
          <span className="material-symbols-outlined text-white">notifications</span>
          <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#f36f21] ring-2 ring-[#0a1a3f]" />
        </button>
        {open && (
          <div className="absolute right-0 mt-3 w-60 rounded-2xl border border-white/10 bg-white/95 p-3 text-[#0a1a3f] shadow-xl shadow-black/20">
            <p className="font-headline text-sm font-extrabold text-[#0a1a3f]">Notifications</p>
            <p className="mt-2 text-sm text-slate-600">No new notifications.</p>
          </div>
        )}
      </div>

      <button
        className="rounded-full p-2 opacity-85 transition hover:opacity-100"
        onClick={handleDarkToggle}
        aria-label="Toggle theme"
      >
        <span className="material-symbols-outlined text-white">{dark ? "light_mode" : "dark_mode"}</span>
      </button>

      <div className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10">
        <span className="material-symbols-filled text-lg text-white">person</span>
      </div>
    </div>
  );
}
