"use client";

import React, { useEffect } from "react";
import PermissionGuard from "@/app/auth/PermissionGuard";
import { PaypilotAccessProvider, prefetchPaypilotAccess } from "@/app/components/apps/paypilot/shared/access";
import { PAYPILOT_SLUGS } from "@/app/components/apps/paypilot/shared/lib";

// Any PayPilot permission opens PayPilot; each tab and action checks its own permission.
const PaypilotLayout = ({ children }: { children: React.ReactNode }) => {
  // Fetch PayPilot access while the permission guard is still checking, not after it.
  useEffect(() => {
    prefetchPaypilotAccess().catch(() => undefined);
  }, []);

  return (
    <PermissionGuard permissions={PAYPILOT_SLUGS}>
      <PaypilotAccessProvider>{children}</PaypilotAccessProvider>
    </PermissionGuard>
  );
};

export default PaypilotLayout;
