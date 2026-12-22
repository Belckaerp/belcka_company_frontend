import uniqueId from "lodash/uniqueId";
import type { ElementType } from "react";
import {
  IconAdjustments,
  IconBriefcase,
  IconBuildingStore,
  IconCar,
  IconChartPie,
  IconLayoutKanban,
  IconReportMedical,
  IconSettings,
  IconTicket,
  IconUsersGroup,
  IconDoorExit,
  IconShieldCheck,
  IconShoppingCart,
} from "@tabler/icons-react";
import { canAccessMenuItem, Permission } from "@/lib/permissions";

// Sidebar = section headers (Finance, ...) with their menu items (Bookkeeper, ...).
// Clicking a menu item opens its first screen; all its screens show as tabs above the page (SectionTabs).
// MenuItems.ts stays the full list of screens (login redirect and header search still use it).

export type SectionTab = {
  title: string;
  // Permission slug(s) from the permission set; the tab shows when the user has any of them.
  slug: string | string[];
  href: string;
  // Routes that count as this tab (defaults to href without a trailing /list or /index).
  matchRoutes?: string[];
  // Opens a panel on another screen instead of being a screen itself, so it is never the active tab.
  action?: boolean;
};

export type SectionMenu = {
  id: string;
  title: string;
  icon: ElementType;
  // Landing page for a menu that has no screens yet.
  emptyHref?: string;
  tabs: SectionTab[];
};

export type Section = {
  id: string;
  title: string;
  color: string;
  menus: SectionMenu[];
};

// Settings screens that used to be inside a module's settings drawer (pages: /system-admin/[group]/[tab]).
const sa = (group: string, tab: string) => `/system-admin/${group}/${tab}`;

