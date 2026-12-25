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

// Old addresses of screens that moved (System Administration is one Admin General menu now, as in the
// client's design): they open the new place.
const GENERAL = "/system-admin/admin/general?page=";
const MOVED: Record<string, string> = {
  "admin/notification": `${GENERAL}notifications`,
  "admin/clients": `${GENERAL}clients`,
  "admin/company-trades": "/system-admin/admin/trades?section=trades",
  "admin/trade-categories": "/system-admin/admin/trades?section=categories",
  "admin/remove-users": "/system-admin/admin/users?section=removed",
  "bookkeeper/general": `${GENERAL}working-hours`,
  "bookkeeper/shift": `${GENERAL}shifts`,
  "bookkeeper/shift-management": `${GENERAL}shift-management`,
  "bookkeeper/payroll": `${GENERAL}payroll-cycle`,
  "bookkeeper/rate-settings": `${GENERAL}pay-rates`,
  "bookkeeper/penalty-setting": `${GENERAL}penalty-settings`,
  "bookkeeper/bookkeeper-setting": `${GENERAL}work-before-billing`,
  "bookkeeper/expense-category": `${GENERAL}expense-categories`,
  "leaves/general": `${GENERAL}leave-limit`,
  "leaves/leaves": `${GENERAL}leave-categories`,
  "leaves/holiday": `${GENERAL}holidays`,
  "commercial/general": `${GENERAL}location-radius`,
  "commercial/role": `${GENERAL}roles`,
  "commercial/trades": `${GENERAL}kb-trades`,
  "commercial/task-categories": `${GENERAL}task-categories`,
  "commercial/sub-categories": `${GENERAL}sub-categories`,
  "commercial/project": "/system-admin/admin/project",
  "commercial/price-work": "/system-admin/admin/pricework?section=pricework",
  "commercial/survey": "/system-admin/admin/survey",
  "commercial/survey-templates": "/system-admin/admin/survey?section=templates",
  "commercial/survey-units": "/system-admin/admin/survey?section=units",
  "commercial/nhf-rates": "/system-admin/admin/pricework?section=nhf",
  "health-safety/hazards": "/system-admin/health-safety/settings?section=hazards",
  "health-safety/incident-types": "/system-admin/health-safety/settings?section=incident-types",
  "health-safety/threat-levels": "/system-admin/health-safety/settings?section=threat-levels",
  "procurement/product-permissions": "/apps/procurement/settings?section=product-permissions",
  "procurement/store-settings": "/apps/procurement/settings?section=store-access",
  "procurement/store-limit": "/apps/procurement/settings?section=store-limit",
  "procurement/units": "/apps/procurement/settings?section=units",
  "procurement/add-store": "/apps/procurement/settings?section=stores",
};

// One System Administration screen; who can open it follows the tab rules in SectionItems.ts.
export default function SystemAdminPanelPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useParams<{ group: string; tab: string }>();
  const href = `/system-admin/${params?.group}/${params?.tab}`;
  const moved = MOVED[`${params?.group}/${params?.tab}`];
  useEffect(() => {
    // a target without its own ?query keeps the old one (e.g. ?section=units on the Survey tab)
    if (moved) router.replace(moved.includes("?") ? moved : moved + window.location.search);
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
