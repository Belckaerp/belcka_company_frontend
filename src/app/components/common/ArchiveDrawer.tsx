"use client";

import React, { useMemo, useState } from "react";
import { Box, Button, CircularProgress, IconButton, Tooltip, Typography } from "@mui/material";
import Drawer, { PopupFooter, PopupHeader, useCentredDrawer } from "@/app/components/common/CenterDrawer";
import { IconArchive, IconArrowBackUp, IconArrowLeft, IconTrash, IconX } from "@tabler/icons-react";
import SearchField from "@/app/components/apps/surveys/shared/SearchField";
import { actionSx, dangerActionSx, subLineSx } from "@/app/components/apps/surveys/shared/listStyle";
import { modalCloseIconSx } from "@/app/components/apps/surveys/shared/FormModal";

/**
 * Right-side drawer listing archived items (shifts, leave types, expense categories…) in the client's drawer look
 * (as Archived forms / clients): grey, 66px heading with back, title and ✕; a search box; the items in a white card,
 * each with direct Restore and Delete buttons; a message when there is nothing archived; Close in the footer.
 */

export type ArchiveDrawerItem = { id: number | string; name: React.ReactNode; subtitle?: React.ReactNode };

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  items: ArchiveDrawerItem[];
  loading?: boolean;
  /** Shown when the list is empty, e.g. "No archived shifts". */
  emptyText?: string;
  onRestore: (id: ArchiveDrawerItem["id"]) => void;
  onDelete: (id: ArchiveDrawerItem["id"]) => void;
  /** Confirm dialogs etc. rendered inside the drawer. */
  children?: React.ReactNode;
};

const LINE = "#e0e3e6";
const TEXT = "#11142d";
const MUTED = "#777e89";
const textOf = (n: React.ReactNode) => (typeof n === "string" || typeof n === "number" ? String(n) : "");

export default function ArchiveDrawer({
  open,
  onClose,
  title,
  items,
  loading,
  emptyText = "Nothing archived",
  onRestore,
  onDelete,
  children,
}: Props) {
  const [search, setSearch] = useState("");
  // centred popup (HR / Bookkeeper / Vehicles screens): white, popup heading and buttons row
  const centred = useCentredDrawer("right");
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? items.filter((i) => `${textOf(i.name)} ${textOf(i.subtitle)}`.toLowerCase().includes(q)) : items;
  }, [items, search]);

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          sx: {
            width: { xs: "100%", sm: 500 },
            maxWidth: "100%",
            bgcolor: centred ? "#fff" : "#f8f8f8",
            boxShadow: "-6px 0 18px rgba(0,0,0,.06)",
            display: "flex",
            flexDirection: "column",
          },
        },
      }}
    >
      {centred ? (
        <PopupHeader
          onClose={onClose}
          title={
            <>
              {title}
              {!loading && items.length > 0 && (
                <Box component="span" sx={{ ml: "8px", fontWeight: 400, fontSize: ".85rem", color: MUTED }}>
                  {items.length}
                </Box>
              )}
            </>
          }
        />
      ) : (
        <>
          {/* .drawer-header: 66px, back, title (and how many), ✕ */}
          <Box sx={{ display: "flex", alignItems: "center", gap: "4px", height: 66, flex: "0 0 66px", p: "0 5px 0 8px", borderBottom: `1px solid ${LINE}` }}>
            <IconButton aria-label="Back" onClick={onClose} sx={modalCloseIconSx}>
              <IconArrowLeft size={20} />
            </IconButton>
            <Typography component="h2" noWrap sx={{ flex: 1, fontSize: "1rem", fontWeight: 600, lineHeight: 1.5, color: TEXT }}>
              {title}
              {!loading && items.length > 0 && (
                <Box component="span" sx={{ ml: "8px", fontWeight: 400, fontSize: ".85rem", color: MUTED }}>
                  {items.length}
                </Box>
              )}
            </Typography>
            <IconButton aria-label="Close" onClick={onClose} sx={modalCloseIconSx}>
              <IconX size={20} />
            </IconButton>
          </Box>
        </>
      )}

      {/* .drawer-body: search, then the items */}
      <Box sx={{ p: centred ? "20px 24px" : "14px 16px", flex: 1, minHeight: 0, overflow: "auto", display: "flex", flexDirection: "column", gap: "12px" }}>
        {items.length > 0 && (
          <SearchField
            iconStart
            fullWidth
            placeholder="Search..."
            value={search}
            onChange={setSearch}
            sx={{ "& .MuiInputBase-root": { height: 36, pl: "13px", bgcolor: "#fff" }, "&& .MuiInputBase-input": { fontSize: "14px", py: "6px", px: "2px" } }}
          />
        )}

        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
            <CircularProgress size={26} />
          </Box>
        ) : items.length === 0 ? (
          <Box sx={{ flex: 1, minHeight: 240, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", gap: "8px" }}>
            <Box sx={{ width: 48, height: 48, borderRadius: "50%", bgcolor: "#eef0f2", color: MUTED, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <IconArchive size={22} />
            </Box>
            <Typography sx={{ fontWeight: 500, color: TEXT, fontSize: ".95rem" }}>{emptyText}</Typography>
            <Typography sx={{ fontSize: ".84rem", color: MUTED, maxWidth: 280 }}>
              Items you archive will appear here, where you can restore or delete them.
            </Typography>
          </Box>
        ) : shown.length === 0 ? (
          <Typography sx={{ textAlign: "center", color: MUTED, fontSize: ".875rem", py: 5 }}>No results.</Typography>
        ) : (
          <Box sx={{ border: `1px solid ${LINE}`, borderRadius: "9px", bgcolor: "#fff", overflow: "hidden" }}>
            {shown.map((item, index) => (
              <Box
                key={item.id}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  minHeight: 52,
                  p: "6px 10px 6px 14px",
                  borderTop: index ? `1px solid ${LINE}` : 0,
                  "&:hover": { bgcolor: "#f5f7fc" },
                }}
              >
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography noWrap sx={{ fontSize: ".875rem", fontWeight: 500, color: TEXT }}>
                    {item.name}
                  </Typography>
                  {item.subtitle && (
                    <Typography noWrap sx={subLineSx}>
                      {item.subtitle}
                    </Typography>
                  )}
                </Box>
                <Tooltip title="Restore">
                  <IconButton aria-label="Restore" onClick={() => onRestore(item.id)} sx={actionSx}>
                    <IconArrowBackUp size={17} />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Delete">
                  <IconButton aria-label="Delete" onClick={() => onDelete(item.id)} sx={dangerActionSx}>
                    <IconTrash size={16} />
                  </IconButton>
                </Tooltip>
              </Box>
            ))}
          </Box>
        )}
      </Box>

      {/* .drawer-footer: Close */}
      {centred ? (
        <PopupFooter>
          <Button color="inherit" variant="outlined" onClick={onClose}>
            Close
          </Button>
        </PopupFooter>
      ) : (
        <Box sx={{ display: "flex", justifyContent: "flex-end", p: "15px 16px", flexShrink: 0, borderTop: `1px solid ${LINE}` }}>
          <Button
            onClick={onClose}
            sx={{ height: 34, minWidth: 80, color: TEXT, bgcolor: "transparent", fontWeight: 600, borderRadius: "9px", "&:hover": { bgcolor: "primary.light", color: TEXT } }}
          >
            Close
          </Button>
        </Box>
      )}

      {children}
    </Drawer>
  );
}
