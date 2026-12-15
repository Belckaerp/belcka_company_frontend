"use client";

import React from "react";
import { useParams } from "next/navigation";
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

// One System Administration screen; who can open it follows the tab rules in SectionItems.ts.
export default function SystemAdminPanelPage() {
  const { t } = useTranslation();
  const params = useParams<{ group: string; tab: string }>();
  const href = `/system-admin/${params?.group}/${params?.tab}`;
  const panel = panels[`${params?.group}/${params?.tab}`];

  const { permissions, loading } = usePermissions();
  const session = useSession();
  const user = session.data?.user as User & { company_id?: number | null; user_role_id?: number };
  const isAdmin = user?.user_role_id === 1;

  if (session.status === "loading" || loading) return null;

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
      onSaveSuccess: () => toast.success(t("Settings saved!")),
    })
  );

  return (
    <PageContainer title={tab?.title || "System Administration"} description="System Administration">
      <BlankCard
        sx={{
          // Fills the screen under the top bar (desktop: tabs are in the top bar; below lg they have their own row).
          height: { xs: "calc(100vh - 150px)", lg: "calc(100vh - 90px)" },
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
