"use client";

import React from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import AdminGeneral from "./AdminGeneral";
import SectionTabs from "./SectionTabs";
import { SettingsAccessProvider } from "@/app/components/apps/surveys/settings/access";

// System Administration screens, laid out like the client's design playground: one Admin General menu with
// tabs (General, Project, Pricework, Survey, Trades, Users...), General with a left menu of pages.
// Keyed by "<group>/<tab>" as in the /system-admin/[group]/[tab] route (see SectionItems.ts); the old
// addresses open the new place (MOVED in [group]/[tab]/page.tsx).

type PanelContext = {
  companyId: number;
  isAdmin: boolean;
  onSaveSuccess: () => void;
};

const load = (loader: () => Promise<{ default: React.ComponentType<any> }>) =>
  dynamic(loader, { ssr: false });

// Admin Panel
const NotificationSettings = load(() => import("@/app/components/apps/settings/notifications"));
const TradesWorkspace = load(() => import("@/app/components/apps/settings/trades-workspace"));
const ClientList = load(() => import("@/app/components/apps/clients/list"));
const RemoveUsers = load(() => import("@/app/components/apps/settings/remove-users/list"));
const RequestAction = load(() => import("@/app/components/apps/settings/request-action/list"));
const HistoryList = load(() => import("@/app/components/apps/settings/history"));
const UserGroupSettings = load(() => import("@/app/components/apps/settings/user-groups"));
const AdminProjects = load(() => import("@/app/components/apps/settings/projects"));
const Forms = load(() => import("@/app/components/apps/forms"));
const PermissionAccess = load(() => import("@/app/components/apps/permission-access"));
const IpSettings = load(() => import("@/app/components/apps/users/list/IpSettings"));
const ArchiveSettings = load(() => import("@/app/components/apps/users/list/ArchiveSettings"));
const StoreSettings = load(() => import("@/app/components/apps/settings/store-settings"));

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

// Survey settings: anyone given the section may view them; only a company admin may change them (the API checks it too).
const SurveyTemplates = load(() => import("@/app/components/apps/surveys/settings/templates"));
const SurveyUnits = load(() => import("@/app/components/apps/surveys/settings/units"));
const NhfRates = load(() => import("@/app/components/apps/surveys/settings/nhf-rates"));

// Health & Safety settings (Health and Safety › Settings tab): Hazards | Incident types | Threat levels
const SafetySettings = load(() => import("@/app/components/apps/health-safety/setting/SafetySettings"));

// Opened from Edit project's Shift management button with that project open (?project_id=).
const AdminShiftManagement = () => {
  const projectId = Number(useSearchParams()?.get("project_id")) || null;
  return <ShiftManagement initialProjectId={projectId} />;
};

// The pages of General's left menu (keys and permissions in generalPages.ts).
const generalPages = ({ onSaveSuccess, isAdmin }: PanelContext): Record<string, () => React.ReactNode> => ({
  notifications: () => <NotificationSettings />,
  "time-zone": () => <BookkeeperGeneral onSaveSuccess={onSaveSuccess} part="timezone" />,
  roles: () => <ProjectRolesList />,
  ...(isAdmin
    ? {
        "project-access": () => (
          <StoreSettings
            field="is_view_all_projects"
            saveUrl="setting/change-bulk-user-project-access"
            title="Project access"
            description="Turn on the users who can see all projects. Admins always see all projects."
            adminsAlwaysOn
          />
        ),
      }
    : {}),
  clients: () => <ClientList />,
  "location-radius": () => <CommercialGeneral onSaveSuccess={onSaveSuccess} />,
  forms: () => <Forms />,
  "ip-settings": () => <IpSettings />,
  "archive-settings": () => <ArchiveSettings />,
  "penalty-settings": () => <PenaltySettings />,
  "work-before-billing": () => <BookkeeperSetting onSaveSuccess={onSaveSuccess} limitedAccess={false} part="billing" />,
  "payroll-cycle": () => <Payroll onSaveSuccess={onSaveSuccess} />,
  shifts: () => <ShiftLists />,
  "shift-management": () => <AdminShiftManagement />,
  "expense-categories": () => <ExpenseCategoryList />,
  "pay-rates": () => <RateSetting />,
  "working-hours": () => <BookkeeperGeneral onSaveSuccess={onSaveSuccess} part="working-hours" />,
  "timesheet-actions": () => <BookkeeperSetting onSaveSuccess={onSaveSuccess} limitedAccess={false} part="timesheet-actions" />,
  "leave-limit": () => <LeavesGeneral />,
  "leave-categories": () => <LeaveTypeList />,
  holidays: () => <HolidayList />,
  "kb-trades": () => <TaskTradeSettings />,
  "task-categories": () => <TaskCategories />,
  "sub-categories": () => <TaskSubCategories />,
});

const panels: Record<string, (ctx: PanelContext) => React.ReactNode> = {
  "admin/general": (ctx) => <AdminGeneral isAdmin={ctx.isAdmin} pages={generalPages(ctx)} />,
  "admin/project": () => <AdminProjects />,
  "admin/pricework": ({ isAdmin, onSaveSuccess }) => (
    <SectionTabs
      label="Pricework settings"
      isAdmin={isAdmin}
      sections={[
        { key: "pricework", label: "Pricework rates", slug: "kb_settings_price_work", render: () => <TaskPricingMatrix onSaveSuccess={onSaveSuccess} /> },
        {
          key: "nhf",
          label: "NHF Rates",
          slug: "survey_settings_nhf_rates",
          render: () => (
            <SettingsAccessProvider canEdit={isAdmin}>
              <NhfRates />
            </SettingsAccessProvider>
          ),
        },
      ]}
    />
  ),
  "admin/survey": ({ isAdmin }) => (
    <SettingsAccessProvider canEdit={isAdmin}>
      <SectionTabs
        label="Survey settings"
        isAdmin={isAdmin}
        sections={[
          { key: "templates", label: "Survey Templates", slug: "survey_settings_templates", render: () => <SurveyTemplates /> },
          { key: "units", label: "Units (UOM)", slug: "survey_settings_units", render: () => <SurveyUnits /> },
        ]}
      />
    </SettingsAccessProvider>
  ),
  "admin/trades": ({ isAdmin }) => <TradesWorkspace isAdmin={isAdmin} />,
  "admin/request-settings": () => <RequestAction />,
  "admin/groups": () => <UserGroupSettings />,
  "admin/users": ({ isAdmin }) => (
    <SectionTabs
      label="Users"
      isAdmin={isAdmin}
      sections={[
        { key: "users", label: "Users", slug: "permission_access", render: () => <PermissionAccess view="users" /> },
        { key: "removed", label: "Removed users", slug: "admin_remove_users", render: () => <RemoveUsers /> },
      ]}
    />
  ),
  "admin/history": () => <HistoryList />,

  "health-safety/settings": ({ isAdmin, companyId }) => <SafetySettings companyId={companyId} isAdmin={isAdmin} />,
};

export default panels;
