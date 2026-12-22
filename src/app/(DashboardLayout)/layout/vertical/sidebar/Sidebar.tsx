import { useMediaQuery, Box, Drawer, useTheme } from "@mui/material";
import SidebarItems from "./SidebarItems";
import Logo from "../../shared/logo/Logo";
import config from "@/app/context/config";
import Scrollbar from "@/app/components/custom-scroll/Scrollbar";
import { CustomizerContext } from "@/app/context/customizerContext";
import { useContext } from "react";
import React from "react";

const Sidebar = () => {
  const lgUp = useMediaQuery((theme) => theme.breakpoints.down("lg"));
  const {
    isCollapse,
    isSidebarHover,
    setIsSidebarHover,
    isMobileSidebar,
    setIsMobileSidebar,
  } = useContext(CustomizerContext);

  const MiniSidebarWidth = config.miniSidebarWidth;
  const SidebarWidth = config.sidebarWidth;
  const theme = useTheme();
  const isMini = isCollapse == "mini-sidebar" && !isSidebarHover;
  const toggleWidth = isMini ? MiniSidebarWidth : SidebarWidth;

  // Mini sidebar stays mini on hover (client's design); each icon shows its name as a tooltip instead.
  const onHoverEnter = () => {};

  const onHoverLeave = () => {
    setIsSidebarHover(false);
  };

  return (
    <>
      {!lgUp ? (
        <Box
          sx={{
            zIndex: 100,
            width: toggleWidth,
            flexShrink: 0,
            ...(isCollapse == "mini-sidebar" && {
              position: "absolute",
            }),
          }}
        >
          {/* ------------------------------------------- */}
          {/* Sidebar for desktop */}
          {/* ------------------------------------------- */}
          <Drawer
            anchor="left"
            open
            onMouseEnter={onHoverEnter}
            onMouseLeave={onHoverLeave}
            variant="permanent"
            slotProps={{
              paper: {
                sx: {
                  transition: theme.transitions.create("width", {
                    duration: theme.transitions.duration.shortest,
                  }),
                  width: toggleWidth,
                },
              },
            }}
          >
            {/* ------------------------------------------- */}
            {/* Sidebar Box */}
            {/* ------------------------------------------- */}
            <Box
              sx={{
                height: "100%",
                display: "flex",
                flexDirection: "column",
              }}
            >
              {/* ------------------------------------------- */}
              {/* Logo */}
              {/* ------------------------------------------- */}
              {isMini ? (
                // Mini sidebar (client's design): only the "B" of the wordmark, centred in the 70px logo row,
                // written as the client's .mini-sidebar .brand (Arial 28px regular, near-black).
                <Box sx={{ height: 70, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <Box
                    component="span"
                    aria-label="Belcka"
                    sx={{ fontFamily: "Arial, sans-serif", fontSize: 28, fontWeight: 400, lineHeight: 1, letterSpacing: "1px", color: "#090c0e" }}
                  >
                    B
                  </Box>
                </Box>
              ) : (
                <Box px={2}>
                  <Logo />
                </Box>
              )}
              {/* <Scrollbar sx={{ flex: 1 }}> */}
                <SidebarItems />
              {/* </Scrollbar> */}
            </Box>
          </Drawer>
        </Box>
      ) : (
        <Drawer
          anchor="left"
          open={isMobileSidebar}
          onClose={() => setIsMobileSidebar(false)}
          variant="temporary"
          ModalProps={{ keepMounted: true }}
          slotProps={{
            paper: {
              sx: {
                width: SidebarWidth,
                border: "0 !important",
                boxShadow: (theme) => theme.shadows[8],
              },
            },
          }}
        >
          {/* ------------------------------------------- */}
          {/* Logo */}
          {/* ------------------------------------------- */}
          <Box px={2}>
            <Logo />
          </Box>
          {/* ------------------------------------------- */}
          {/* Sidebar For Mobile */}
          {/* ------------------------------------------- */}
          <SidebarItems />
        </Drawer>
      )}
    </>
  );
};

export default Sidebar;
