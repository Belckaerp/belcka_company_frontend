"use client";
import React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Box, ButtonBase, Typography, useTheme } from "@mui/material";
import type { SxProps, Theme } from "@mui/material/styles";
import { IconBox, IconChevronRight } from "@tabler/icons-react";
import { primaryTint } from "@/utils/theme/compactTokens";

const Chart = dynamic(() => import("react-apexcharts"), { ssr: false });

// Page building blocks in the look of the client's design playground (Procurement › Overview and Stores).
// Any screen can use them: a header, number boxes, a toolbar row, link tiles and bar charts.
// Sizes are in rem of the 14px root, as in the playground.

const lineSx = { border: 1, borderColor: "divider" } as const;

/** A percentage in a list cell: a short grey bar filled up to the value, with the number on it. */
export const ProgressBar: React.FC<{ value: number; width?: number }> = ({ value, width = 80 }) => {
  const percent = Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0));
  return (
    <Box
      sx={{
        position: "relative",
        isolation: "isolate",
        width,
        height: 20,
        flexShrink: 0,
        display: "flex",
        alignItems: "center",
        pl: "6px",
        borderRadius: "6px",
        overflow: "hidden",
        bgcolor: "#e6e9ed",
        fontSize: 11,
        color: "text.primary",
      }}
    >
      <Box sx={{ position: "absolute", top: 0, bottom: 0, left: 0, width: `${percent}%`, bgcolor: primaryTint, zIndex: -1 }} />
      {Math.round(percent)}%
    </Box>
  );
};

/**
 * A screen with nothing on it yet, as in the playground: the title at the top left, then a box icon
 * and a short note in the middle of the space left. Put it in a card that is a flex column
 * (sx={{ display: "flex", flexDirection: "column" }}) so the note sits in the middle of the card.
 */
export const EmptyScreen: React.FC<{ title?: React.ReactNode; message: React.ReactNode }> = ({ title, message }) => (
  <Box sx={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
    {title && (
      <Typography component="h2" sx={{ fontSize: "1.285rem", fontWeight: 500, lineHeight: 1.5, px: "20px", pt: "17px", pb: "6px", m: 0 }}>
        {title}
      </Typography>
    )}
    <Box
      sx={{
        flex: 1,
        minHeight: 170,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "6px",
        color: "text.secondary",
      }}
    >
      <IconBox size={50} stroke={1} style={{ color: "#b2bac6", marginBottom: 12 }} />
      <Typography sx={{ fontSize: "1rem", color: "inherit", textAlign: "center" }}>{message}</Typography>
    </Box>
  </Box>
);

/** A title with a short line under it, optional actions on the right, and a line below. */
export const PageHeader: React.FC<{
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
}> = ({ title, subtitle, actions }) => (
  <Box
    sx={{
      px: "19px",
      py: "17px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 1.5,
      flexWrap: "wrap",
      borderBottom: 1,
      borderColor: "divider",
      flexShrink: 0,
    }}
  >
    <Box minWidth={0}>
      <Typography
        component="h2"
        sx={{ fontSize: "1.25rem", fontWeight: 600, letterSpacing: "-0.25px", lineHeight: 1.2, m: 0 }}
      >
        {title}
      </Typography>
      {subtitle && (
        <Typography sx={{ mt: "7px", fontSize: "0.8rem", color: "text.secondary", lineHeight: 1.3 }}>
          {subtitle}
        </Typography>
      )}
    </Box>
    {actions}
  </Box>
);

/** Number boxes side by side (two a row on phones). divider: a line below the row. */
export const MetricGrid: React.FC<{
  columns?: number;
  divider?: boolean;
  children: React.ReactNode;
  sx?: SxProps<Theme>;
}> = ({ columns = 4, divider = false, children, sx }) => (
  <Box
    sx={[
      {
        display: "grid",
        gridTemplateColumns: {
          xs: "repeat(2, minmax(0, 1fr))",
          md: `repeat(${columns}, minmax(0, 1fr))`,
        },
        gap: "12px",
        px: "18px",
        py: "14px",
        flexShrink: 0,
      },
      divider && { borderBottom: 1, borderColor: "divider" },
      ...(Array.isArray(sx) ? sx : [sx]),
    ]}
  >
    {children}
  </Box>
);

/**
 * One number box: a grey label above the number. size "lg" is the bigger number of a register header
 * (Stores); "md" the dashboard one (Overview). With onClick the box is a button.
 */
export const MetricBox: React.FC<{
  label: React.ReactNode;
  value: React.ReactNode;
  size?: "md" | "lg";
  onClick?: () => void;
}> = ({ label, value, size = "md", onClick }) => (
  <ButtonBase
    component={onClick ? "button" : "div"}
    disabled={!onClick}
    onClick={onClick}
    sx={{
      ...lineSx,
      borderRadius: "11px",
      px: "15px",
      py: "13px",
      display: "flex",
      flexDirection: "column",
      alignItems: "flex-start",
      gap: size === "lg" ? "9px" : "8px",
      minWidth: 0,
      textAlign: "left",
      // a box without onClick is not greyed out like a disabled button
      "&.Mui-disabled": { pointerEvents: "none", color: "inherit" },
      ...(onClick && { "&:hover": { bgcolor: primaryTint } }),
    }}
  >
    <Typography noWrap sx={{ fontSize: "0.82rem", color: "text.secondary", maxWidth: "100%" }}>
      {label}
    </Typography>
    <Typography
      noWrap
      sx={{
        fontSize: size === "lg" ? "1.65rem" : "1.5rem",
        fontWeight: size === "lg" ? 600 : 500,
        lineHeight: 1.2,
        color: "text.primary",
        fontVariantNumeric: "tabular-nums",
        maxWidth: "100%",
      }}
    >
      {value}
    </Typography>
  </ButtonBase>
);

/** A row of controls: what is given in left, then right at the far end; a line below. */
export const ToolbarRow: React.FC<{ left?: React.ReactNode; right?: React.ReactNode }> = ({ left, right }) => (
  <Box
    sx={{
      display: "flex",
      alignItems: "center",
      gap: 1,
      flexWrap: "wrap",
      px: "17px",
      py: "10px",
      minHeight: 56,
      borderBottom: 1,
      borderColor: "divider",
      flexShrink: 0,
    }}
  >
    {left}
    <Box flex={1} />
    {right}
  </Box>
);

/** Link tiles in a grid, as many a row as fit (at least 230px each). */
export const TileGrid: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Box
    sx={{
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(min(230px, 100%), 1fr))",
      gap: "13px",
      p: "18px",
      alignContent: "start",
    }}
  >
    {children}
  </Box>
);

