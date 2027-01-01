"use client";
import {
  pageTabsSx,
  statusBadgeSx,
  StatusTone,
} from "@/utils/theme/compactTokens";
import React, { useEffect, useMemo, useState } from "react";
import {
  Avatar,
  Badge,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  InputAdornment,
  LinearProgress,
  ListItemIcon,
  Menu,
  MenuItem,
  Select,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import Drawer, { PopupHeader } from "@/app/components/common/CenterDrawer";
import {
  IconChevronDown,
  IconChevronUp,
  IconDeviceMobile,
  IconEye,
  IconPencil,
  IconPlayerStop,
  IconSearch,
  IconShieldLock,
  IconTool,
  IconUserCheck,
  IconUserMinus,
  IconUserPlus,
  IconUsersGroup,
  IconWorld,
  IconX,
} from "@tabler/icons-react";
import toast from "react-hot-toast";
import { useSession } from "next-auth/react";
import {
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
} from "@tanstack/react-table";
import TablePaginationFooter from "@/app/components/common/TablePaginationFooter";
import api from "@/utils/axios";
import { AccessUser, apiMessage, Layout, SetSummary } from "./lib";
import {
  GroupActionDialog,
  useUserAccessControls,
} from "./user-access-controls";
import Image from "next/image";
import { format } from "date-fns";
import CustomCheckbox from "@/app/components/forms/theme-elements/CustomCheckbox";
import SkeletonLoader from "@/app/components/SkeletonLoader";
import ListFiltersDialog from "@/app/components/common/ListFiltersDialog";
import FilterSelect from "@/app/components/common/FilterSelect";

const initials = (name: string) =>
  name
    .split(" ")
    .map((x) => x[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

const NO_COLUMNS: never[] = [];

type UserStatus = "working" | "active" | "suspended" | "left_company";

const USER_STATUS: Record<
  UserStatus,
  { label: string; tone: StatusTone; rank: number }
> = {
  working: { label: "Working", tone: "green", rank: 0 },
  active: { label: "Active", tone: "blue", rank: 1 },
  suspended: { label: "Suspended", tone: "amber", rank: 2 },
  left_company: { label: "Left Company", tone: "red", rank: 3 },
};

type AccountStatus = AccessUser["account_status"];

const STATUS_TABS: { value: AccountStatus; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "suspended", label: "Suspended" },
  { value: "left_company", label: "Removed" },
];

type ListFilters = {
  trade: number | "";
  team: number | "";
  set: number | "";
  penalty: string;
  geofence: string;
};

const EMPTY_FILTERS: ListFilters = {
  trade: "",
  team: "",
  set: "",
  penalty: "",
  geofence: "",
};

const STATUS_ACTIONS = {
  rejoin: {
    verb: "Rejoin",
    note: "They join the company again and become active.",
    done: "Users rejoined",
    fail: "Could not rejoin the users",
  },
  unarchive: {
    verb: "Remove suspension for",
    note: "They become active again.",
    done: "Suspension removed",
    fail: "Could not remove the suspension",
  },
  remove: {
    verb: "Remove",
    note: "They move to Left Company. You can rejoin them later.",
    done: "Users removed",
    fail: "Could not remove the users",
  },
};

type StatusAction = keyof typeof STATUS_ACTIONS;

const isActive = (u: AccessUser) => u.account_status === "active";

const statusKeyOf = (u: AccessUser): UserStatus =>
  u.account_status === "active" && u.is_working ? "working" : u.account_status;

const statusOf = (u: AccessUser) => USER_STATUS[statusKeyOf(u)];

/** Read-only Web / App view of what a user really has (their user_permissions), with their set. */
const ViewDrawer = ({
  user,
  set,
  onClose,
  onEditSet,
}: {
  user: AccessUser | null;
  set: SetSummary | null;
  onClose: () => void;
  onEditSet: (id: number) => void;
}) => {
  const [layout, setLayout] = useState<Layout | null>(null);
  const [tab, setTab] = useState<"web" | "app">("web");

  useEffect(() => {
    setTab("web");
    if (!user || layout) return;
    api
      .get("permission-sets/layout")
      .then((res) => setLayout(res.data.info))
      .catch((error) =>
        toast.error(apiMessage(error, "Could not load the permissions")),
      );
  }, [user, layout]);

  // Groups with the permissions the user has (Web: department, App: section).
  const webIds = new Set(user?.web_permission_ids ?? []);
  const appIds = new Set(user?.app_permission_ids ?? []);
  const groups = layout
    ? tab === "web"
      ? layout.web.map((dep) => ({
          id: dep.id,
          name: dep.name,
          items: [...dep.items, ...dep.subs.flatMap((s) => s.items)].filter(
            (i) => webIds.has(i.permission_id),
          ),
        }))
      : layout.app.map((section) => ({
          id: section.id,
          name: section.name,
          items: section.items.filter((i) => appIds.has(i.permission_id)),
        }))
    : [];
  const shown = groups.filter((g) => g.items.length);

  return (
    <Drawer
      anchor="right"
      open={!!user}
      onClose={onClose}
      sx={{
        "& .MuiDrawer-paper": {
          width: { xs: "100%", sm: 440 },
          backgroundColor: "#fff",
        },
      }}
    >
      {user && (
        <Box
          sx={{
            height: "100%",
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
          }}
        >
          {/* Header: user */}
          <PopupHeader
            start={
              <Avatar
                src={user.image ?? undefined}
                sx={{ width: 40, height: 40, fontSize: 15, flexShrink: 0 }}
              >
                {initials(user.name)}
              </Avatar>
            }
            title={user.name}
            subtitle={user.trade_name ?? "—"}
            onClose={onClose}
          />

          {/* Set summary */}
          <Box px={3} pt={2.5} flexShrink={0}>
            <Box
              sx={{
                border: 1,
                borderColor: "divider",
                borderRadius: 2,
                p: 2,
                bgcolor: "grey.50",
              }}
            >
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                gap={1}
              >
                <Stack
                  direction="row"
                  alignItems="center"
                  gap={1.25}
                  minWidth={0}
                >
                  <Box
                    sx={{
                      width: 36,
                      height: 36,
                      borderRadius: 1.5,
                      bgcolor: "primary.light",
                      color: "primary.main",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <IconShieldLock size={20} />
                  </Box>
                  <Box minWidth={0}>
                    <Typography variant="caption" color="text.secondary">
                      Permission set
                    </Typography>
                    <Typography fontWeight={600} noWrap>
                      {set?.name ?? "No set"}
                    </Typography>
                  </Box>
                </Stack>
                {set && isActive(user) && (
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<IconPencil size={16} />}
                    onClick={() => onEditSet(set.id)}
                    sx={{ flexShrink: 0 }}
                  >
                    Edit set
                  </Button>
                )}
              </Stack>
              <Stack direction="row" gap={1} mt={1.5}>
                <Chip
                  size="small"
                  icon={<IconWorld size={14} />}
                  label={`Web · ${user.web_count}`}
                />
                <Chip
                  size="small"
                  icon={<IconDeviceMobile size={14} />}
                  label={`App · ${user.app_count}`}
                />
              </Stack>
              {!set && (
                <Typography variant="body2" color="text.secondary" mt={1.5}>
                  Not on a set yet, so the user keeps the permissions given
                  before. Choose a set from the dropdown in the list to replace
                  them.
                </Typography>
              )}
            </Box>
          </Box>

          <Tabs
            value={tab}
            onChange={(_, v) => setTab(v)}
            variant="fullWidth"
            sx={[
              pageTabsSx,
              {
                flexShrink: 0,
                mx: 3,
                mt: 2,
                borderBottom: 1,
                borderColor: "divider",
                px: 0,
              },
            ]}
          >
            <Tab value="web" label={`Web (${user.web_count})`} disableRipple />
            <Tab value="app" label={`App (${user.app_count})`} disableRipple />
          </Tabs>

          {/* Permissions the user has */}
          <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", px: 3, py: 2 }}>
            {!layout ? (
              <LinearProgress />
            ) : !shown.length ? (
              <Typography
                variant="body2"
                color="text.secondary"
                textAlign="center"
                py={4}
              >
                No {tab === "web" ? "web" : "app"} access.
              </Typography>
            ) : (
              <Stack gap={1.5}>
                {shown.map((g) => (
                  <Box
                    key={g.id}
                    sx={{
                      border: 1,
                      borderColor: "divider",
                      borderRadius: 2,
                      p: 1.75,
                    }}
                  >
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      mb={1.25}
                    >
                      <Typography variant="subtitle2" fontWeight={600}>
                        {g.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {g.items.length}
                      </Typography>
                    </Stack>
                    <Stack direction="row" flexWrap="wrap" gap={0.75}>
                      {g.items.map((i) => (
                        <Chip
                          key={i.permission_id}
                          size="small"
                          variant="outlined"
                          color="primary"
                          label={i.name}
                        />
                      ))}
                    </Stack>
                  </Box>
                ))}
              </Stack>
            )}
          </Box>
        </Box>
      )}
    </Drawer>
  );
};

type NamedOption = { id: number; name: string };
type GroupAction = "set" | "team" | "trade";

const UsersTab = ({
  sets,
  onChanged,
  onEditSet,
}: {
  sets: SetSummary[];
  onChanged: () => void;
  onEditSet: (id: number) => void;
}) => {
  const { data: session } = useSession();
  const companyId = (
    session?.user as { company_id?: number | string | null } | undefined
  )?.company_id;
  const [users, setUsers] = useState<AccessUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [viewing, setViewing] = useState<AccessUser | null>(null);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
  const [teams, setTeams] = useState<NamedOption[]>([]);
  const [teamSavingIds, setTeamSavingIds] = useState<number[]>([]);
  const [trades, setTrades] = useState<NamedOption[]>([]);
  const [tradeSavingIds, setTradeSavingIds] = useState<number[]>([]);
  const [stoppingIds, setStoppingIds] = useState<number[]>([]);
  const [confirmAction, setConfirmAction] = useState<
    "stop" | StatusAction | null
  >(null);
  const [restoring, setRestoring] = useState(false);
  const [sort, setSort] = useState<{ key: string; dir: "asc" | "desc" } | null>(
    null,
  );
  const [statusTab, setStatusTab] = useState<AccountStatus>("active");
  const [filters, setFilters] = useState<ListFilters>(EMPTY_FILTERS);
  const [tempFilters, setTempFilters] = useState<ListFilters>(EMPTY_FILTERS);
  const [filterOpen, setFilterOpen] = useState(false);
  const [groupAnchor, setGroupAnchor] = useState<HTMLElement | null>(null);
  const [groupAction, setGroupAction] = useState<GroupAction | null>(null);
  const [groupValue, setGroupValue] = useState("");

  const setById = useMemo(() => new Map(sets.map((s) => [s.id, s])), [sets]);
  const assignable = useMemo(
    () => sets.filter((s) => s.type !== "admin"),
    [sets],
  );
  const teamIds = useMemo(() => new Set(teams.map((t) => t.id)), [teams]);
  const tradeIds = useMemo(() => new Set(trades.map((t) => t.id)), [trades]);

  const load = () => {
    setLoading(true);
    api
      .get("permission-sets/users/get", { params: { status: "all" } })
      .then((res) => setUsers(res.data.info || []))
      .catch((error) => toast.error(apiMessage(error, "Could not load users")))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  useEffect(() => {
    if (!companyId) return;
    api
      .get("get-company-resources", {
        params: { flag: "teamList", company_id: companyId },
      })
      .then((res) =>
        setTeams(
          (res.data.info || []).map((t: NamedOption) => ({
            id: Number(t.id),
            name: t.name,
          })),
        ),
      )
      .catch(() => setTeams([]));
    api
      .get("get-company-resources", {
        params: { flag: "tradeList", company_id: companyId },
      })
      .then((res) =>
        setTrades(
          (res.data.info || []).map((t: NamedOption) => ({
            id: Number(t.id),
            name: t.name,
          })),
        ),
      )
      .catch(() => setTrades([]));
  }, [companyId]);

  // A removed user leaves the selection.
  useEffect(() => {
    setSelected((prev) => {
      const ids = new Set(users.map((u) => u.id));
      const next = new Set([...prev].filter((id) => ids.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [users]);

  // User Access columns (penalty / geofence) and bulk actions (admin, penalty / geofence, remove account); a change to admin or an archive
  // changes the user's set or the list, so both lists reload.
  const access = useUserAccessControls(() => {
    load();
    onChanged();
  });

  // Memoised: a new array every render makes the table reset its page every render (endless re-render loop).
  const matching = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter(
      (u) =>
        (!filters.trade || u.trade_id === filters.trade) &&
        (!filters.team || u.team_id === filters.team) &&
        (!filters.set || u.permission_set_id === filters.set) &&
        access.settingGroups.every(
          (g) =>
            !filters[g.id] ||
            access.settingOptionOf(u.id, g.id, u) === filters[g.id],
        ) &&
        (!q ||
          [
            u.name,
            u.trade_name,
            u.team_name,
            statusOf(u).label,
            setById.get(u.permission_set_id ?? 0)?.name,
          ].some((v) => v?.toLowerCase().includes(q))),
    );
  }, [
    users,
    search,
    filters,
    setById,
    access.settingGroups,
    access.settingOptionOf,
  ]);

  const statusCounts = useMemo(() => {
    const counts: Record<AccountStatus, number> = {
      active: 0,
      suspended: 0,
      left_company: 0,
    };
    matching.forEach((u) => (counts[u.account_status] += 1));
    return counts;
  }, [matching]);

  const filtered = useMemo(() => {
    const list = matching.filter((u) => u.account_status === statusTab);
    if (!sort) return list;
    const valueOf = (u: AccessUser): string | number => {
      switch (sort.key) {
        case "name":
          return u.name;
        case "trade":
          return u.trade_name ?? "";
        case "team":
          return u.team_name ?? "";
        case "set":
          return setById.get(u.permission_set_id ?? 0)?.name ?? "";
        case "web":
          return u.web_count;
        case "app":
          return u.app_count;
        case "status":
          return statusOf(u).rank;
        default:
          return access.settingRank(u.id, sort.key);
      }
    };
    const isBlank = (v: string | number) => v === "" || v === -1;
    const direction = sort.dir === "desc" ? -1 : 1;
    return [...list].sort((a, b) => {
      const x = valueOf(a);
      const y = valueOf(b);
      if (isBlank(x) !== isBlank(y)) return isBlank(x) ? 1 : -1;
      const diff =
        typeof x === "number" && typeof y === "number"
          ? x - y
          : String(x).localeCompare(String(y), undefined, {
              sensitivity: "base",
            });
      return direction * diff || a.name.localeCompare(b.name);
    });
  }, [matching, statusTab, sort, setById, access.settingRank]);

  // Paged like the Users screen (same footer: rows count, page size, first / previous / next / last).
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 500 });
  const table = useReactTable({
    data: filtered,
    columns: NO_COLUMNS,
    state: { pagination },
    // Page goes back to 1 on a new search (below); keep the page after an assignment.
    autoResetPageIndex: false,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getRowId: (row) => String(row.id),
  });
  const pageRows = table.getRowModel().rows.map((r) => r.original);
  const listedIds = useMemo(() => filtered.map((u) => u.id), [filtered]);
  const selectedIds = useMemo(() => [...selected], [selected]);
  const selectedUsers = useMemo(
    () => users.filter((u) => selected.has(u.id)),
    [users, selected],
  );
  const selectedActive = useMemo(
    () => selectedUsers.filter(isActive),
    [selectedUsers],
  );
  const selectedActiveIds = useMemo(
    () => selectedActive.map((u) => u.id),
    [selectedActive],
  );
  const selectedAdmins = selectedActive.filter((u) => u.is_admin).length;
  const selectedWorking = selectedActive.filter((u) => u.is_working).length;
  const allLeftCompany =
    selectedUsers.length > 0 &&
    selectedUsers.every((u) => u.account_status === "left_company");
  const allSuspended =
    selectedUsers.length > 0 &&
    selectedUsers.every((u) => u.account_status === "suspended");
  const listedSelected = listedIds.filter((id) => selected.has(id)).length;
  const allListedSelected =
    listedIds.length > 0 && listedSelected === listedIds.length;

  // Select all: the users listed (all pages of the search).
  const toggleAll = () =>
    setSelected((prev) => {
      const next = new Set(prev);
      listedIds.forEach((id) =>
        allListedSelected ? next.delete(id) : next.add(id),
      );
      return next;
    });

  const toggleOne = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  }, [search, statusTab, filters, sort]);

  const assign = async (setId: number, userIds: number[]) => {
    setSaving(true);
    try {
      const res = await api.post("permission-sets/assign", {
        set_id: setId,
        user_ids: userIds,
      });
      toast.success(res.data.message || "Set assigned");
      setUsers((prev) =>
        prev.map((u) =>
          userIds.includes(u.id) ? { ...u, permission_set_id: setId } : u,
        ),
      );
      load(); // the new set changed what they have: fresh Web / App counts
      onChanged();
      return true;
    } catch (error) {
      toast.error(apiMessage(error, "Could not assign the set"));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const stopWork = async (targets: AccessUser[]) => {
    const stoppedIds: number[] = [];
    let message = "";
    setStoppingIds(targets.map((u) => u.id));
    for (const u of targets) {
      try {
        const res = await api.post("user-worklog/stop-work", {
          company_id: Number(companyId),
          user_id: u.id,
        });
        message = res.data.message;
        stoppedIds.push(u.id);
      } catch (error) {
        toast.error(apiMessage(error, `Could not stop work for ${u.name}`));
      }
    }
    if (stoppedIds.length) {
      toast.success(
        stoppedIds.length === 1
          ? message || "Work stopped"
          : `Work stopped for ${stoppedIds.length} users`,
      );
      setUsers((prev) =>
        prev.map((x) =>
          stoppedIds.includes(x.id)
            ? {
                ...x,
                is_working: false,
                is_on_break: false,
                status_color: "#df2626",
              }
            : x,
        ),
      );
    }
    setStoppingIds([]);
    return stoppedIds.length === targets.length;
  };

  const runStatusAction = async (action: StatusAction) => {
    const ids = selectedUsers.map((u) => u.id);
    setRestoring(true);
    try {
      const res =
        action === "rejoin"
          ? await api.post("user/rejoin-users", { user_ids: ids })
          : await api.post(
              action === "unarchive"
                ? "user/unarchive-user"
                : "user/remove-users",
              { user_ids: ids.join(","), company_id: companyId },
            );
      if (res.data?.IsSuccess === false) {
        toast.error(res.data.message || "Something went wrong");
        return false;
      }
      toast.success(res.data?.message || STATUS_ACTIONS[action].done);
      load();
      access.reload();
      onChanged();
      return true;
    } catch (error) {
      toast.error(apiMessage(error, STATUS_ACTIONS[action].fail));
      return false;
    } finally {
      setRestoring(false);
    }
  };

  const runConfirmAction = async () => {
    if (!confirmAction) return;
    const done =
      confirmAction === "stop"
        ? await stopWork(selectedActive.filter((u) => u.is_working))
        : await runStatusAction(confirmAction);
    if (done) setConfirmAction(null);
  };

  const changeTeam = async (targets: AccessUser[], teamId: number) => {
    const byCurrentTeam = new Map<number, number[]>();
    const withoutTeam: number[] = [];
    targets.forEach((u) => {
      if (u.team_id)
        byCurrentTeam.set(u.team_id, [
          ...(byCurrentTeam.get(u.team_id) ?? []),
          u.id,
        ]);
      else withoutTeam.push(u.id);
    });
    const movedIds: number[] = [];
    setTeamSavingIds(targets.map((u) => u.id));
    try {
      for (const [currentTeamId, ids] of byCurrentTeam) {
        await api.post("team/move-users-to-team", {
          current_team_id: currentTeamId,
          team_id: teamId,
          user_ids: ids.join(","),
          company_id: companyId,
        });
        movedIds.push(...ids);
      }
      for (const id of withoutTeam) {
        await api.post("team/add-user-to-team", {
          team_id: teamId,
          user_id: id,
        });
        movedIds.push(id);
      }
      toast.success(
        movedIds.length === 1
          ? "Team changed"
          : `Team changed for ${movedIds.length} users`,
      );
      return true;
    } catch (error) {
      toast.error(apiMessage(error, "Could not change the team"));
      return false;
    } finally {
      if (movedIds.length) {
        const teamName = teams.find((t) => t.id === teamId)?.name ?? null;
        setUsers((prev) =>
          prev.map((u) =>
            movedIds.includes(u.id)
              ? { ...u, team_id: teamId, team_name: teamName }
              : u,
          ),
        );
        access.reload();
      }
      setTeamSavingIds([]);
    }
  };

  const changeTrade = async (targets: AccessUser[], tradeId: number) => {
    setTradeSavingIds(targets.map((u) => u.id));
    try {
      const res = await api.post("permission-sets/users/change-trade", {
        trade_id: tradeId,
        user_ids: targets.map((u) => u.id),
      });
      toast.success(res.data.message || "Trade changed");
      const tradeName = trades.find((t) => t.id === tradeId)?.name ?? null;
      const ids = targets.map((u) => u.id);
      setUsers((prev) =>
        prev.map((u) =>
          ids.includes(u.id)
            ? { ...u, trade_id: tradeId, trade_name: tradeName }
            : u,
        ),
      );
      return true;
    } catch (error) {
      toast.error(apiMessage(error, "Could not change the trade"));
      return false;
    } finally {
      setTradeSavingIds([]);
    }
  };

  const closeGroupMenu = () => setGroupAnchor(null);

  const openGroupAction = (action: GroupAction) => {
    closeGroupMenu();
    setGroupValue("");
    setGroupAction(action);
  };

  const changeSelectedTeam = async (teamId: number) => {
    const movable = selectedActive.filter(
      (u) => !u.is_working && u.team_id !== teamId,
    );
    if (movable.length) return changeTeam(movable, teamId);
    toast(
      `The selected user(s) are already in ${teams.find((t) => t.id === teamId)?.name ?? "this team"}`,
    );
    return true;
  };

  const changeSelectedTrade = async (tradeId: number) => {
    const movable = selectedActive.filter(
      (u) => !u.is_working && u.trade_id !== tradeId,
    );
    if (movable.length) return changeTrade(movable, tradeId);
    toast(
      `The selected user(s) are already in ${trades.find((t) => t.id === tradeId)?.name ?? "this trade"}`,
    );
    return true;
  };

  const runGroupAction = async () => {
    if (!groupAction || !groupValue) return;
    const done =
      groupAction === "set"
        ? await assign(
            Number(groupValue),
            selectedActive.filter((u) => !u.is_admin).map((u) => u.id),
          )
        : groupAction === "team"
          ? await changeSelectedTeam(Number(groupValue))
          : await changeSelectedTrade(Number(groupValue));
    if (done) setGroupAction(null);
  };

  const groupDialog = {
    set: {
      title: "Change permission set",
      placeholder: "Select permission set",
      options: assignable,
      saving,
    },
    team: {
      title: "Change team",
      placeholder: "Select team",
      options: teams,
      saving: teamSavingIds.length > 0,
    },
    trade: {
      title: "Change trade",
      placeholder: "Select trade",
      options: trades,
      saving: tradeSavingIds.length > 0,
    },
  }[groupAction ?? "set"];

  // Same table as the other lists (Users, Removed users): toolbar, header / cell padding, checkbox shown on hover.
  const headCellSx = { paddingTop: "8px", paddingBottom: "8px" } as const;
  const headLabel = (label: string) => (
    <Typography variant="subtitle2" noWrap>
      {label}
    </Typography>
  );
  const sortLabel = (key: string, label: React.ReactNode) => (
    <Box
      onClick={() =>
        setSort((prev) =>
          prev?.key !== key
            ? { key, dir: "asc" }
            : prev.dir === "asc"
              ? { key, dir: "desc" }
              : null,
        )
      }
      sx={{
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        "&:hover": { color: "#888" },
        "&:hover .hoverIcon": { opacity: 1 },
      }}
    >
      {label}
      <Box
        component="span"
        className="hoverIcon"
        ml={0.5}
        sx={{
          transition: "opacity 0.2s",
          opacity: sort?.key === key ? 1 : 0,
          fontSize: "0.9rem",
          color: sort?.key === key ? "#000" : "#888",
        }}
      >
        {sort?.key === key && sort.dir === "desc" ? "↓" : "↑"}
      </Box>
    </Box>
  );
  const columnCount = 9 + access.columnCount;
  const filtersApplied = Object.values(filters).some(Boolean);

  return (
    <Box
      sx={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}
    >
      <Stack
        className="list-toolbar"
        direction="row"
        alignItems="center"
        flexWrap="wrap"
      >
        <TextField
          id="search"
          type="text"
          size="small"
          variant="outlined"
          placeholder="Search..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          slotProps={{
            input: {
              endAdornment: (
                <InputAdornment position="end">
                  <IconSearch size="16" />
                </InputAdornment>
              ),
            },
          }}
        />
        <Button
          variant="outlined"
          onClick={() => {
            setTempFilters(filters);
            setFilterOpen(true);
          }}
        >
          Filters
        </Button>
        {filtersApplied && (
          <Button
            color="error"
            variant="outlined"
            onClick={() => setFilters(EMPTY_FILTERS)}
            sx={{ minWidth: 32, px: 0 }}
            aria-label="Clear filters"
          >
            <IconX size={18} />
          </Button>
        )}
        {STATUS_TABS.map((s) => (
          <Button
            key={s.value}
            variant={statusTab === s.value ? "contained" : "outlined"}
            className={statusTab === s.value ? "filled-button" : undefined}
            aria-pressed={statusTab === s.value}
            onClick={() => {
              if (statusTab === s.value) return;
              setStatusTab(s.value);
              setSelected(new Set());
            }}
          >
            {s.label} ({statusCounts[s.value]})
          </Button>
        ))}
        <Button
          variant="outlined"
          disabled={!selected.size}
          onClick={(e) => setGroupAnchor(e.currentTarget)}
          endIcon={
            groupAnchor ? (
              <IconChevronUp size={18} />
            ) : (
              <IconChevronDown size={18} />
            )
          }
        >
          Group actions
        </Button>
        <Menu
          anchorEl={groupAnchor}
          open={Boolean(groupAnchor)}
          onClose={closeGroupMenu}
          anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
          transformOrigin={{ vertical: "top", horizontal: "left" }}
          sx={{
            "& .MuiMenu-list": {
              display: "flex",
              flexDirection: "column",
              gap: "6px",
              p: 1,
            },
            "& .MuiMenuItem-root": {
              minHeight: 36,
              border: "1px solid #e0e3e6",
              borderRadius: "8px",
            },
          }}
        >
          {allLeftCompany && (
            <MenuItem
              disabled={restoring}
              onClick={() => {
                closeGroupMenu();
                setConfirmAction("rejoin");
              }}
            >
              <ListItemIcon>
                <IconUserPlus width={18} />
              </ListItemIcon>
              Rejoin company
            </MenuItem>
          )}
          {allSuspended && (
            <MenuItem
              disabled={restoring}
              onClick={() => {
                closeGroupMenu();
                setConfirmAction("unarchive");
              }}
            >
              <ListItemIcon>
                <IconUserMinus width={18} />
              </ListItemIcon>
              Remove suspension
            </MenuItem>
          )}
          {allSuspended && (
            <MenuItem
              disabled={restoring}
              onClick={() => {
                closeGroupMenu();
                setConfirmAction("remove");
              }}
            >
              <ListItemIcon>
                <IconUserMinus width={18} />
              </ListItemIcon>
              Remove user
            </MenuItem>
          )}
          {!selectedActive.length && !allLeftCompany && !allSuspended && (
            <MenuItem disabled>No actions for the selected users</MenuItem>
          )}
          {selectedAdmins < selectedActive.length && (
            <MenuItem disabled={saving} onClick={() => openGroupAction("set")}>
              <ListItemIcon>
                <IconShieldLock width={18} />
              </ListItemIcon>
              Change permission set
            </MenuItem>
          )}
          {teams.length > 0 && selectedWorking < selectedActive.length && (
            <MenuItem
              disabled={teamSavingIds.length > 0}
              onClick={() => openGroupAction("team")}
            >
              <ListItemIcon>
                <IconUsersGroup width={18} />
              </ListItemIcon>
              Change team
            </MenuItem>
          )}
          {trades.length > 0 && selectedWorking < selectedActive.length && (
            <MenuItem
              disabled={tradeSavingIds.length > 0}
              onClick={() => openGroupAction("trade")}
            >
              <ListItemIcon>
                <IconTool width={18} />
              </ListItemIcon>
              Change trade
            </MenuItem>
          )}
          {selectedWorking > 0 && (
            <MenuItem
              disabled={stoppingIds.length > 0}
              onClick={() => {
                closeGroupMenu();
                setConfirmAction("stop");
              }}
            >
              <ListItemIcon>
                <IconPlayerStop width={18} />
              </ListItemIcon>
              Stop work
            </MenuItem>
          )}
          {selectedActive.length > 0 &&
            access.groupActions(selectedActiveIds, closeGroupMenu)}
        </Menu>
      </Stack>

      <Divider />

      <TableContainer
        sx={{ flex: 1, minHeight: 0, overflowX: "auto", overflowY: "auto" }}
      >
        <Table stickyHeader aria-label="users table">
          <TableHead>
            <TableRow>
              <TableCell sx={{ ...headCellSx, width: 30 }}>
                <Stack direction="row" alignItems="center">
                  <CustomCheckbox
                    className="header-checkbox"
                    checked={allListedSelected}
                    indeterminate={listedSelected > 0 && !allListedSelected}
                    disabled={!listedIds.length}
                    onChange={toggleAll}
                  />
                </Stack>
              </TableCell>
              <TableCell sx={headCellSx}>
                {sortLabel("name", headLabel("Name"))}
              </TableCell>
              <TableCell sx={{ ...headCellSx, minWidth: 180 }}>
                {sortLabel("trade", headLabel("Trade"))}
              </TableCell>
              <TableCell sx={{ ...headCellSx, minWidth: 180 }}>
                {sortLabel("team", headLabel("Team"))}
              </TableCell>
              <TableCell sx={{ ...headCellSx, minWidth: 200 }}>
                {sortLabel("set", headLabel("Permission set"))}
              </TableCell>
              <TableCell sx={headCellSx}>
                {sortLabel("web", headLabel("Web"))}
              </TableCell>
              <TableCell sx={headCellSx}>
                {sortLabel("app", headLabel("App"))}
              </TableCell>
              {access.header(sortLabel)}
              <TableCell sx={headCellSx}>
                {sortLabel("status", headLabel("Status"))}
              </TableCell>
              <TableCell sx={{ ...headCellSx, width: 120 }}>
                {headLabel("Actions")}{" "}
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading && !users.length ? (
              <SkeletonLoader
                columns={Array.from({ length: columnCount }, (_, i) => ({
                  name: String(i),
                  width: "auto",
                }))}
                rowCount={10}
              />
            ) : !filtered.length ? (
              <TableRow>
                <TableCell colSpan={columnCount}>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      height: "calc(50vh - 100px)",
                    }}
                  >
                    <Image
                      src="/images/no-data.png"
                      alt="No data"
                      style={{ maxWidth: "100%", maxHeight: "100%" }}
                      width={200}
                      height={200}
                    />
                  </Box>
                </TableCell>
              </TableRow>
            ) : (
              pageRows.map((u) => {
                const set = setById.get(u.permission_set_id ?? 0) ?? null;
                const active = isActive(u);
                const status = statusOf(u);
                const isChecked = selected.has(u.id);
                const showCheckbox = isChecked || hoveredRow === u.id;
                return (
                  <TableRow
                    key={u.id}
                    hover
                    onMouseEnter={() => setHoveredRow(u.id)}
                    onMouseLeave={() => setHoveredRow(null)}
                    sx={{ "& > td": { padding: "8px 10px" } }}
                  >
                    <TableCell>
                      <Stack direction="row" alignItems="center" sx={{ pl: 1 }}>
                        <CustomCheckbox
                          checked={isChecked}
                          onChange={() => toggleOne(u.id)}
                          sx={{
                            opacity: showCheckbox ? 1 : 0,
                            pointerEvents: showCheckbox ? "auto" : "none",
                            transition: "opacity 0.2s ease",
                          }}
                        />
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" alignItems="center" spacing={2}>
                        <Badge
                          overlap="circular"
                          anchorOrigin={{
                            vertical: "bottom",
                            horizontal: "right",
                          }}
                          variant="dot"
                          sx={{
                            "& .MuiBadge-badge": {
                              backgroundColor: u.status_color,
                              color: u.status_color,
                              width: 8,
                              height: 8,
                              borderRadius: "50%",
                              boxShadow: "0 0 0 2px white",
                            },
                          }}
                        >
                          <Avatar
                            src={u.image ?? undefined}
                            alt={u.name}
                            sx={{ width: 32, height: 32, fontSize: 12 }}
                          >
                            {initials(u.name)}
                          </Avatar>
                        </Badge>
                        <Typography
                          className="f-14"
                          color="textPrimary"
                          sx={{
                            maxWidth: 190,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {u.name}
                        </Typography>
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Tooltip
                        title={
                          u.is_working
                            ? "Trade can be changed when the user is not working"
                            : ""
                        }
                      >
                        <Box>
                          <Select
                            size="small"
                            fullWidth
                            displayEmpty
                            value={u.trade_id ?? ""}
                            disabled={
                              !active ||
                              u.is_working ||
                              tradeSavingIds.includes(u.id)
                            }
                            onChange={(e) =>
                              changeTrade([u], Number(e.target.value))
                            }
                            inputProps={{ "aria-label": `Trade for ${u.name}` }}
                          >
                            {!u.trade_id && (
                              <MenuItem value="" disabled>
                                No trade
                              </MenuItem>
                            )}
                            {!!u.trade_id && !tradeIds.has(u.trade_id) && (
                              <MenuItem value={u.trade_id} disabled>
                                {u.trade_name}
                              </MenuItem>
                            )}
                            {trades.map((t) => (
                              <MenuItem key={t.id} value={t.id}>
                                {t.name}
                              </MenuItem>
                            ))}
                          </Select>
                        </Box>
                      </Tooltip>
                    </TableCell>
                    <TableCell>
                      <Tooltip
                        title={
                          u.is_working
                            ? "Team can be changed when the user is not working"
                            : ""
                        }
                      >
                        <Box>
                          <Select
                            size="small"
                            fullWidth
                            displayEmpty
                            value={u.team_id ?? ""}
                            disabled={
                              !active ||
                              u.is_working ||
                              teamSavingIds.includes(u.id)
                            }
                            onChange={(e) =>
                              changeTeam([u], Number(e.target.value))
                            }
                            inputProps={{ "aria-label": `Team for ${u.name}` }}
                          >
                            {!u.team_id && (
                              <MenuItem value="" disabled>
                                No team
                              </MenuItem>
                            )}
                            {!!u.team_id && !teamIds.has(u.team_id) && (
                              <MenuItem value={u.team_id} disabled>
                                {u.team_name}
                              </MenuItem>
                            )}
                            {teams.map((t) => (
                              <MenuItem key={t.id} value={t.id}>
                                {t.name}
                              </MenuItem>
                            ))}
                          </Select>
                        </Box>
                      </Tooltip>
                    </TableCell>
                    <TableCell>
                      {u.is_admin ? (
                        <Tooltip title="Company admins always have the Admin set. Select the user and use Group Action → Remove admin to change it.">
                          <Chip
                            size="small"
                            color="error"
                            variant="outlined"
                            label={set?.name ?? "Admin"}
                          />
                        </Tooltip>
                      ) : (
                        <Select
                          size="small"
                          fullWidth
                          displayEmpty
                          value={u.permission_set_id ?? ""}
                          disabled={saving || !active}
                          onChange={(e) =>
                            assign(Number(e.target.value), [u.id])
                          }
                          inputProps={{ "aria-label": `Set for ${u.name}` }}
                        >
                          {!u.permission_set_id && (
                            <MenuItem value="" disabled>
                              No set
                            </MenuItem>
                          )}
                          {assignable.map((s) => (
                            <MenuItem key={s.id} value={s.id}>
                              {s.name}
                            </MenuItem>
                          ))}
                        </Select>
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography className="f-14" color="textPrimary">
                        {u.web_count}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography className="f-14" color="textPrimary">
                        {u.app_count}
                      </Typography>
                    </TableCell>
                    {access.rowCells(u.id, u)}
                    <TableCell>
                      <Box component="span" sx={statusBadgeSx(status.tone)}>
                        {status.label}
                      </Box>
                      {u.status_date && (
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          display="block"
                          mt={0.5}
                        >
                          on {format(new Date(u.status_date), "dd/MM/yyyy")}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell align="right">
                      <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="flex-end"
                        gap={1}
                        sx={{ whiteSpace: "nowrap" }}
                      >
                        <Button
                          size="small"
                          startIcon={<IconEye size={16} />}
                          onClick={() => setViewing(u)}
                        >
                          View
                        </Button>
                        {u.is_working && (
                          <Button
                            size="small"
                            variant="outlined"
                            color="success"
                            disabled={stoppingIds.includes(u.id)}
                            onClick={() => stopWork([u])}
                          >
                            Stop Work
                          </Button>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Divider />
      <Box sx={{ padding: "10px" }} flexShrink={0}>
        <TablePaginationFooter
          selectedCount={selected.size}
          table={table}
          totalRows={filtered.length}
        />
      </Box>
      <Divider />

      {access.dialogs}

      <ListFiltersDialog
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        onClear={() => {
          setFilters(EMPTY_FILTERS);
          setFilterOpen(false);
        }}
        onApply={() => {
          setFilters(tempFilters);
          setFilterOpen(false);
        }}
      >
        <FilterSelect
          label="Trade"
          options={trades.map((t) => ({ value: t.id, label: t.name }))}
          value={tempFilters.trade}
          onChange={(trade) => setTempFilters((p) => ({ ...p, trade }))}
        />
        <FilterSelect
          label="Team"
          options={teams.map((t) => ({ value: t.id, label: t.name }))}
          value={tempFilters.team}
          onChange={(team) => setTempFilters((p) => ({ ...p, team }))}
        />
        <FilterSelect
          label="Permission set"
          options={sets.map((s) => ({ value: s.id, label: s.name }))}
          value={tempFilters.set}
          onChange={(set) => setTempFilters((p) => ({ ...p, set }))}
        />
        {access.settingGroups.map((g) => (
          <FilterSelect
            key={g.id}
            label={g.title}
            options={g.options}
            value={tempFilters[g.id]}
            onChange={(value) =>
              setTempFilters((p) => ({ ...p, [g.id]: value }))
            }
          />
        ))}
      </ListFiltersDialog>

      <Dialog
        open={Boolean(confirmAction)}
        onClose={() =>
          !stoppingIds.length && !restoring && setConfirmAction(null)
        }
      >
        <DialogTitle>
          Confirmation
          <IconButton
            size="small"
            aria-label="close"
            onClick={() => setConfirmAction(null)}
            disabled={stoppingIds.length > 0 || restoring}
            sx={{
              position: "absolute",
              right: 8,
              top: 8,
              color: (theme) => theme.palette.grey[500],
            }}
          >
            <IconX size={18} />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          {confirmAction === "stop" ? (
            <>
              <Typography>
                Stop work for <strong>{selectedWorking}</strong> working
                user(s)?
              </Typography>
              {selectedWorking < selectedUsers.length && (
                <Typography color="textSecondary" mt={1}>
                  {selectedUsers.length - selectedWorking} selected user(s) are
                  not working and are skipped.
                </Typography>
              )}
            </>
          ) : (
            <>
              <Typography>
                {confirmAction && STATUS_ACTIONS[confirmAction].verb}{" "}
                <strong>{selectedUsers.length}</strong> user(s)
                {selectedUsers.length <= 5 && (
                  <> ({selectedUsers.map((u) => u.name).join(", ")})</>
                )}
                ?
              </Typography>
              <Typography color="textSecondary" mt={1}>
                {confirmAction && STATUS_ACTIONS[confirmAction].note}
              </Typography>
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setConfirmAction(null)}
            variant="outlined"
            color="error"
            disabled={stoppingIds.length > 0 || restoring}
          >
            Cancel
          </Button>
          <Button
            onClick={runConfirmAction}
            variant="contained"
            color="primary"
            disabled={stoppingIds.length > 0 || restoring}
          >
            {stoppingIds.length || restoring ? "Updating..." : "Yes, Confirm"}
          </Button>
        </DialogActions>
      </Dialog>

      <GroupActionDialog
        open={Boolean(groupAction)}
        title={groupDialog.title}
        description={
          groupAction === "set" ? (
            <>
              For <strong>{selectedActive.length - selectedAdmins}</strong>{" "}
              selected user(s).
              {selectedAdmins > 0 &&
                ` ${selectedAdmins} company admin(s) keep the Admin set.`}
            </>
          ) : (
            <>
              For <strong>{selectedActive.length - selectedWorking}</strong>{" "}
              selected user(s).
              {selectedWorking > 0 &&
                ` ${selectedWorking} working user(s) keep their ${groupAction}.`}
            </>
          )
        }
        placeholder={groupDialog.placeholder}
        options={groupDialog.options.map((o) => ({
          value: String(o.id),
          label: o.name,
        }))}
        value={groupValue}
        saving={groupDialog.saving}
        onChange={setGroupValue}
        onClose={() => setGroupAction(null)}
        onApply={runGroupAction}
      />

      <ViewDrawer
        user={viewing}
        set={
          viewing ? (setById.get(viewing.permission_set_id ?? 0) ?? null) : null
        }
        onClose={() => setViewing(null)}
        onEditSet={(id) => {
          setViewing(null);
          onEditSet(id);
        }}
      />
    </Box>
  );
};

export default UsersTab;
