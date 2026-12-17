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
  if (!active) return null;

  const { menu, tab: activeTab } = active;
  const activeIndex = activeTab ? menu.tabs.indexOf(activeTab) : -1;

  return (
    <Box
      sx={{
        px: 2,
        borderBottom: 1,
        borderColor: "divider",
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
            // Row height stays 40px (+1px border): screens size themselves with --page-offset.
            minHeight: 40,
            minWidth: 0,
            flex: 1,
            "& .MuiTabs-indicator": { height: 2, borderRadius: "2px 2px 0 0" },
            "& .MuiTabs-scrollButtons": { width: 28 },
          }}
        >
          {menu.tabs.map((tab, index) => (
            <Tab
              key={`${tab.title}-${tab.href}`}
              value={index}
              label={t(tab.title)}
              component={Link}
              href={tab.href}
              sx={(theme) => ({
                minHeight: 40,
                minWidth: 0,
                px: 1.5,
                py: 0,
                mr: 0.5,
                textTransform: "none",
                fontSize: compact.font.body,
                fontWeight: compact.weight.medium,
                color: theme.palette.text.secondary,
                transition: theme.transitions.create("color", {
                  duration: theme.transitions.duration.shortest,
                }),
                "&:hover": { color: theme.palette.text.primary },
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
