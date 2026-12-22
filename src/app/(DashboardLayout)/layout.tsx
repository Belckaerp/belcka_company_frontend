"use client";

import { styled, Container, Box, useTheme } from "@mui/material";
import React, { useContext, useEffect, useState } from "react";
import { clearLegacyListingStateCookies } from "@/utils/listingTableStateStorage";
import { useSession } from "next-auth/react";
import Header from "./layout/vertical/header/Header";
import Sidebar from "./layout/vertical/sidebar/Sidebar";
import Customizer from "./layout/shared/customizer/Customizer";
import Navigation from "./layout/horizontal/navbar/Navigation";
import HorizontalHeader from "./layout/horizontal/header/Header";
import { CustomizerContext } from "@/app/context/customizerContext";
import AuthGuard from "@/app/auth/AuthGuard";
import config from "../context/config";

const MainWrapper = styled("div")(() => ({
    display: "flex",
    minHeight: "100vh",
    width: "100%",
}));

const PageWrapper = styled("div")(() => ({
    display: "flex",
    flexGrow: 1,
    // paddingBottom: "60px",
    flexDirection: "column",
    zIndex: 1,
    backgroundColor: "transparent",
    // clip, not hidden: overflow hidden makes this a scroll container, which stops the sticky
    // header (top bar + section tabs) from staying pinned when the window scrolls.
    overflowX: "clip",
    // hidden did this implicitly; with clip the flex item would grow to its widest table.
    minWidth: 0,
}));

interface Props {
    children: React.ReactNode;
}

export default function DashboardLayout({ children }: Props) {
    const [isSidebarOpen, setSidebarOpen] = useState(true);
    const [isMobileSidebarOpen, setMobileSidebarOpen] = useState(false);
    const { activeLayout, isLayout, activeMode, isCollapse } =
        useContext(CustomizerContext);
    const MiniSidebarWidth = config.miniSidebarWidth;

    const theme = useTheme();
    const { data: session, status } = useSession();

    useEffect(() => {
        clearLegacyListingStateCookies();
    }, []);

    // Show loading state while checking authentication
    if (status === "loading") {
        return null;
    }

    return (
        <AuthGuard>
            <MainWrapper>
                {activeLayout === "horizontal" ? "" : <Sidebar />}
                <PageWrapper
                    className="page-wrapper"
                    sx={{
                        ...(isCollapse === "mini-sidebar" && {
                            [theme.breakpoints.up("lg")]: {
                                ml: `${MiniSidebarWidth}px`,
                            },
                        }),
                    }}
                >
                    {activeLayout === "horizontal" ? <HorizontalHeader /> : <Header />}
                    {activeLayout === "horizontal" ? <Navigation /> : ""}
                    <Container
                        sx={{
                            maxWidth:
                                isLayout === "boxed" ? "(7700px !important" : "100%!important",
                        }}
                    >
                        <Box
                            sx={{
                                // Every screen fills the height under the top bar: the page (PageContainer) grows,
                                // and its last block (usually the card) stretches to the bottom. Taller pages scroll.
                                // Top bar 56px + tab row 41px + 20px bottom margin; 8px gap above the page.
                                minHeight: "calc(100vh - 117px)",
                                pt: 1,
                                // Screens size their content as calc(100vh - var(--page-offset)): top bar + tab row
                                // (97px) + this gap + their own bottom margin, so no window scrollbar appears.
                                // Drawers and dialogs render outside this box and keep their 100px default.
                                "--page-offset": "135px",
                                display: "flex",
                                flexDirection: "column",
                                // flexGrow (not flex: 1): a card with its own height keeps it, so panels inside
                                // it that use height: 100% still fill it.
                                "& > div:only-child": {
                                    flexGrow: 1,
                                    display: "flex",
                                    flexDirection: "column",
                                },
                                "& > div:only-child > :last-child": {
                                    flexGrow: 1,
                                },
                            }}
                        >
                            {children}
                        </Box>
                    </Container>
                    <Customizer />
                </PageWrapper>
            </MainWrapper>
        </AuthGuard>
    );
}
