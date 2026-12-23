"use client";

import React, { useEffect, useState } from "react";
import { Box, ButtonBase } from "@mui/material";
import PayslipsList from "./components/payslips/index";
import InvoicesList from "./components/invoices/index";
import PaymentsList from "./components/payments/index";
import PermissionGuard from "@/app/auth/PermissionGuard";
import { useTranslation } from "react-i18next";

interface PayslipListingProps {
  companyId: number | null;
  active: boolean;
  userId: any;
  isShow: boolean;
  disableDateFilter?: boolean;
  readOnly?: boolean;
  // Set when the parent page already wraps this in the same PermissionGuard.
  skipPermissionGuard?: boolean;
}

const Payments: React.FC<PayslipListingProps> = ({companyId, active, userId, isShow, disableDateFilter = false, readOnly = false, skipPermissionGuard = false}) => {
    const { t } = useTranslation();
    const [activeTab, setActiveTab] = useState(0);
    // On the user details page every tab is mounted up front and hidden; wait
    // until this one is first opened before loading its guard and lists.
    const [hasBeenActive, setHasBeenActive] = useState(active);

    useEffect(() => {
        if (active) setHasBeenActive(true);
    }, [active]);

    if (!hasBeenActive) return null;

    const content = (
            <Box>
                <Box
                    role="tablist"
                    aria-label="Payment Tabs"
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: "3px",
                        px: 2,
                        py: "9px",
                        overflowX: "auto",
                        scrollbarWidth: "none",
                        borderBottom: "1px solid",
                        borderColor: "divider",
                    }}
                >
                    {[t("Payslips"), t("Payments"), t("Invoices")].map((label, index) => {
                        const isActiveTab = activeTab === index;
                        return (
                            // ButtonBase, so the theme's bordered button look does not apply.
                            <ButtonBase
                                key={index}
                                role="tab"
                                aria-selected={isActiveTab}
                                onClick={() => setActiveTab(index)}
                                disableRipple
                                sx={{
                                    flexShrink: 0,
                                    px: "14px",
                                    py: 1,
                                    borderRadius: "7px",
                                    whiteSpace: "nowrap",
                                    fontFamily: "inherit",
                                    fontSize: "0.875rem",
                                    lineHeight: 1.5,
                                    fontWeight: isActiveTab ? 500 : 400,
                                    color: isActiveTab ? "primary.main" : "text.secondary",
                                    bgcolor: isActiveTab ? "primary.light" : "transparent",
                                    "&:hover": { bgcolor: "primary.light", color: "primary.main" },
                                }}
                            >
                                {label}
                            </ButtonBase>
                        );
                    })}
                </Box>

                <Box>
                    {activeTab === 0 && <PayslipsList userId={userId} isShow={isShow} disableDateFilter={disableDateFilter} readOnly={readOnly} />}
                    {activeTab === 1 && <PaymentsList userId={userId} isShow={isShow} disableDateFilter={disableDateFilter} />}
                    {activeTab === 2 && <InvoicesList userId={userId} isShow={isShow} disableDateFilter={disableDateFilter} readOnly={readOnly} />}
                </Box>
            </Box>
    );

    if (skipPermissionGuard) return content;

    return (
        <PermissionGuard permission={userId && !Number.isNaN(userId) ? "Users" : "Payments"}>
            {content}
        </PermissionGuard>
    );
};

export default Payments;