/** A tile: an icon, a label and an arrow. href makes it a link, onClick a button. */
export const LinkTile: React.FC<{
  label: React.ReactNode;
  icon: React.ReactNode;
  href?: string;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
}> = ({ label, icon, href, onClick }) => (
  <ButtonBase
    {...(href ? { component: Link, href } : { onClick })}
    sx={{
      ...lineSx,
      minHeight: 84,
      borderRadius: "12px",
      px: "14px",
      py: "17px",
      display: "flex",
      alignItems: "center",
      justifyContent: "flex-start",
      gap: "12px",
      textAlign: "left",
      color: "text.primary",
      textDecoration: "none",
      "&:hover": { bgcolor: primaryTint, borderColor: "primary.main" },
    }}
  >
    <Box
      sx={{
        p: "10px",
        borderRadius: "9px",
        bgcolor: primaryTint,
        color: "primary.main",
        display: "flex",
        alignItems: "center",
        flexShrink: 0,
      }}
    >
      {icon}
    </Box>
    <Typography sx={{ flex: 1, fontSize: "1rem", minWidth: 0 }}>{label}</Typography>
    <Box component="span" sx={{ color: "text.secondary", display: "flex", flexShrink: 0 }}>
      <IconChevronRight size={17} />
    </Box>
  </ButtonBase>
);

/** Charts side by side, one under the other on small screens. */
export const ChartGrid: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Box
    sx={{
      display: "grid",
      gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" },
      gap: 2,
      px: "18px",
      pb: "18px",
    }}
  >
    {children}
  </Box>
);

/** A chart in a bordered card with its title. */
export const ChartCard: React.FC<{ title: React.ReactNode; children: React.ReactNode }> = ({ title, children }) => (
  <Box sx={{ ...lineSx, borderRadius: "12px", p: "20px", minWidth: 0 }}>
    <Typography component="h3" sx={{ fontSize: "1rem", fontWeight: 600, mb: "15px" }}>
      {title}
    </Typography>
    {children}
  </Box>
);

/** Bars in the primary colour with rounded tops and light grid lines; one bar a category.
 *  A label of more than one word goes on two lines when the bars are few, so labels are not hidden. */
export const BarChart: React.FC<{
  categories: string[];
  values: number[];
  name: string;
  height?: number;
}> = ({ categories, values, name, height = 195 }) => {
  const theme = useTheme();
  const muted = theme.palette.text.secondary;
  const line = theme.palette.divider;

  return (
    <Chart
      type="bar"
      height={height}
      series={[{ name, data: values }]}
      options={{
        chart: { toolbar: { show: false }, fontFamily: "inherit", parentHeightOffset: 0, zoom: { enabled: false } },
        colors: [theme.palette.primary.main],
        fill: { opacity: 0.82 },
        plotOptions: { bar: { columnWidth: "45%", borderRadius: 5, borderRadiusApplication: "end" } },
        dataLabels: { enabled: false },
        states: { hover: { filter: { type: "darken", value: 0.9 } } },
        grid: {
          borderColor: line,
          strokeDashArray: 0,
          xaxis: { lines: { show: false } },
          yaxis: { lines: { show: true } },
          padding: { left: 4, right: 4 },
        },
        xaxis: {
          categories: categories.length <= 8 ? categories.map((c) => (c.includes(" ") ? c.split(" ") : c)) : categories,
          axisBorder: { color: line },
          axisTicks: { show: false },
          labels: { style: { colors: muted, fontSize: "11px" }, hideOverlappingLabels: true, trim: true, rotate: 0 },
        },
        yaxis: {
          min: 0,
          forceNiceScale: true,
          labels: { style: { colors: [muted], fontSize: "11px" }, formatter: (v: number) => String(Math.round(v)) },
        },
        tooltip: { theme: "light" },
        legend: { show: false },
      }}
    />
  );
};
