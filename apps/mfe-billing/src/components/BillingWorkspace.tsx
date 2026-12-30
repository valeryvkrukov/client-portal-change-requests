"use client";

import { useEffect, useState } from "react";
import { supabase, formatCurrency, type Project, type ChangeRequest } from "@portal/db";
import { StatusBadge } from "@portal/ui";
import { downloadChangeRequestPdf } from "@/lib/generateCrPdf";

interface Props {
    project: Project;
    initialRequests: ChangeRequest[];
}

export function BillingWorkspace({ project, initialRequests }: Props) {
    const [requests, setRequests] = useState<ChangeRequest[]>(initialRequests);
    const [processingId, setProcessingId] = useState<string | null>(null);
    const [bannerMessage, setBannerMessage] = useState<string | null>(null);

    async function refreshRequests() {
        const { data } = await supabase
            .from("change_requests")
            .select("*")
            .eq("project_id", project.id)
            .in("status", ["approved", "done", "invoiced"])
            .order("cr_number", { ascending: true });

        if (data) setRequests(data as ChangeRequest[]);
    }

    // Handle return after Stripe payment (or demo pay)
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const paidCrId = params.get("paid_cr");

        if (paidCrId) {
            supabase
                .from("change_requests")
                .update({ status: "invoiced", payment_method: "stripe" })
                .eq("id", paidCrId)
                .then(async () => {
                    await refreshRequests();
                    setBannerMessage(
                        "Payment confirmed! Change Request marked as Invoiced & Paid."
                    );
                    window.history.replaceState({}, "", "/billing");
                });
        }
    }, []);

    // Pay via Stripe Checkout
    async function handleStripePay(cr: ChangeRequest) {
        setProcessingId(cr.id);

        try {
            const res = await fetch("/billing/api/checkout", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    crId: cr.id,
                    crNumber: cr.cr_number,
                    title: cr.title,
                    amount: cr.total_price,
                    projectName: project.name,
                }),
            });

            const data = await res.json();
            if (data.url) {
                window.location.href = data.url;
            } else if (data.redirectUrl) {
                window.location.href = data.redirectUrl;
            } else if (data.error) {
                alert("Stripe error: " + data.error);
            }
        } finally {
            setProcessingId(null);
        }
    }

    // Include to the next regular invoice (Add to Next Invoice)
    async function handleAddToNextInvoice(crId: string) {
        setProcessingId(crId);

        const { error } = await supabase
            .from("change_requests")
            .update({ status: "invoiced", payment_method: "next_invoice" })
            .eq("id", crId);

        if (!error) {
            await refreshRequests();
            setBannerMessage("Added to next scheduled invoice.");
        }

        setProcessingId(null);
    }

    const totalApprovedAndDone = requests
        .filter((r) => r.status === "approved" || r.status === "done")
        .reduce((sum, r) => sum + Number(r.total_price ?? 0), 0);

    const totalInvoiced = requests
        .filter((r) => r.status === "invoiced")
        .reduce((sum, r) => sum + Number(r.total_price ?? 0), 0);

    return (
        <div className="space-y-6">
            {bannerMessage && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between">
                    <span>✓ {bannerMessage}</span>
                    <button
                        type="button"
                        onClick={() => setBannerMessage(null)}
                        className="text-xs font-semibold underline cursor-pointer"
                    >
                        Dismiss
                    </button>
                </div>
            )}

            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full mb-2">
                        MFE Zone 2 • /billing
                    </div>
                    <h1 className="text-xl font-bold text-slate-900">
                        Approved Specifications, PDFs & Payments
                    </h1>
                    <p className="text-sm text-slate-500 mt-0.5">
                        Download signed{" "}
                        <span className="font-mono font-semibold text-slate-700">CR-XX.pdf</span>{" "}
                        documents or settle approved scope changes via Stripe.
                    </p>
                </div>
                <div className="flex gap-4">
                    <div className="bg-slate-50 px-4 py-2.5 rounded-lg border border-slate-200">
                        <div className="text-xs text-slate-500">Unbilled Approved</div>
                        <div className="text-lg font-bold text-emerald-600">
                            {formatCurrency(totalApprovedAndDone)}
                        </div>
                    </div>
                    <div className="bg-slate-50 px-4 py-2.5 rounded-lg border border-slate-200">
                        <div className="text-xs text-slate-500">Invoiced Total</div>
                        <div className="text-lg font-bold text-slate-900">
                            {formatCurrency(totalInvoiced)}
                        </div>
                    </div>
                </div>
            </div>

            {/* Table/Cards approved CR */}
            <div className="space-y-4">
                {requests.length === 0 ? (
                    <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                        No approved Change Requests yet. Go to{" "}
                        <a href="/requests" className="text-blue-600 underline">
                            Change Requests
                        </a>{" "}
                        to approve an estimate first.
                    </div>
                ) : (
                    requests.map((cr) => (
                        <div
                            key={cr.id}
                            className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                        >
                            <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2.5">
                                    <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded bg-slate-900 text-white">
                                        {cr.cr_number}
                                    </span>
                                    <h3 className="text-base font-semibold text-slate-900">
                                        {cr.title}
                                    </h3>
                                    <StatusBadge status={cr.status} />
                                </div>
                                <p className="text-xs text-slate-500">
                                    {cr.estimated_hours} hrs @ {formatCurrency(project.hourly_rate)}
                                    /hr •{" "}
                                    <span className="font-semibold text-slate-800">
                                        {formatCurrency(cr.total_price)}
                                    </span>
                                    {cr.payment_method && (
                                        <span className="ml-2 text-slate-400">
                                            (Method:{" "}
                                            {cr.payment_method === "stripe"
                                                ? "Stripe Card"
                                                : "Next Monthly Invoice"}
                                            )
                                        </span>
                                    )}
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                                {/* Download PDF */}
                                <button
                                    type="button"
                                    onClick={() => downloadChangeRequestPdf(project, cr)}
                                    className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors cursor-pointer"
                                >
                                    ↓ Download {cr.cr_number}.pdf
                                </button>

                                {/* Pay buttons for unpaid CR */}
                                {cr.status !== "invoiced" && (
                                    <>
                                        <button
                                            type="button"
                                            disabled={processingId === cr.id}
                                            onClick={() => handleAddToNextInvoice(cr.id)}
                                            className="px-3.5 py-2 rounded-lg border border-slate-300 bg-slate-50 text-slate-700 text-xs font-medium hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                                        >
                                            Add to Next Invoice
                                        </button>

                                        <button
                                            type="button"
                                            disabled={processingId === cr.id}
                                            onClick={() => handleStripePay(cr)}
                                            className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                                        >
                                            {processingId === cr.id
                                                ? "Redirecting..."
                                                : "Pay with Stripe →"}
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
