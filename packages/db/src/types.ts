export type UserRole = "studio" | "client";

export type ChangeRequestStatus =
    | "pending" // Client made request and is waiting for the studio's evaluation
    | "estimated" // Studio estimated task in hours and is waiting for client's decision
    | "approved" // Approved by client --> assigned CR-XX
    | "declined" // Declined by client
    | "done" // Project is done
    | "invoiced"; // Paid via Stripe or invoice including

export interface Project {
    id: string;
    name: string;
    client_name: string;
    client_email: string;
    hourly_rate: number;
    created_at: string;
}

export interface Attachment {
    name: string;
    url: string;
    size?: number;
}

export interface ChangeRequest {
    id: string;
    project_id: string;
    cr_number: string | null; // Generating when "Approve": "CR-01", "CR-02"...
    title: string;
    description: string;
    attachments: Attachment[];
    estimated_hours: number | null;
    total_price: number | null;
    status: ChangeRequestStatus;
    payment_method: "stripe" | "next_invoice" | null;
    created_at: string;
    approved_at: string | null;
}
