"use client";

import React from "react";
import PageContainer from "@/app/components/container/PageContainer";
import BlankCard from "@/app/components/shared/BlankCard";
import PermissionGuard from "@/app/auth/PermissionGuard";
import HrDocumentsContracts from "@/app/components/apps/hr-documents";

/** HR > Documents & Contracts: users with the Documents or Contracts permission. */
const HrDocumentsContractsPage = () => (
  <PageContainer title="Documents & Contracts" description="Employee documents and contracts">
    <PermissionGuard permissions={["documents", "Documents", "contracts"]} requireAll={false}>
      <BlankCard>
        <HrDocumentsContracts />
      </BlankCard>
    </PermissionGuard>
  </PageContainer>
);

export default HrDocumentsContractsPage;
