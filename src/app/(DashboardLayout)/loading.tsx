'use client'
import CircularProgress from "@mui/material/CircularProgress";
import Box from "@mui/material/Box";

// Shown inside the dashboard layout while a screen loads. Fixed to the viewport so the spinner sits on the
// same spot as the app-level loader (src/app/loading.tsx) and the two read as one loader, and so the layout's
// "& > div:only-child" rules (column + flexGrow on the last child) don't match it (a span) and can't stretch
// the spinner to the top of the content.
export default function Loading() {
  return (
    <Box
      component="span"
      sx={{
        position: "fixed",
        inset: 0,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        pointerEvents: "none",
      }}
    >
      <CircularProgress />
    </Box>
  );
};
