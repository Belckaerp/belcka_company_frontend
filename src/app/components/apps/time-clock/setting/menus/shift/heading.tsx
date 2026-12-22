import React from "react";
import { Box, Typography } from "@mui/material";

// Page heading of the shift settings (client's .hs-register-header, as Notifications): title, grey line under it,
// the page's buttons on the right.
const ShiftHeading: React.FC<{ title: string; text: string; children?: React.ReactNode }> = ({ title, text, children }) => (
  <Box
    sx={{
      p: "17px 19px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "12px",
      flexWrap: "wrap",
      borderBottom: "1px solid #e0e3e6",
      flexShrink: 0,
    }}
  >
    <Box>
      <Typography component="h2" sx={{ m: "0 0 7px", fontSize: "1.25rem", lineHeight: 1.5, fontWeight: 600, letterSpacing: "-0.25px", color: "#11142d" }}>
        {title}
      </Typography>
      <Typography sx={{ fontSize: "0.8rem", lineHeight: 1.5, color: "#777e89" }}>{text}</Typography>
    </Box>
    {children && <Box sx={{ display: "flex", alignItems: "center", gap: "8px" }}>{children}</Box>}
  </Box>
);

export default ShiftHeading;
