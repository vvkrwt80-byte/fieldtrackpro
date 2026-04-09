"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/", icon: "dashboard", label: "Dashboard" },
  { href: "/alarms", icon: "warning_amber", label: "Alarms" },
  { href: "/locations", icon: "upload_file", label: "Upload Excel" },
  { href: "/map", icon: "travel_explore", label: "Analytics" },
  { href: "/reports", icon: "summarize", label: "Reports" },
  { href: "/alarms#settings", icon: "settings", label: "Settings" },
  { href: "/logout", icon: "logout", label: "Logout" },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 z-50 flex h-screen w-64 flex-col bg-white/95 px-4 py-8 backdrop-blur-xl">
      <div className="mb-10 flex items-center gap-3 px-2">
        <div className="h-12 w-12 overflow-hidden rounded-full ring-2 ring-[#0a1a3f] ring-offset-2 ring-offset-white shadow-lg shadow-[#000]/15 bg-white">
          <img
            src="https://upload.wikimedia.org/wikipedia/en/3/3f/IndianOil_Logo.svg"
            alt="IndianOil"
            className="h-full w-full object-contain"
          />
        </div>
        <div>
          <h1 className="font-headline text-lg font-extrabold tracking-[0.12em] text-[#0a1a3f]">
            FieldTrack Pro
          </h1>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#f36f21]">Operations</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1.5">
        {navItems.map(({ href, icon, label }) => {
          const isActive = pathname === href;

          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition-all ${
                isActive
                  ? "border-r-4 border-[#0a1a3f] bg-white text-[#0a1a3f] shadow-sm"
                  : "text-slate-600 hover:bg-[#f5f7fb]"
              }`}
            >
              <span
                className={isActive ? "material-symbols-filled" : "material-symbols-outlined"}
              >
                {icon}
              </span>
              <span className={`font-headline ${isActive ? "font-extrabold" : "font-bold"}`}>
                {label}
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-[#c5c6cd]/25 pt-6">
        <div className="flex items-center gap-2 px-2 py-1">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.5)]" />
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-600">
            System Live
          </span>
        </div>
      </div>
    </aside>
  );
}
