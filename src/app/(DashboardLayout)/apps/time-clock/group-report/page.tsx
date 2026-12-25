"use client";

import React from "react";
import PageContainer from "@/app/components/container/PageContainer";
import BlankCard from "@/app/components/shared/BlankCard";
import PermissionGuard from "@/app/auth/PermissionGuard";
import GroupAnalytics from "@/app/components/apps/group-analytics";

const GroupReportPage = () => {
  return (
    <PageContainer title="Group Report" description="Locked and paid amounts per group and project">
      <PermissionGuard permission="group-report">
        <BlankCard>
          <GroupAnalytics />
        </BlankCard>
      </PermissionGuard>
    </PageContainer>
  );
};

export default GroupReportPage;
