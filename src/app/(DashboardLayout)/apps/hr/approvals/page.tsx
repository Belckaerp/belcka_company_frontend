"use client";

import React from "react";
import PageContainer from "@/app/components/container/PageContainer";
import BlankCard from "@/app/components/shared/BlankCard";
import PermissionGuard from "@/app/auth/PermissionGuard";
import HrApprovals from "@/app/components/apps/hr-approvals";

/** HR > Approvals: leave requests and contract approvals in one inbox. */
const HrApprovalsPage = () => (
  <PageContainer title="HR approvals" description="Leave and contract approvals">
    <PermissionGuard permissions={["leaves", "Leaves", "contract_approvals"]} requireAll={false}>
      <BlankCard>
        <HrApprovals />
      </BlankCard>
    </PermissionGuard>
  </PageContainer>
);

export default HrApprovalsPage;
