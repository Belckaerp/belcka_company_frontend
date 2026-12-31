import type { ElementType } from "react";
import {
  IconAlertTriangle,
  IconArchive,
  IconBeach,
  IconBell,
  IconBuilding,
  IconCalendar,
  IconCalendarEvent,
  IconCategory,
  IconCategory2,
  IconClock,
  IconClockHour4,
  IconCreditCard,
  IconCurrencyPound,
  IconEye,
  IconForms,
  IconListCheck,
  IconLock,
  IconMapPin,
  IconReceipt,
  IconShield,
  IconShieldCheck,
  IconTool,
  IconUsers,
  IconWorld,
} from "@tabler/icons-react";

// System Administration › Admin General › General: the pages of its left menu (client's design playground),
// with the settings that had their own sidebar items before (Bookkeeper, Leaves, Commercial General...).
// One permission (admin_settings_general) opens these pages; Forms and the access pages keep their own
// (forms, permission_access). The General tab shows when the user has any of them.
export type GeneralPage = { key: string; title: string; slug: string; icon: ElementType };
export type GeneralGroup = { title: string; pages: GeneralPage[] };

export const GENERAL_GROUPS: GeneralGroup[] = [
  {
    title: "Company",
    pages: [
      { key: "notifications", title: "Notifications", slug: "admin_settings_general", icon: IconBell },
      { key: "time-zone", title: "Time zone", slug: "admin_settings_general", icon: IconWorld },
      { key: "roles", title: "Roles", slug: "admin_settings_general", icon: IconUsers },
      { key: "project-access", title: "Project access", slug: "permission_access", icon: IconEye },
      { key: "clients", title: "Clients", slug: "admin_settings_general", icon: IconBuilding },
      { key: "location-radius", title: "Location radius", slug: "admin_settings_general", icon: IconMapPin },
      { key: "forms", title: "Forms", slug: "forms", icon: IconForms },
    ],
  },
  {
    title: "Security & attendance",
    pages: [
      { key: "ip-settings", title: "IP settings", slug: "permission_access", icon: IconLock },
      { key: "archive-settings", title: "Archive settings", slug: "permission_access", icon: IconArchive },
    ],
  },
  {
    title: "Work & payroll",
    pages: [
      { key: "penalty-settings", title: "Penalty settings", slug: "admin_settings_general", icon: IconAlertTriangle },
      { key: "work-before-billing", title: "Work before billing details", slug: "admin_settings_general", icon: IconCreditCard },
      { key: "payroll-cycle", title: "Payroll cycle", slug: "admin_settings_general", icon: IconClock },
      { key: "shifts", title: "Shifts", slug: "admin_settings_general", icon: IconCalendar },
      { key: "shift-management", title: "Shift management", slug: "admin_settings_general", icon: IconListCheck },
      { key: "expense-categories", title: "Expense categories", slug: "admin_settings_general", icon: IconReceipt },
      { key: "pay-rates", title: "Pay rates", slug: "admin_settings_general", icon: IconCurrencyPound },
      { key: "working-hours", title: "Working hours", slug: "admin_settings_general", icon: IconClockHour4 },
      { key: "timesheet-actions", title: "Timesheet actions", slug: "admin_settings_general", icon: IconShieldCheck },
    ],
  },
  {
    title: "Leave",
    pages: [
      { key: "leave-limit", title: "Leave limit", slug: "admin_settings_general", icon: IconShield },
      { key: "leave-categories", title: "Leave categories", slug: "admin_settings_general", icon: IconCalendarEvent },
      { key: "holidays", title: "Holidays", slug: "admin_settings_general", icon: IconBeach },
    ],
  },
  {
    title: "Knowledge Base",
    pages: [
      { key: "kb-trades", title: "KB trades", slug: "admin_settings_general", icon: IconTool },
      { key: "task-categories", title: "Task categories", slug: "admin_settings_general", icon: IconCategory },
      { key: "sub-categories", title: "Sub categories", slug: "admin_settings_general", icon: IconCategory2 },
    ],
  },
];

export const GENERAL_SLUGS = Array.from(new Set(GENERAL_GROUPS.flatMap((g) => g.pages.map((p) => p.slug))));
