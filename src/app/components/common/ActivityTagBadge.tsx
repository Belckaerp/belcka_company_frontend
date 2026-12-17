import React from "react";
import { Box, SxProps, Theme } from "@mui/material";

type ActivityTagBadgeProps = {
  label: React.ReactNode;
  /** Badge colour: a hex value or a theme path such as "primary.main". */
  color: string;
  /** White badge with a coloured border and text, for a secondary tag. */
  outlined?: boolean;
  /** Sit on the top edge of the card (the card needs position: relative). */
  floating?: boolean;
  sx?: SxProps<Theme>;
};

/**
 * Small type tag shown on activity / history cards (PENALTY, CHECK IN, ...).
 * One size everywhere: 20px high, 10px uppercase text.
 */
const ActivityTagBadge = ({
  label,
  color,
  outlined = false,
  floating = false,
  sx,
}: ActivityTagBadgeProps) => (
  <Box
    component="span"
    sx={[
      {
        display: "inline-flex",
        alignItems: "center",
        height: 20,
        px: 1,
        borderRadius: "6px",
        bgcolor: outlined ? "background.paper" : color,
        color: outlined ? color : "#fff",
        border: "1px solid",
        borderColor: color,
        fontSize: 10,
        fontWeight: 500,
        lineHeight: 1,
        letterSpacing: 0.4,
        textTransform: "uppercase",
        whiteSpace: "nowrap",
      },
      floating && {
        position: "absolute",
        top: -10,
        left: 16,
        zIndex: 1,
      },
      ...(Array.isArray(sx) ? sx : [sx]),
    ]}
  >
    {label}
  </Box>
);

export default ActivityTagBadge;
