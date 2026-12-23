"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Box, Dialog, Drawer as MuiDrawer, DrawerProps, IconButton, Typography } from "@mui/material";
import { IconX } from "@tabler/icons-react";
import {
  modalBackdropSx,
  modalCloseIconSx,
  modalPaperSx,
  modalSubtitleSx,
  modalTitleSx,
} from "@/app/components/apps/surveys/shared/FormModal";

/**
 * Drop-in for MUI's Drawer. On the Vehicles, Bookkeeper and HR screens a right-hand drawer opens as a
 * centred popup instead (same content, same open / onClose); everywhere else, and for any other anchor,
 * it is the normal drawer. Shared drawers (archive, evidence, inventory form…) can use it safely.
 */

// Screens of the three modules (Bookkeeper: time clock, activity, pricework, expense, group report, users,
// payments, map; HR: overview, employees, leaves, documents & contracts, approvals).
const CENTER_POPUP_ROUTES = [
  "/apps/vehicles",
  "/apps/time-clock",
  "/apps/priceworks",
  "/apps/expenses",
  "/apps/users",
  "/apps/payments",
  "/apps/map",
  "/apps/hr",
  "/apps/leaves",
  "/apps/certificates",
  "/apps/contracts",
  "/apps/contract-approvals",
];

const GAP = 16;

type Props = DrawerProps & {
  /** popup as tall as the screen allows (e.g. content with a map that fills the rest) */
  fullHeight?: boolean;
};

const isPlainObject = (v: unknown): v is Record<string, any> => !!v && typeof v === "object" && !Array.isArray(v);

/** true when a drawer with this anchor opens as a centred popup on the current screen */
export function useCentredDrawer(anchor: DrawerProps["anchor"] = "left") {
  const pathname = usePathname() || "";
  return anchor === "right" && CENTER_POPUP_ROUTES.some((r) => pathname === r || pathname.startsWith(`${r}/`));
}

export default function Drawer({ fullHeight, ...props }: Props) {
  const centred = useCentredDrawer(props.anchor);

  if (!centred) return <MuiDrawer {...props} />;

  const { open = false, onClose, children, sx, PaperProps, slotProps, ModalProps, keepMounted, hideBackdrop } = props;

  // The drawer's paper styles, wherever they were given: PaperProps.sx, slotProps.paper.sx or sx['& .MuiDrawer-paper'].
  const sxObj = isPlainObject(sx) ? (sx as Record<string, any>) : undefined;
  const fromSx = sxObj?.["& .MuiDrawer-paper"];
  const fromPaperProps = isPlainObject(PaperProps?.sx) ? PaperProps!.sx : undefined;
  const paperSlot = (slotProps as any)?.paper;
  const fromSlot = isPlainObject(paperSlot?.sx) ? paperSlot.sx : undefined;
  const { "& .MuiDrawer-paper": nested, ...paper } = { ...fromSx, ...fromPaperProps, ...fromSlot } as Record<string, any>;
  const merged = { ...paper, ...(isPlainObject(nested) ? nested : {}) };

  const maxWidth = typeof merged.maxWidth === "number" ? `min(${merged.maxWidth}px, calc(100% - ${GAP * 2}px))` : `calc(100% - ${GAP * 2}px)`;
  const zIndex = sxObj?.zIndex;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth={false}
      keepMounted={keepMounted ?? ModalProps?.keepMounted}
      hideBackdrop={hideBackdrop}
      sx={zIndex !== undefined ? { zIndex } : undefined}
      slotProps={{
        backdrop: { sx: modalBackdropSx },
        // MuiDrawer-paper too, so the drawer look in global.css (title beside the back arrow) still applies
        paper: {
          className: "MuiDrawer-paper",
          sx: {
            ...merged,
            // centred box: no full-height side panel, rounded on every corner, scrolls inside when taller than the screen
            m: `${GAP}px`,
            maxWidth,
            height: fullHeight ? `calc(100% - ${GAP * 2}px)` : "auto",
            maxHeight: `calc(100% - ${GAP * 2}px)`,
            borderRadius: modalPaperSx.borderRadius,
            boxShadow: modalPaperSx.boxShadow,
            display: "flex",
            flexDirection: "column",
            overflowX: "hidden",
            overflowY: "auto",
            // a single full-height wrapper inside fits the popup, so its own body scrolls and header / buttons stay put
            "& > :only-child": { minHeight: 0 },
          },
        },
      }}
    >
      {children}
    </Dialog>
  );
}

const POPUP_LINE = "1px solid #e0e3e6";

/**
 * Popup heading: title (and an optional grey line under it) on the left, optional extra icons, then a round ✕
 * on the right, with a line below. Use it as the first thing inside a centred drawer.
 */
export function PopupHeader({
  title,
  subtitle,
  onClose,
  actions,
  disabled,
  start,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  onClose: () => void;
  /** icons / buttons just before the ✕ (edit, download…) */
  actions?: React.ReactNode;
  /** while saving: ✕ disabled */
  disabled?: boolean;
  /** avatar / icon before the title */
  start?: React.ReactNode;
}) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1,
        minHeight: 66,
        py: "10px",
        pl: "24px",
        pr: "18px",
        flexShrink: 0,
        borderBottom: POPUP_LINE,
        bgcolor: "#fff",
      }}
    >
      {start}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography component="h2" sx={modalTitleSx} noWrap>
          {title}
        </Typography>
        {subtitle && (
          <Typography component="div" sx={modalSubtitleSx} noWrap>
            {subtitle}
          </Typography>
        )}
      </Box>
      {actions}
      <IconButton aria-label="Close" onClick={onClose} disabled={disabled} sx={{ ...modalCloseIconSx, flexShrink: 0 }}>
        <IconX size={20} />
      </IconButton>
    </Box>
  );
}

/** Popup buttons row: line above, buttons at the bottom right (Close first, the main action last). */
export function PopupFooter({ children, start }: { children: React.ReactNode; start?: React.ReactNode }) {
  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "flex-end",
        alignItems: "center",
        gap: "6px",
        px: "16px",
        py: "12px",
        flexShrink: 0,
        borderTop: POPUP_LINE,
        bgcolor: "#fff",
      }}
    >
      {start && <Box sx={{ mr: "auto", minWidth: 0 }}>{start}</Box>}
      {children}
    </Box>
  );
}

/** Popup content between header and footer: 24px at the sides, scrolls on its own. */
export const popupBodySx = { flex: 1, minHeight: 0, overflowY: "auto", px: "24px", py: "20px" } as const;
