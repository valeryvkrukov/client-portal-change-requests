"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { supabase, type UserRole, type Attachment } from "@portal/db";

// 1. Strict validation schemes (Zod)
const AttachmentSchema = z.object({
    name: z.string().min(1).max(200),
    url: z.string().url(),
    size: z
        .number()
        .max(5 * 1024 * 1024)
        .optional(), // 5 Mb limit
});

const CreateRequestSchema = z.object({
    projectId: z.string().uuid("Invalid project ID"),
    title: z.string().trim().min(5, "Title must be at least 5 characters").max(150),
    description: z.string().trim().min(10, "Description is too short").max(3000),
    attachments: z.array(AttachmentSchema).max(5).default([]),
});

const EstimateRequestSchema = z.object({
    crId: z.string().uuid("Invalid Change Request ID"),
    hours: z
        .number({ error: "Hours must be a number" })
        .min(0.5, "Minimum estimate is 0.5 hours")
        .max(1000, "Maximum estimate is 1000 hours"),
});

const DecisionSchema = z.object({
    crId: z.string().uuid(),
    decision: z.enum(["approved", "declined"]),
});

// 2. Server Role Guard (RBAC)
async function assertRole(requiredRole: UserRole): Promise<void> {
    const cookieStore = await cookies();
    const rawRole = cookieStore.get("portal_role")?.value;
    const currentRole: UserRole = rawRole === "studio" ? "studio" : "client";

    if (currentRole !== requiredRole) {
        throw new Error(`Forbidden: action requires '${requiredRole}' role.`);
    }
}

// 3. Protected Server Actions
export async function createChangeRequestAction(input: {
    projectId: string;
    title: string;
    description: string;
    attachments: Attachment[];
}) {
    await assertRole("client");

    const parsed = CreateRequestSchema.parse(input);

    const { error } = await supabase.from("change_requests").insert({
        project_id: parsed.projectId,
        title: parsed.title,
        description: parsed.description,
        attachments: parsed.attachments,
        status: "pending",
    });

    if (error) throw new Error(error.message);

    revalidatePath("/requests");

    return { ok: true };
}

export async function submitEstimateAction(input: { crId: string; hours: number }) {
    await assertRole("studio");

    const parsed = EstimateRequestSchema.parse(input);

    // Get CR and project price directly from DB
    const { data: cr, error: fetchError } = await supabase
        .from("change_requests")
        .select("id, status, project_id, projects(hourly_rate)")
        .eq("id", parsed.crId)
        .single();

    if (fetchError || !cr) throw new Error("Change Request not found.");

    if (cr.status !== "pending") {
        throw new Error("Only 'pending' requests can be estimated.");
    }

    const projectRecord = Array.isArray(cr.projects) ? cr.projects[0] : cr.projects;
    const hourlyRate = Number(projectRecord?.hourly_rate ?? 0);

    if (hourlyRate <= 0) throw new Error("Invalid project hourly rate.");

    // Server side price calculation
    const calculatedTotal = Number((parsed.hours * hourlyRate).toFixed(2));

    const { error: updateError } = await supabase
        .from("change_requests")
        .update({
            estimated_hours: parsed.hours,
            total_price: calculatedTotal,
            status: "estimated",
        })
        .eq("id", parsed.crId);

    if (updateError) throw new Error(updateError.message);

    revalidatePath("/requests");

    return { ok: true };
}

export async function decideChangeRequestAction(input: {
    crId: string;
    decision: "approved" | "declined";
}) {
    await assertRole("client");
    const parsed = DecisionSchema.parse(input);

    // Check for request has status is 'estimated'
    const { data: cr, error: fetchError } = await supabase
        .from("change_requests")
        .select("status")
        .eq("id", parsed.crId)
        .single();

    if (fetchError || !cr) throw new Error("Change Request not found.");

    if (cr.status !== "estimated") {
        throw new Error("Only estimated requests can be approved or declined.");
    }

    const { error: updateError } = await supabase
        .from("change_requests")
        .update({ status: parsed.decision })
        .eq("id", parsed.crId);

    if (updateError) throw new Error(updateError.message);

    revalidatePath("/requests");

    return { ok: true };
}

export async function markChangeRequestDoneAction(crId: string) {
    await assertRole("studio");

    const validId = z.string().uuid().parse(crId);

    const { data: cr, error: fetchError } = await supabase
        .from("change_requests")
        .select("status")
        .eq("id", validId)
        .single();

    if (fetchError || !cr) throw new Error("Change Request not found.");

    if (cr.status !== "approved") {
        throw new Error("Only approved requests can be marked as done.");
    }

    const { error: updateError } = await supabase
        .from("change_requests")
        .update({ status: "done" })
        .eq("id", validId);

    if (updateError) throw new Error(updateError.message);

    revalidatePath("/requests");

    return { ok: true };
}
