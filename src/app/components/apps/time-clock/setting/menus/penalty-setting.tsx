import React, { useEffect, useMemo, useState } from "react";
import { Typography, Button, TextField } from "@mui/material";
import api from "@/utils/axios";
import { userMatchesSearch } from "@/utils/userSearch";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import toast from "react-hot-toast";
import { Box } from "@mui/system";
import dayjs, { Dayjs } from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";

// Saved times come as "HH:mm"; dayjs needs this plugin to read that format.
dayjs.extend(customParseFormat);
import IOSSwitch from "@/app/components/common/IOSSwitch";
import { IconChevronDown, IconChevronUp } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import SearchField from "@/app/components/apps/surveys/shared/SearchField";
import { toolbarButtonSx, toolbarSearchSx } from "@/app/components/apps/surveys/shared/listStyle";
import { PolicyToggleRow, policyHintSx, policyInputSx, policyLabelSx } from "@/app/components/common/PolicyCard";

// System Administration › General › Penalty settings, in the client's settings-card look (as Archive settings):
// one card per penalty with its switch; while on, the penalty time and the Teams / Users lists.
// Behaviour and APIs unchanged: the switch and the time save at once (setting/save-general-setting),
// the lists save with Update (team|user/change-bulk-outside-penalty-status, …-auto-stop-penalty-status).

const LINE = "1px solid #e0e3e6";
const cardSx = { border: LINE, borderRadius: "12px", overflow: "hidden" };
const cardHeadSx = { px: { xs: "14px", md: "20px" }, py: { xs: "10px", md: "14px" } };
const cardBodySx = {
  display: "flex",
  flexDirection: { xs: "column", sm: "row" },
  alignItems: { xs: "stretch", sm: "flex-start" },
  justifyContent: "space-between",
  gap: "12px",
  p: { xs: "14px", md: "20px" },
} as const;

