import { supabase, type Project, type ChangeRequest } from "@portal/db";
import { Navbar } from "@portal/ui";
import { RequestsWorkspace } from "@/components/RequestsWorkspace";

export const dynamic = "force-dynamic";

export default async function RequestsPage() {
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
              .order("created_at", { ascending: false })
        : { data: [] };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            <Navbar activeZone="requests" />
            <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
                {activeProject ? (
                    <RequestsWorkspace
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
