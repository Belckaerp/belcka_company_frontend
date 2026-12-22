"use client";

import React from "react";
import { Box, IconButton, TableCell, TableRow, Tooltip, Typography } from "@mui/material";
import { IconEye } from "@tabler/icons-react";
import { statusBadgeSx } from "@/utils/theme/compactTokens";
import UserProfileLink from "@/app/components/common/UserProfileLink";

export const CONFLICT_COLUMNS = [
  { label: "Type", width: "13%" },
  { label: "Details", width: "40%" },
  { label: "Created", width: "13%" },
  { label: "Status", width: "12%" },
  { label: "Actions", width: "22%" },
];

const cellSx = { padding: "8px 12px" };

type ConflictTableRowProps = {
  type: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  date?: string | null;
  resolved?: boolean;
  onOpen: () => void;
  actions?: React.ReactNode;
};

export const ConflictTableRow = ({ type, title, subtitle, date, resolved, onOpen, actions }: ConflictTableRowProps) => (
  <TableRow hover onClick={onOpen} sx={{ cursor: "pointer" }}>
    <TableCell sx={cellSx}>{type}</TableCell>
    <TableCell sx={{ ...cellSx, maxWidth: 0 }}>
      <Typography noWrap sx={{ fontSize: "inherit", color: "text.primary" }}>
        {title}
      </Typography>
      {subtitle && (
        <Typography noWrap sx={{ fontSize: "0.75rem", color: "text.secondary", mt: "2px" }}>
          {subtitle}
        </Typography>
      )}
    </TableCell>
    <TableCell sx={cellSx}>{date ? date.split(" ")[0] : "—"}</TableCell>
    <TableCell sx={cellSx}>
      <Box component="span" sx={statusBadgeSx(resolved ? "green" : "blue")}>
        {resolved ? "Resolved" : "Open"}
      </Box>
    </TableCell>
    <TableCell sx={cellSx}>
      {actions ?? (
        <Tooltip title="View">
          <IconButton
            size="small"
            color="primary"
            aria-label="View"
            onClick={(e) => {
              e.stopPropagation();
              onOpen();
            }}
          >
            <IconEye size={18} />
          </IconButton>
        </Tooltip>
      )}
    </TableCell>
  </TableRow>
);

export const ConflictProfileName = ({ userId, name }: { userId?: number | null; name: string }) => (
  <UserProfileLink userId={userId}>
    <Box component="span" sx={{ "&:hover": { color: "#173f98" } }}>
      {name}
    </Box>
  </UserProfileLink>
);
