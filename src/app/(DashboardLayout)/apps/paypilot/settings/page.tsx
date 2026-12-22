"use client";

import React, { Suspense } from "react";
import PageContainer from "@/app/components/container/PageContainer";
import BlankCard from "@/app/components/shared/BlankCard";
import PaypilotSettings from "@/app/components/apps/paypilot/settings";

const Page = () => (
  <PageContainer title="PayPilot settings" description="PayPilot settings">
    <BlankCard sx={{ height: "calc(100vh - var(--page-offset, 100px))", overflowY: "auto" }}>
      <Suspense>
        <PaypilotSettings />
      </Suspense>
    </BlankCard>
  </PageContainer>
);

export default Page;
