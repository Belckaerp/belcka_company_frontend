"use client";

import React from "react";
import { Box, Button, CircularProgress, Typography } from "@mui/material";
import type { SxProps, Theme } from "@mui/material/styles";

/**
 * Shared look for settings screens (System Administration tabs): sections fill the card width with the same
 * 24px padding as other screens, grouped in bordered sections, and an optional Save bar fixed to the bottom.
 */

type PageProps = {
  children: React.ReactNode;
  /** Bottom bar, usually <SettingsSaveButton />. Stays visible while the content scrolls. */
  footer?: React.ReactNode;
  /** Full width by default, like list screens. */
  maxWidth?: number | string;
};

export function SettingsPage({ children, footer, maxWidth = "none" }: PageProps) {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0, flex: 1 }}>
      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", px: 3, py: 2.5 }}>
        <Box sx={{ maxWidth, display: "flex", flexDirection: "column", gap: 2 }}>{children}</Box>
      </Box>
      {footer && (
        <Box
          sx={{
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            gap: 1,
            px: 3,
            py: 1.5,
            borderTop: 1,
            borderColor: "divider",
            bgcolor: "background.paper",
          }}
        >
          {footer}
        </Box>
      )}
    </Box>
  );
}

type SectionProps = {
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** Shown on the right of the title, e.g. an on/off switch or an Add button. */
  action?: React.ReactNode;
  children?: React.ReactNode;
  sx?: SxProps<Theme>;
};

export function SettingsSection({ title, description, action, children, sx }: SectionProps) {
  const hasHeader = Boolean(title || description || action);
  return (
    <Box
      sx={[
        { border: 1, borderColor: "divider", borderRadius: 2, bgcolor: "background.paper", overflow: "hidden" },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {hasHeader && (
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
            px: 2.5,
            py: 1.5,
            bgcolor: "grey.50",
            borderBottom: children ? 1 : 0,
            borderColor: "divider",
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            {title && (
              <Typography sx={{ fontSize: "0.9375rem", fontWeight: 500, color: "text.primary" }}>
                {title}
              </Typography>
            )}
            {description && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: title ? 0.25 : 0 }}>
                {description}
              </Typography>
            )}
          </Box>
          {action && <Box sx={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 1 }}>{action}</Box>}
        </Box>
      )}
      {children}
    </Box>
  );
}

type RowProps = {
  /** Checkbox or switch in front of the title. */
  control?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Input, select or button on the right. */
  action?: React.ReactNode;
  /** Extra options shown under the row (e.g. when the checkbox is ticked). */
  children?: React.ReactNode;
  /** Dims the row when its feature is off. */
  muted?: boolean;
};

/** One setting: [checkbox] title + description on the left, its value on the right. Rows divide themselves. */
export function SettingsRow({ control, title, description, action, children, muted }: RowProps) {
  return (
    <Box
      sx={{
        px: 2.5,
        py: 1.75,
        "& + &": { borderTop: 1, borderColor: "divider" },
        opacity: muted ? 0.6 : 1,
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 3 }}>
        <Box sx={{ display: "flex", alignItems: description ? "flex-start" : "center", gap: 1.5, minWidth: 0 }}>
          {control && <Box sx={{ display: "flex", flexShrink: 0, mt: description ? "1px" : 0 }}>{control}</Box>}
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" sx={{ fontWeight: 500, color: "text.primary" }} component="div">
              {title}
            </Typography>
            {description && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                {description}
              </Typography>
            )}
          </Box>
        </Box>
        {action && (
          <Box sx={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 1 }}>{action}</Box>
        )}
      </Box>
      {children && <Box sx={{ mt: 1.5, ml: control ? 4 : 0 }}>{children}</Box>}
    </Box>
  );
}

type SaveProps = {
  onClick: () => void;
  saving?: boolean;
  disabled?: boolean;
  label?: React.ReactNode;
  savingLabel?: React.ReactNode;
};

export function SettingsSaveButton({ onClick, saving, disabled, label = "Save changes", savingLabel = "Saving..." }: SaveProps) {
  return (
    <Button
      variant="contained"
      onClick={onClick}
      disabled={saving || disabled}
      startIcon={saving ? <CircularProgress size={14} color="inherit" /> : undefined}
      sx={{ minWidth: 120 }}
    >
      {saving ? savingLabel : label}
    </Button>
  );
}
