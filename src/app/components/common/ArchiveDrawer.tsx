"use client";

import React from "react";
import { Box, Button, Drawer, IconButton, Skeleton, Tooltip, Typography } from "@mui/material";
import { IconArchive, IconArrowBackUp, IconArrowLeft, IconTrash } from "@tabler/icons-react";

/**
 * Right-side drawer listing archived items (shifts, leave types, expense categories…): header with a back
 * arrow, one row per item with Restore and Delete, a message when there is nothing archived, and a footer
 * with Close.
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
  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{ sx: { width: { xs: "100%", sm: 400 }, display: "flex", flexDirection: "column" } }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1,
          px: 2,
          py: 1.5,
          borderBottom: 1,
          borderColor: "divider",
        }}
      >
        <IconButton size="small" onClick={onClose} aria-label="Back">
          <IconArrowLeft size={18} />
        </IconButton>
        <Typography sx={{ fontSize: "1rem", fontWeight: 500, flex: 1 }} noWrap>
          {title}
        </Typography>
        {!loading && items.length > 0 && (
          <Typography variant="body2" color="text.secondary">
            {items.length}
          </Typography>
        )}
      </Box>

      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", p: 2 }}>
        {loading ? (
          <Box display="flex" flexDirection="column" gap={1}>
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} variant="rounded" height={48} />
            ))}
          </Box>
        ) : items.length === 0 ? (
          <Box
            sx={{
              height: "100%",
              minHeight: 240,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              color: "text.secondary",
              gap: 1,
            }}
          >
            <Box
              sx={{
                width: 48,
                height: 48,
                borderRadius: "50%",
                bgcolor: "grey.100",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <IconArchive size={22} />
            </Box>
            <Typography sx={{ fontWeight: 500, color: "text.primary" }}>{emptyText}</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 260 }}>
              Items you archive will appear here, where you can restore or delete them.
            </Typography>
          </Box>
        ) : (
          <Box sx={{ border: 1, borderColor: "divider", borderRadius: 2, overflow: "hidden" }}>
            {items.map((item, index) => (
              <Box
                key={item.id}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                  pl: 2,
                  pr: 1,
                  py: 1,
                  borderTop: index === 0 ? 0 : 1,
                  borderColor: "divider",
                  "&:hover": { bgcolor: "action.hover" },
                }}
              >
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 500 }} noWrap>
                    {item.name}
                  </Typography>
                  {item.subtitle && (
                    <Typography variant="caption" color="text.secondary" noWrap display="block">
                      {item.subtitle}
                    </Typography>
                  )}
                </Box>
                <Tooltip title="Restore">
                  <IconButton size="small" color="primary" onClick={() => onRestore(item.id)}>
                    <IconArrowBackUp size={18} />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Delete">
                  <IconButton size="small" color="error" onClick={() => onDelete(item.id)}>
                    <IconTrash size={18} />
                  </IconButton>
                </Tooltip>
              </Box>
            ))}
          </Box>
        )}
      </Box>

      <Box
        sx={{
          display: "flex",
          justifyContent: "flex-end",
          px: 2,
          py: 1.5,
          borderTop: 1,
          borderColor: "divider",
          bgcolor: "background.paper",
        }}
      >
        <Button color="inherit" variant="outlined" onClick={onClose}>
          Close
        </Button>
      </Box>

      {children}
    </Drawer>
  );
}
