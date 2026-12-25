"use client";

import React from "react";
import { useTranslation } from "react-i18next";
import { Box, Drawer, IconButton, Typography } from "@mui/material";
import { IconArrowLeft } from "@tabler/icons-react";
import RequestsPage from "./index";

interface Props {
  open: boolean;
  onClose: () => void;
  onMutated?: () => void | Promise<void>;
}

// The Requests screen (System Administration › Admin General › Requests) in a bottom drawer,
// opened from Bookkeeper's Requests button.
export default function RequestsDrawer({ open, onClose, onMutated }: Props) {
  const { t } = useTranslation();

  return (
    <Drawer
      anchor="bottom"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: {
          borderRadius: 0,
          height: "95vh",
          boxShadow: "none",
          borderTopLeftRadius: 12,
          borderTopRightRadius: 12,
          overflow: "hidden",
        },
      }}
    >
      <Box
        sx={{
          p: { xs: 2, md: 3 },
          height: "100%",
          display: "flex",
          flexDirection: "column",
          gap: 2,
          overflowY: { xs: "auto", md: "hidden" },
        }}
      >
        <Box display="flex" alignItems="center" gap={1} flexShrink={0}>
          <IconButton size="small" onClick={onClose}>
            <IconArrowLeft size={18} />
          </IconButton>
          <Typography variant="h6" fontWeight={600}>
            {t("Requests")}
          </Typography>
        </Box>
        <Box sx={{ flex: { md: 1 }, minHeight: 0 }}>
          {open && <RequestsPage embedded onMutated={onMutated} />}
        </Box>
      </Box>
    </Drawer>
  );
}
