import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import TopBarActions from "@/components/TopBarActions";

export const metadata: Metadata = {
  title: "FieldTrack Pro Tactical Command",
  description: "Admin dashboard for guard management, map visibility, and patrol reporting.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
        />
      </head>
      <body className="overflow-hidden">
        <div className="flex h-screen overflow-hidden">
          <Sidebar />

          <div className="ml-64 flex min-w-0 flex-1 flex-col">
            <header className="fixed right-0 top-0 z-40 flex h-16 w-[calc(100%-16rem)] items-center justify-between border-b border-white/10 bg-[#0a1a3f]/95 px-8 text-white shadow-2xl shadow-[#000]/25 backdrop-blur-xl">
              <div className="flex items-center gap-8">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 overflow-hidden rounded-full ring-2 ring-white/80 ring-offset-2 ring-offset-[#0a1a3f] shadow-lg shadow-[#000]/25 bg-white">
                    <img
                      src="https://upload.wikimedia.org/wikipedia/en/3/3f/IndianOil_Logo.svg"
                      alt="IndianOil"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="flex flex-col leading-tight text-white">
                    <span className="font-headline text-xs font-extrabold tracking-[0.18em]">IndianOil</span>
                    <span className="font-headline text-sm font-extrabold tracking-[0.12em]">FieldTrack Pro Operations</span>
                  </div>
                </div>
                <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/10 px-4 py-2 lg:flex">
                  <span className="material-symbols-outlined text-sm text-slate-300">search</span>
                  <input
                    type="text"
                    placeholder="Search coordinates or guard name"
                    className="w-56 bg-transparent text-xs text-white outline-none placeholder:text-slate-400"
                  />
                </div>
              </div>

              <TopBarActions />
            </header>

            <main className="flex-1 overflow-y-auto px-8 pb-8 pt-20 lg:px-10">{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
