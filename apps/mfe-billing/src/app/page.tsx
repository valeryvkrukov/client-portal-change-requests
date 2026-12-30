import { supabase, type Project, type ChangeRequest } from "@portal/db";
import { Navbar } from "@portal/ui";
import { BillingWorkspace } from "@/components/BillingWorkspace";

export const dynamic = "force-dynamic";

export default async function BillingPage() {
    const { data: projects } = await supabase
        .from("projects")
        .select("*")
        .order("created_at", { ascending: true });

    const activeProject = projects?.[0] as Project | undefined;

    const { data: requestsData } = activeProject
        ? await supabase
              .from("change_requests")
              .select("*")
              .eq("project_id", activeProject.id)
              .in("status", ["approved", "done", "invoiced"])
              .order("cr_number", { ascending: true })
        : { data: [] };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            <Navbar activeZone="billing" />
            <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
                {activeProject ? (
                    <BillingWorkspace
                        project={activeProject}
                        initialRequests={(requestsData ?? []) as ChangeRequest[]}
                    />
                ) : (
                    <div className="p-6 bg-white rounded-xl border border-slate-200">
                        No project found.
                    </div>
                )}
            </main>
        </div>
    );
}
