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
import { compact } from "@/utils/theme/compactTokens";

// Tabs for the screens of the sidebar menu item the current page belongs to.
// Shown as a compact row right under the top bar (Header).
const SectionTabs = () => {
  const pathname = usePathname() ?? "/";
  const { t } = useTranslation();
  const { permissions } = usePermissions();
  const session = useSession();
  const user = session.data?.user as User & { user_role_id?: number };
  const isAdmin = user?.user_role_id === 1;

  const active = findActiveMenu(getVisibleSections(permissions, isAdmin), pathname);
  // No matching menu (e.g. a screen whose tab the user can't see): still draw the empty row,
  // so the header keeps its height and every screen lines up under it.
  const tabs = active?.menu.tabs ?? [];
  const activeTab = active?.tab;
  const activeIndex = activeTab ? tabs.indexOf(activeTab) : -1;

  return (
    <Box
      sx={{
        px: 2,
        borderBottom: 1,
        borderColor: "divider",
        borderRadius: "0 0 9px 9px",
        display: "flex",
        alignItems: "center",
        minWidth: 0,
      }}
    >
      {tabs.length > 0 ? (
        <Tabs
          value={activeIndex >= 0 ? activeIndex : false}
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
          sx={{
            // Row height stays 40px (+1px border): screens size themselves with --page-offset.
            minHeight: 40,
            minWidth: 0,
            flex: 1,
            // Client's design: the open tab is shown by its blue text only, no underline.
            "& .MuiTabs-indicator": { display: "none" },
            "& .MuiTabs-scrollButtons": { width: 28 },
          }}
        >
          {tabs.map((tab, index) => (
            <Tab
              key={`${tab.title}-${tab.href}`}
              value={index}
              label={t(tab.title)}
              component={Link}
              href={tab.href}
              sx={(theme) => ({
                minHeight: 40,
                minWidth: 90,
                px: 2,
                py: 0,
                textTransform: "none",
                fontSize: "0.875rem",
                fontWeight: compact.weight.medium,
                color: theme.palette.text.secondary,
                transition: theme.transitions.create(["color", "background-color"], {
                  duration: theme.transitions.duration.shortest,
                }),
                "&:hover": { color: theme.palette.primary.main, backgroundColor: theme.palette.primary.light },
                "&.Mui-selected": { color: theme.palette.primary.main },
              })}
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
