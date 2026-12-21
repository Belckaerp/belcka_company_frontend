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
  IconForms,
  IconListCheck,
  IconLock,
  IconMapPin,
  IconPhone,
  IconReceipt,
  IconShield,
  IconShieldCheck,
  IconTool,
  IconUsers,
  IconWorld,
} from "@tabler/icons-react";

// System Administration › Admin General › General: the pages of its left menu (client's design playground),
// with the settings that had their own sidebar items before (Bookkeeper, Leaves, Commercial General...).
// Each page keeps the permission slug of the screen it came from; the General tab shows when the user has any of them.
export type GeneralPage = { key: string; title: string; slug: string; icon: ElementType };
export type GeneralGroup = { title: string; pages: GeneralPage[] };

export const GENERAL_GROUPS: GeneralGroup[] = [
  {
    title: "Company",
    pages: [
      { key: "notifications", title: "Notifications", slug: "admin_notification", icon: IconBell },
      { key: "time-zone", title: "Time zone", slug: "bookkeeper_settings_general", icon: IconWorld },
      { key: "roles", title: "Roles", slug: "commercial_settings_role", icon: IconUsers },
      { key: "clients", title: "Clients", slug: "admin_clients", icon: IconBuilding },
      { key: "location-radius", title: "Location radius", slug: "commercial_settings_general", icon: IconMapPin },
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
      { key: "penalty-settings", title: "Penalty settings", slug: "bookkeeper_settings_penalty", icon: IconAlertTriangle },
      { key: "work-before-billing", title: "Work before billing details", slug: "bookkeeper_settings_bookkeeper", icon: IconCreditCard },
      { key: "payroll-cycle", title: "Payroll cycle", slug: "bookkeeper_settings_payroll", icon: IconClock },
      { key: "shifts", title: "Shifts", slug: "bookkeeper_settings_shift", icon: IconCalendar },
      { key: "shift-management", title: "Shift management", slug: "bookkeeper_settings_shift_management", icon: IconListCheck },
      { key: "expense-categories", title: "Expense categories", slug: "bookkeeper_settings_expense_category", icon: IconReceipt },
      { key: "pay-rates", title: "Pay rates", slug: "bookkeeper_settings_rates", icon: IconCurrencyPound },
      { key: "working-hours", title: "Working hours", slug: "bookkeeper_settings_general", icon: IconClockHour4 },
      { key: "timesheet-actions", title: "Timesheet actions", slug: "bookkeeper_settings_bookkeeper", icon: IconShieldCheck },
      { key: "hr-contact", title: "HR contact", slug: "bookkeeper_settings_bookkeeper", icon: IconPhone },
    ],
  },
  {
    title: "Leave",
    pages: [
      { key: "leave-limit", title: "Leave limit", slug: "leaves_settings_general", icon: IconShield },
      { key: "leave-categories", title: "Leave categories", slug: "leaves_settings_leaves", icon: IconCalendarEvent },
      { key: "holidays", title: "Holidays", slug: "leaves_settings_holiday", icon: IconBeach },
    ],
  },
  {
    title: "Knowledge Base",
    pages: [
      { key: "kb-trades", title: "KB trades", slug: "kb_settings_trades", icon: IconTool },
      { key: "task-categories", title: "Task categories", slug: "kb_settings_task_categories", icon: IconCategory },
      { key: "sub-categories", title: "Sub categories", slug: "kb_settings_sub_categories", icon: IconCategory2 },
    ],
  },
];

export const GENERAL_SLUGS = Array.from(new Set(GENERAL_GROUPS.flatMap((g) => g.pages.map((p) => p.slug))));
