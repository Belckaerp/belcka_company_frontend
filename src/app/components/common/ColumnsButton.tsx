"use client";
import React from "react";
import { Button, ButtonProps } from "@mui/material";
import { IconChevronDown, IconLayoutGrid } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

// Outlined "Columns ▾" toolbar button that opens a list's column-visibility popover.
const ColumnsButton: React.FC<ButtonProps> = ({ sx, children, ...props }) => {
  const { t } = useTranslation();

  return (
    <Button
      variant="outlined"
      color="primary"
      startIcon={<IconLayoutGrid size={16} />}
      endIcon={<IconChevronDown size={13} />}
      aria-label={t("Show columns")}
      {...props}
      sx={[
        { textTransform: "none", fontWeight: 500, whiteSpace: "nowrap", flexShrink: 0 },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {children ?? t("Columns")}
    </Button>
  );
};

export default ColumnsButton;
