import type { ChangeRequestStatus } from "@portal/db";

const STATUS_STYLES: Record<ChangeRequestStatus, { label: string; classes: string }> = {
    pending: {
        label: "Pending Estimate",
        classes: "bg-amber-50 text-amber-700 border-amber-200",
    },
    estimated: {
        label: "Awaiting Approval",
        classes: "bg-blue-50 text-blue-700 border-blue-200",
    },
    approved: {
        label: "Approved",
        classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    declined: {
        label: "Declined",
        classes: "bg-rose-50 text-rose-700 border-rose-200",
    },
    done: {
        label: "Done",
        classes: "bg-purple-50 text-purple-700 border-purple-200",
    },
    invoiced: {
        label: "Invoiced & Paid",
        classes: "bg-slate-100 text-slate-700 border-slate-300",
    },
};

export function StatusBadge({ status }: { status: ChangeRequestStatus }) {
    const config = STATUS_STYLES[status] ?? STATUS_STYLES.pending;

    return (
        <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${config.classes}`}
        >
            {config.label}
        </span>
    );
}
