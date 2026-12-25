"use client";
import PageContainer from "@/app/components/container/PageContainer";
import BlankCard from "@/app/components/shared/BlankCard";
import BuyerDashboard from "@/app/components/apps/dashboard/index/buyer";

// Procurement › Overview: on a card like the other Procurement tabs (client's design playground).
export default function Dashboard() {
  return (
    <PageContainer title="Buyer Dashboard" description="this is Dashboard">
      <BlankCard sx={{ height: "calc(100vh - var(--page-offset, 100px))", overflowY: "auto" }}>
        <BuyerDashboard />
      </BlankCard>
    </PageContainer>
  );
}
