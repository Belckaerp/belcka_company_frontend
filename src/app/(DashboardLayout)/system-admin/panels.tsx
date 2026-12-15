"use client";

import React from "react";
import dynamic from "next/dynamic";
import { SettingsAccessProvider } from "@/app/components/apps/surveys/settings/access";

// System Administration screens: the panels that were inside the Admin Panel and the module settings drawers.
// Keyed by "<group>/<tab>" as in the /system-admin/[group]/[tab] route (see SectionItems.ts).

type PanelContext = {
  companyId: number;
  isAdmin: boolean;
  onSaveSuccess: () => void;
};

const load = (loader: () => Promise<{ default: React.ComponentType<any> }>) =>
  dynamic(loader, { ssr: false });

// Admin Panel
const NotificationSettings = load(() => import("@/app/components/apps/settings/notifications"));
const TradeList = load(() => import("@/app/components/apps/settings/company-trades/list"));
const TradeCategoryList = load(() => import("@/app/components/apps/trade-categories/list"));
const ClientList = load(() => import("@/app/components/apps/clients/list"));
const RemoveUsers = load(() => import("@/app/components/apps/settings/remove-users/list"));
const RequestAction = load(() => import("@/app/components/apps/settings/request-action/list"));
const HistoryList = load(() => import("@/app/components/apps/settings/history"));
const UserSettings = load(() => import("@/app/components/apps/settings/user-settings"));
const UserGroupSettings = load(() => import("@/app/components/apps/settings/user-groups"));
const AdminProjects = load(() => import("@/app/components/apps/settings/projects"));
// Users list settings drawer (User Permissions, Archive Settings, IP Address)
const UserSettingDrawer = load(() => import("@/app/components/apps/users/list/user-setting-drawer"));

// Bookkeeper settings
const BookkeeperGeneral = load(() => import("@/app/components/apps/time-clock/setting/menus/general"));
const ShiftLists = load(() => import("@/app/components/apps/time-clock/setting/menus/shift/index"));
const ShiftManagement = load(() => import("@/app/components/apps/time-clock/setting/menus/shift/shift-management"));
const Payroll = load(() => import("@/app/components/apps/time-clock/setting/menus/payroll"));
const RateSetting = load(() => import("@/app/components/apps/time-clock/setting/menus/rate-setting"));
const PenaltySettings = load(() => import("@/app/components/apps/time-clock/setting/menus/penalty-setting"));
const BookkeeperSetting = load(() => import("@/app/components/apps/time-clock/setting/menus/bookkeeper-setting"));
const ExpenseCategoryList = load(() => import("@/app/components/apps/time-clock/setting/menus/expense-categories/list"));

// Leaves settings
const LeavesGeneral = load(() => import("@/app/components/apps/leaves/settings/general"));
const LeaveTypeList = load(() => import("@/app/components/apps/leaves/settings/leaves/list"));
const HolidayList = load(() => import("@/app/components/apps/leaves/settings/holidays/list"));

// Commercial settings
const CommercialGeneral = load(() => import("@/app/components/apps/projects/setting/menus/general"));
const ProjectRolesList = load(() => import("@/app/components/apps/projects/setting/menus/roles"));

// Knowledge Base (tasks) settings
const TaskPricingMatrix = load(() => import("@/app/components/apps/tasks/settings/task-pricing"));
const TaskTradeSettings = load(() => import("@/app/components/apps/tasks/settings/trades"));
const TaskCategories = load(() => import("@/app/components/apps/tasks/settings/task-categories"));
const TaskSubCategories = load(() => import("@/app/components/apps/tasks/settings/task-sub-categories"));

// Survey settings: anyone given the tab may view them; only a company admin may change them (the API checks it too).
const SurveyTemplates = load(() => import("@/app/components/apps/surveys/settings/templates"));
const SurveyNhfRates = load(() => import("@/app/components/apps/surveys/settings/nhf-rates"));
const SurveyUnits = load(() => import("@/app/components/apps/surveys/settings/units"));
const surveySettings = (isAdmin: boolean, panel: React.ReactNode) => (
  <SettingsAccessProvider canEdit={isAdmin}>{panel}</SettingsAccessProvider>
);

