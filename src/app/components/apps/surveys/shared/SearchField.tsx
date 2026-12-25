"use client";

import React from "react";
import { IconButton, InputAdornment, TextField, Tooltip } from "@mui/material";
import type { SxProps, Theme } from "@mui/material";
import { IconSearch, IconX } from "@tabler/icons-react";

// Search box used in Survey settings: a search icon while empty, and a ✕ to clear it once something is typed (Esc clears too).
// iconStart: the search icon stays at the start of the box (client's design), the ✕ shows at the end while there is text.
const SearchField: React.FC<{
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  title?: string;
  sx?: SxProps<Theme>;
  iconStart?: boolean;
  fullWidth?: boolean;
  autoFocus?: boolean;
}> = ({ value, onChange, placeholder, title, sx, iconStart, fullWidth, autoFocus }) => (
  <TextField
    size="small"
    fullWidth={fullWidth}
    autoFocus={autoFocus}
    placeholder={placeholder}
    title={title}
    value={value}
    onChange={(e) => onChange(e.target.value)}
    onKeyDown={(e) => {
      if (e.key === "Escape" && value) {
        e.stopPropagation();
        onChange("");
      }
    }}
    sx={sx}
    slotProps={{
      input: {
        startAdornment: iconStart ? (
          <InputAdornment position="start" sx={{ color: "#777e89", mr: "6px", ml: 0 }}>
            <IconSearch size={17} />
          </InputAdornment>
        ) : undefined,
        endAdornment: iconStart && !value ? undefined : (
          <InputAdornment position="end">
            {value ? (
              <Tooltip title="Clear search">
                <IconButton size="small" edge="end" aria-label="Clear search" onClick={() => onChange("")} sx={{ mr: -0.5 }}>
                  <IconX size={16} />
                </IconButton>
              </Tooltip>
            ) : (
              <IconSearch size={16} />
            )}
          </InputAdornment>
        ),
      },
    }}
  />
);

export default SearchField;
