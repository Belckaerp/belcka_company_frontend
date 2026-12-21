"use client";

import React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Box, ButtonBase, Typography } from "@mui/material";
import { IconChevronRight } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { usePermissions } from "@/hooks/usePermissions";
import { canAccessMenuItem } from "@/lib/permissions";
import { GENERAL_GROUPS } from "./generalPages";

const LINE = "#e0e3e6";
const MUTED = "#777e89";
// Height of the "General settings" heading, so lists sized with --page-offset fit under it.
const HEADER_HEIGHT = 66;

// System Administration › Admin General › General (client's design): a "General settings" heading, a left menu of
// pages in groups, and the open page on the right. The open page is kept in the address (?page=).
const AdminGeneral: React.FC<{ isAdmin: boolean; pages: Record<string, () => React.ReactNode> }> = ({ isAdmin, pages }) => {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { permissions, loading } = usePermissions();
  if (loading) return null;

  const groups = GENERAL_GROUPS.map((group) => ({
    ...group,
    pages: group.pages.filter((p) => pages[p.key] && canAccessMenuItem({ slug: p.slug }, permissions, isAdmin)),
  })).filter((group) => group.pages.length > 0);
  const all = groups.flatMap((g) => g.pages);
  if (!all.length) {
    return (
      <Typography sx={{ p: 4 }} color="text.secondary">
        {t("You don't have permission to view this page.")}
      </Typography>
    );
  }
  const active = all.find((p) => p.key === params?.get("page")) ?? all[0];
  const go = (key: string) => router.replace(`${pathname}?page=${key}`, { scroll: false });

  return (
    <Box sx={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
      <Box sx={{ height: HEADER_HEIGHT, px: "22px", display: "flex", alignItems: "center", borderBottom: `1px solid ${LINE}`, flexShrink: 0 }}>
        <Typography component="h2" sx={{ fontSize: "1.36rem", fontWeight: 600, letterSpacing: "-.025em", color: "#11142d" }}>
          {t("General settings")}
        </Typography>
      </Box>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "195px minmax(0,1fr)", lg: "250px minmax(0,1fr)" }, flex: 1, minHeight: 0 }}>
        <Box component="nav" aria-label={t("General settings categories")} sx={{ overflow: "auto", p: "15px 10px", borderRight: `1px solid ${LINE}` }}>
          {groups.map((group, i) => (
            <Box component="section" key={group.title} sx={{ mt: i ? "19px" : 0 }}>
              <Typography
                component="h3"
                sx={{ px: "10px", pb: "7px", fontSize: ".73rem", textTransform: "uppercase", letterSpacing: ".4px", color: MUTED, fontWeight: 500 }}
              >
                {t(group.title)}
              </Typography>
              {group.pages.map((p) => {
                const selected = p.key === active.key;
                const Icon = p.icon;
                return (
                  <ButtonBase
                    key={p.key}
                    aria-current={selected ? "page" : undefined}
                    onClick={() => go(p.key)}
                    sx={{
                      width: "100%",
                      display: "flex",
                      gap: "10px",
                      alignItems: "center",
                      justifyContent: "flex-start",
                      p: { xs: "9px 8px", lg: "10px" },
                      minHeight: 38,
                      my: "2px",
                      borderRadius: "7px",
                      textAlign: "left",
                      fontSize: { xs: ".78rem", lg: ".85rem" },
                      fontWeight: selected ? 500 : 400,
                      color: selected ? "primary.main" : "#11142d",
                      bgcolor: selected ? "primary.light" : "transparent",
                      "& > svg": { color: selected ? "primary.main" : MUTED, flexShrink: 0 },
                      "&:hover": { bgcolor: selected ? "primary.light" : "#f3f5f6" },
                    }}
                  >
                    <Icon size={17} />
                    <Box component="span" sx={{ flex: 1, minWidth: 0 }}>
                      {t(p.title)}
                    </Box>
                    <Box component={IconChevronRight} size={15} sx={{ opacity: 0.5, display: { xs: "none", lg: "block" } }} />
                  </ButtonBase>
                );
              })}
            </Box>
          ))}
        </Box>
        <Box
          key={active.key}
          sx={{
            display: "flex",
            flexDirection: "column",
            minWidth: 0,
            minHeight: 0,
            overflow: "auto",
            // the System Administration card is 125px shorter than the screen; the heading takes the rest
            "--page-offset": `${125 + HEADER_HEIGHT}px`,
          }}
        >
          {pages[active.key]()}
        </Box>
      </Box>
    </Box>
  );
};

export default AdminGeneral;
