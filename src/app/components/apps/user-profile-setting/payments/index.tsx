"use client";

import React, { useEffect, useState } from "react";
import { Box, Tab, Tabs } from "@mui/material";
import { pageTabsSx } from "@/utils/theme/compactTokens";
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
                <Tabs
                    variant="scrollable"
                    scrollButtons="auto"
                    allowScrollButtonsMobile
                    value={activeTab}
                    onChange={(_, v) => setActiveTab(v)}
                    aria-label="Payment Tabs"
                    sx={[pageTabsSx, { borderBottom: 1, borderColor: "divider" }]}
                >
                    {[t("Payslips"), t("Payments"), t("Invoices")].map((label) => (
                        <Tab key={label} label={label} />
                    ))}
                </Tabs>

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
