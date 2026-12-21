"use client";

import React, { useState } from "react";
import { Box, IconButton, ListItemIcon, Menu, MenuItem, Stack, Tooltip, Typography } from "@mui/material";
import { IconDotsVertical, IconEye, IconPencil } from "@tabler/icons-react";
import { actionSx } from "./listStyle";

export type RowMoreItem = {
  label: string;
  icon?: React.ReactNode;
  onClick: () => void;
  /** red text, e.g. Delete */
  danger?: boolean;
  /** greyed out; `hint` can say why */
  disabled?: boolean;
  /** small grey line under the label */
  hint?: string;
};

type Props = {
  /** shown in the aria-labels, e.g. the row's name */
  name?: string;
  onView?: () => void;
  viewTitle?: string;
  onEdit?: () => void;
  editTitle?: string;
  /** a reason to grey out Edit (shown as its tooltip) */
  editDisabled?: string | false;
  more?: RowMoreItem[];
  moreTitle?: string;
  /** orange dot on ⋮: something in the menu is waiting (e.g. the next step) */
  moreDot?: boolean;
};

const DANGER = "#e33e42";

// Row actions as in the client's lists: View (eye), Edit (pencil), More actions (⋮), all blue 30px buttons.
// Delete and any other action sit in the ⋮ menu. A click here never opens the row.
const RowActions: React.FC<Props> = ({ name, onView, viewTitle = "View", onEdit, editTitle = "Edit", editDisabled, more, moreTitle = "More actions", moreDot }) => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const items = more ?? [];
  const label = (x: string) => (name ? `${x} ${name}` : x);

  return (
    // the menu is a portal, but its clicks still bubble through React to the row: stop them here
    <Box onClick={(e) => e.stopPropagation()} sx={{ display: "inline-flex" }}>
      <Stack direction="row" alignItems="center" spacing="1px">
        {onView && (
          <Tooltip title={viewTitle}>
            <IconButton aria-label={label(viewTitle)} onClick={onView} sx={actionSx}>
              <IconEye size={17} />
            </IconButton>
          </Tooltip>
        )}
        {onEdit && (
          <Tooltip title={editDisabled || editTitle}>
            {/* the span keeps the tooltip on a disabled button */}
            <span>
              <IconButton aria-label={label(editTitle)} disabled={!!editDisabled} onClick={onEdit} sx={actionSx}>
                <IconPencil size={15} />
              </IconButton>
            </span>
          </Tooltip>
        )}
        {items.length > 0 && (
          <Tooltip title={moreTitle}>
            <IconButton
              aria-label={label("More actions")}
              aria-haspopup="menu"
              aria-expanded={!!anchor}
              onClick={(e) => setAnchor(e.currentTarget)}
              sx={[actionSx, { position: "relative" }, !!anchor && { bgcolor: "primary.light" }]}
            >
              <IconDotsVertical size={17} />
              {moreDot && <Box sx={{ position: "absolute", top: 3, right: 4, width: 7, height: 7, borderRadius: "50%", bgcolor: "#f59e0b", boxShadow: "0 0 0 2px #fff" }} />}
            </IconButton>
          </Tooltip>
        )}
      </Stack>
      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ paper: { sx: { minWidth: 180 } } }}
      >
        {items.map((it) => (
          <MenuItem
            key={it.label}
            disabled={it.disabled}
            onClick={() => {
              setAnchor(null);
              it.onClick();
            }}
            sx={{ minHeight: 36, fontSize: "0.875rem", alignItems: it.hint ? "flex-start" : "center", ...(it.danger && { color: DANGER }) }}
          >
            {it.icon && <ListItemIcon sx={{ minWidth: "28px !important", mt: it.hint ? "2px" : 0, color: it.danger ? DANGER : "primary.main" }}>{it.icon}</ListItemIcon>}
            <Box>
              {it.label}
              {it.hint && <Typography sx={{ fontSize: "0.75rem", color: "#777e89", whiteSpace: "normal", maxWidth: 240 }}>{it.hint}</Typography>}
            </Box>
          </MenuItem>
        ))}
      </Menu>
    </Box>
  );
};

export default RowActions;
