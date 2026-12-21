"use client";

import React from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { Box, ButtonBase, Typography } from "@mui/material";
import { usePermissions } from "@/hooks/usePermissions";
import { canAccessMenuItem } from "@/lib/permissions";
import { SettingsAccessProvider } from "./access";

const Templates = dynamic(() => import("./templates"), { ssr: false });
const Units = dynamic(() => import("./units"), { ssr: false });
const NhfRates = dynamic(() => import("./nhf-rates"), { ssr: false });

// The Survey tab of Commercial General: Survey Templates | Units (UOM) | NHF Rates (client's design, NHF kept here).
// Each section shows only with its own permission; the open one is kept in the address (?section=), so a refresh stays on it.
export const SURVEY_SETTINGS_SECTIONS = [
  { key: "templates", label: "Survey Templates", slug: "survey_settings_templates" },
  { key: "units", label: "Units (UOM)", slug: "survey_settings_units" },
  { key: "nhf", label: "NHF Rates", slug: "survey_settings_nhf_rates" },
] as const;
type SectionKey = (typeof SURVEY_SETTINGS_SECTIONS)[number]["key"];

const SurveySettingsTabs: React.FC<{ isAdmin: boolean }> = ({ isAdmin }) => {
  const router = useRouter();
  const params = useSearchParams();
  const { permissions, loading } = usePermissions();
  if (loading) return null;

  const sections = SURVEY_SETTINGS_SECTIONS.filter((s) => canAccessMenuItem({ slug: s.slug }, permissions, isAdmin));
  if (!sections.length) {
    return (
      <Typography sx={{ p: 4 }} color="text.secondary">
        You don&apos;t have permission to view this page.
      </Typography>
    );
  }
  const asked = params?.get("section") as SectionKey | null;
  const active = sections.find((s) => s.key === asked) ?? sections[0];
  const go = (key: SectionKey) => router.replace(`?section=${key}`, { scroll: false });

  return (
    <SettingsAccessProvider canEdit={isAdmin}>
      <Box sx={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
        {/* Section tabs: grey text, blue with a 2px blue line when open (client's .ca-pages) */}
        <Box
          role="tablist"
          aria-label="Survey settings"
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
                  // the open tab is 500, the others 400 (client's .ca-pages)
                  fontWeight: selected ? 500 : 400,
                  whiteSpace: "nowrap",
                  color: selected ? "primary.main" : "#777e89",
                  borderBottom: "2px solid",
                  borderColor: selected ? "primary.main" : "transparent",
                  mb: "-1px",
                  "&:hover": { bgcolor: "#f3f5f6" },
                }}
              >
                {s.label}
              </ButtonBase>
            );
          })}
        </Box>
        <Box sx={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }} key={active.key}>
          {active.key === "templates" ? <Templates /> : active.key === "units" ? <Units /> : <NhfRates />}
        </Box>
      </Box>
    </SettingsAccessProvider>
  );
};

export default SurveySettingsTabs;
