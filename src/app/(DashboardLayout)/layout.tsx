"use client";

import { styled, Container, Box, useTheme, useMediaQuery } from "@mui/material";
import React, { useContext, useEffect, useState } from "react";
import { clearLegacyListingStateCookies } from "@/utils/listingTableStateStorage";
import { useSession } from "next-auth/react";
import Header from "./layout/vertical/header/Header";
import Sidebar from "./layout/vertical/sidebar/Sidebar";
import Customizer from "./layout/shared/customizer/Customizer";
import SectionTabs from "./layout/shared/section-tabs/SectionTabs";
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
    overflowX: "hidden",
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
    const lgUp = useMediaQuery(theme.breakpoints.up("lg"));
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
                        {/* Below lg the tabs stay above the page; on desktop they are in the Header. */}
                        {activeLayout === "horizontal" || lgUp ? "" : <SectionTabs />}
                        <Box
                            sx={{
                                // Every screen fills the height under the top bar: the page (PageContainer) grows,
                                // and its last block (usually the card) stretches to the bottom. Taller pages scroll.
                                minHeight: { xs: "calc(100vh - 150px)", lg: "calc(100vh - 90px)" },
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
