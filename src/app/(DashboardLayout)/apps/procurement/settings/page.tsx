"use client";

import React, { Suspense, useLayoutEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Box, Tab, Tabs, Typography } from "@mui/material";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import { useTranslation } from "react-i18next";
import PageContainer from "@/app/components/container/PageContainer";
import BlankCard from "@/app/components/shared/BlankCard";
import { usePermissions } from "@/hooks/usePermissions";
import { canAccessMenuItem } from "@/lib/permissions";
import { pageTabsSx } from "@/utils/theme/compactTokens";
import { PageHeader } from "@/app/components/shared/page-blocks";

const StoreSettings = dynamic(() => import("@/app/components/apps/settings/store-settings"), { ssr: false });
const UnitList = dynamic(() => import("@/app/components/apps/units/list"), { ssr: false });
const StoreList = dynamic(() => import("@/app/components/apps/stores/list"), { ssr: false });
const StoreLimit = dynamic(() => import("@/app/components/apps/products/settings/store-limit"), { ssr: false });
const ProductPermissions = dynamic(() => import("@/app/components/apps/time-clock/setting/product-settings"), { ssr: false });

// Procurement › Settings (client's design playground): Stores, Store limit and Units of measure, then Store access
// and Product permissions.
// Each section needs its own permission
// (keep these slugs in step with the Settings tab in SectionItems.ts).
const SECTIONS = [
  { key: "stores", title: "Stores", slug: "procurement_settings_add_store", Component: StoreList },
  { key: "store-limit", title: "Store limit", slug: "procurement_settings_store_limit", Component: StoreLimit },
  { key: "units", title: "Units of measure", slug: "procurement_settings_units", Component: UnitList },
  { key: "store-access", title: "Store access", slug: "procurement_settings_store", Component: StoreSettings },
  // was System Administration › Procurement › Product Permissions
  { key: "product-permissions", title: "Product permissions", slug: "procurement_settings_product_permissions", Component: ProductPermissions },
];

// The card's height is calc(100vh - 125px); the lists inside size themselves with --page-offset.
const CARD_OFFSET = 125;

function ProcurementSettings() {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { permissions, loading } = usePermissions();
  const session = useSession();
  const user = session.data?.user as User & { user_role_id?: number };
  const isAdmin = user?.user_role_id === 1;
  // the header and tabs take this much of the card, so the list below is that much shorter
  const top = useRef<HTMLDivElement>(null);
  const [topHeight, setTopHeight] = useState(0);

  useLayoutEffect(() => {
    const el = top.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setTopHeight(el.offsetHeight));
    observer.observe(el);
    return () => observer.disconnect();
  });

  const sections = useMemo(
    () => SECTIONS.filter((section) => canAccessMenuItem({ slug: section.slug }, permissions, isAdmin)),
    [permissions, isAdmin],
  );

  if (session.status === "loading" || loading) return null;

  const active = sections.find((section) => section.key === searchParams?.get("section")) ?? sections[0];
  const select = (key: string) => router.replace(`${pathname}?section=${key}`, { scroll: false });

  return (
    <PageContainer title={t("Settings")} description="Procurement settings">
      <BlankCard
        sx={{
          // Fills the screen under the top bar and the tab row, like the System Administration screens.
          height: "calc(100vh - 125px)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {!active ? (
          <Typography sx={{ p: 4 }} color="text.secondary">
            {t("You don't have permission to view this page.")}
          </Typography>
        ) : (
          <>
            <Box ref={top} sx={{ flexShrink: 0 }}>
              <PageHeader title={t("Procurement settings")} />
              <Tabs
                value={active.key}
                onChange={(_, key: string) => select(key)}
                variant="scrollable"
                scrollButtons="auto"
                sx={[pageTabsSx, { borderBottom: 1, borderColor: "divider" }]}
              >
                {sections.map((section) => (
                  <Tab key={section.key} value={section.key} label={t(section.title)} disableRipple />
                ))}
              </Tabs>
            </Box>
            <Box
              sx={{
                flex: 1,
                minHeight: 0,
                overflow: "auto",
                display: "flex",
                flexDirection: "column",
                "--page-offset": `${CARD_OFFSET + topHeight}px`,
              }}
            >
              <active.Component />
            </Box>
          </>
        )}
      </BlankCard>
    </PageContainer>
  );
}

export default function ProcurementSettingsPage() {
  return (
    <Suspense fallback={null}>
      <ProcurementSettings />
    </Suspense>
  );
}
