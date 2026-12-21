"use client";

import React, { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Box, Typography } from "@mui/material";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import PageContainer from "@/app/components/container/PageContainer";
import BlankCard from "@/app/components/shared/BlankCard";
import { usePermissions } from "@/hooks/usePermissions";
import { getVisibleSections } from "@/app/(DashboardLayout)/layout/vertical/sidebar/SectionItems";
import panels from "../../panels";

// Old addresses of tabs that moved into another tab: they open the new place.
const MOVED: Record<string, string> = {
  "commercial/survey-templates": "/system-admin/commercial/survey?section=templates",
  "commercial/survey-units": "/system-admin/commercial/survey?section=units",
  "commercial/nhf-rates": "/system-admin/commercial/survey?section=nhf",
};

// One System Administration screen; who can open it follows the tab rules in SectionItems.ts.
export default function SystemAdminPanelPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useParams<{ group: string; tab: string }>();
  const href = `/system-admin/${params?.group}/${params?.tab}`;
  const moved = MOVED[`${params?.group}/${params?.tab}`];
  useEffect(() => {
    if (moved) router.replace(moved);
  }, [moved, router]);
  const panel = panels[`${params?.group}/${params?.tab}`];

  const { permissions, loading } = usePermissions();
  const session = useSession();
  const user = session.data?.user as User & { company_id?: number | null; user_role_id?: number };
  const isAdmin = user?.user_role_id === 1;

  if (moved || session.status === "loading" || loading) return null;

  const tab = getVisibleSections(permissions, isAdmin)
    .flatMap((section) => section.menus)
    .flatMap((menu) => menu.tabs)
    .find((item) => item.href === href);

  const content = !panel ? (
    <Typography sx={{ p: 4 }} color="text.secondary">
      {t("Page not found")}
    </Typography>
  ) : !tab ? (
    <Typography sx={{ p: 4 }} color="text.secondary">
      {t("You don't have permission to view this page.")}
    </Typography>
  ) : (
    panel({
      companyId: Number(user?.company_id),
      isAdmin,
      onSaveSuccess: () => toast.success(t("Settings saved!")),
    })
  );

  return (
    <PageContainer title={tab?.title || "System Administration"} description="System Administration">
      <BlankCard
        sx={{
          // Fills the screen under the top bar and the tab row.
          height: "calc(100vh - 125px)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        <Box
          sx={{
            flex: 1,
            minHeight: 0,
            overflow: "auto",
            display: "flex",
            flexDirection: "column",
          }}
        >
          {content}
        </Box>
      </BlankCard>
    </PageContainer>
  );
}
