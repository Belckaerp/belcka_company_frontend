import React, { useEffect, useState } from "react";
import {
  Box,
  Grid,
  IconButton,
  Typography,
  Button,
  Autocomplete,
  TextField,
  Stack,
  MenuItem,
} from "@mui/material";
import CustomTextField from "@/app/components/forms/theme-elements/CustomTextField";
import api from "@/utils/axios";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import { IconClockHour4, IconSettings, IconX } from "@tabler/icons-react";
import { ModalShell, modalPrimaryBtnSx, modalTextBtnSx } from "@/app/components/apps/surveys/shared/FormModal";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import IOSSwitch from "@/app/components/common/IOSSwitch";

interface FormData {
  id?: number;
  name: string;
  address: string;
  budget: string;
  description?: string;
  code: number;
  // shift_ids: string;
  team_ids: string;
  user_ids?: string;
  setting_user_ids?: string;
  user_roles?: { user_id: number; project_role_id: number | null }[];
  company_id: number;
  workzone_ids?: string;
  project_limit?: string | number;
  allow_work?: boolean;
  // Uplift % the QS adds on top of the NHF rates in surveys (0–100, default 10).
  uplift_percent?: string | number;
}

// interface Shift {
//   id: number | null;
//   name: string;
// }

interface Team {
  id: number | null;
  name: string;
  is_check_limit?: boolean;
}

interface AssignedUser {
  id: number;
  name: string;
  user_image?: string | null;
  user_thumb_image?: string | null;
}

interface ProjectRoleOption {
  id: number;
  name: string;
}

interface Geofence {
  id: number;
  name: string;
}

interface BudgetSettingRow {
  id?: number;
  localId: string;
  type: string;
  budget_amount: string;
}

// Labels and field groups: as before in Project detail › Settings (embedded), the client's modal look in the popup
// (regular 14px label 5px above its field). Kept outside the component so the inputs are not re-created when typing.
const FieldLabel: React.FC<{ embedded: boolean; modal?: string; children: React.ReactNode }> = ({ embedded, modal, children }) =>
  embedded ? (
    <Typography variant="h5" mt={0} className="f-14">
      {children}
    </Typography>
  ) : (
    <Typography component="span" sx={{ fontSize: "0.875rem", fontWeight: "400 !important", color: "#11142d", lineHeight: 1.5, mb: "0 !important" }}>
      {modal ?? children}
    </Typography>
  );

const FieldGroup: React.FC<{ embedded: boolean; children: React.ReactNode }> = ({ embedded, children }) =>
  embedded ? <>{children}</> : <Box sx={{ display: "flex", flexDirection: "column", gap: "5px", minWidth: 0 }}>{children}</Box>;

const modalHintSx = { fontSize: "0.78rem", lineHeight: 1.5, color: "#777e89" };
// Two short fields side by side in the popup (one under the other on a phone).
const modalPairSx = { display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: "17px" };
// A team / user row and the "Allow to start work" row in the popup.
const modalRowCardSx = { border: "1px solid #e0e3e6", borderRadius: "8px", bgcolor: "#fff", px: "12px", py: "6px", minHeight: 42 };

interface EditProjectProps {
  open: boolean;
  onClose: () => void;
  onBudgetSaved?: () => void;
  formData: FormData;
  setFormData: React.Dispatch<React.SetStateAction<FormData>>;
  handleSubmit: (e: React.FormEvent) => void;
  isSaving: boolean;
  project: any;
  assignedUsers?: {
    id: number;
    name?: string;
    role_id?: number | null;
    role_name?: string | null;
  }[];
  onAssigneeRoleChange?: (
    users: {
      id: number;
      name: string;
      role_id?: number | null;
      role_name?: string | null;
    }[],
  ) => void;
  embedded?: boolean;
  showSettingsAccess?: boolean;
  sections?: { id: number; name: string }[];
  sectionId?: string;
  onSectionChange?: (sectionId: string) => void;
}

