"use client";

import { useEffect, useState } from "react";
import type { UserRole } from "@portal/db";

const COOKIE_NAME = "portal_role";

export function getRoleFromCookie(): UserRole {
    if (typeof document === "undefined") return "client";

    const match = document.cookie.match(new RegExp(`(?:^|; )${COOKIE_NAME}=([^;]*)`));
    const value = match ? decodeURIComponent(match[1]) : null;

    return value === "studio" ? "studio" : "client";
}

export function setRoleCookie(role: UserRole) {
    if (typeof document === "undefined") return;

    document.cookie = `${COOKIE_NAME}=${role}; path=/; max-age=31536000; SameSite=Lax`;

    window.dispatchEvent(new CustomEvent<UserRole>("portal-role-change", { detail: role }));
}

export function usePortalRole() {
    const [role, setRole] = useState<UserRole>("client");

    useEffect(() => {
        setRole(getRoleFromCookie());

        const handler = (e: Event) => {
            const customEvent = e as CustomEvent<UserRole>;
            setRole(customEvent.detail);
        };

        window.addEventListener("portal-role-change", handler);

        return () => window.removeEventListener("portal-role-change", handler);
    }, []);

    const updateRole = (nextRole: UserRole) => {
        setRoleCookie(nextRole);
        setRole(nextRole);
    };

    return { role, setRole: updateRole };
}
