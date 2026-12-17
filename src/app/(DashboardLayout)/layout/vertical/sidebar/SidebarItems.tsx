import { usePathname } from "next/navigation";
import { Box, Collapse, List, ListSubheader, useMediaQuery } from "@mui/material";
import { IconChevronDown, IconDots } from "@tabler/icons-react";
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
        px: 2,
        pb: 2,
        display: "flex",
        flexDirection: "column",
        height: "calc(100vh - 77px)",
        overflowY: "auto",
      }}
    >
      <List
        sx={{
          pt: 0,
          // Menu item labels: 13px; the open screen's item in medium weight.
          "& .MuiListItemText-root, & .MuiListItemText-root *": {
            fontSize: compact.font.body,
            lineHeight: 1.4,
          },
          "& .MuiListItemText-root": { my: 0 },
          "& .Mui-selected .MuiListItemText-root *": { fontWeight: compact.weight.medium },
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
                // Section headings: small, muted capitals, lined up with the menu icons.
                fontSize: compact.font.caption,
                fontWeight: compact.weight.medium,
                letterSpacing: "0.6px",
                textTransform: "uppercase",
                lineHeight: "20px",
                padding: "4px 10px",
                mt: index === 0 ? 0.5 : 2,
                mb: 0.5,
                color: theme.palette.text.secondary,
                borderRadius: `${compact.radius}px`,
                "&:hover": { color: theme.palette.text.primary },
                "& svg": { opacity: 0.6, transition: "opacity 0.2s" },
                "&:hover svg": { opacity: 1 },
                backgroundColor: "transparent",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                cursor: hideMenu ? "default" : "pointer",
                userSelect: "none",
              })}
            >
              {hideMenu ? (
                <IconDots size="14" />
              ) : (
                <>
                  {t(section.title)}
                  <IconChevronDown
                    size={12}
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
              <List disablePadding>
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
