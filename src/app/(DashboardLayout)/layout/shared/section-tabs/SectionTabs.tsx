"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Box, Tab, Tabs } from "@mui/material";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import { useTranslation } from "react-i18next";
import { usePermissions } from "@/hooks/usePermissions";
import {
  findActiveMenu,
  getVisibleSections,
} from "@/app/(DashboardLayout)/layout/vertical/sidebar/SectionItems";

// Tabs for the screens of the sidebar menu item the current page belongs to.
// inHeader: shown in the top bar (desktop), so the page has no separate tab row.
const SectionTabs = ({ inHeader = false }: { inHeader?: boolean }) => {
  const pathname = usePathname() ?? "/";
  const { t } = useTranslation();
  const { permissions } = usePermissions();
  const session = useSession();
  const user = session.data?.user as User & { user_role_id?: number };
  const isAdmin = user?.user_role_id === 1;

  const active = findActiveMenu(getVisibleSections(permissions, isAdmin), pathname);
  if (!active) return null;

  const { menu, tab: activeTab } = active;
  const activeIndex = activeTab ? menu.tabs.indexOf(activeTab) : -1;

  return (
    <Box
      sx={{
        ...(inHeader
          ? { flex: 1, alignSelf: "stretch" }
          : { mb: 2, borderBottom: 1, borderColor: "divider" }),
        display: "flex",
        alignItems: "center",
        minWidth: 0,
      }}
    >
      {menu.tabs.length > 0 ? (
        <Tabs
          value={activeIndex >= 0 ? activeIndex : false}
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
          sx={{
            minHeight: 40,
            minWidth: 0,
            flex: 1,
            ...(inHeader && { alignSelf: "stretch", "& .MuiTabs-flexContainer": { height: "100%" } }),
          }}
        >
          {menu.tabs.map((tab, index) => (
            <Tab
              key={`${tab.title}-${tab.href}`}
              value={index}
              label={t(tab.title)}
              component={Link}
              href={tab.href}
              sx={{ minHeight: 40, textTransform: "none", fontWeight: 500, fontSize: "0.875rem" }}
            />
          ))}
        </Tabs>
      ) : (
        <Box sx={{ minHeight: 40 }} />
      )}
    </Box>
  );
};

export default SectionTabs;
