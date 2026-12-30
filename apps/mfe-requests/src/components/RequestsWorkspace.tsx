"use client";

import { useState } from "react";
import {
    supabase,
    formatCurrency,
    type Project,
    type ChangeRequest,
    type Attachment,
} from "@portal/db";
import { StatusBadge, usePortalRole } from "@portal/ui";
import {
    createChangeRequestAction,
    submitEstimateAction,
    decideChangeRequestAction,
    markChangeRequestDoneAction,
} from "@/app/actions";

const ALLOWED_MIME_TYPES = [
    "image/png",
    "image/jpeg",
    "image/webp",
    "application/pdf",
    "text/plain",
];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 Mb limit

interface Props {
    project: Project;
    initialRequests: ChangeRequest[];
}

export function RequestsWorkspace({ project, initialRequests }: Props) {
    const { role } = usePortalRole();
    const [requests, setRequests] = useState<ChangeRequest[]>(initialRequests);
    const [loadingId, setLoadingId] = useState<string | null>(null);

    // Request creating form state (Client View)
    const [showNewForm, setShowNewForm] = useState(false);
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [files, setFiles] = useState<FileList | null>(null);
    const [submitting, setSubmitting] = useState(false);

    // Hours input state for each CR (Studio Team)
    const [hoursInput, setHoursInput] = useState<Record<string, string>>({});

    // Refresh list from DB after any action
    async function refreshRequests() {
        const { data } = await supabase
            .from("change_requests")
            .select("*")
            .eq("project_id", project.id)
            .order("created_at", { ascending: false });

        if (data) setRequests(data as ChangeRequest[]);
    }

    // 1. Client: creating new Change Request + uploading files
    async function handleCreateRequest(e: React.FormEvent) {
        e.preventDefault();

        if (!title.trim() || !description.trim()) return;

        setSubmitting(true);

        try {
            const uploadedAttachments: Attachment[] = [];

            if (files && files.length > 0) {
                for (const file of Array.from(files)) {
                    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
                        throw new Error(
                            `Unsupported file type: ${file.name}. Allowed: PNG, JPG, WEBP, PDF, TXT.`
                        );
                    }

                    if (file.size > MAX_FILE_SIZE_BYTES) {
                        throw new Error(`File ${file.name} exceeds 5MB limit.`);
                    }

                    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
                    const filePath = `${project.id}/${Date.now()}-${safeName}`;
                    const { error: uploadError } = await supabase.storage
                        .from("cr-attachments")
                        .upload(filePath, file);

                    if (uploadError) throw new Error(uploadError.message);

                    const { data: publicUrlData } = supabase.storage
                        .from("cr-attachments")
                        .getPublicUrl(filePath);

                    uploadedAttachments.push({
                        name: file.name,
                        url: publicUrlData.publicUrl,
                        size: file.size,
                    });
                }
            }

            await createChangeRequestAction({
                projectId: project.id,
                title,
                description,
                attachments: uploadedAttachments,
            });

            setTitle("");
            setDescription("");
            setFiles(null);
            setShowNewForm(false);

            await refreshRequests();
        } catch (err) {
            alert("Error creating request: " + (err as Error).message);
        } finally {
            setSubmitting(false);
        }
    }

    // 2. Studio: send estime in hours (price calculated on the server side only)
    async function handleSendEstimate(cr: ChangeRequest) {
        const rawHours = parseFloat(hoursInput[cr.id] ?? "");

        if (isNaN(rawHours) || rawHours <= 0) {
            alert("Please enter valid hours greater than 0");
            return;
        }

        setLoadingId(cr.id);

        try {
            await submitEstimateAction({ crId: cr.id, hours: rawHours });
            await refreshRequests();
        } catch (err) {
            alert((err as Error).message);
        } finally {
            setLoadingId(null);
        }
    }

    // 3. Client: Approve or Decline via Server Action
    async function handleClientDecision(crId: string, decision: "approved" | "declined") {
        setLoadingId(crId);

        try {
            await decideChangeRequestAction({ crId, decision });
            await refreshRequests();
        } catch (err) {
            alert((err as Error).message);
        } finally {
            setLoadingId(null);
        }
    }

    // 4. Studio: marked 'done' via Server Action
    async function handleMarkDone(crId: string) {
        setLoadingId(crId);

        try {
            await markChangeRequestDoneAction(crId);
            await refreshRequests();
        } catch (err) {
            alert((err as Error).message);
        } finally {
            setLoadingId(null);
        }
    }

    return (
        <div className="space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <div className="inline-flex items-center gap-2 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full mb-2">
                        MFE Zone 1 • /requests
                    </div>
                    <h1 className="text-xl font-bold text-slate-900">
                        Change Requests — {project.name}
                    </h1>
                    <p className="text-sm text-slate-500 mt-0.5">
                        Active Role:{" "}
                        <span className="font-semibold text-slate-800 uppercase">{role}</span> •
                        Standard Rate:{" "}
                        <span className="font-medium">
                            {formatCurrency(project.hourly_rate)}/hr
                        </span>
                    </p>
                </div>

                {role === "client" ? (
                    <button
                        type="button"
                        onClick={() => setShowNewForm(!showNewForm)}
                        className="px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                        {showNewForm ? "Cancel" : "+ New Change Request"}
                    </button>
                ) : (
                    <div className="text-xs text-slate-500 bg-slate-100 px-3 py-2 rounded-lg border border-slate-200">
                        Switch to <strong>Client View</strong> in header to submit or approve
                        requests
                    </div>
                )}
            </div>

            {role === "client" && showNewForm && (
                <form
                    onSubmit={handleCreateRequest}
                    className="bg-white rounded-xl border border-slate-300 p-6 shadow-sm space-y-4"
                >
                    <h2 className="text-base font-semibold text-slate-900">
                        Submit a New Scope Change Request
                    </h2>
                    <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                            Request Title *
                        </label>
                        <input
                            type="text"
                            required
                            placeholder="e.g., Add Slack webhook notifications for new enterprise leads"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:border-slate-900"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                            Detailed Description & Acceptance Criteria *
                        </label>
                        <textarea
                            required
                            rows={3}
                            placeholder="Describe what needs to be changed or built..."
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:border-slate-900"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                            Attachments (Mockups, Specs, Screenshots — optional)
                        </label>
                        <input
                            type="file"
                            multiple
                            onChange={(e) => setFiles(e.target.files)}
                            className="block w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-slate-300 file:text-xs file:font-medium file:bg-slate-50 file:text-slate-700 hover:file:bg-slate-100"
                        />
                    </div>
                    <div className="flex justify-end gap-3 pt-2">
                        <button
                            type="button"
                            onClick={() => setShowNewForm(false)}
                            className="px-4 py-2 rounded-lg border border-slate-300 text-sm text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="px-5 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                        >
                            {submitting ? "Submitting..." : "Submit Request for Estimate"}
                        </button>
                    </div>
                </form>
            )}

            <div className="space-y-4">
                {requests.map((cr) => {
                    const typedHours = parseFloat(hoursInput[cr.id] ?? "");
                    const previewPrice =
                        !isNaN(typedHours) && typedHours > 0
                            ? typedHours * Number(project.hourly_rate)
                            : 0;

                    return (
                        <div
                            key={cr.id}
                            className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4"
                        >
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                                <div className="space-y-1.5">
                                    <div className="flex flex-wrap items-center gap-2.5">
                                        {cr.cr_number ? (
                                            <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded bg-slate-900 text-white">
                                                {cr.cr_number}
                                            </span>
                                        ) : (
                                            <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-500 border border-slate-200">
                                                UNASSIGNED
                                            </span>
                                        )}
                                        <h3 className="text-base font-semibold text-slate-900">
                                            {cr.title}
                                        </h3>
                                        <StatusBadge status={cr.status} />
                                    </div>

                                    <p className="text-sm text-slate-600">{cr.description}</p>

                                    {cr.attachments && cr.attachments.length > 0 && (
                                        <div className="flex flex-wrap gap-2 pt-1">
                                            {cr.attachments.map((att, idx) => (
                                                <a
                                                    key={idx}
                                                    href={att.url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="inline-flex items-center gap-1.5 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-1 rounded-md border border-slate-200"
                                                >
                                                    📎 {att.name}
                                                </a>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* Price block */}
                                <div className="sm:text-right shrink-0 bg-slate-50 px-4 py-2.5 rounded-lg border border-slate-200">
                                    <div className="text-xs text-slate-500">Estimated Cost</div>
                                    <div className="text-lg font-bold text-slate-900">
                                        {cr.total_price != null
                                            ? formatCurrency(cr.total_price)
                                            : "Pending"}
                                    </div>
                                    <div className="text-xs text-slate-400">
                                        {cr.estimated_hours != null
                                            ? `${cr.estimated_hours} hrs @ ${formatCurrency(project.hourly_rate)}/hr`
                                            : "Awaiting studio quote"}
                                    </div>
                                </div>
                            </div>

                            {/* Context actions depending on role and status */}

                            {/* 1. Studio evaluates pending-request */}
                            {role === "studio" && cr.status === "pending" && (
                                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-center gap-2.5 text-sm">
                                        <label className="text-xs font-medium text-slate-700">
                                            Estimate Hours:
                                        </label>
                                        <input
                                            type="number"
                                            step="0.5"
                                            min="0.5"
                                            placeholder="e.g. 4.5"
                                            value={hoursInput[cr.id] ?? ""}
                                            onChange={(e) =>
                                                setHoursInput((prev) => ({
                                                    ...prev,
                                                    [cr.id]: e.target.value,
                                                }))
                                            }
                                            className="w-28 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                                        />
                                        <span className="text-xs font-semibold text-emerald-700">
                                            = {formatCurrency(previewPrice)}
                                        </span>
                                    </div>

                                    <button
                                        type="button"
                                        disabled={loadingId === cr.id}
                                        onClick={() => handleSendEstimate(cr)}
                                        className="px-4 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                                    >
                                        {loadingId === cr.id
                                            ? "Sending..."
                                            : "Send Estimate to Client"}
                                    </button>
                                </div>
                            )}

                            {/* 2. Client approve/decline estimated-request */}
                            {role === "client" && cr.status === "estimated" && (
                                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                                    <p className="text-xs text-slate-500">
                                        Approving automatically assigns a sequential{" "}
                                        <strong className="text-slate-900">CR-XX</strong> ID and
                                        generates a PDF sign-off.
                                    </p>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            disabled={loadingId === cr.id}
                                            onClick={() => handleClientDecision(cr.id, "declined")}
                                            className="px-3.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-xs font-medium hover:bg-rose-100 cursor-pointer"
                                        >
                                            Decline
                                        </button>
                                        <button
                                            type="button"
                                            disabled={loadingId === cr.id}
                                            onClick={() => handleClientDecision(cr.id, "approved")}
                                            className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 cursor-pointer"
                                        >
                                            {loadingId === cr.id
                                                ? "Approving..."
                                                : "✓ Approve & Assign CR-ID"}
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* 3. Studio change status to approved or done */}
                            {role === "studio" && cr.status === "approved" && (
                                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                                    <span className="text-xs text-slate-500">
                                        Approved by client — ready for engineering delivery
                                    </span>
                                    <button
                                        type="button"
                                        disabled={loadingId === cr.id}
                                        onClick={() => handleMarkDone(cr.id)}
                                        className="px-4 py-1.5 rounded-lg bg-purple-600 text-white text-xs font-medium hover:bg-purple-700 disabled:opacity-50 cursor-pointer"
                                    >
                                        {loadingId === cr.id ? "Updating..." : "✓ Mark as Done"}
                                    </button>
                                </div>
                            )}

                            {/* 4. Link to MFE Billing after Approve / Done */}
                            {(cr.status === "approved" ||
                                cr.status === "done" ||
                                cr.status === "invoiced") && (
                                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                                    <span className="text-slate-500">
                                        Document ID:{" "}
                                        <strong className="text-slate-800">{cr.cr_number}</strong>
                                    </span>
                                    <a
                                        href="/billing"
                                        className="font-medium text-blue-600 hover:text-blue-700"
                                    >
                                        Download {cr.cr_number}.pdf or Pay in Billing →
                                    </a>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
