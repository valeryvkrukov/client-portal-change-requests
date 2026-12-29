"use client";

import { usePortalRole } from "./role";

interface NavbarProps {
    activeZone: "shell" | "requests" | "billing";
}

export function Navbar({ activeZone }: NavbarProps) {
    const { role, setRole } = usePortalRole();

    return (
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
                <div className="flex items-center gap-6">
                    <a href="/" className="flex items-center gap-2.5 font-semibold text-slate-900">
                        <span className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center text-sm font-bold">
                            CR
                        </span>
                        <span className="hidden sm:inline">ScopeFlow Portal</span>
                    </a>

                    <nav className="flex items-center gap-1">
                        <a
                            href="/"
                            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                                activeZone === "shell"
                                    ? "bg-slate-100 text-slate-900"
                                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                            }`}
                        >
                            Overview
                        </a>
                        <a
                            href="/requests"
                            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                                activeZone === "requests"
                                    ? "bg-slate-100 text-slate-900"
                                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                            }`}
                        >
                            Change Requests
                        </a>
                        <a
                            href="/billing"
                            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                                activeZone === "billing"
                                    ? "bg-slate-100 text-slate-900"
                                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                            }`}
                        >
                            Billing & PDFs
                        </a>
                    </nav>
                </div>

                <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500 hidden md:inline">Demo Role:</span>
                    <div className="inline-flex rounded-lg bg-slate-100 p-1 border border-slate-200">
                        <button
                            type="button"
                            onClick={() => setRole("client")}
                            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
                                role === "client"
                                    ? "bg-white text-slate-900 shadow-xs"
                                    : "text-slate-600 hover:text-slate-900"
                            }`}
                        >
                            Client View
                        </button>
                        <button
                            type="button"
                            onClick={() => setRole("studio")}
                            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
                                role === "studio"
                                    ? "bg-slate-900 text-white shadow-xs"
                                    : "text-slate-600 hover:text-slate-900"
                            }`}
                        >
                            Studio Team
                        </button>
                    </div>
                </div>
            </div>
        </header>
    );
}