export default function PenaltySettings() {
  const { t } = useTranslation();
  const [loading, setLoading] = useState<boolean>(true);
  const [value, setValue] = React.useState<Dayjs | null>(dayjs());
  const [temp, setTemp] = useState<string>(value?.format("HH:mm") ?? "");
  const [enabled, setEnabled] = useState<boolean>(false);
  const [timeZone, setTimeZone] = useState<any>(39);
  const [teams, setTeams] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [showTeamsList, setShowTeamsList] = useState(false);
  const [showUsersList, setShowUsersList] = useState(false);
  const [isTeamsDirty, setIsTeamsDirty] = useState(false);
  const [isUsersDirty, setIsUsersDirty] = useState(false);
  const [searchTeam, setSerachTeam] = useState("");
  const [searchUser, setSerachUser] = useState("");
  const [swEnabled, setSwEnabled] = useState<boolean>(false);
  const [swValue, setSwValue] = useState<Dayjs | null>(dayjs());
  const [swTemp, setSwTemp] = useState<string>(swValue?.format("HH:mm") ?? "");
  const [swTeams, setSwTeams] = useState<any[]>(
    teams.map((t) => ({
      ...t,
      selected: t.selected || false,
      is_autostop_work_penalty: t.is_autostop_work_penalty || false,
    })),
  );

  const [swUsers, setSwUsers] = useState<any[]>(
    users.map((u) => ({
      ...u,
      selected: u.selected || false,
      is_autostop_work_penalty: u.is_autostop_work_penalty || false,
    })),
  );

  const [showSwTeamsList, setShowSwTeamsList] = useState(false);
  const [showSwUsersList, setShowSwUsersList] = useState(false);
  const [swTeamsDirty, setSwTeamsDirty] = useState(false);
  const [swUsersDirty, setSwUsersDirty] = useState(false);
  const [searchSwTeam, setSearchSwTeam] = useState("");
  const [searchSwUser, setSearchSwUser] = useState("");

  const session = useSession();
  const user = session.data?.user as User & { company_id?: number | null };

  const fetchCompanySetting = async () => {
    try {
      const res = await api.get("/setting/get-company-settings");
      if (res.data?.data) {
        setEnabled(
          res.data?.data ? res.data?.data?.is_outside_boundary_penalty : false,
        );
        setTimeZone(res.data.data.timezone_id);
        const dbTime = res.data.data.outside_boundary_penalty_minute
          ? dayjs(res.data.data.outside_boundary_penalty_minute, "HH:mm")
          : null;
        const validTime = dbTime?.isValid() ? dbTime : null;

        setValue(validTime);
        setTemp(validTime ? validTime.format("HH:mm") : "");

        setSwEnabled(res.data.data.is_autostop_work_penalty);
        const swDbTime = res.data.data.autostop_work_penalty_minute
          ? dayjs(res.data.data.autostop_work_penalty_minute, "HH:mm")
          : null;
        const validSwTime = swDbTime?.isValid() ? swDbTime : null;

        setSwValue(validSwTime);
        setSwTemp(validSwTime ? validSwTime.format("HH:mm") : "");
      }
    } catch (err) {
      console.error("Failed to fetch general setting", err);
    }
  };

  const fetchTeams = async () => {
    try {
      const res = await api.get(
        `get-company-resources?flag=teamList&company_id=${user.company_id}`,
      );
      if (res.data?.info) {
        setTeams(res.data.info);
        setSwTeams(JSON.parse(JSON.stringify(res.data.info)));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await api.get("user/get-user-lists");
      if (res.data?.info) {
        setUsers(res.data.info);
        setSwUsers(JSON.parse(JSON.stringify(res.data.info)));
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (user?.company_id) {
      fetchCompanySetting();
      fetchTeams();
      fetchUsers();
    }
  }, [user?.company_id]);

  const areAllTeamsDisabled =
    teams.length > 0
      ? teams.every((t) => !t.is_outside_boundary_penalty)
      : false;

  const areAllUsersDisabled =
    users.length > 0
      ? users.every((u) => !u.is_outside_boundary_penalty)
      : false;

  useEffect(() => {
    if (areAllTeamsDisabled && areAllUsersDisabled && isTeamsDirty) {
      handleToggle(false);
      return;
    }
  }, [areAllTeamsDisabled, areAllUsersDisabled]);

  const handleToggle = async (
    overrideStatus?: boolean,
    overrideTime?: string | null,
  ) => {
    const newStatus = overrideStatus ?? !enabled;

    setEnabled(newStatus);

    if (!newStatus) {
      setShowTeamsList(false);
      setShowUsersList(false);
    }

    const finalTime =
      overrideTime ?? (value?.isValid() ? value.format("HH:mm") : null);

    const payload = {
      is_outside_boundary_penalty: newStatus,
      timeZone,
      outside_penalty: enabled ? finalTime : null,
    };

    try {
      const res = await api.post("setting/save-general-setting", payload);
      if (res.data.IsSuccess) {
        toast.success(res.data.message);
        fetchCompanySetting();
        fetchTeams();
        fetchUsers();
        setSwTeamsDirty(false);
        setSwUsersDirty(false);
        setIsUsersDirty(false);
        setIsTeamsDirty(false);
      }
    } finally {
    }
  };

  const handleSwitchToggle = () => {
    handleToggle(!enabled);
  };

  const handleAutoSwitchToggle = () => {
    handleToggleStopWork(!swEnabled);
  };

  const handleUpdateSelectedUsers = async () => {
    try {
      const payload = {
        company_id: user.company_id,
        penalty_time: value ? value.format("HH:mm") : null,
        users: users.map((u) => ({
          id: u.id,
          is_outside_boundary_penalty: u.is_outside_boundary_penalty,
        })),
      };

      const res = await api.post(
        "user/change-bulk-outside-penalty-status",
        payload,
      );
      if (res.data.IsSuccess) {
        toast.success(res.data.message);
        fetchUsers();
        fetchTeams();
      }
    } catch (err) {}
  };

  const handleUpdateSelectedTeams = async () => {
    try {
      const payload = {
        company_id: user.company_id,
        penalty_time: value ? value.format("HH:mm") : null,
        teams: teams.map((t) => ({
          id: t.id,
          is_outside_boundary_penalty: t.is_outside_boundary_penalty,
        })),
      };

      const res = await api.post(
        "team/change-bulk-outside-penalty-status",
        payload,
      );
      if (res.data.IsSuccess) {
        toast.success(res.data.message);
        fetchUsers();
        fetchTeams();
      }
    } catch (err) {}
  };
  const TeamsDisabled =
    teams.length > 0 ? teams.every((t) => !t.is_autostop_work_penalty) : false;

  const UsersDisabled =
    users.length > 0 ? users.every((u) => !u.is_autostop_work_penalty) : false;

  useEffect(() => {
    if (TeamsDisabled && UsersDisabled && swTeamsDirty) {
      handleToggleStopWork(false);
      return;
    }
  }, [TeamsDisabled, UsersDisabled]);

  const handleToggleStopWork = async (
    overrideStatus?: boolean,
    overrideTime?: string | null,
  ) => {
    const newStatus = overrideStatus !== undefined ? overrideStatus : swEnabled;

    if (!newStatus) {
      setShowTeamsList(false);
      setShowUsersList(false);
    }

    const finalTime =
      overrideTime ?? (swValue?.isValid() ? swValue.format("HH:mm") : null);
    try {
      const payload = {
        is_autostop_work_penalty: newStatus,
        timeZone,
        penalty_time: swEnabled ? finalTime : null,
      };

      const res = await api.post("setting/save-general-setting", payload);
      if (res.data.IsSuccess) {
        toast.success(res.data.message);
        fetchCompanySetting();
        fetchTeams();
        fetchUsers();
        setSwTeamsDirty(false);
        setSwUsersDirty(false);
        setIsUsersDirty(false);
        setIsTeamsDirty(false);
      }
    } finally {
    }
  };

  const handleUpdateStopWorkTeams = async () => {
    try {
      const payload = {
        company_id: user.company_id,
        stop_work_time: swValue ? swValue.format("HH:mm") : null,
        teams: swTeams.map((t) => ({
          id: t.id,
          is_autostop_work_penalty: t.is_autostop_work_penalty,
        })),
      };

      const res = await api.post(
        "team/change-bulk-auto-stop-penalty-status",
        payload,
      );
      if (res.data.IsSuccess) {
        toast.success(res.data.message);
        fetchUsers();
        fetchTeams();
      }
    } catch (err) {}
  };

  const handleUpdateStopWorkUsers = async () => {
    try {
      const payload = {
        company_id: user.company_id,
        stop_work_time: swValue ? swValue.format("HH:mm") : null,
        users: swUsers.map((u) => ({
          id: u.id,
          is_autostop_work_penalty: u.is_autostop_work_penalty,
        })),
      };

      const res = await api.post(
        "user/change-bulk-auto-stop-penalty-status",
        payload,
      );
      if (res.data.IsSuccess) {
        toast.success(res.data.message);
        fetchUsers();
        fetchTeams();
      }
    } catch (err) {}
  };

  const filteredData = useMemo(() => {
    const s = searchTeam.toLowerCase();
    if (!s) return teams;
    return teams.filter((t) => t.name?.toLowerCase().includes(s));
  }, [teams, searchTeam]);

  const filteredUserData = useMemo(() => {
    const s = searchUser.toLowerCase();
    if (!s) return users;
    return users.filter(
      (u) =>
        userMatchesSearch(u, s) ||
        u.team_name?.toLowerCase().includes(s),
    );
  }, [users, searchUser]);

  const filteredSwTeams = useMemo(() => {
    const s = searchSwTeam.toLowerCase();
    if (!s) return swTeams;
    return swTeams.filter((t) => t.name?.toLowerCase().includes(s));
  }, [swTeams, searchSwTeam]);

  const filteredSwUsers = useMemo(() => {
    const s = searchSwUser.toLowerCase();
    if (!s) return swUsers;
    return swUsers.filter(
      (u) =>
        userMatchesSearch(u, s) ||
        u.team_name?.toLowerCase().includes(s),
    );
  }, [swUsers, searchSwUser]);

  // OUTSIDE PENALTY
  const outsideTeamsAllOn =
    filteredData.length > 0 &&
    filteredData.every((t) => !!t.is_outside_boundary_penalty);

  const outsideUsersAllOn =
    filteredUserData.length > 0 &&
    filteredUserData.every((u) => !!u.is_outside_boundary_penalty);

  // STOP WORK PENALTY
  const stopTeamsAllOn =
    filteredSwTeams.length > 0 &&
    filteredSwTeams.every((t) => !!t.is_autostop_work_penalty);

  const stopUsersAllOn =
    filteredSwUsers.length > 0 &&
    filteredSwUsers.every((u) => !!u.is_autostop_work_penalty);

  // One expandable list of teams or users (inside the penalty card): search, an "All" switch and one switch per row.
  // Update saves the switches (the row's on/off value is what the API stores).
  const renderPenaltyList = ({
    items,
    search,
    onSearch,
    field,
    setItems,
    setDirty,
    showUpdate,
    onUpdate,
    allOn,
    kind,
  }: {
    items: any[];
    search: string;
    onSearch: (value: string) => void;
    field: "is_outside_boundary_penalty" | "is_autostop_work_penalty";
    setItems: React.Dispatch<React.SetStateAction<any[]>>;
    setDirty: (dirty: boolean) => void;
    showUpdate: boolean;
    onUpdate: () => void;
    allOn: boolean;
    kind: "teams" | "users";
  }) => {
    const setChecked = (ids: Set<any>, checked: boolean) => {
      setItems((prev) =>
        prev.map((item) =>
          ids.has(item.id) ? { ...item, selected: checked, [field]: checked } : item,
        ),
      );
      setDirty(true);
    };
    const nameOf = (item: any) =>
      kind === "teams" ? item.name : `${item.first_name ?? ""} ${item.last_name ?? ""}`.trim();

    return (
      <Box sx={{ mx: { xs: "14px", md: "20px" }, mb: { xs: "14px", md: "20px" }, border: LINE, borderRadius: "9px", overflow: "hidden", bgcolor: "#fff" }}>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px",
            px: "12px",
            py: "10px",
            bgcolor: "#f3f5f6",
            borderBottom: LINE,
          }}
        >
          <SearchField
            iconStart
            placeholder={kind === "teams" ? t("Search teams") : t("Search users")}
            value={search}
            onChange={onSearch}
            sx={[toolbarSearchSx, { "& .MuiInputBase-root": { bgcolor: "#fff" } }]}
          />
          <Box sx={{ flex: 1 }} />
          {showUpdate && (
            <Button variant="contained" onClick={onUpdate} sx={toolbarButtonSx}>
              {t("Update")}
            </Button>
          )}
          <Box component="label" sx={{ display: "flex", alignItems: "center", gap: "9px", cursor: "pointer" }}>
            <Typography component="span" sx={{ fontSize: ".84rem", color: "#777e89" }}>
              {kind === "teams" ? t("All teams") : t("All users")}
            </Typography>
            <IOSSwitch
              checked={allOn}
              disabled={items.length === 0}
              onChange={(e) => setChecked(new Set(items.map((i) => i.id)), e.target.checked)}
            />
          </Box>
        </Box>
        <Box sx={{ maxHeight: 420, overflowY: "auto" }}>
          {items.length === 0 ? (
            <Typography sx={{ py: 3, textAlign: "center", fontSize: ".85rem", color: "#777e89" }}>
              {kind === "teams" ? t("No teams found") : t("No users found")}
            </Typography>
          ) : (
            items.map((item, index) => (
              <Box
                key={item.id}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 2,
                  minHeight: 44,
                  px: "14px",
                  borderTop: index === 0 ? 0 : LINE,
                  "&:hover": { bgcolor: "#f5f7fc" },
                }}
              >
                <Typography noWrap sx={{ fontSize: ".875rem", color: "#11142d" }}>
                  {nameOf(item)}
                </Typography>
                <IOSSwitch
                  checked={!!item[field]}
                  onChange={(e) => setChecked(new Set([item.id]), e.target.checked)}
                  inputProps={{ "aria-label": nameOf(item) }}
                />
              </Box>
            ))
          )}
        </Box>
      </Box>
    );
  };

  // Teams / Users buttons that open a list: outlined, light blue while their list is open.
  const listButton = (label: string, open: boolean, onClick: () => void) => (
    <Button
      variant="outlined"
      onClick={onClick}
      endIcon={open ? <IconChevronUp size={16} /> : <IconChevronDown size={16} />}
      sx={[toolbarButtonSx, open && { bgcolor: "primary.light", borderColor: "primary.main" }]}
    >
      {label}
    </Button>
  );

  // Penalty time box (HH:MM), saved when the box loses focus.
  const timeField = (label: string, val: string, onChange: (v: string) => void, onBlur: () => void) => (
    <Box component="label" sx={policyLabelSx}>
      {label}
      <TextField
        type="text"
        value={val}
        placeholder="HH:MM"
        onChange={(e) => onChange(e.target.value.replace(/[^0-9:]/g, ""))}
        onBlur={onBlur}
        sx={[policyInputSx, { width: 120, "& input": { textAlign: "center" } }]}
      />
      <Typography component="small" sx={policyHintSx()}>
        {t("Hours and minutes, saved when you leave the box")}
      </Typography>
    </Box>
  );

  const parseDigitsToTime = (digits: string): string | null => {
    if (digits.includes(":")) {
      const [hStr, mStr] = digits.split(":");
      if (hStr === "" || mStr === "") return null;
      const h = Number(hStr);
      const m = Number(mStr);

      if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
        return `${hStr.padStart(2, "0")}:${mStr.padStart(2, "0")}`;
      } else {
        return null;
      }
    }

    let formatted = "";

    if (digits.length === 1) {
      formatted = `0${digits}:00`;
    } else if (digits.length === 2) {
      formatted = `${digits}:00`;
    } else if (digits.length === 3) {
      formatted = `0${digits.slice(0, 1)}:${digits.slice(1)}`;
    } else if (digits.length === 4) {
      formatted = `${digits.slice(0, 2)}:${digits.slice(2, 4)}`;
    } else {
      return null;
    }

    const [h, m] = formatted.split(":").map(Number);
    if (h > 23 || m > 59 || h < 0 || m < 0) return null;

    return formatted;
  };

  return (
    <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", p: { xs: "12px", md: "24px" } }}>
      <Box sx={{ maxWidth: 700, display: "flex", flexDirection: "column", gap: "16px" }}>
        {/* Outside working area penalty: switch, then time and the Teams / Users lists while on */}
        <Box sx={cardSx}>
          <Box sx={cardHeadSx}>
            <PolicyToggleRow
              label={t("Enable Outside Working Penalty")}
              description={t("Stop work outside of working area penalty")}
              checked={!!enabled}
              onChange={handleSwitchToggle}
            />
          </Box>

          {enabled && (
            <Box sx={{ borderTop: LINE }}>
              <Box sx={cardBodySx}>
                {timeField(t("Penalty time"), temp, setTemp, () => {
                  const formatted = parseDigitsToTime(temp);
                  const fallback = value?.isValid() ? value.format("HH:mm") : "";
                  setTemp(formatted || fallback || "");
                  handleToggle(true, formatted || fallback || null);
                })}
                <Box sx={{ display: "flex", gap: "7px", mt: { sm: "27px" } }}>
                  {listButton(t("Teams"), showTeamsList, () => {
                    setShowTeamsList(!showTeamsList);
                    setShowUsersList(false);
                  })}
                  {listButton(t("Users"), showUsersList, () => {
                    setShowUsersList(!showUsersList);
                    setShowTeamsList(false);
                  })}
                </Box>
              </Box>

              {showTeamsList &&
                renderPenaltyList({
                  items: filteredData,
                  search: searchTeam,
                  onSearch: setSerachTeam,
                  field: "is_outside_boundary_penalty",
                  setItems: setTeams,
                  setDirty: setIsTeamsDirty,
                  showUpdate: filteredData.some((t) => t.selected) || isTeamsDirty,
                  onUpdate: handleUpdateSelectedTeams,
                  allOn: !!outsideTeamsAllOn,
                  kind: "teams",
                })}

              {showUsersList &&
                renderPenaltyList({
                  items: filteredUserData,
                  search: searchUser,
                  onSearch: setSerachUser,
                  field: "is_outside_boundary_penalty",
                  setItems: setUsers,
                  setDirty: setIsUsersDirty,
                  showUpdate: filteredUserData.some((u) => u.selected) || isUsersDirty,
                  onUpdate: handleUpdateSelectedUsers,
                  allOn: !!outsideUsersAllOn,
                  kind: "users",
                })}
            </Box>
          )}
        </Box>

        {/* Stop work penalty: same layout */}
        <Box sx={cardSx}>
          <Box sx={cardHeadSx}>
            <PolicyToggleRow
              label={t("Enable Stop Work Penalty")}
              description={t("Automatic stop work")}
              checked={!!swEnabled}
              onChange={handleAutoSwitchToggle}
            />
          </Box>

          {swEnabled && (
            <Box sx={{ borderTop: LINE }}>
              <Box sx={cardBodySx}>
                {timeField(t("Penalty time"), swTemp, setSwTemp, () => {
                  const formatted = parseDigitsToTime(swTemp);
                  const fallback = swValue?.isValid() ? swValue.format("HH:mm") : "";
                  setSwTemp(formatted || fallback || "");
                  handleToggleStopWork(swEnabled, formatted || fallback || null);
                })}
                <Box sx={{ display: "flex", gap: "7px", mt: { sm: "27px" } }}>
                  {listButton(t("Teams"), showSwTeamsList, () => {
                    setShowSwTeamsList(!showSwTeamsList);
                    setShowSwUsersList(false);
                  })}
                  {listButton(t("Users"), showSwUsersList, () => {
                    setShowSwUsersList(!showSwUsersList);
                    setShowSwTeamsList(false);
                  })}
                </Box>
              </Box>

              {showSwTeamsList &&
                renderPenaltyList({
                  items: filteredSwTeams,
                  search: searchSwTeam,
                  onSearch: setSearchSwTeam,
                  field: "is_autostop_work_penalty",
                  setItems: setSwTeams,
                  setDirty: setSwTeamsDirty,
                  showUpdate: filteredSwTeams.some((t) => t.selected) || swTeamsDirty,
                  onUpdate: handleUpdateStopWorkTeams,
                  allOn: !!stopTeamsAllOn,
                  kind: "teams",
                })}

              {showSwUsersList &&
                renderPenaltyList({
                  items: filteredSwUsers,
                  search: searchSwUser,
                  onSearch: setSearchSwUser,
                  field: "is_autostop_work_penalty",
                  setItems: setSwUsers,
                  setDirty: setSwUsersDirty,
                  showUpdate: filteredSwUsers.some((u) => u.selected) || swUsersDirty,
                  onUpdate: handleUpdateStopWorkUsers,
                  allOn: !!stopUsersAllOn,
                  kind: "users",
                })}
            </Box>
          )}
        </Box>
      </Box>
    </Box>
  );
}
