"use client";

import React from "react";
import PageContainer from "@/app/components/container/PageContainer";
import BlankCard from "@/app/components/shared/BlankCard";
import { EmptyScreen } from "@/app/components/shared/page-blocks";

// Project Delivery section: no screens yet. Same empty page as the design playground.
export default function ProjectDeliveryPage() {
  return (
    <PageContainer title="Project Delivery" description="Project Delivery">
      <BlankCard sx={{ display: "flex", flexDirection: "column" }}>
        <EmptyScreen title="Project Delivery" message="No screens have been added to this section yet." />
      </BlankCard>
    </PageContainer>
  );
}