// Health & Safety settings
const HazardList = load(() => import("@/app/components/apps/health-safety/setting/menus/hazards"));
const IncidentTypeList = load(() => import("@/app/components/apps/health-safety/setting/menus/incident-types"));
const ThreatLevelList = load(() => import("@/app/components/apps/health-safety/setting/menus/threat-levels"));

// Products / store settings
const StoreSettings = load(() => import("@/app/components/apps/settings/store-settings"));
const StoreLimit = load(() => import("@/app/components/apps/products/settings/store-limit"));
const UnitList = load(() => import("@/app/components/apps/units/list"));
const ProductSetting = load(() => import("@/app/components/apps/time-clock/setting/product-settings"));
const StoreList = load(() => import("@/app/components/apps/stores/list"));

const noop = () => {};

const panels: Record<string, (ctx: PanelContext) => React.ReactNode> = {
  "admin/notification": () => <NotificationSettings />,
  "admin/company-trades": () => <TradeList />,
  "admin/trade-categories": () => <TradeCategoryList />,
  "admin/clients": () => <ClientList />,
  "admin/remove-users": () => <RemoveUsers />,
  "admin/request-settings": () => <RequestAction />,
  "admin/history": () => <HistoryList />,
  "admin/users-permissions": () => <UserSettings />,
  "admin/user-settings": () => <UserSettingDrawer open onClose={noop} embedded />,
  "admin/groups": () => <UserGroupSettings />,

  "bookkeeper/general": ({ onSaveSuccess }) => <BookkeeperGeneral onSaveSuccess={onSaveSuccess} />,
  "bookkeeper/shift": () => <ShiftLists />,
  "bookkeeper/shift-management": () => <ShiftManagement initialProjectId={null} />,
  "bookkeeper/payroll": ({ onSaveSuccess }) => <Payroll onSaveSuccess={onSaveSuccess} />,
  "bookkeeper/rate-settings": () => <RateSetting />,
  "bookkeeper/penalty-setting": () => <PenaltySettings />,
  "bookkeeper/bookkeeper-setting": ({ onSaveSuccess }) => (
    <BookkeeperSetting onSaveSuccess={onSaveSuccess} limitedAccess={false} />
  ),
  "bookkeeper/expense-category": () => <ExpenseCategoryList />,

  "leaves/general": () => <LeavesGeneral />,
  "leaves/leaves": () => <LeaveTypeList />,
  "leaves/holiday": () => <HolidayList />,

  "commercial/general": ({ onSaveSuccess }) => <CommercialGeneral onSaveSuccess={onSaveSuccess} />,
  "commercial/role": () => <ProjectRolesList />,
  "commercial/project": () => <AdminProjects />,
  "commercial/price-work": ({ onSaveSuccess }) => <TaskPricingMatrix onSaveSuccess={onSaveSuccess} />,
  "commercial/trades": () => <TaskTradeSettings />,
  "commercial/task-categories": () => <TaskCategories />,
  "commercial/sub-categories": () => <TaskSubCategories />,
  "commercial/survey-templates": ({ isAdmin }) => surveySettings(isAdmin, <SurveyTemplates />),
  "commercial/nhf-rates": ({ isAdmin }) => surveySettings(isAdmin, <SurveyNhfRates />),
  "commercial/survey-units": ({ isAdmin }) => surveySettings(isAdmin, <SurveyUnits />),

  "health-safety/hazards": ({ companyId }) => <HazardList companyId={companyId} />,
  "health-safety/incident-types": ({ companyId }) => <IncidentTypeList companyId={companyId} />,
  "health-safety/threat-levels": ({ companyId }) => <ThreatLevelList companyId={companyId} />,

  "procurement/store-settings": () => <StoreSettings />,
  "procurement/store-limit": () => <StoreLimit />,
  "procurement/units": () => <UnitList />,
  "procurement/product-permissions": () => <ProductSetting />,
  "procurement/add-store": () => <StoreList openCreateOnLoad />,
};

export default panels;
