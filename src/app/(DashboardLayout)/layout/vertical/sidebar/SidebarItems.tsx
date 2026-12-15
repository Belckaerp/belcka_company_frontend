import { usePathname } from "next/navigation";
import { Box, List, ListSubheader, useMediaQuery } from "@mui/material";
import { IconDots } from "@tabler/icons-react";
import NavItem from "./NavItem";
import { useContext } from "react";
import { CustomizerContext } from "@/app/context/customizerContext";
import React from "react";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import { useTranslation } from "react-i18next";
import { usePermissions } from "@/hooks/usePermissions";
import { getMenuHref, getMenuRoutes, getVisibleSections } from "./SectionItems";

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

  return (
    <Box
      sx={{
        px: 3,
        display: "flex",
        flexDirection: "column",
        height: "calc(100vh - 77px)",
        overflowY: "auto",
      }}
    >
      <List sx={{ pt: 0 }} className="sidebarNav">
        {sections.map((section) => (
          <React.Fragment key={section.id}>
            <ListSubheader
              disableSticky
              sx={(theme) => ({
                ...theme.typography.overline,
                fontWeight: 700,
                lineHeight: "26px",
                padding: "3px 12px",
                mt: 1,
                ml: hideMenu ? "" : "-10px",
                color: theme.palette.text.primary,
              })}
            >
              {hideMenu ? <IconDots size="14" /> : t(section.title)}
            </ListSubheader>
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
          </React.Fragment>
        ))}
      </List>
    </Box>
  );
};

export default SidebarItems;
