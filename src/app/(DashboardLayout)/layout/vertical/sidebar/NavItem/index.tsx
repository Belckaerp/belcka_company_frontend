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
  const isSelected = Boolean(
    item?.href && (
      pathDirect === item.href ||
      pathDirect.startsWith(`${item.href}/`) ||
      (item.href === "/apps/surveys/list" &&
        (pathDirect.startsWith("/apps/surveys") || pathDirect.startsWith("/surveys"))) ||
      item.matchRoutes?.some(
        (route) => pathDirect === route || pathDirect.startsWith(`${route}/`),
      )
    ),
  );

  const itemIcon = Icon ? (
    (level ?? 1) > 1 ? (
      <Icon stroke={1.5} size="1rem" />
    ) : (
      <Icon stroke={1.8} size={17} />
    )
  ) : null;

  // Menu items (client's design): 38px rows; hover is light blue, the open screen a filled primary bar.
  const ListItemStyled = styled(ListItemButton)(() => ({
    whiteSpace: "nowrap",
    marginBottom: "2px",
    padding: "0 8px",
    minHeight: 38,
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
        : "8px",
    transition: theme.transitions.create(["background-color", "color"], {
      duration: theme.transitions.duration.shortest,
    }),
    "&:hover": {
      backgroundColor: theme.palette.primary.light,
      color: theme.palette.primary.main,
    },
    "&.Mui-selected": {
      color: "#fff",
      backgroundColor: theme.palette.primary.main,
      "&:hover": {
        backgroundColor: theme.palette.primary.main,
        color: "#fff",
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
              minWidth: hideMenu ? "30px" : "35px", // 17px icon + 18px to the label
              p: 0,
              color:
                (level ?? 1) > 1 && isSelected
                  ? `${theme.palette.primary.main}!important`
                  : "inherit",
            }}
          >
            {itemIcon}
          </ListItemIcon>
          <ListItemText>
            {hideMenu ? "" : <>{t(`${item?.title}`)}</>}
            {item?.subtitle ? (
              <>
                <br />
                <Typography variant="caption">
                  {hideMenu ? "" : item?.subtitle}
                </Typography>
              </>
            ) : (
              ""
            )}
          </ListItemText>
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