const SectionItems: Section[] = [
  {
    id: uniqueId(),
    title: "Commercial Management",
    color: "#4CAF50",
    menus: [
      {
        id: uniqueId(),
        title: "Commercial",
        icon: IconChartPie,
        tabs: [
          { title: "Commercial", slug: "project", href: "/apps/project/list" },
          {
            title: "Survey",
            slug: "surveys",
            href: "/apps/surveys/list",
            matchRoutes: ["/apps/surveys", "/surveys"],
          },
          { title: "Addresses", slug: "addresses", href: "/apps/addresses/list" },
          { title: "Cases", slug: "cases", href: "/apps/cases/list" },
          { title: "Check ins", slug: "check-ins", href: "/apps/checkins/list" },
          { title: "PayPilot", slug: "paypilot_view", href: "/apps/paypilot" },
        ],
      },
    ],
  },
  {
    id: uniqueId(),
    title: "Project Delivery",
    color: "#FFEB3B",
    menus: [
      {
        id: uniqueId(),
        title: "Project Delivery",
        icon: IconLayoutKanban,
        emptyHref: "/apps/project-delivery",
        tabs: [],
      },
    ],
  },
  {
    id: uniqueId(),
    title: "Finance",
    color: "#ED7D31",
    menus: [
      {
        id: uniqueId(),
        title: "Bookkeeper",
        icon: IconTicket,
        tabs: [
          { title: "Bookkeeper", slug: "bookkeeper", href: "/apps/time-clock/list", matchRoutes: ["/apps/time-clock"] },
          { title: "Activity", slug: "bookkeeper", href: "/apps/time-clock/activity" },
          { title: "Pricework", slug: ["pricework", "priceworks"], href: "/apps/priceworks/list" },
          { title: "Expense", slug: ["expense", "expenses"], href: "/apps/expenses/list" },
          { title: "Group Report", slug: "group-report", href: "/apps/time-clock/group-report" },
          { title: "Users", slug: "users", href: "/apps/users/list" },
          { title: "Payments", slug: "payments", href: "/apps/payments/index" },
          { title: "Map", slug: "map", href: "/apps/map" },
        ],
      },
    ],
  },
  {
    id: uniqueId(),
    title: "People & HR",
    color: "#0EA5D9",
    menus: [
      {
        id: uniqueId(),
        title: "HR",
        icon: IconUsersGroup,
        tabs: [
          // Overview is first so the HR menu opens on it; anyone with an HR tab can see it.
          { title: "Overview", slug: ["leaves", "documents", "contracts", "contract_approvals"], href: "/apps/hr/overview" },
          { title: "Employees", slug: "users", href: "/apps/hr/employees" },
          { title: "Leaves", slug: "leaves", href: "/apps/leaves/list" },
          // One tab for both; the old Documents and Contracts pages still highlight it.
          {
            title: "Documents & Contracts",
            slug: ["documents", "contracts"],
            href: "/apps/hr/documents-contracts",
            matchRoutes: ["/apps/hr/documents-contracts", "/apps/certificates", "/apps/contracts"],
          },
          // Leave and contract approvals in one inbox; the old Contract Approvals page still highlights it.
          {
            title: "Approvals",
            slug: ["leaves", "contract_approvals"],
            href: "/apps/hr/approvals",
            matchRoutes: ["/apps/hr/approvals", "/apps/contract-approvals"],
          },
        ],
      },
    ],
  },
  {
    id: uniqueId(),
    title: "H&S & Compliance",
    color: "#F0A97E",
    menus: [
      {
        id: uniqueId(),
        title: "Health and Safety",
        icon: IconReportMedical,
        tabs: [
          {
            title: "Near Miss Reporting",
            slug: "health_safety",
            href: "/apps/health-safety/near-miss",
            // The old /index link also opens Near Miss Reporting.
            matchRoutes: ["/apps/health-safety/near-miss", "/apps/health-safety/index"],
          },
          { title: "Report Incident", slug: "health_safety", href: "/apps/health-safety/report-incident" },
          { title: "Induction & Training", slug: "health_safety", href: "/apps/health-safety/induction-training" },
        ],
      },
    ],
  },
  {
    id: uniqueId(),
    title: "Procurement",
    color: "#E2A6E3",
    menus: [
      {
        id: uniqueId(),
        title: "Procurement",
        icon: IconShoppingCart,
        tabs: [
          { title: "Overview", slug: "purchasing", href: "/dashboard/buyer" },
          { title: "Orders", slug: "purchasing", href: "/apps/purchase-orders/list" },
          { title: "Products", slug: "products", href: "/apps/products/list" },
          { title: "Suppliers", slug: "suppliers", href: "/apps/suppliers/list" },
          { title: "Stock", slug: "stock", href: "/apps/stocks/list" },
          { title: "Tools", slug: "tools", href: "/apps/tools/list" },
          { title: "Stores", slug: "stores", href: "/apps/stores/list" },
          { title: "Categories", slug: "categories", href: "/apps/categories/list" },
          { title: "Collect", slug: "collect", href: "/apps/collect/list" },
          {
            title: "Settings",
            slug: [
              "procurement_settings_add_store",
              "procurement_settings_store_limit",
              "procurement_settings_units",
              "procurement_settings_store",
            ],
            href: "/apps/procurement/settings",
          },
        ],
      },
      {
        id: uniqueId(),
        title: "Vehicles",
        icon: IconCar,
        tabs: [
          { title: "Vehicles", slug: "vehicles", href: "/apps/vehicles/list", matchRoutes: ["/apps/vehicles"] },
          { title: "Action Centre", slug: "vehicles", href: "/apps/vehicles/action-centre" },
          { title: "Drivers", slug: "vehicles", href: "/apps/vehicles/drivers" },
          { title: "Expenses", slug: "vehicles", href: "/apps/vehicles/expenses" },
          { title: "Map", slug: "vehicles", href: "/apps/vehicles/map" },
          { title: "Fuel cards", slug: "vehicles", href: "/apps/vehicles/fuel-cards" },
          { title: "Road costs", slug: "vehicles", href: "/apps/vehicles/road-costs" },
          { title: "Permits", slug: "vehicles", href: "/apps/vehicles/permits" },
          { title: "Activity", slug: "vehicles", href: "/apps/vehicles/activity" },
          { title: "Settings", slug: "vehicles", href: "/apps/vehicles/settings" },
        ],
      },
    ],
  },
  {
    id: uniqueId(),
    title: "System Administration",
    color: "#000000",
    menus: [
      {
        id: uniqueId(),
        title: "Admin General",
        icon: IconSettings,
        tabs: [
          { title: "Notification", slug: "admin_notification", href: sa("admin", "notification") },
          { title: "Company Trades", slug: "admin_company_trades", href: sa("admin", "company-trades") },
          { title: "Trade Categories", slug: "admin_trade_categories", href: sa("admin", "trade-categories") },
          { title: "Clients", slug: "admin_clients", href: sa("admin", "clients") },
          { title: "Remove Users", slug: "admin_remove_users", href: sa("admin", "remove-users") },
          { title: "Request Settings", slug: "admin_request_settings", href: sa("admin", "request-settings") },
          { title: "History", slug: "admin_history", href: sa("admin", "history") },
          { title: "Groups", slug: "admin_groups", href: sa("admin", "groups") },
          { title: "Permission Access", slug: "permission_access", href: "/apps/permission-access" },
          { title: "Teams", slug: "teams", href: "/apps/teams/list" },
          { title: "Forms", slug: "forms", href: "/apps/forms" },
          { title: "Requests", slug: "my_requests", href: "/apps/requests" },
          { title: "Conflict", slug: "conflicts", href: "/apps/conflicts/index" },
        ],
      },
      {
        id: uniqueId(),
        title: "Bookkeeper General",
        icon: IconAdjustments,
        tabs: [
          { title: "General", slug: "bookkeeper_settings_general", href: sa("bookkeeper", "general") },
          { title: "Shift", slug: "bookkeeper_settings_shift", href: sa("bookkeeper", "shift") },
          { title: "Shift Management", slug: "bookkeeper_settings_shift_management", href: sa("bookkeeper", "shift-management") },
          { title: "Payroll", slug: "bookkeeper_settings_payroll", href: sa("bookkeeper", "payroll") },
          { title: "Rate Settings", slug: "bookkeeper_settings_rates", href: sa("bookkeeper", "rate-settings") },
          { title: "Penalty Setting", slug: "bookkeeper_settings_penalty", href: sa("bookkeeper", "penalty-setting") },
          { title: "Bookkeeper Setting", slug: "bookkeeper_settings_bookkeeper", href: sa("bookkeeper", "bookkeeper-setting") },
          { title: "Expense Category", slug: "bookkeeper_settings_expense_category", href: sa("bookkeeper", "expense-category") },
        ],
      },
      {
        id: uniqueId(),
        title: "Leaves General",
        icon: IconDoorExit,
        tabs: [
          { title: "General", slug: "leaves_settings_general", href: sa("leaves", "general") },
          { title: "Leaves", slug: "leaves_settings_leaves", href: sa("leaves", "leaves") },
          { title: "Holiday", slug: "leaves_settings_holiday", href: sa("leaves", "holiday") },
        ],
      },
      {
        id: uniqueId(),
        title: "Commercial General",
        icon: IconBriefcase,
        tabs: [
          { title: "General", slug: "commercial_settings_general", href: sa("commercial", "general") },
          { title: "Role", slug: "commercial_settings_role", href: sa("commercial", "role") },
          { title: "Project", slug: "commercial_settings_project", href: sa("commercial", "project") },
          // Grouped like the client's design playground: Knowledge Base, then Pricework, then Survey.
          { title: "Knowledge Base", slug: "tasks", href: "/apps/tasks/list" },
          // Knowledge Base settings (were behind the gear on the Knowledge Base screen)
          { title: "Trades", slug: "kb_settings_trades", href: sa("commercial", "trades") },
          { title: "Task Categories", slug: "kb_settings_task_categories", href: sa("commercial", "task-categories") },
          { title: "Sub Categories", slug: "kb_settings_sub_categories", href: sa("commercial", "sub-categories") },
          { title: "Price Work", slug: "kb_settings_price_work", href: sa("commercial", "price-work") },
          // Survey settings in one tab (client's design): Survey Templates | Units (UOM) | NHF Rates inside it,
          // each section shown with its own permission. The old tab addresses redirect to it.
          {
            title: "Survey",
            slug: ["survey_settings_templates", "survey_settings_units", "survey_settings_nhf_rates"],
            href: sa("commercial", "survey"),
          },
        ],
      },
      {
        id: uniqueId(),
        title: "H&S General",
        icon: IconShieldCheck,
        tabs: [
          { title: "Hazards", slug: "hs_settings_hazards", href: sa("health-safety", "hazards") },
          { title: "Incident Types", slug: "hs_settings_incident_types", href: sa("health-safety", "incident-types") },
          { title: "Threat Levels", slug: "hs_settings_threat_levels", href: sa("health-safety", "threat-levels") },
        ],
      },
      {
        id: uniqueId(),
        title: "Procurement",
        icon: IconBuildingStore,
        tabs: [
          { title: "Product Permissions", slug: "procurement_settings_product_permissions", href: sa("procurement", "product-permissions") },
        ],
      },
    ],
  },
];

