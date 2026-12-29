import { supabase, formatCurrency, type Project, type ChangeRequest } from "@portal/db";
import { Navbar, StatusBadge } from "@portal/ui";

export const dynamic = "force-dynamic";

export default async function ShellHomePage() {
    const { data: projects, error: projectsError } = await supabase
        .from("projects")
        .select("*")
        .order("created_at", { ascending: true });

    const activeProject: Project | undefined = projects?.[0];

    const { data: requestsData } = activeProject
        ? await supabase
              .from("change_requests")
              .select("*")
              .eq("project_id", activeProject.id)
              .order("created_at", { ascending: false })
        : { data: [] };

    const requests = (requestsData ?? []) as ChangeRequest[];

    const approvedTotal = requests
        .filter((r) => r.status === "approved")
        .reduce((sum, r) => sum + Number(r.total_price ?? 0), 0);

    const doneTotal = requests
        .filter((r) => r.status === "done")
        .reduce((sum, r) => sum + Number(r.total_price ?? 0), 0);

    const invoicedTotal = requests
        .filter((r) => r.status === "invoiced")
        .reduce((sum, r) => sum + Number(r.total_price ?? 0), 0);

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            <Navbar activeZone="shell" />

            {projectsError && (
                <div className="max-w-6xl mx-auto mt-4 p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-sm">
                    <strong>Supabase Error:</strong> {projectsError.message} (Code:{" "}
                    {projectsError.code})
                </div>
            )}

            <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
                {/* Шапка активного проекта */}
                <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full w-fit mb-2">
                            Active Project • MFE Host Shell
                        </div>
                        <h1 className="text-2xl font-bold text-slate-900">
                            {activeProject?.name ?? "No Project Found"}
                        </h1>
                        <p className="text-sm text-slate-500 mt-1">
                            Client:{" "}
                            <span className="font-medium text-slate-700">
                                {activeProject?.client_name}
                            </span>{" "}
                            • Contract Rate:{" "}
                            <span className="font-medium text-slate-700">
                                {formatCurrency(activeProject?.hourly_rate)}/hr
                            </span>
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-3">
                        <a
                            href="/requests"
                            className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors"
                        >
                            Manage Change Requests →
                        </a>
                        <a
                            href="/billing"
                            className="px-4 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors"
                        >
                            Billing & PDFs
                        </a>
                    </div>
                </div>

                {/* Карточки сквозного бюджета (из ТЗ: Approved / Done / Invoiced) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                            Approved (Active Scope)
                        </p>
                        <p className="text-2xl font-bold text-emerald-600 mt-2">
                            {formatCurrency(approvedTotal)}
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                            Signed off by client, ready for work
                        </p>
                    </div>

                    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                            Done (Ready to Invoice)
                        </p>
                        <p className="text-2xl font-bold text-purple-600 mt-2">
                            {formatCurrency(doneTotal)}
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                            Completed by studio engineering
                        </p>
                    </div>

                    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                            Invoiced & Settled
                        </p>
                        <p className="text-2xl font-bold text-slate-900 mt-2">
                            {formatCurrency(invoicedTotal)}
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                            Paid via Stripe or added to invoice
                        </p>
                    </div>
                </div>

                {/* Последние запросы на изменения */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                        <h2 className="font-semibold text-slate-900">Recent Change Requests</h2>
                        <a
                            href="/requests"
                            className="text-sm font-medium text-blue-600 hover:text-blue-700"
                        >
                            View all ({requests.length}) →
                        </a>
                    </div>

                    <div className="divide-y divide-slate-200">
                        {requests.map((cr) => (
                            <div
                                key={cr.id}
                                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
                            >
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2.5">
                                        {cr.cr_number && (
                                            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-900 text-white">
                                                {cr.cr_number}
                                            </span>
                                        )}
                                        <span className="font-medium text-slate-900">
                                            {cr.title}
                                        </span>
                                    </div>
                                    <p className="text-sm text-slate-500 line-clamp-1">
                                        {cr.description}
                                    </p>
                                </div>

                                <div className="flex items-center gap-4 shrink-0">
                                    <div className="text-right">
                                        <div className="text-sm font-semibold text-slate-900">
                                            {cr.total_price != null
                                                ? formatCurrency(cr.total_price)
                                                : "TBD"}
                                        </div>
                                        <div className="text-xs text-slate-400">
                                            {cr.estimated_hours != null
                                                ? `${cr.estimated_hours} hrs`
                                                : "Unestimated"}
                                        </div>
                                    </div>
                                    <StatusBadge status={cr.status} />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </main>
        </div>
    );
}
