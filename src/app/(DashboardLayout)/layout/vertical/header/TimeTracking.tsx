import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Tooltip } from "@mui/material";
import { IconClockHour4 } from "@tabler/icons-react";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import { useTranslation } from "react-i18next";
import { usePermissions } from "@/hooks/usePermissions";
import { canAccessMenuItem } from "@/lib/permissions";

const TIME_TRACKING_HREF = "/apps/time-tracking/list";

// Top bar icon (next to notifications and announcements) that opens Time Tracking, for users with its permission.
const TimeTracking = () => {
  const { t } = useTranslation();
  const pathname = usePathname() ?? "";
  const { permissions } = usePermissions();
  const session = useSession();
  const user = session.data?.user as User & { user_role_id?: number };

  if (!canAccessMenuItem({ slug: "time_tracking" }, permissions, user?.user_role_id === 1)) return null;

  const active = pathname.startsWith("/apps/time-tracking");

  return (
    <Tooltip title={t("Time Tracking")}>
      <Link href={TIME_TRACKING_HREF} aria-label={t("Time Tracking")} style={{ display: "flex", marginLeft: 8 }}>
        <IconClockHour4 size={24} className="header-icons" color={active ? "#1e4db7" : undefined} />
      </Link>
    </Tooltip>
  );
};

export default TimeTracking;