export const getTabRoutes = (tab: SectionTab): string[] => {
  if (tab.action) return [];
  if (tab.matchRoutes?.length) return tab.matchRoutes;
  return [tab.href.replace(/\/(list|index)$/, "")];
};

const routeMatches = (pathname: string, route: string) =>
  pathname === route || pathname.startsWith(`${route}/`);

export const getMenuRoutes = (menu: SectionMenu): string[] => [
  ...menu.tabs.flatMap(getTabRoutes),
  ...(menu.emptyHref ? [menu.emptyHref] : []),
];

// Follows the user's permission set (synced into their permissions): slug only, so tabs that share a title
// (e.g. "General") never match each other's permission.
const canSeeTab = (tab: SectionTab, permissions: Permission[], isAdmin: boolean) =>
  (Array.isArray(tab.slug) ? tab.slug : [tab.slug]).some((slug) =>
    canAccessMenuItem({ slug }, permissions, isAdmin),
  );

// Sections and menus the user can open, each menu with only the tabs they have access to.
export const getVisibleSections = (
  permissions: Permission[],
  isAdmin: boolean,
): Section[] =>
  SectionItems.map((section) => ({
    ...section,
    menus: section.menus
      .map((menu) => ({
        ...menu,
        tabs: menu.tabs.filter((tab) => canSeeTab(tab, permissions, isAdmin)),
      }))
      .filter((menu) => menu.emptyHref || menu.tabs.some((tab) => !tab.action)),
  })).filter((section) => section.menus.length > 0);

export const getMenuHref = (menu: SectionMenu): string =>
  menu.tabs.find((tab) => !tab.action)?.href || menu.emptyHref || "/";

// The tab (most specific route wins), its menu and section for the current page.
export const findActiveMenu = (sections: Section[], pathname: string) => {
  let best: { section: Section; menu: SectionMenu; tab: SectionTab | null; length: number } | null = null;
  for (const section of sections) {
    for (const menu of section.menus) {
      if (menu.emptyHref && routeMatches(pathname, menu.emptyHref)) {
        return { section, menu, tab: null };
      }
      for (const tab of menu.tabs) {
        for (const route of getTabRoutes(tab)) {
          if (routeMatches(pathname, route) && (!best || route.length > best.length)) {
            best = { section, menu, tab, length: route.length };
          }
        }
      }
    }
  }
  return best ? { section: best.section, menu: best.menu, tab: best.tab } : null;
};

export default SectionItems;
