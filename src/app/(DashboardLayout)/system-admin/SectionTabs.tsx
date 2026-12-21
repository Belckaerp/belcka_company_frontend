"use client";

import React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Box, ButtonBase, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { usePermissions } from "@/hooks/usePermissions";
import { canAccessMenuItem } from "@/lib/permissions";

// A System Administration tab made of several screens (e.g. Pricework | NHF Rates), shown as text tabs
// like the client's .ca-pages. Each section shows only with its own permission; the open one is kept in
// the address (?section=), so a refresh stays on it.
export type PanelSection = {
  key: string;
  label: string;
  slug: string;
  render: () => React.ReactNode;
};

const SectionTabs: React.FC<{ sections: PanelSection[]; isAdmin: boolean; label: string }> = ({
  sections: all,
  isAdmin,
  label,
}) => {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { permissions, loading } = usePermissions();
  if (loading) return null;

  const sections = all.filter((s) => canAccessMenuItem({ slug: s.slug }, permissions, isAdmin));
  if (!sections.length) {
    return (
      <Typography sx={{ p: 4 }} color="text.secondary">
        {t("You don't have permission to view this page.")}
      </Typography>
    );
  }
  const active = sections.find((s) => s.key === params?.get("section")) ?? sections[0];
  const go = (key: string) => router.replace(`${pathname}?section=${key}`, { scroll: false });

  return (
    <Box sx={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
      {sections.length > 1 && (
        <Box
          role="tablist"
          aria-label={label}
          sx={{ display: "flex", gap: "8px", px: "14px", borderBottom: "1px solid #e0e3e6", overflowX: "auto", flexShrink: 0, scrollbarWidth: "none" }}
        >
          {sections.map((s) => {
            const selected = s.key === active.key;
            return (
              <ButtonBase
                key={s.key}
                role="tab"
                aria-selected={selected}
                onClick={() => go(s.key)}
                sx={{
                  minHeight: 43,
                  px: "16px",
                  fontSize: "0.85rem",
                  lineHeight: 1.5,
                  fontWeight: selected ? 500 : 400,
                  whiteSpace: "nowrap",
                  color: selected ? "primary.main" : "#777e89",
                  borderBottom: "2px solid",
                  borderColor: selected ? "primary.main" : "transparent",
                  mb: "-1px",
                  "&:hover": { bgcolor: "#f3f5f6" },
                }}
              >
                {t(s.label)}
              </ButtonBase>
            );
          })}
        </Box>
      )}
      <Box
        // lists sized with --page-offset fit under the 44px tab row (the card is 125px shorter than the screen)
        sx={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", ...(sections.length > 1 && { "--page-offset": "169px" }) }}
        key={active.key}
      >
        {active.render()}
      </Box>
    </Box>
  );
};

export default SectionTabs;