const EditProject: React.FC<EditProjectProps> = ({
  open,
  onClose,
  onBudgetSaved,
  formData,
  setFormData,
  handleSubmit,
  project,
  assignedUsers,
  onAssigneeRoleChange,
  isSaving,
  embedded = false,
  showSettingsAccess = false,
  sections,
  sectionId = "",
  onSectionChange,
}) => {
  const router = useRouter();

  const normalizeBudgetValue = (value: unknown) =>
    String(value ?? "").replace(/[^0-9.]/g, "");

  const getBudgetFieldValue = (value: unknown) =>
    normalizeBudgetValue(value) || "0";

  const defaultBudgetTypes = ["Labor", "Material", "Others"];

  const createDefaultBudgetSettings = (): BudgetSettingRow[] =>
    defaultBudgetTypes.map((type) => ({
      localId: `${type}-${Date.now()}-${Math.random()}`,
      type,
      budget_amount: "0",
    }));

  const normalizeBudgetSettings = (settings: any[]): BudgetSettingRow[] => {
    if (!settings.length) {
      return createDefaultBudgetSettings();
    }

    const normalizedSettings = settings.map((setting) => ({
      id: setting.id,
      localId: String(setting.id ?? `${Date.now()}-${Math.random()}`),
      type: setting.type ?? "",
      budget_amount: getBudgetFieldValue(setting.budget_amount),
    }));

    const defaultRows = defaultBudgetTypes.map((type) => {
      const savedDefault = normalizedSettings.find(
        (setting) => setting.type.toLowerCase() === type.toLowerCase(),
      );

      return (
        savedDefault || {
          localId: `${type}-${Date.now()}-${Math.random()}`,
          type,
          budget_amount: "0",
        }
      );
    });

    const customRows = normalizedSettings.filter(
      (setting) =>
        !defaultBudgetTypes.some(
          (type) => type.toLowerCase() === setting.type.toLowerCase(),
        ),
    );

    return [...defaultRows, ...customRows];
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;

    if (
      (name === "budget" || name === "project_limit") &&
      !/^\d*$/.test(value)
    ) {
      return;
    }
    // Uplift %: up to 3 digits and 2 decimals, never above 100.
    if (
      name === "uplift_percent" &&
      (!/^\d{0,3}(\.\d{0,2})?$/.test(value) || Number(value) > 100)
    ) {
      return;
    }

    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  const mapAssignedRoles = (
    users: { id: number; role_id?: number | null }[] = [],
  ) =>
    users.map((u) => ({
      user_id: Number(u.id),
      project_role_id: u.role_id ? Number(u.role_id) : null,
    }));

  useEffect(() => {
    if (project) {
      const roleUsers = assignedUsers ?? project.assigned_users ?? [];
      setFormData({
        id: project.id,
        name: project.name || "",
        address: project.address || "",
        budget: String(project.budget || ""),
        description: project.description || "",
        code: project.code || "",
        company_id: project.company_id || 0,
        project_limit:
          project.project_limit === 0 || project.project_limit
            ? String(project.project_limit)
            : "",
        allow_work: project.allow_work !== false,
        uplift_percent:
          project.uplift_percent === 0 || project.uplift_percent
            ? String(Number(project.uplift_percent))
            : "10",
        // shift_ids: (project.shifts || []).map((s: any) => s.id).join(","),
        team_ids: (project.teams || []).map((t: any) => t.id).join(","),
        user_ids: (project.assigned_users || [])
          .map((u: any) => u.id)
          .join(","),
        user_roles: mapAssignedRoles(roleUsers),
        ...(showSettingsAccess
          ? {
              setting_user_ids: (project.setting_users || [])
                .map((u: any) => u.id)
                .join(","),
            }
          : {}),
        workzone_ids: (project.project_address || [])
          .map((g: any) => g.workzone_id)
          .join(","),
      });
      const limits: Record<number, boolean> = {};
      (project.teams || []).forEach((item: any) => {
        if (item?.id != null)
          limits[Number(item.id)] = Boolean(item.is_check_limit);
      });
      setTeamCheckLimits(limits);
      const defaultSettings = createDefaultBudgetSettings();
      setBudgetSettings(defaultSettings);
      setSavedBudgetSettings(defaultSettings);
    }
  }, [project, showSettingsAccess, setFormData]);

  useEffect(() => {
    if (!assignedUsers) return;
    setFormData((prevData) => ({
      ...prevData,
      user_roles: mapAssignedRoles(assignedUsers),
    }));
  }, [assignedUsers, setFormData]);

  // const [shift, setShift] = useState<Shift[]>([]);
  const [team, setTeam] = useState<Team[]>([]);
  const [teamCheckLimits, setTeamCheckLimits] = useState<
    Record<number, boolean>
  >({});
  const [teamSwitchIds, setTeamSwitchIds] = useState<Set<number>>(new Set());
  const [teamToAdd, setTeamToAdd] = useState<Team | null>(null);
  const [userToAdd, setUserToAdd] = useState<AssignedUser | null>(null);
  const [users, setUsers] = useState<AssignedUser[]>([]);
  const [roles, setRoles] = useState<ProjectRoleOption[]>([]);
  const [geofence, setGeofence] = useState<Geofence[]>([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [currency, setCurrency] = useState("");

  const [budgetSettings, setBudgetSettings] = useState<BudgetSettingRow[]>([
    ...createDefaultBudgetSettings(),
  ]);
  const [savedBudgetSettings, setSavedBudgetSettings] = useState<
    BudgetSettingRow[]
  >(createDefaultBudgetSettings());

  const [isBudgetSaving, setIsBudgetSaving] = useState(false);
  const [isBudgetLoading, setIsBudgetLoading] = useState(false);

  const session = useSession();
  const user = session.data?.user as User & { company_id?: number | null };

  const usedBudget = budgetSettings.reduce(
    (total, row) =>
      total + Number(normalizeBudgetValue(row.budget_amount) || 0),
    0,
  );
  const formatCurrency = (value: number) =>
    `${currency}${Number.isFinite(value) ? value.toLocaleString() : "0"}`;

  const fetchBudgetSettings = async () => {
    if (!project?.id) {
      const defaultSettings = createDefaultBudgetSettings();
      setBudgetSettings(defaultSettings);
      setSavedBudgetSettings(defaultSettings);
      return;
    }

    try {
      setIsBudgetLoading(true);
      const res = await api.get(
        `project/get-budget-settings?project_id=${project.id}`,
      );
      const nextSettings = normalizeBudgetSettings(res.data?.info || []);
      if (res.data.IsSuccess) {
        setCurrency(res.data.currency);
      }
      setBudgetSettings(nextSettings);
      setSavedBudgetSettings(nextSettings);
    } catch (error) {
      console.error("Failed to fetch project budget settings", error);
      const defaultSettings = createDefaultBudgetSettings();
      setBudgetSettings(defaultSettings);
      setSavedBudgetSettings(defaultSettings);
    } finally {
      setIsBudgetLoading(false);
    }
  };

  const handleBudgetSettingChange = (
    localId: string,
    field: "type" | "budget_amount",
    value: string,
  ) => {
    if (field === "budget_amount" && !/^\d*\.?\d{0,2}$/.test(value)) {
      return;
    }

    setBudgetSettings((prev) =>
      prev.map((row) =>
        row.localId === localId
          ? {
              ...row,
              [field]: field === "budget_amount" && value === "" ? "0" : value,
            }
          : row,
      ),
    );
  };

  const isBudgetTypeReadOnly = (row: BudgetSettingRow) =>
    Boolean(row.id) ||
    defaultBudgetTypes.some(
      (type) => type.toLowerCase() === row.type.toLowerCase(),
    );

  const handleBudgetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const settingsToSave = budgetSettings
      .map((row) => ({
        id: row.id,
        type: row.type.trim(),
        budget_amount: getBudgetFieldValue(row.budget_amount),
      }))
      .filter((row) => row.type || Number(row.budget_amount) > 0);

    if (settingsToSave.some((row) => !row.type)) {
      toast.error("Budget type is required when amount is greater than 0");
      return;
    }

    setIsBudgetSaving(true);

    try {
      const payload = {
        project_id: project?.id || formData.id,
        settings: settingsToSave,
      };

      const result = await api.post("project/store-budget-settings", payload);

      if (result.data.IsSuccess) {
        toast.success(result.data.message);
        const nextSettings = normalizeBudgetSettings(result.data?.info || []);
        setBudgetSettings(nextSettings);
        setSavedBudgetSettings(nextSettings);
        onBudgetSaved?.();
        setSettingsOpen(false);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsBudgetSaving(false);
    }
  };

  const handleBudgetClose = () => {
    setBudgetSettings(savedBudgetSettings.map((row) => ({ ...row })));
    setSettingsOpen(false);
  };

  // useEffect(() => {
  //   const getShifts = async () => {
  //     try {
  //       const res = await api.get(
  //         `get-company-resources?flag=shiftList&company_id=${user.company_id}`
  //       );
  //       if (res.data?.info) {
  //         setShift(res.data.info);
  //       }
  //     } catch (err) {
  //       console.error("Failed to refresh project data", err);
  //     }
  //   };
  //   if (open == true) {
  //     getShifts();
  //   }
  // }, [open, user?.company_id]);

  useEffect(() => {
    if (!open) {
      setSettingsOpen(false);
    }
  }, [open]);

  useEffect(() => {
    const getTeams = async () => {
      try {
        const res = await api.get(
          `get-company-resources?flag=teamList&company_id=${user.company_id}`,
        );
        if (res.data?.info) {
          setTeam(res.data.info);
        }
      } catch (err) {
        console.error("Failed to refresh project data", err);
      }
    };
    if (open || embedded) {
      getTeams();
    }
  }, [open, embedded, user?.company_id]);

  useEffect(() => {
    const getUsers = async () => {
      try {
        const res = await api.get(
          `get-company-resources?flag=usersList&company_id=${user.company_id}`,
        );
        if (res.data?.info) {
          const uniqueUsers = Array.from(
            new Map(
              (res.data.info as AssignedUser[])
                .filter((item) => item?.id != null)
                .map((item) => [item.id, item]),
            ).values(),
          );
          setUsers(uniqueUsers);
        }
      } catch (err) {
        console.error("Failed to load users", err);
      }
    };
    if (open || embedded) {
      getUsers();
    }
  }, [open, embedded, user?.company_id]);

  useEffect(() => {
    const getRoles = async () => {
      try {
        const res = await api.get(
          `project-roles/get?company_id=${user.company_id}`,
        );
        if (res.data?.info) {
          setRoles(
            (res.data.info as ProjectRoleOption[])
              .filter((item) => item?.id != null)
              .map((item) => ({ id: item.id, name: item.name })),
          );
        }
      } catch (err) {
        console.error("Failed to load project roles", err);
      }
    };
    if (open || embedded) {
      getRoles();
    }
  }, [open, embedded, user?.company_id]);

  const handleAssigneeRoleChange = async (
    userId: number,
    newRole: ProjectRoleOption | null,
    assignedRows: { id: number; name: string }[],
  ) => {
    const roleId = newRole?.id ? Number(newRole.id) : null;
    setFormData((prevData) => {
      const nextRoles = (prevData.user_roles || []).filter(
        (role) => Number(role.user_id) !== Number(userId),
      );
      nextRoles.push({
        user_id: Number(userId),
        project_role_id: roleId,
      });
      return { ...prevData, user_roles: nextRoles };
    });

    const nextAssigned = assignedRows.map((row) => {
      const isTarget = Number(row.id) === Number(userId);
      const parentRow = assignedUsers?.find(
        (item) => Number(item.id) === Number(row.id),
      );
      const currentRole = (formData.user_roles || []).find(
        (role) => Number(role.user_id) === Number(row.id),
      );
      const currentRoleOption = roles.find(
        (role) => Number(role.id) === Number(currentRole?.project_role_id),
      );
      return {
        id: Number(row.id),
        name: row.name,
        role_id: isTarget
          ? roleId
          : (parentRow?.role_id ?? currentRoleOption?.id ?? null),
        role_name: isTarget
          ? (newRole?.name ?? null)
          : (parentRow?.role_name ?? currentRoleOption?.name ?? null),
      };
    });
    onAssigneeRoleChange?.(nextAssigned);

    if (!onAssigneeRoleChange || !project?.id || !user?.company_id) return;

    try {
      const res = await api.post("project/update-assignee-role", {
        company_id: user.company_id,
        project_id: project.id,
        user_id: userId,
        project_role_id: roleId,
      });
      if (res.data?.IsSuccess) {
        if (Array.isArray(res.data.info)) {
          onAssigneeRoleChange(res.data.info);
        }
      } else {
        toast.error(res.data?.message || "Failed to update role");
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to update role");
    }
  };

  const handleTeamCheckLimit = async (teamId: number, checked: boolean) => {
    if (!project?.id || !user?.company_id) {
      toast.error("Save the project before changing the team switch.");
      return;
    }
    const previous = Boolean(teamCheckLimits[teamId]);
    setTeamCheckLimits((current) => ({ ...current, [teamId]: checked }));
    setTeamSwitchIds((current) => new Set(current).add(teamId));
    try {
      const res = await api.post("project/team-check-limit", {
        company_id: user.company_id,
        project_id: project.id,
        team_id: teamId,
        is_check_limit: checked,
      });
      if (res.data?.IsSuccess === false) {
        setTeamCheckLimits((current) => ({ ...current, [teamId]: previous }));
        toast.error(res.data.message || "Failed to update the team switch.");
      }
    } catch (error: any) {
      setTeamCheckLimits((current) => ({ ...current, [teamId]: previous }));
      toast.error(
        error?.response?.data?.message || "Failed to update the team switch.",
      );
    } finally {
      setTeamSwitchIds((current) => {
        const next = new Set(current);
        next.delete(teamId);
        return next;
      });
    }
  };

  const removeSelectedTeam = (teamId: number) => {
    const nextIds = String(formData.team_ids || "")
      .split(",")
      .filter((id) => id && Number(id) !== teamId);
    setFormData({ ...formData, team_ids: nextIds.join(",") });
  };

  const removeSelectedUser = (userId: number) => {
    const nextIds = String(formData.user_ids || "")
      .split(",")
      .map((value) => Number(value.trim()))
      .filter(
        (value) => Number.isInteger(value) && value > 0 && value !== userId,
      );
    setFormData({
      ...formData,
      user_ids: nextIds.join(","),
      user_roles: (formData.user_roles || []).filter(
        (role) => Number(role.user_id) !== userId,
      ),
    });
    if (onAssigneeRoleChange) {
      onAssigneeRoleChange(
        (assignedUsers || [])
          .filter(
            (item) => Number(item.id) !== userId && item.name !== undefined,
          )
          .map((item) => ({
            ...item,
            name: item.name!,
          })),
      );
    }
  };

  const addSelectedTeam = (option: Team | null) => {
    if (!option || option.id == null) return;
    const teamId = Number(option.id);
    const current = String(formData.team_ids || "")
      .split(",")
      .filter(Boolean);
    if (current.includes(String(teamId))) return;
    setTeamCheckLimits((currentLimits) => ({
      ...currentLimits,
      [teamId]: currentLimits[teamId] ?? Boolean(option.is_check_limit),
    }));
    setFormData({
      ...formData,
      team_ids: [...current, String(teamId)].join(","),
    });
    setTeamToAdd(null);
  };

  const addSelectedUser = (option: AssignedUser | null) => {
    if (!option?.id) return;
    const userId = Number(option.id);
    const current = String(formData.user_ids || "")
      .split(",")
      .map((value) => Number(value.trim()))
      .filter((value) => Number.isInteger(value) && value > 0);
    if (current.includes(userId)) return;
    setFormData({
      ...formData,
      user_ids: [...current, userId].join(","),
    });
    setUserToAdd(null);
  };

  useEffect(() => {
    const getGeofence = async () => {
      try {
        const res = await api.get(
          `work-zone/get?company_id=${user.company_id}`,
        );
        if (res.data?.info) {
          const zones: Geofence[] = res.data.info.map((z: any) => ({
            id: z.id,
            name: z.name,
          }));
          setGeofence(zones);
        }
      } catch (err) {
        console.error("Failed to refresh project data", err);
      }
    };
    if (open || embedded) {
      getGeofence();
    }
  }, [open, embedded, user?.company_id]);

  async function onHandleSetting() {
    await fetchBudgetSettings();
    setSettingsOpen(true);
  }

  const handleShiftManagementClick = () => {
    const projectId = project?.id || formData.id;

    if (!projectId) {
      toast.error("Project is required to open shift management");
      return;
    }

    onClose();
    router.push(
      `/system-admin/admin/general?page=shift-management&project_id=${Number(projectId)}`,
    );
  };

  // The fields (the same state for the Project detail settings page and for the popup).
  const fields = (() => {
                const selectedTeamIds = (formData.team_ids || "")
                  .split(",")
                  .filter(Boolean);
                const nameField = (
                  <FieldGroup embedded={embedded}>
                    <FieldLabel embedded={embedded}>Name</FieldLabel>
                    <CustomTextField
                      id="name"
                      name="name"
                      placeholder="Enter address name.."
                      value={formData.name}
                      onChange={handleChange}
                      variant="outlined"
                      inputProps={{ maxLength: 50 }}
                      fullWidth
                    />
                  </FieldGroup>
                );
                const selectedTeams = selectedTeamIds.map((id) => {
                  const fromList = team.find((item) => String(item.id) === id);
                  if (fromList) return fromList;
                  const fromProject = (project?.teams || []).find(
                    (item: {
                      id?: number;
                      name?: string;
                      is_check_limit?: boolean;
                    }) => String(item.id) === id,
                  );
                  return {
                    id: Number(id),
                    name: fromProject?.name || `Team ${id}`,
                    is_check_limit: Boolean(fromProject?.is_check_limit),
                  };
                });
                const teamsField = (
                  <FieldGroup embedded={embedded}>
                    <FieldLabel embedded={embedded}>Teams</FieldLabel>
                    <Stack spacing={1} mt={1}>
                      {selectedTeams.length === 0 ? (
                        <Typography variant="body2" color="text.secondary">
                          No teams added.
                        </Typography>
                      ) : (
                        selectedTeams.map((item) => {
                          const teamId = Number(item.id);
                          return (
                            <Stack
                              key={item.id}
                              direction="row"
                              spacing={1}
                              alignItems="center"
                              sx={
                                embedded
                                  ? {
                                      border: 1,
                                      borderColor: "divider",
                                      borderRadius: 1.5,
                                      px: 1.5,
                                      py: 0.75,
                                    }
                                  : modalRowCardSx
                              }
                            >
                              <Typography
                                className="f-14"
                                noWrap
                                sx={{ flex: 1, minWidth: 0, fontWeight: 500 }}
                              >
                                {item.name}
                              </Typography>
                              <IOSSwitch
                                color="primary"
                                checked={Boolean(teamCheckLimits[teamId])}
                                disabled={teamSwitchIds.has(teamId)}
                                onChange={(event) =>
                                  handleTeamCheckLimit(
                                    teamId,
                                    event.target.checked,
                                  )
                                }
                              />
                              <IconButton
                                size="small"
                                aria-label="Remove team"
                                onClick={() => removeSelectedTeam(teamId)}
                              >
                                <IconX size={16} />
                              </IconButton>
                            </Stack>
                          );
                        })
                      )}
                    </Stack>
                    <Autocomplete
                      size="small"
                      sx={{ mt: 1 }}
                      options={team.filter(
                        (item) =>
                          item.id != null &&
                          !selectedTeamIds.includes(String(item.id)),
                      )}
                      value={teamToAdd}
                      onChange={(_, option) => addSelectedTeam(option)}
                      getOptionLabel={(option) => option.name}
                      isOptionEqualToValue={(option, value) =>
                        option.id === value.id
                      }
                      renderInput={(params) => (
                        <CustomTextField {...params} placeholder="Add team" />
                      )}
                    />
                  </FieldGroup>
                );
                const assignedIdList = String(formData.user_ids || "")
                  .split(",")
                  .map((value) => Number(value.trim()))
                  .filter((value) => Number.isInteger(value) && value > 0);
                const assignedUserRows = assignedIdList.map((id) => {
                  const fromUsers = users.find(
                    (item) => Number(item.id) === id,
                  );
                  const fromProject = (project?.assigned_users || []).find(
                    (item: any) => Number(item.id) === id,
                  );
                  const fromAssigned = assignedUsers?.find(
                    (item) => Number(item.id) === id,
                  );
                  return (
                    fromUsers ||
                    fromAssigned ||
                    fromProject || { id, name: `User ${id}` }
                  );
                });
                const usersField = (
                  <FieldGroup embedded={embedded}>
                    <FieldLabel embedded={embedded}>Assigned users</FieldLabel>
                    <Stack spacing={1} mt={1}>
                      {assignedUserRows.length === 0 ? (
                        <Typography variant="body2" color="text.secondary">
                          No users added.
                        </Typography>
                      ) : (
                        assignedUserRows.map((item) => {
                          const selectedRoleId =
                            (formData.user_roles || []).find(
                              (role) =>
                                Number(role.user_id) === Number(item.id),
                            )?.project_role_id ?? null;
                          const selectedRole =
                            roles.find(
                              (role) =>
                                Number(role.id) === Number(selectedRoleId),
                            ) || null;
                          return (
                            <Stack
                              key={item.id}
                              direction="row"
                              spacing={1}
                              alignItems="center"
                              sx={
                                embedded
                                  ? {
                                      border: 1,
                                      borderColor: "divider",
                                      borderRadius: 1.5,
                                      px: 1.5,
                                      py: 0.75,
                                    }
                                  : modalRowCardSx
                              }
                            >
                              <Typography
                                className="f-14"
                                noWrap
                                sx={{ flex: 1, minWidth: 0, fontWeight: 500 }}
                              >
                                {item.name}
                              </Typography>
                              <Autocomplete
                                size="small"
                                sx={{
                                  width: { xs: 140, sm: 220 },
                                  flexShrink: 0,
                                }}
                                options={roles}
                                value={selectedRole}
                                onChange={(_, newValue) => {
                                  handleAssigneeRoleChange(
                                    Number(item.id),
                                    newValue,
                                    assignedUserRows,
                                  );
                                }}
                                getOptionLabel={(option) => option.name}
                                isOptionEqualToValue={(option, value) =>
                                  option.id === value.id
                                }
                                renderInput={(params) => (
                                  <CustomTextField
                                    {...params}
                                    placeholder="Select role"
                                  />
                                )}
                              />
                              <IconButton
                                size="small"
                                aria-label="Remove user"
                                onClick={() =>
                                  removeSelectedUser(Number(item.id))
                                }
                              >
                                <IconX size={16} />
                              </IconButton>
                            </Stack>
                          );
                        })
                      )}
                    </Stack>
                    <Autocomplete
                      size="small"
                      sx={{ mt: 1 }}
                      options={users.filter(
                        (item) => !assignedIdList.includes(Number(item.id)),
                      )}
                      value={userToAdd}
                      onChange={(_, option) => addSelectedUser(option)}
                      getOptionLabel={(option) => option.name}
                      isOptionEqualToValue={(option, value) =>
                        option.id === value.id
                      }
                      renderInput={(params) => (
                        <CustomTextField {...params} placeholder="Add user" />
                      )}
                    />
                  </FieldGroup>
                );
                // const showSettingsField = (
                //   <ProjectUserMultiSelect
                //     id="setting_user_ids"
                //     label="Project setting visible to"
                //     placeholder="Select users who can see Settings"
                //     options={users}
                //     selectedIds={formData.setting_user_ids || ""}
                //     onChange={(ids) =>
                //       setFormData({
                //         ...formData,
                //         setting_user_ids: ids,
                //       })
                //     }
                //     // helperText="These users can open this project's Settings tab. Admins can always see it, with or without being assigned."
                //     labelMt={embedded ? 0 : 2}
                //   />
                // );
                const addressField = (
                  <FieldGroup embedded={embedded}>
                    <FieldLabel embedded={embedded} modal="Site address">Site Address</FieldLabel>
                    <CustomTextField
                      id="address"
                      name="address"
                      placeholder="Site Address.."
                      value={formData.address}
                      onChange={handleChange}
                      variant="outlined"
                      fullWidth
                    />
                  </FieldGroup>
                );
                const budgetField = (
                  <FieldGroup embedded={embedded}>
                    <FieldLabel embedded={embedded}>Budget</FieldLabel>
                    <CustomTextField
                      id="budget"
                      name="budget"
                      type="text"
                      placeholder="Enter Budget.."
                      value={formData.budget}
                      onChange={handleChange}
                      inputProps={{
                        inputMode: "decimal",
                        pattern: "^[0-9]+(\\.[0-9]{0,2})?$",
                      }}
                      variant="outlined"
                      fullWidth
                    />
                  </FieldGroup>
                );
                const codeField = (
                  <FieldGroup embedded={embedded}>
                    <FieldLabel embedded={embedded} modal="Project code">Project Code</FieldLabel>
                    <CustomTextField
                      id="code"
                      name="code"
                      placeholder="Project Code.."
                      value={formData.code}
                      onChange={handleChange}
                      variant="outlined"
                      fullWidth
                    />
                  </FieldGroup>
                );
                const descriptionField = (
                  <FieldGroup embedded={embedded}>
                    <FieldLabel embedded={embedded}>Description</FieldLabel>
                    <TextField
                      id="description"
                      name="description"
                      multiline
                      minRows={embedded ? 2 : 1}
                      placeholder="Enter Description.."
                      value={formData.description}
                      onChange={handleChange}
                      variant="outlined"
                      fullWidth
                    />
                  </FieldGroup>
                );

                const projectLimitField = (
                  <FieldGroup embedded={embedded}>
                    <FieldLabel embedded={embedded} modal="Worker limit">Project Limit</FieldLabel>
                    <CustomTextField
                      id="project_limit"
                      name="project_limit"
                      placeholder="Enter project limit..."
                      value={formData.project_limit ?? ""}
                      onChange={handleChange}
                      inputProps={{ inputMode: "numeric", pattern: "[0-9]*" }}
                      variant="outlined"
                      fullWidth
                    />
                    {!embedded && (
                      <Typography sx={modalHintSx}>
                        How many users can work on this project at the same time.
                      </Typography>
                    )}
                  </FieldGroup>
                );
                const upliftField = (
                  <FieldGroup embedded={embedded}>
                    <FieldLabel embedded={embedded}>Uplift %</FieldLabel>
                    <CustomTextField
                      id="uplift_percent"
                      name="uplift_percent"
                      placeholder="10"
                      value={formData.uplift_percent ?? ""}
                      onChange={handleChange}
                      inputProps={{ inputMode: "decimal" }}
                      InputProps={{
                        endAdornment: (
                          <Typography color="text.secondary" sx={{ ml: 1 }}>
                            %
                          </Typography>
                        ),
                      }}
                      helperText="Added on top of the NHF rates when the QS prices a survey of this project. Default 10%."
                      variant="outlined"
                      fullWidth
                    />
                  </FieldGroup>
                );
                const sectionField = sections ? (
                  <FieldGroup embedded={embedded}>
                    <FieldLabel embedded={embedded}>Section</FieldLabel>
                    <CustomTextField
                      select
                      id="section_id"
                      value={sectionId}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        onSectionChange?.(e.target.value)
                      }
                      SelectProps={{ displayEmpty: true }}
                      variant="outlined"
                      fullWidth
                    >
                      <MenuItem value="">No section</MenuItem>
                      {sections.map((section) => (
                        <MenuItem key={section.id} value={String(section.id)}>
                          {section.name}
                        </MenuItem>
                      ))}
                    </CustomTextField>
                  </FieldGroup>
                ) : null;
                const allowWorkSwitch = (
                  <IOSSwitch
                    color="primary"
                    checked={formData.allow_work !== false}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        allow_work: e.target.checked,
                      })
                    }
                    inputProps={{ "aria-label": "Allow to start work" }}
                  />
                );
                const allowWorkField = embedded ? (
                  <>
                    <Typography color="text.secondary" className="f-14">
                      Allow to start work
                    </Typography>
                    {allowWorkSwitch}
                  </>
                ) : (
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    gap={2}
                    sx={modalRowCardSx}
                  >
                    <Typography sx={{ fontSize: ".875rem", color: "#11142d" }}>
                      Allow to start work
                    </Typography>
                    {allowWorkSwitch}
                  </Stack>
                );

                if (embedded) {
                  return (
                    <Grid container spacing={2.5}>
                      <Grid size={{ xs: 12, md: 6 }}>{nameField}</Grid>
                      <Grid size={{ xs: 12, md: 6 }}>{codeField}</Grid>
                      <Grid size={{ xs: 12, md: 6 }}>{descriptionField}</Grid>
                      <Grid size={{ xs: 12, md: 6 }}>{addressField}</Grid>
                      <Grid size={{ xs: 12, md: 6 }}>{projectLimitField}</Grid>
                      <Grid size={{ xs: 12, md: 6 }}>{allowWorkField}</Grid>
                      <Grid size={{ xs: 12, md: 6 }}>{upliftField}</Grid>
                      <Grid size={{ xs: 12, md: 6 }} />
                      <Grid size={{ xs: 12, md: 6 }}>{teamsField}</Grid>
                      <Grid size={{ xs: 12, md: 6 }}>{usersField}</Grid>
                    </Grid>
                  );
                }

                // Client's modal: the fields one under the other, short ones two in a row.
                return (
                  <>
                    {nameField}
                    {sectionField}
                    <Box sx={modalPairSx}>
                      {codeField}
                      {budgetField}
                    </Box>
                    {descriptionField}
                    {addressField}
                    <Box sx={modalPairSx}>
                      {projectLimitField}
                      {upliftField}
                    </Box>
                    {allowWorkField}
                    {teamsField}
                    {usersField}
                  </>
                );
  })();

  // Project detail › Settings: the form in the page, as before.
  const formContent = (
    <Box display="flex" flexDirection="column" height="auto">
      <Box height="auto">
        <form onSubmit={handleSubmit} className="address-form">
          <Grid container>
            <Grid size={{ xs: 12 }}>{fields}</Grid>
          </Grid>
          <Box
            sx={{
              display: "flex",
              justifyContent: "start",
              gap: 2,
              marginTop: 3,
            }}
          >
            <Button
              color="primary"
              variant="contained"
              size="large"
              type="submit"
              disabled={isSaving}
              className="drawer_buttons"
            >
              {isSaving ? "Saving..." : "Save"}
            </Button>
          </Box>
        </form>
      </Box>
    </Box>
  );

  return (
    <>
      {embedded ? (
        formContent
      ) : (
        // System Administration › Project: Edit in the client's centred modal. Shift management and the budget
        // settings (the old header link and gear) sit at the bottom left; Close and Save at the bottom right.
        <ModalShell
          open={open}
          title="Edit project"
          onClose={onClose}
          busy={isSaving}
          width={640}
          onSubmit={handleSubmit}
          // IOSSwitch already sets the knob's 3px margin: no extra padding from the modal's switch style.
          contentSx={{ "&&& .MuiSwitch-root .MuiSwitch-switchBase": { p: 0 }, borderBottom: "1px solid #e0e3e6" }}
          footerStart={
            <Stack direction="row" gap="4px" flexWrap="wrap">
              <Button
                startIcon={<IconClockHour4 size={16} />}
                onClick={handleShiftManagementClick}
                sx={[modalTextBtnSx, { color: "primary.main", "&:hover": { color: "primary.main" } }]}
              >
                Shift management
              </Button>
              <Button
                startIcon={<IconSettings size={16} />}
                onClick={onHandleSetting}
                sx={[modalTextBtnSx, { color: "primary.main", "&:hover": { color: "primary.main" } }]}
              >
                Budget settings
              </Button>
            </Stack>
          }
          footer={
            <>
              <Button onClick={onClose} sx={modalTextBtnSx}>
                Close
              </Button>
              <Button type="submit" variant="contained" disabled={isSaving} sx={modalPrimaryBtnSx}>
                {isSaving ? "Saving..." : "Save"}
              </Button>
            </>
          }
        >
          {fields}
        </ModalShell>
      )}
      {!embedded && (
        // Budget per type (Labor, Material, Others and the company's own types), as before.
        <ModalShell
          open={settingsOpen}
          title="Budget settings"
          subtitle={formData.name || project?.name}
          onClose={handleBudgetClose}
          busy={isBudgetSaving}
          contentSx={{ borderBottom: "1px solid #e0e3e6" }}
          width={480}
          onSubmit={handleBudgetSubmit}
          footerStart={
            <Typography sx={{ fontSize: ".85rem", color: "#777e89" }}>
              Total: <Box component="b" sx={{ color: "#11142d", fontWeight: 600 }}>{formatCurrency(usedBudget)}</Box>
            </Typography>
          }
          footer={
            <>
              <Button onClick={handleBudgetClose} sx={modalTextBtnSx}>
                Close
              </Button>
              <Button type="submit" variant="contained" disabled={isBudgetSaving} sx={modalPrimaryBtnSx}>
                {isBudgetSaving ? "Saving..." : "Save"}
              </Button>
            </>
          }
        >
          <Stack direction="row" gap="8px" sx={{ mb: "-12px" }}>
            <Typography sx={{ flex: 1, fontSize: ".875rem", color: "#11142d" }}>Type</Typography>
            <Typography sx={{ width: 140, flexShrink: 0, fontSize: ".875rem", color: "#11142d" }}>Amount</Typography>
          </Stack>
          {budgetSettings.map((row) => (
            <Box key={row.localId} display="flex" alignItems="flex-start" gap="8px">
              <CustomTextField
                id={`budget-type-${row.localId}`}
                name="type"
                placeholder="Type"
                value={row.type}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  handleBudgetSettingChange(row.localId, "type", e.target.value)
                }
                inputProps={{ maxLength: 50, "aria-label": "Budget type" }}
                InputProps={{ readOnly: isBudgetTypeReadOnly(row) }}
                fullWidth
                disabled={isBudgetLoading}
                sx={{ "& .MuiInputBase-input.Mui-readOnly": { cursor: "default" } }}
              />
              <CustomTextField
                id={`budget-amount-${row.localId}`}
                name="budget_amount"
                type="text"
                placeholder="0"
                value={row.budget_amount}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  handleBudgetSettingChange(row.localId, "budget_amount", e.target.value)
                }
                inputProps={{
                  inputMode: "decimal",
                  pattern: "^[0-9]+(\\.[0-9]{0,2})?$",
                  "aria-label": `${row.type || "Budget"} amount`,
                }}
                InputProps={{
                  startAdornment: currency ? (
                    <Typography sx={{ mr: "4px", color: "#777e89", fontSize: ".875rem" }}>{currency}</Typography>
                  ) : undefined,
                }}
                sx={{ width: 140, flexShrink: 0 }}
                disabled={isBudgetLoading}
              />
            </Box>
          ))}
        </ModalShell>
      )}
    </>
  );
};

export default EditProject;
