"use client";

import React from "react";
import PageContainer from "@/app/components/container/PageContainer";
import BlankCard from "@/app/components/shared/BlankCard";
import PermissionGuard from "@/app/auth/PermissionGuard";
import HrOverview from "@/app/components/apps/hr-overview";

/** HR Overview: anyone who can open one of the HR tabs. */
const HrOverviewPage = () => (
  <PageContainer title="HR Overview" description="HR dashboard">
    <PermissionGuard permissions={["leaves", "Leaves", "documents", "contracts", "contract_approvals"]} requireAll={false}>
      {/* Same height as the list screens; the overview scrolls inside the card. */}
      <BlankCard sx={{height: "calc(100vh - var(--page-offset, 100px))", overflowY: "auto"}}>
        <HrOverview />
      </BlankCard>
    </PermissionGuard>
  </PageContainer>
);

export default HrOverviewPage;
