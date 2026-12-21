"use client";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Box } from "@mui/material";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import PageContainer from "@/app/components/container/PageContainer";
import BlankCard from "@/app/components/shared/BlankCard";
import StoreList from "@/app/components/apps/stores/list";
import { MetricBox, MetricGrid, PageHeader } from "@/app/components/shared/page-blocks";
import api from "@/utils/axios";

// stores/stock-summary: the active stores, and the units and low-stock products in them
interface StockSummary {
  active_stores: number;
  stock_units: number;
  low_stock_alerts: number;
}

// The layout's --page-offset (layout.tsx): the store list sizes itself with it.
const LAYOUT_PAGE_OFFSET = 135;

const number = (n?: number) => (n === undefined ? "-" : n.toLocaleString("en-GB", { maximumFractionDigits: 2 }));

// Procurement › Stores (client's design playground): a header and three number boxes above the store list.
const StoreListing = () => {
  const session = useSession();
  const companyId = (session.data?.user as User & { company_id?: number | null })?.company_id;
  const [summary, setSummary] = useState<StockSummary | null>(null);
  // the header and boxes take this much of the screen, so the list below is that much shorter
  const top = useRef<HTMLDivElement>(null);
  const [topHeight, setTopHeight] = useState(0);

  useEffect(() => {
    if (!companyId) return;
    api
      .get(`stores/stock-summary?company_id=${companyId}`)
      .then((res) => setSummary(res.data?.info ?? null))
      .catch(() => undefined); // the boxes show "-"
  }, [companyId]);

  useLayoutEffect(() => {
    const el = top.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setTopHeight(el.offsetHeight));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <PageContainer title="Store List" description="this is Store List">
      <BlankCard>
        <Box ref={top}>
          <PageHeader title="Stores" subtitle="Warehouse availability and stock levels" />
          <MetricGrid columns={3} divider>
            <MetricBox size="lg" label="Active stores" value={number(summary?.active_stores)} />
            <MetricBox size="lg" label="Stock units" value={number(summary?.stock_units)} />
            <MetricBox size="lg" label="Low stock alerts" value={number(summary?.low_stock_alerts)} />
          </MetricGrid>
        </Box>
        <Box sx={{ "--page-offset": `${LAYOUT_PAGE_OFFSET + topHeight}px` }}>
          <StoreList />
        </Box>
      </BlankCard>
    </PageContainer>
  );
};
export default StoreListing;
