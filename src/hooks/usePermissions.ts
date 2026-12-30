import { useState, useEffect } from "react";
import { USER_PERMISSIONS_CHANGED_EVENT } from "@/lib/userPermissionsCache";
import { useSession } from "next-auth/react";
import { getUserPermissions, Permission } from "@/lib/permissions";
import { User } from "next-auth";

export function usePermissions() {
    const [permissions, setPermissions] = useState<Permission[]>([]);
    const [loading, setLoading] = useState(true);
    const { data: session, status } = useSession();

    const user = session?.user as User & {
        company_id?: string | null;
        id: number;
    };

    useEffect(() => {
        const fetchPermissions = async (showLoading = true) => {
            if (status === "loading") {
                setLoading(true);
                return;
            }

            if (!user?.id || !user?.company_id) {
                setPermissions([]);
                setLoading(false);
                return;
            }

            if (showLoading) setLoading(true);
            try {
                const perms = await getUserPermissions(
                    Number(user.id),
                    Number(user.company_id)
                );
                setPermissions(perms);
            } catch (error) {
                console.error("Error fetching permissions:", error);
                setPermissions([]);
            } finally {
                setLoading(false);
            }
        };

        fetchPermissions();
        const refresh = () => fetchPermissions(false);
        // a set changed in Permission Access: load the permissions again so the sidebar follows without a refresh
        window.addEventListener(USER_PERMISSIONS_CHANGED_EVENT, refresh);
        return () => window.removeEventListener(USER_PERMISSIONS_CHANGED_EVENT, refresh);
    }, [user?.id, user?.company_id, status]);

    return { permissions, loading };
}
