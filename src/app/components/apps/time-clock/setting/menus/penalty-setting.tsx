import React, { useEffect, useMemo, useState } from "react";
import {
  Typography,
  CircularProgress,
  Button,
  TextField,
  InputAdornment,
} from "@mui/material";
import api from "@/utils/axios";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import toast from "react-hot-toast";
import { Box, Grid } from "@mui/system";
import dayjs, { Dayjs } from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";

// Saved times come as "HH:mm"; dayjs needs this plugin to read that format.
dayjs.extend(customParseFormat);
import IOSSwitch from "@/app/components/common/IOSSwitch";
import { IconChevronDown, IconChevronUp, IconSearch } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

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
        u.name?.toLowerCase().includes(s) ||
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
        u.name?.toLowerCase().includes(s) ||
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

  // One expandable list of teams or users: search, an "All" switch and one switch per row.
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
      <Box sx={{ mx: 2.5, mb: 2.5, border: 1, borderColor: "divider", borderRadius: 2, overflow: "hidden" }}>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.5,
            px: 2,
            py: 1.25,
            bgcolor: "grey.50",
            borderBottom: 1,
            borderColor: "divider",
          }}
        >
          <TextField
            size="small"
            placeholder={kind === "teams" ? t("Search teams") : t("Search users")}
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            sx={{ width: 280 }}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconSearch size={16} />
                </InputAdornment>
              ),
            }}
          />
          <Box sx={{ flex: 1 }} />
          {showUpdate && (
            <Button variant="contained" onClick={onUpdate}>
              {t("Update")}
            </Button>
          )}
          <Box display="flex" alignItems="center" gap={1}>
            <Typography variant="body2" color="text.secondary">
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
            <Typography variant="body2" color="text.secondary" sx={{ py: 3, textAlign: "center" }}>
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
                  px: 2,
                  py: 0.75,
                  borderTop: index === 0 ? 0 : 1,
                  borderColor: "divider",
                  "&:hover": { bgcolor: "action.hover" },
                }}
              >
                <Typography variant="body2" noWrap>
                  {nameOf(item)}
                </Typography>
                <IOSSwitch
                  checked={!!item[field]}
                  onChange={(e) => setChecked(new Set([item.id]), e.target.checked)}
                />
              </Box>
            ))
          )}
        </Box>
      </Box>
    );
  };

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
    <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", px: 3, py: 2.5 }}>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {/* ------------------------------------------------------------ */}
        {/* OUTSIDE WORKING AREA PENALTY */}
        {/* ------------------------------------------------------------ */}
        <Box sx={{ border: 1, borderColor: "divider", borderRadius: 2, overflow: "hidden" }}>
          {/* Header */}
          <Box
            display="flex"
            alignItems="center"
            justifyContent="space-between"
            sx={{ px: 2.5, py: 1.5, bgcolor: "grey.50" }}
          >
            <Typography sx={{ fontSize: "0.9375rem", fontWeight: 500 }}>
              {t('Enable Outside Working Penalty')}
            </Typography>

            <IOSSwitch checked={!!enabled} onChange={handleSwitchToggle} />
          </Box>


          {enabled && (
            <Box sx={{ borderTop: 1, borderColor: "divider" }}>
              <Typography variant="body2" sx={{ px: 2.5, pt: 2, fontWeight: 500 }}>
                {t('Stop work outside of working area penalty')}
              </Typography>

              {/* TIME + BUTTONS */}
              <Grid
                container
                alignItems="center"
                justifyContent="space-between"
                px={2.5}
                py={1.5}
              >
                <Grid size={{ sm: 2 }}>
                  <TextField
                    type="text"
                    value={temp}
                    placeholder="HH:MM"
                    size="small"
                    onChange={(e) =>
                      setTemp(e.target.value.replace(/[^0-9:]/g, ""))
                    }
                    onBlur={() => {
                      const formatted = parseDigitsToTime(temp);
                      const fallback = value?.isValid() ? value.format("HH:mm") : "";
                      setTemp(formatted || fallback || "");
                      handleToggle(true, formatted || fallback || null);
                    }}
                    sx={{ width: "90px", "& input": { textAlign: "center" } }}
                  />
                </Grid>

                <Box display="flex" gap={2}>
                  <Button
                    variant="outlined"
                    onClick={() => {
                      setShowTeamsList(!showTeamsList);
                      setShowUsersList(false);
                    }}
                    endIcon={
                      showTeamsList ? <IconChevronUp /> : <IconChevronDown />
                    }
                  >
                    {t('Teams')}
                  </Button>

                  <Button
                    variant="outlined"
                    onClick={() => {
                      setShowUsersList(!showUsersList);
                      setShowTeamsList(false);
                    }}
                    endIcon={
                      showUsersList ? <IconChevronUp /> : <IconChevronDown />
                    }
                  >
                    {t('Users')}
                  </Button>
                </Box>
              </Grid>

              {/* ---------------- TEAMS ---------------- */}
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

              {/* ---------------- USERS ---------------- */}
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

        {/* ------------------------------------------------------------ */}
        {/* STOP WORK PENALTY */}
        {/* ------------------------------------------------------------ */}
        <Box sx={{ border: 1, borderColor: "divider", borderRadius: 2, overflow: "hidden" }}>
          <Box
            display="flex"
            alignItems="center"
            justifyContent="space-between"
            sx={{ px: 2.5, py: 1.5, bgcolor: "grey.50" }}
          >
            <Typography sx={{ fontSize: "0.9375rem", fontWeight: 500 }}>
              {t('Enable Stop Work Penalty')}
            </Typography>

            <IOSSwitch
              checked={!!swEnabled}
              onChange={handleAutoSwitchToggle}
            />
          </Box>


          {swEnabled && (
            <Box sx={{ borderTop: 1, borderColor: "divider" }}>
              {/* Small Header */}
              <Typography variant="body2" sx={{ px: 2.5, pt: 2, fontWeight: 500 }}>
                {t('Automatic stop work')}
              </Typography>

              {/* TIME + BUTTON ROW */}
              <Grid
                container
                alignItems="center"
                justifyContent="space-between"
                px={2.5}
                py={1.5}
              >
                <Grid size={{ sm: 2 }}>
                  <TextField
                    type="text"
                    value={swTemp}
                    placeholder="HH:MM"
                    size="small"
                    onChange={(e) =>
                      setSwTemp(e.target.value.replace(/[^0-9:]/g, ""))
                    }
                    onBlur={() => {
                      const formatted = parseDigitsToTime(swTemp);
                      const fallback = swValue?.isValid() ? swValue.format("HH:mm") : "";
                      setSwTemp(formatted || fallback || "");
                      handleToggleStopWork(
                        swEnabled,
                        formatted || fallback || null,
                      );
                    }}
                    sx={{ width: "90px", "& input": { textAlign: "center" } }}
                  />
                </Grid>

                <Box display="flex" gap={2}>
                  <Button
                    variant="outlined"
                    onClick={() => {
                      setShowSwTeamsList(!showSwTeamsList);
                      setShowSwUsersList(false);
                    }}
                    endIcon={
                      showSwTeamsList ? <IconChevronUp /> : <IconChevronDown />
                    }
                  >
                    {t('Teams')}
                  </Button>

                  <Button
                    variant="outlined"
                    onClick={() => {
                      setShowSwUsersList(!showSwUsersList);
                      setShowSwTeamsList(false);
                    }}
                    endIcon={
                      showSwUsersList ? <IconChevronUp /> : <IconChevronDown />
                    }
                  >
                    {t('Users')}
                  </Button>
                </Box>
              </Grid>

              {/* ==================== TEAMS ==================== */}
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

              {/* ==================== USERS ==================== */}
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
