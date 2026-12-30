import { jsPDF } from "jspdf";
import { formatCurrency, type Project, type ChangeRequest } from "@portal/db";

export function downloadChangeRequestPdf(project: Project, cr: ChangeRequest) {
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const docCode = cr.cr_number || "CR-DRAFT";

    doc.setFillColor(15, 23, 42); // slate-900
    doc.rect(0, 0, 595, 90, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.text("CHANGE REQUEST SPECIFICATION", 40, 42);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(148, 163, 184); // slate-400
    doc.text(`Document ID: ${docCode}  |  Generated via ScopeFlow Portal`, 40, 64);

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("PROJECT DETAILS", 40, 125);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`Project: ${project.name}`, 40, 145);
    doc.text(`Client: ${project.client_name} (${project.client_email})`, 40, 162);
    doc.text(`Contract Hourly Rate: ${formatCurrency(project.hourly_rate)}/hr`, 40, 179);

    doc.text(`Status: ${cr.status.toUpperCase()}`, 360, 145);
    doc.text(
        `Approved Date: ${
            cr.approved_at ? new Date(cr.approved_at).toLocaleDateString("en-US") : "Pending"
        }`,
        360,
        162
    );

    doc.setDrawColor(226, 232, 240);
    doc.line(40, 198, 555, 198);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text(`${docCode}: ${cr.title}`, 40, 225);

    const splitDescription = doc.splitTextToSize(cr.description, 515);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);
    doc.text(splitDescription, 40, 248);

    const afterDescY = 248 + splitDescription.length * 14 + 25;

    doc.setFillColor(248, 250, 252);
    doc.rect(40, afterDescY, 515, 70, "F");
    doc.setDrawColor(203, 213, 225);
    doc.rect(40, afterDescY, 515, 70, "S");

    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("ESTIMATED EFFORT", 58, afterDescY + 26);
    doc.text("HOURLY RATE", 230, afterDescY + 26);
    doc.text("TOTAL APPROVED AMOUNT", 380, afterDescY + 26);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(12);
    doc.text(`${cr.estimated_hours ?? 0} hrs`, 58, afterDescY + 48);
    doc.text(`${formatCurrency(project.hourly_rate)}/hr`, 230, afterDescY + 48);

    doc.setFont("helvetica", "bold");
    doc.setTextColor(5, 150, 105); // emerald-600
    doc.text(formatCurrency(cr.total_price), 380, afterDescY + 48);

    const signY = afterDescY + 115;

    doc.setTextColor(100, 116, 139);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(
        "Electronic Sign-Off: This Change Request was digitally approved by the client inside the ScopeFlow Client Portal.",
        40,
        signY
    );

    doc.save(`${docCode}.pdf`);
}
