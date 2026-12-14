import React, { useContext } from "react";
import Link from "next/link";

// mui imports
import {
  ListItemIcon,
  List,
  styled,
  ListItemText,
  Chip,
  useTheme,
  Typography,
  ListItemButton,
  useMediaQuery,
  Theme,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import { CustomizerContext } from "@/app/context/customizerContext";
import { ItemType } from "@/app/(DashboardLayout)/types/layout/sidebar";
import { isNavItemActive } from "../navActive";

export default function NavItem({
  item,
  level,
  pathDirect,
  hideMenu,
  onClick,
}: ItemType) {
  const lgDown = useMediaQuery((theme: Theme) => theme.breakpoints.down("lg"));

  const { isBorderRadius } = useContext(CustomizerContext);

  const Icon = item?.icon;
  const theme = useTheme();
  const { t } = useTranslation();
  const isSelected = isNavItemActive(item, pathDirect);

  const nested = (level ?? 1) > 1;
  const itemIcon = Icon ? (
    <Icon stroke={nested ? 1.5 : 1.8} size={nested ? 16 : 18} />
  ) : null;
  const label = t(`${item?.title}`);

  const ListItemStyled = styled(ListItemButton)(() => ({
    whiteSpace: "nowrap",
    marginBottom: "2px",
    minHeight: 38,
    padding: "6px 10px",
    borderRadius: `${isBorderRadius}px`,
    backgroundColor: (level ?? 1) > 1 ? "transparent !important" : "inherit",
    color:
      (level ?? 1) > 1 && isSelected
        ? `${theme.palette.primary.main}!important`
        : theme.palette.text.primary,
    paddingLeft: hideMenu
      ? "6px"
      : (level ?? 2) > 2
        ? `${(level ?? 0) * 15}px`
        : "10px",
    "&:hover": {
      backgroundColor: theme.palette.primary.light,
      color: theme.palette.primary.main,
    },
    "&.Mui-selected": {
      color: "white",
      backgroundColor: theme.palette.primary.main,
      "&:hover": {
        backgroundColor: theme.palette.primary.main,
        color: "white",
      },
    },
  }));

  return (
    <List component="li" disablePadding key={item?.id && item.title}>
      <Link href={item.href || ""}>
        <ListItemStyled
          disabled={item?.disabled}
          selected={isSelected}
          onClick={lgDown ? onClick : undefined}
        >
          <ListItemIcon
            sx={{
              minWidth: "32px",
              p: "2px 0",
              color:
                (level ?? 1) > 1 && isSelected
                  ? `${theme.palette.primary.main}!important`
                  : "inherit",
            }}
          >
            {itemIcon}
          </ListItemIcon>
          <ListItemText
            title={hideMenu ? undefined : label}
            sx={{ my: 0, minWidth: 0 }}
            slotProps={{
              primary: {
                noWrap: true,
                sx: {
                  fontSize: nested ? "0.75rem" : "0.8125rem",
                  fontWeight: isSelected ? 600 : 500,
                  lineHeight: 1.5,
                },
              },
            }}
            primary={hideMenu ? "" : label}
            secondary={
              item?.subtitle && !hideMenu ? (
                <Typography variant="caption" component="span">
                  {item.subtitle}
                </Typography>
              ) : undefined
            }
          />
          {!item?.chip || hideMenu ? null : (
            <Chip
              color={
                (item?.chipColor as
                  | "default"
                  | "error"
                  | "primary"
                  | "secondary"
                  | "info"
                  | "success"
                  | "warning") || "default"
              }
              variant={(item?.variant as "filled" | "outlined") || "filled"}
              size="small"
              label={item?.chip}
            />
          )}
        </ListItemStyled>
      </Link>
    </List>
  );
}
