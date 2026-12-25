import { usePathname } from "next/navigation";
import { Box, Collapse, List, ListSubheader, useMediaQuery } from "@mui/material";
import { IconChevronDown } from "@tabler/icons-react";
import NavItem from "./NavItem";
import { useContext, useEffect, useState } from "react";
import { CustomizerContext } from "@/app/context/customizerContext";
import React from "react";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import { useTranslation } from "react-i18next";
import { usePermissions } from "@/hooks/usePermissions";
import { getMenuHref, getMenuRoutes, getVisibleSections } from "./SectionItems";
import { compact } from "@/utils/theme/compactTokens";

// Collapsed section headers are remembered in this browser only.
const COLLAPSED_STORAGE_KEY = "sidebar_collapsed_sections";

const readCollapsed = (): string[] => {
  try {
    const value = JSON.parse(localStorage.getItem(COLLAPSED_STORAGE_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};

const SidebarItems = () => {
  const pathname = usePathname() ?? "/";
  const pathDirect = pathname;
  const { t } = useTranslation();

  const { isSidebarHover, isCollapse, isMobileSidebar, setIsMobileSidebar } =
    useContext(CustomizerContext);
  const { permissions } = usePermissions();

  const session = useSession();
  const user = session.data?.user as User & { company_id?: string | null } & {
    company_name?: string | null;
  } & {
    company_image?: number | null;
  } & { id: number } & { user_role_id: number };

  const isAdmin = user?.user_role_id === 1;

  const lgUp = useMediaQuery((theme) => theme.breakpoints.up("lg"));
  const hideMenu = lgUp ? isCollapse == "mini-sidebar" && !isSidebarHover : "";

  // Section headers with their menu items; a menu's screens open as tabs above the page (SectionTabs).
  const sections = getVisibleSections(permissions, isAdmin);

  // Section headers collapse / expand their menu items (keyed by title).
  const [collapsed, setCollapsed] = useState<string[]>([]);
  useEffect(() => setCollapsed(readCollapsed()), []);
  const toggleSection = (title: string) => {
    setCollapsed((prev) => {
      const next = prev.includes(title) ? prev.filter((item) => item !== title) : [...prev, title];
      try {
        localStorage.setItem(COLLAPSED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // storage unavailable: the state just isn't remembered
      }
      return next;
    });
  };

  return (
    <Box
      sx={{
        // Client's design: 18px from the logo, 24px at the sides (mini sidebar: 16px, 18px at the sides).
        px: hideMenu ? "18px" : 3,
        pt: hideMenu ? "16px" : "18px",
        pb: 3,
        display: "flex",
        flexDirection: "column",
        height: "calc(100vh - 77px)",
        overflowY: "auto",
      }}
    >
      <List
        sx={{
          pt: 0,
          // Menu item labels (client's design): 12.6px medium; the open screen's item semibold.
          "& .MuiListItemText-root, & .MuiListItemText-root *": {
            fontSize: "0.9rem",
            fontWeight: 500,
            lineHeight: 1.4,
          },
          "& .MuiListItemText-root": { my: 0 },
          "& .Mui-selected .MuiListItemText-root *": { fontWeight: 600 },
        }}
        className="sidebarNav"
      >
        {sections.map((section, index) => (
          <React.Fragment key={section.id}>
            <ListSubheader
              disableSticky
              component="div"
              role={hideMenu ? undefined : "button"}
              aria-expanded={hideMenu ? undefined : !collapsed.includes(section.title)}
              onClick={hideMenu ? undefined : () => toggleSection(section.title)}
              sx={(theme) => ({
                // Section headings (client's design): small dark semibold capitals, 14px between sections.
                fontSize: "0.72rem",
                fontWeight: 600,
                letterSpacing: "0.045em",
                textTransform: "uppercase",
                lineHeight: hideMenu ? "17px" : "25px",
                minHeight: hideMenu ? 17 : 25,
                padding: hideMenu ? 0 : "0 10px 0 2px",
                mt: index === 0 ? 0 : "14px",
                mb: 0,
                color: theme.palette.text.primary,
                borderRadius: `${compact.radius}px`,
                backgroundColor: "transparent",
                display: "flex",
                alignItems: "center",
                justifyContent: hideMenu ? "center" : "space-between",
                cursor: hideMenu ? "default" : "pointer",
                userSelect: "none",
              })}
            >
              {hideMenu ? (
                // Mini sidebar (client's design): three small grey dots for the section, centred.
                <Box component="span" aria-hidden sx={{ fontSize: 10, letterSpacing: "2px", color: "#777e89", lineHeight: 1 }}>
                  •••
                </Box>
              ) : (
                <>
                  {t(section.title)}
                  <IconChevronDown
                    size={14}
                    style={{
                      transition: "transform 0.2s, opacity 0.2s",
                      transform: collapsed.includes(section.title) ? "rotate(-90deg)" : "none",
                    }}
                  />
                </>
              )}
            </ListSubheader>
            {/* The mini sidebar shows every item (its headers are only dots). */}
            <Collapse
              component="li"
              in={!!hideMenu || !collapsed.includes(section.title)}
              timeout="auto"
            >
              {/* 2px only between items (client's .nav-items gap), none under the last one */}
              <List disablePadding sx={{ pt: "3px", "& > li:last-of-type .MuiListItemButton-root": { mb: 0 } }}>
              {section.menus.map((menu) => (
                <NavItem
                  item={{
                    id: menu.id,
                    title: menu.title,
                    icon: menu.icon,
                    href: getMenuHref(menu),
                    matchRoutes: getMenuRoutes(menu),
                  }}
                  key={menu.id}
                  pathDirect={pathDirect}
                  hideMenu={hideMenu}
                  onClick={() => setIsMobileSidebar(!isMobileSidebar)}
                />
              ))}
              </List>
            </Collapse>
          </React.Fragment>
        ))}
      </List>
    </Box>
  );
};

export default SidebarItems;
