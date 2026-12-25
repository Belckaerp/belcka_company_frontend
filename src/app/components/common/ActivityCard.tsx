import React from "react";
import { Box, SxProps, Theme, Typography } from "@mui/material";
import ActivityTagBadge from "@/app/components/common/ActivityTagBadge";

type ActivityCardProps = {
  /** Type tag on the top edge of the card (PENALTY, CHECK IN, ...). */
  label?: React.ReactNode;
  /** Tag colour: a hex value or a theme path such as "primary.main". */
  color?: string;
  userName?: React.ReactNode;
  message?: React.ReactNode;
  date?: React.ReactNode;
  onClick?: () => void;
  sx?: SxProps<Theme>;
};

/**
 * One entry in an activity / history list (right-side drawers and the
 * activity pages). Compact card: tag on the top edge, "Name: message",
 * date under it on the right. The card grows with the text.
 */
const ActivityCard = ({
  label,
  color = "#FF7F00",
  userName,
  message,
  date,
  onClick,
  sx,
}: ActivityCardProps) => (
  <Box
    onClick={onClick}
    sx={[
      {
        position: "relative",
        mt: 2,
        px: 1.5,
        pt: label ? 1.75 : 1.25,
        pb: 1,
        bgcolor: "background.paper",
        border: "1px solid",
        borderColor: "divider",
        borderRadius: "8px",
        transition: "border-color 0.15s",
      },
      !!onClick && {
        cursor: "pointer",
        "&:hover": { borderColor: "primary.main" },
      },
      ...(Array.isArray(sx) ? sx : [sx]),
    ]}
  >
    {label ? <ActivityTagBadge floating color={color} label={label} /> : null}

    <Typography
      component="div"
      fontSize="0.875rem"
      lineHeight={1.5}
      color="text.primary"
      sx={{ wordBreak: "break-word" }}
    >
      {userName ? (
        <Box component="span" fontWeight={500}>
          {userName}:{" "}
        </Box>
      ) : null}
      {message}
    </Typography>

    {date ? (
      <Typography
        component="div"
        fontSize="0.75rem"
        color="text.secondary"
        textAlign="right"
        mt={0.5}
      >
        {date}
      </Typography>
    ) : null}
  </Box>
);

export default ActivityCard;
