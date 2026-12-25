"use client";
import React, { useEffect, useState, useMemo, useRef } from "react";
import FilterSelect from "@/app/components/common/FilterSelect";
import {
  uniqueOptionsFromRows,
  useVisibleFilterOptions,
} from "@/utils/uniqueFilterOptions";
import { userMatchesSearch } from "@/utils/userSearch";
import {
  TableContainer,
  Table,
  TableRow,
  TableCell,
  TableBody,
  TableHead,
  Typography,
  Box,
  Grid,
  Button,
  Divider,
  IconButton,
  Stack,
  TextField,
  InputAdornment,
  MenuItem,
  DialogActions,
  DialogTitle,
  DialogContent,
  Dialog,
  Chip,
  CardContent,
  Menu,
  ListItemIcon,
  Popover,
  FormGroup,
  FormControlLabel,
  Checkbox,
  Badge,
  CircularProgress,
  Avatar,
  Alert,
  Autocomplete,
} from "@mui/material";
import Drawer, { PopupFooter, PopupHeader, popupBodySx } from "@/app/components/common/CenterDrawer";
import CustomTextField from "@/app/components/forms/theme-elements/CustomTextField";
import {
  getCoreRowModel,
  createColumnHelper,
  SortingState} from "@tanstack/react-table";
import {flexRender} from "@/utils/flexRender";
import { useServerTable } from "@/hooks/useServerTable";
import {
  IconArrowLeft,
  IconDotsVertical,
  IconFilter,
  IconRotate,
  IconSearch,
  IconTrash,
  IconUserPlus,
  IconEdit,
  IconCheck,
} from "@tabler/icons-react";
import TablePaginationFooter from "@/app/components/common/TablePaginationFooter";
import api from "@/utils/axios";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import { useRouter, useSearchParams } from "next/navigation";
import BlankCard from "@/app/components/shared/BlankCard";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import CustomCheckbox from "@/app/components/forms/theme-elements/CustomCheckbox";
import { IconX } from "@tabler/icons-react";
import toast from "react-hot-toast";
import JoinCompanyDialog from "../../modals/join-company";
import GenerateCodeDialog from "../../modals/generate-code";
import Image from "next/image";
import SkeletonLoader from "@/app/components/SkeletonLoader";
import IOSSwitch from "@/app/components/common/IOSSwitch";
import PermissionGuard from "@/app/auth/PermissionGuard";
import Link from "next/link";
import { getUserDetailsHref } from "@/utils/userDetailsRoute";
import { usePersistentColumnVisibility } from "@/hooks/usePersistentColumnVisibility";
import EditTeam from "../edit";
import ActivityCard from "@/app/components/common/ActivityCard";

import ColumnsButton from "@/app/components/common/ColumnsButton";
dayjs.extend(customParseFormat);

export interface TeamList {
  id: number;
  supervisor_id: number;
  supervisor_name: string;
  supervisor_image: string | null;
  supervisor_email: string | null;
  supervisor_phone: string | null;
  extension: string | null;
  company_id: number;
  subcontractor_company_id?: number;
  is_subcontractor: boolean;
  team_name: string;
  name: string;
  image: string | null;
  is_working: boolean;
  is_on_break: boolean;
  trade_name: string | null;
  trade_id: number | null;
  last_worked_date: string | null;
  last_worked_time: string | null;
  status_color: string;
  new_member: boolean;
}

export interface TradeList {
  trade_id: number;
  name: string;
}

type TeamProject = { id: number; name: string; working_count?: number };

export interface UserList {
  id: number;
  name: string;
}

const TablePagination = () => {
  const [data, setData] = useState<TeamList[]>([]);
  const [fetchTeam, setFetchTeam] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRowIds, setSelectedRowIds] = useState<Set<number>>(new Set());
  const handleSelectAllRows = (checked: boolean) => {
    if (checked) {
      const allIds = data.map((item: any) => item.id);
      setSelectedRowIds(new Set(allIds));
    } else {
      setSelectedRowIds(new Set());
    }
  };
  const [editDrawer, setEditDrawer] = useState(false);
  const rerender = React.useReducer(() => ({}), {})[1];
  const [user, setUser] = useState<UserList[]>([]);
  const [teamInfo, setTeamInfo] = useState<any>(null);
  const [totalUsersListCount, setTotalUsersListCount] = useState<
    number | undefined
  >(undefined);
  const [workingUsersListCount, setWorkingUsersListCount] = useState<
    number | undefined
  >(undefined);
  const session = useSession();
  const id = session.data?.user as User & {
    company_id?: number | null;
    id?: string | number;
    user_role_id?: number;
  };
  const { columnVisibility, onColumnVisibilityChange } =
    usePersistentColumnVisibility({
      storageKey: `cv_${id?.company_id}_${id?.id}_teams_team`,
      enabled: !!id?.id,
    });

  const searchParams = useSearchParams();
  const teamId = searchParams ? searchParams.get("team_id") : "";

  const [filters, setFilters] = useState({ team: "", trade: "" });
  const [tempFilters, setTempFilters] = useState(filters);

  const [open, setOpen] = useState(false);

  const [modelopen, setModelOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [usersToDelete, setUsersToDelete] = useState<number[]>([]);

  const [actionSelectOpen, setActionSelectOpen] = useState(false);
  const [moveTeamOpen, setMoveTeamOpen] = useState(false);
  const [teamsList, setTeamsList] = useState<any[]>([]);
  const [selectedTargetTeamId, setSelectedTargetTeamId] = useState("");

  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  const openMenu = Boolean(anchorEl);
  const [anchorEl2, setAnchorEl2] = React.useState<null | HTMLElement>(null);
  const [search, setSearch] = useState("");
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);

  const [openGenerateDialog, setOpenGenerateDialog] = useState(false);

  const [openOtpDialog, setOpenOtpDialog] = useState(false);
  const [otp, setOtp] = useState("");
  const router = useRouter();
  const [enabled, setEnabled] = useState<boolean>(false);

  const [geoSettings, setGeoSettings] = useState({ start: false, stop: false });

  const [openTeamHistory, setOpenTeamHistory] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const [capDialogOpen, setCapDialogOpen] = useState(false);
  const [capSubmitting, setCapSubmitting] = useState(false);
  const [capForm, setCapForm] = useState({
    type: "lifetime",
    new_limit: "",
    reason: "",
    start_date: "",
    end_date: "",
  });
  const [historyPage, setHistoryPage] = useState<number>(1);
  const historyLimit = 20;
  const [historyTotal, setHistoryTotal] = useState<number>(0);
  const [historyLoading, setHistoryLoading] = useState<boolean>(false);
  const [capRequestAction, setCapRequestAction] = useState<
    "approve" | "reject" | null
  >(null);
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [projectOptions, setProjectOptions] = useState<TeamProject[]>([]);
  const [draftProjectIds, setDraftProjectIds] = useState<number[]>([]);
  const [projectSearch, setProjectSearch] = useState("");
  const [savingProjects, setSavingProjects] = useState(false);
  const [removeWorkingOpen, setRemoveWorkingOpen] = useState(false);

  const handleGeoToggle = (key: string) => async (event: any) => {
    const checked = event.target.checked;

    let updatedSettings = {
      ...geoSettings,
      [key]: checked,
    };

    setGeoSettings(updatedSettings);

    try {
      const payload = {
        team_id: Number(teamId),
        is_start_inside_boundary: updatedSettings.start,
        is_stop_inside_boundary: updatedSettings.stop,
      };

      const res = await api.post("/team/update-geofence-settings", payload);

      if (res.data?.IsSuccess) {
        toast.success(res.data.message || "Settings updated");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to update settings");
    }
  };

  const formatLastWorkedDate = (value?: string | null) => {
    if (!value) return "";
    const parsed = dayjs(value, ["YYYY-MM-DD", "DD/MM/YYYY"], true);
    if (parsed.isValid()) return parsed.format("DD/MM/YYYY");
    const fallback = dayjs(value);
    return fallback.isValid() ? fallback.format("DD/MM/YYYY") : value;
  };

  const handleSwitchToggle = () => {
    handleToggle(!enabled);
  };

  const handleToggle = async (overrideStatus?: boolean) => {
    const newStatus = overrideStatus ?? !enabled;

    setEnabled(newStatus);

    const payload = {
      company_id: Number(id.company_id),
      teams: [
        {
          id: Number(teamId),
          is_check_in: newStatus,
        },
      ],
    };

    try {
      const res = await api.post("team/change-bulk-checkin", payload);
      if (res.data.IsSuccess) {
        toast.success(res.data.message);
        fetchData();
      }
    } catch (e) {
      console.error(e, "error");
    }
  };

  // fetch team member's
  const fetchData = async (restorePage?: number) => {
    setFetchTeam(true);
    try {
      let url = `team/get-team-member-list?team_id=${teamId}&page=${pagination.pageIndex + 1}&limit=${pagination.pageSize}`;
      if (searchTerm) {
        url += `&search=${encodeURIComponent(searchTerm)}`;
      }
      if (filters.team && filters.team !== "All") {
        url += `&user_ids=${filters.team}`;
      }
      if (filters.trade && filters.trade !== "All") {
        url += `&trade_ids=${filters.trade}`;
      }

      const res = await api.get(url);
      const teamData =
        res.data?.info?.data || res.data?.info || res.data?.data || [];

      if (teamData && Array.isArray(teamData)) {
        if (teamData.length > 0) {
          const firstTeam = teamData[0];
          setTeamInfo((prev: any) => ({
            ...prev,
            supervisor_image: firstTeam.supervisor_image,
            supervisor_name: firstTeam.supervisor_name,
            extension: firstTeam.extension,
            supervisor_phone: firstTeam.supervisor_phone,
            team_name: firstTeam.team_name,
            max_members: firstTeam.max_members,
            type: firstTeam.type,
            start_date: firstTeam.start_date,
            end_date: firstTeam.end_date,
            pending_cap_request: firstTeam.pending_cap_request,
            projects: firstTeam.projects ?? [],
          }));
        }

        const flattened = teamData.flatMap((team: any) => {
          setEnabled(team.is_check_in ?? false);

          const updatedSettings = {
            start: team.is_start_inside_boundary,
            stop: team.is_stop_inside_boundary,
          };
          setGeoSettings(updatedSettings);

          if (!team.users || team.users.length === 0) {
            return [];
          }

          // Case-insensitive full-name safety net (backend already filters when deployed).
          const searchWords = searchTerm
            .trim()
            .toLowerCase()
            .split(/\s+/)
            .filter(Boolean);

          const users = searchWords.length
            ? team.users.filter((user: any) =>
                userMatchesSearch(user, searchTerm),
              )
            : team.users;

          return users.map((user: any) => ({
            supervisor_id: team.supervisor_id,
            supervisor_name: team.supervisor_name,
            supervisor_image: team.supervisor_image,
            supervisor_email: team.supervisor_email,
            supervisor_phone: team.supervisor_phone,
            extension: team.extension,
            team_name: team.team_name,
            id: user.id,
            name: user.name,
            image: user.image,
            is_working: user.is_working,
            is_on_break: user.is_on_break,
            status_color: user.status_color,
            trade_id: user.trade_id,
            last_worked_date: user.last_worked_date,
            last_worked_time: user.last_worked_time,
            trade_name: user.trade_name,
            is_subcontractor: team.is_subcontractor,
            company_id: team.company_id,
            subcontractor_company_id: team.subcontractor_company_id,
            new_member: user.new_member,
          }));
        });

        setData(flattened);

        const pagMeta =
          res.data.data?.totalPages !== undefined ||
          res.data.data?.totalItems !== undefined
            ? res.data.data
            : res.data.info && res.data.info.totalPages !== undefined
              ? res.data.info
              : res.data.data || {};

        // Prefer server totals so pagination stays correct when searching.
        if (pagMeta.totalItems !== undefined) {
          setTotalRows(pagMeta.totalItems);
        } else if (pagMeta.total !== undefined) {
          setTotalRows(pagMeta.total);
        } else {
          setTotalRows(flattened.length);
        }

        if (res.data.total_users !== undefined) {
          setTotalUsersListCount(res.data.total_users);
        }
        if (res.data.working_member_count !== undefined) {
          setWorkingUsersListCount(res.data.working_member_count);
        }
        if (pagMeta.totalPages !== undefined) {
          setPageCount(pagMeta.totalPages);
        } else if (pagMeta.last_page !== undefined) {
          setPageCount(pagMeta.last_page);
        } else {
          setPageCount(
            Math.max(
              1,
              Math.ceil(
                flattened.length / Math.max(pagination.pageSize || 1, 1),
              ),
            ),
          );
        }

        if (restorePage !== undefined) {
          setTimeout(() => {
            setPagination((prev: any) => ({ ...prev, pageIndex: restorePage }));
          }, 0);
        }
      }

      const isSearchOrFilterActive =
        searchTerm || filters.team || filters.trade;
      if (
        (!teamData || teamData.length <= 0) &&
        teamId !== null &&
        !isSearchOrFilterActive &&
        !teamInfo
      ) {
        router.push("/apps/teams/list");
      } // }
    } catch (err) {
      console.error("Failed to fetch users", err);
    }
    setFetchTeam(false);
  };

  // Users for the "Add User To Team" dialog.
  const fetchUniqueUsers = async () => {
    try {
      const res = await api.get(`team/user-list?company_id=${id.company_id}`);
      if (res.data) {
        setUser(res.data.info);
      }
    } catch (err) {
      console.error("Failed to fetch users", err);
    }
  };

  // useServerTable already loads the member list on mount; only refetch here
  // when the team changes afterwards.
  const isFirstTeamLoad = useRef(true);
  useEffect(() => {
    fetchUniqueUsers();
    if (isFirstTeamLoad.current) {
      isFirstTeamLoad.current = false;
    } else {
      fetchData();
    }
    if (teamId == "null") {
      router.push("/apps/teams/list");
    }
  }, [teamId]);

  const handleClose = () => {
    setModelOpen(false);
  };

  // Server filters to this team (record_id) and paginates; "See More" appends the next page.
  const fetchTeamHistory = async (page = 1) => {
    if (!teamId) return;
    setHistoryLoading(true);
    try {
      const res = await api.get(
        `requests/get-history?company_id=${id.company_id}&type=109,147&record_id=${teamId}&page=${page}&limit=${historyLimit}`,
      );
      if (res.data?.info) {
        const items = res.data.info || [];
        setHistory((prev) => (page === 1 ? items : [...prev, ...items]));
        setHistoryTotal(Number(res.data?.data?.totalItems ?? items.length));
        setHistoryPage(page);
      }
    } catch (err) {
      console.error("Failed to fetch team history:", err);
    }
    setHistoryLoading(false);
  };

  const handleOpenTeamHistory = () => {
    close();
    setOpenTeamHistory(true);
    fetchTeamHistory(1);
  };

  const handleCloseTeamHistory = () => {
    setOpenTeamHistory(false);
  };

  const pendingCapRequest =
    teamInfo?.pending_cap_request &&
    typeof teamInfo.pending_cap_request === "object"
      ? teamInfo.pending_cap_request
      : null;
  const pendingCapLogId = Number(
    pendingCapRequest?.log_id ?? pendingCapRequest?.id ?? 0,
  );

  const capTypeLabel = (type?: string | null) => {
    const raw = String(type ?? "").toLowerCase();
    if (raw === "temporary") return "Temporary";
    if (raw === "lifetime") return "Lifetime";
    return type || "-";
  };

  const handleCapRequestAction = async (action: "approve" | "reject") => {
    if (!pendingCapLogId || capRequestAction) return;
    setCapRequestAction(action);
    try {
      const endpoint =
        action === "approve"
          ? "/requests/approve-request"
          : "/requests/reject-request";
      const res = await api.post(endpoint, {
        log_id: pendingCapLogId,
        user_id: Number(id?.id),
      });
      if (res.data?.IsSuccess) {
        toast.success(res.data.message);
        await fetchData();
      }
    } catch {
      // Axios interceptor already shows the error toast.
    } finally {
      setCapRequestAction(null);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const payload = {
      team_id: Number(teamId),
      user_id: Number(selectedUserId),
    };

    try {
      const response = await api.post(`team/add-user-to-team`, payload);
      toast.success(response.data.message);
      setSelectedUserId("");
      handleClose();
    } catch (error: any) {
      // toast.error(error?.response?.data?.message || "Something went wrong.");
    } finally {
      await fetchData();
    }
  };
  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };
  const close = () => {
    setAnchorEl(null);
  };

  // Member / Trade filter options only from the loaded team members.
  const memberFiltersActive =
    (!!filters.team && filters.team !== "All") ||
    (!!filters.trade && filters.trade !== "All");
  const uniqueUsers = useVisibleFilterOptions(
    useMemo(
      () =>
        uniqueOptionsFromRows(data, "id", "name", { trade_name: "trade_name" }),
      [data],
    ),
    memberFiltersActive,
  );
  const uniqueTrades = useVisibleFilterOptions(
    useMemo(() => uniqueOptionsFromRows(data, "trade_id", "trade_name"), [data]),
    memberFiltersActive,
  );
  //Add team to company
  const joinCompany = async () => {
    try {
      const payload = {
        code: String(otp),
        team_id: Number(teamId),
        company_id: Number(id.company_id),
      };
      const response = await api.post(`company/add-team-to-company`, payload);
      toast.success(response.data.message);
      setOpenOtpDialog(false);
      setOtp("");
    } catch (error: any) {
      // toast.error(error?.response?.data?.message || "Something went wrong.");
    } finally {
      await fetchData();
    }
  };
  const handleGenerateCode = async (): Promise<string | null> => {
    try {
      const payload = { team_id: teamId, company_id: id.company_id };
      const response = await api.post("team/generate-otp", payload);

      if (!response.data.IsSuccess || !response.data.info?.company_otp) {
        toast.error("Failed to generate code");
        return null;
      }

      toast.success(response.data.message);
      return response.data.info.company_otp;
    } catch (error) {
      // toast.error("Failed to generate code.");
      return null;
    }
  };

  const columnHelper = createColumnHelper<TeamList>();
  const columns = [
    {
      id: "select",
      header: ({ table }: any) => (
        <Stack direction="row" alignItems="center">
          <CustomCheckbox
            className="header-checkbox"
            checked={
              selectedRowIds.size > 0 && selectedRowIds.size >= data.length
            }
            indeterminate={
              selectedRowIds.size > 0 && selectedRowIds.size < data.length
            }
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => {
              e.stopPropagation();
              e.preventDefault();
              handleSelectAllRows(e.target.checked);
            }}
          />
        </Stack>
      ),
      cell: ({ row }: any) => {
        const item = row.original;
        const isChecked = selectedRowIds.has(item.id);
        const isHovered = hoveredRow === item.id;
        const showCheckbox = isChecked || isHovered;

        return (
          <Stack
            direction="row"
            alignItems="center"
            onMouseEnter={() => setHoveredRow(item.id)}
            onMouseLeave={() => setHoveredRow(null)}
            sx={{ pl: 1 }}
          >
            <CustomCheckbox
              checked={isChecked}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => {
                e.stopPropagation();
                e.preventDefault();
                const newSelected = new Set(selectedRowIds);
                if (isChecked) {
                  newSelected.delete(item.id);
                } else {
                  newSelected.add(item.id);
                }
                setSelectedRowIds(newSelected);
              }}
              sx={{
                opacity: showCheckbox ? 1 : 0,
                pointerEvents: showCheckbox ? "auto" : "none",
                transition: "opacity 0.2s ease",
              }}
            />
          </Stack>
        );
      },
    },
    columnHelper.accessor("name", {
      id: "name",
      enableSorting: true,
      header: ({ column }) => (
        <Stack
          direction="row"
          alignItems="center"
          spacing={4}
          sx={{ cursor: "pointer" }}
          onClick={column.getToggleSortingHandler()}
        >
          <Typography variant="subtitle2" fontWeight="inherit">
            Name
          </Typography>
        </Stack>
      ),
      cell: ({ row }) => {
        const item = row.original;

        return (
          <Stack direction="row" alignItems="center" spacing={1}>
            <Link href={getUserDetailsHref(item.id)} passHref>
              <Stack
                direction="row"
                alignItems="center"
                spacing={4}
                sx={{ cursor: "pointer" }}
              >
                <Badge
                  overlap="circular"
                  anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                  variant="dot"
                  sx={{
                    "& .MuiBadge-badge": {
                      backgroundColor: item?.status_color,
                      color: item?.status_color,
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      boxShadow: "0 0 0 2px white",
                      cursor: "pointer",
                    },
                  }}
                >
                  <Avatar
                    src={item?.image ? item.image : "/images/users/user.png"}
                    alt={item?.name}
                    sx={{ width: 32, height: 32, cursor: "pointer" }}
                  />
                </Badge>
                <Box display={"block"}>
                  <Typography
                    className="f-14"
                    color="textPrimary"
                    sx={{
                      cursor: "pointer",
                      "&:hover": { color: "#173f98" },
                      maxWidth: 190,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {item.name ?? "-"}
                  </Typography>
                  {item?.new_member && (
                    <Chip
                      label="New"
                      size="small"
                      color="primary"
                      variant="outlined"
                    />
                  )}
                </Box>
              </Stack>
            </Link>
          </Stack>
        );
      },
    }),

    columnHelper.accessor((row) => row?.trade_name, {
      id: "tradeName",
      header: () => "Trade",
      cell: (info) => (
        <Typography className="f-14" color="body2" sx={{ px: 1.5 }}>
          {info.row.original.trade_name ?? "-"}
        </Typography>
      ),
    }),
    columnHelper.accessor((row) => row?.is_working, {
      id: "status",
      header: () => "Status",
      cell: (info) => {
        const item = info.row.original;
        const lastWorkedDate = item.last_worked_date;
        const lastWorkedLabel = formatLastWorkedDate(lastWorkedDate);

        if (item.is_on_break) {
          return (
            <Chip
              size="small"
              label="On Break"
              sx={{
                backgroundColor: (theme) => theme.palette.warning.light,
                color: (theme) => theme.palette.warning.dark,
                fontWeight: 500,
                borderRadius: "6px",
                px: 1.5,
              }}
            />
          );
        }

        if (item.is_working) {
          return (
            <Chip
              size="small"
              label="Working"
              sx={{
                backgroundColor: (theme) => theme.palette.success.light,
                color: (theme) => theme.palette.success.main,
                fontWeight: 500,
                borderRadius: "6px",
                px: 1.5,
              }}
            />
          );
        }

        return (
          <Box>
            <Typography
              variant="caption"
              color="error"
              display="block"
              fontSize="0.875rem"
              mt={0.5}
            >
              {lastWorkedLabel ? lastWorkedLabel : "-"}
            </Typography>
          </Box>
        );
      },
    }),
  ];

  const handlePopoverOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl2(event.currentTarget);
  };
  const handlePopoverClose = () => setAnchorEl2(null);

  const {
    table,
    pagination,
    setPagination,
    pageCount,
    setPageCount,
    totalRows,
    setTotalRows,
    sorting,
    setSorting,
    columnFilters,
    setColumnFilters,
  } = useServerTable({
    data,
    columns,
    fetchData,
    debounceDependencies: [searchTerm, filters],
    state: { columnVisibility },
    onColumnVisibilityChange,
  });

  const teamProjects: TeamProject[] = teamInfo?.projects ?? [];
  const draftProjects: TeamProject[] = draftProjectIds.map(
    (projectId) =>
      teamProjects.find((p) => Number(p.id) === projectId) ||
      projectOptions.find((p) => p.id === projectId) || {
        id: projectId,
        name: `Project ${projectId}`,
      },
  );
  const removedWorkingProjects = teamProjects.filter(
    (p) =>
      !draftProjectIds.includes(Number(p.id)) && Number(p.working_count) > 0,
  );

  const openTeamProjects = async () => {
    setDraftProjectIds(teamProjects.map((p) => Number(p.id)));
    setProjectSearch("");
    setProjectsOpen(true);
    try {
      const res = await api.get(`project/get?company_id=${id.company_id}`);
      const list = Array.isArray(res.data?.info) ? res.data.info : [];
      setProjectOptions(
        list
          .filter(
            (p: any) =>
              p.status !== false &&
              (p.company_id == null ||
                Number(p.company_id) === Number(id.company_id)),
          )
          .map((p: any) => ({ id: Number(p.id), name: p.name })),
      );
    } catch (error) {
      console.error("Failed to fetch projects", error);
    }
  };

  const saveTeamProjects = async (confirmed = false) => {
    if (removedWorkingProjects.length && !confirmed) {
      setRemoveWorkingOpen(true);
      return;
    }
    setSavingProjects(true);
    try {
      const res = await api.post("team/update-team-projects", {
        company_id: id.company_id,
        team_id: Number(teamId),
        project_ids: draftProjectIds.join(","),
      });
      toast.success(res.data.message);
      setRemoveWorkingOpen(false);
      setProjectsOpen(false);
      await fetchData();
    } catch (error) {
      console.error("Failed to update team projects", error);
    } finally {
      setSavingProjects(false);
    }
  };

  const handleCopy = () => {
    const extension = teamInfo?.extension || data[0]?.extension || "";
    const supervisorPhone =
      teamInfo?.supervisor_phone || data[0]?.supervisor_phone || "-";
    const textToCopy = `${extension} ${supervisorPhone}`;

    if (textToCopy) {
      navigator.clipboard
        .writeText(textToCopy)
        .then(() => {
          toast.success("Copied to clipboard!");
        })
        .catch((err) => {
          toast.error("Failed to copy: ", err);
        });
    }
  };

  useEffect(() => {
    table.setPageIndex(0);
  }, [searchTerm, table]);

  const simpleColumns = columns.map((column) => ({
    name: column.id ?? "Unnamed Column",
    width: "auto",
  }));

  return (
    <PermissionGuard permission="Teams">
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 3 }}>
          <BlankCard>
            <CardContent sx={{ pt: 1 }}>
              <Box textAlign="center" display="flex" justifyContent="center">
                <Box>
                  <Avatar
                    src={
                      teamInfo?.supervisor_image ||
                      data[0]?.supervisor_image ||
                      "/images/users/user.png"
                    }
                    alt={
                      teamInfo?.supervisor_name ||
                      data[0]?.supervisor_name ||
                      "user1"
                    }
                    sx={{ width: 120, height: 120, margin: "0 auto" }}
                  />
                  <Typography variant="h5" mb={1}>
                    {teamInfo?.supervisor_name || data[0]?.supervisor_name}
                  </Typography>
                  <Typography variant="subtitle1" color="textSecondary" mb={1}>
                    Supervisor
                  </Typography>
                </Box>
              </Box>
              <Divider />
              <Stack direction="row" spacing={2} py={2} alignItems="center">
                <Box>
                  <Typography variant="h6">Phone</Typography>
                </Box>
                <Box
                  sx={{ ml: "auto !important", cursor: "pointer" }}
                  onClick={handleCopy}
                >
                  <Typography variant="h5" color="textSecondary">
                    {teamInfo?.extension || data[0]?.extension || ""}{" "}
                    {teamInfo?.supervisor_phone ||
                      data[0]?.supervisor_phone ||
                      "-"}
                  </Typography>
                </Box>
              </Stack>
            </CardContent>
          </BlankCard>

          <Box
            sx={{
              mt: 4,
              borderRadius: 3,
              boxShadow: "0px 2px 8px rgba(0,0,0,0.10)",
              backgroundColor: "background.paper",
              overflow: "hidden",
            }}
          >
            <BlankCard>
              <CardContent>
                <Box
                  display="flex"
                  alignItems="center"
                  justifyContent="space-between"
                >
                  <Typography variant="h6">Projects</Typography>
                  <IconButton
                    size="small"
                    color="primary"
                    aria-label="Edit projects"
                    title="Add or remove projects"
                    onClick={openTeamProjects}
                  >
                    <IconEdit size={18} />
                  </IconButton>
                </Box>
                {teamProjects.length === 0 ? (
                  <Typography variant="body2" color="text.secondary" mt={1}>
                    Not linked to any project.
                  </Typography>
                ) : (
                  <Stack mt={1} divider={<Divider flexItem />}>
                    {teamProjects.map((project) => (
                      <Stack
                        key={project.id}
                        direction="row"
                        alignItems="center"
                        spacing={1}
                        py={1}
                      >
                        <Typography
                          className="f-14"
                          noWrap
                          sx={{ flex: 1, minWidth: 0 }}
                        >
                          {project.name}
                        </Typography>
                        {Number(project.working_count) > 0 && (
                          <Typography
                            variant="caption"
                            color="success.main"
                            flexShrink={0}
                          >
                            {project.working_count} working
                          </Typography>
                        )}
                      </Stack>
                    ))}
                  </Stack>
                )}
              </CardContent>
            </BlankCard>
          </Box>

          <Box
            sx={{
              mt: 4,
              borderRadius: 3,
              boxShadow: "0px 2px 8px rgba(0,0,0,0.10)",
              backgroundColor: "background.paper",
              overflow: "hidden",
            }}
          >
            <BlankCard>
              <CardContent>
                <Box
                  display="flex"
                  alignItems="center"
                  justifyContent="space-between"
                >
                  <Typography variant="h6">Check-In</Typography>
                  <IOSSwitch
                    checked={!!enabled}
                    onChange={handleSwitchToggle}
                  />
                </Box>
              </CardContent>
            </BlankCard>
          </Box>

          <Box
            sx={{
              mt: 4,
              borderRadius: 3,
              boxShadow: "0px 2px 8px rgba(0,0,0,0.10)",
              backgroundColor: "background.paper",
              overflow: "hidden",
            }}
          >
            <BlankCard>
              <CardContent sx={{ padding: 2 }}>
                <Box
                  display="flex"
                  justifyContent="space-between"
                  alignItems="center"
                  px={2}
                  py={1.5}
                  borderBottom="1px solid #eee"
                >
                  <Typography>Start Work: Inside Boundary Only</Typography>
                  <IOSSwitch
                    checked={geoSettings.start}
                    onChange={handleGeoToggle("start")}
                  />
                </Box>

                <Box
                  display="flex"
                  justifyContent="space-between"
                  alignItems="center"
                  px={2}
                  py={1.5}
                >
                  <Typography>End Work: Inside Boundary Only</Typography>
                  <IOSSwitch
                    checked={geoSettings.stop}
                    onChange={handleGeoToggle("stop")}
                  />
                </Box>
              </CardContent>
            </BlankCard>
          </Box>
        </Grid>
        <Grid
          size={{
            xs: 12,
            lg: 9,
          }}
        >
          <BlankCard>
            <Grid display="flex" gap={1} mt={2} ml={2} alignItems={"center"}>
              <IconButton
                aria-label="Back to all teams"
                title="All teams"
                onClick={() => router.push("/apps/teams/list")}
              >
                <IconArrowLeft size={20} />
              </IconButton>
              <Typography variant="h3">
                {teamInfo?.team_name || data[0]?.team_name}
              </Typography>
              <IconButton onClick={() => setEditDrawer(true)} color="primary">
                <IconEdit size={20} />
              </IconButton>
            </Grid>

            {pendingCapLogId > 0 && (
              <Alert
                severity="info"
                variant="outlined"
                color="error"
                sx={{
                  mx: 2,
                  mt: 1.5,
                  mb: 1,
                  alignItems: "stretch",
                  // borderColor: "#ffb4b4",
                  // color: "text.primary",
                  "& .MuiAlert-message": { width: "100%", py: 0.5 },
                }}
              >
                <Stack
                  display={"block"}
                  spacing={2}
                  justifyContent="space-between"
                  alignItems={{ xs: "stretch", md: "center" }}
                >
                  <Box>
                    <Typography fontWeight={600} sx={{ mb: 0.75 }}>
                      Cap increase request pending
                    </Typography>
                    <Stack
                      direction="row"
                      flexWrap="wrap"
                      columnGap={2}
                      rowGap={0.5}
                      sx={{ fontSize: "0.875rem", color: "text.secondary" }}
                    >
                      {pendingCapRequest?.requested_by_name && (
                        <Box>
                          <strong>Requested by:</strong>{" "}
                          {pendingCapRequest.requested_by_name}
                        </Box>
                      )}
                      <Box>
                        <strong>Capacity:</strong>{" "}
                        <Box
                          component="span"
                          sx={{
                            color: "error.main",
                            textDecoration: "line-through",
                          }}
                        >
                          {pendingCapRequest?.current_cap ?? "-"}
                        </Box>{" "}
                        →{" "}
                        <Chip
                          size="small"
                          label={pendingCapRequest?.requested_cap ?? "-"}
                          sx={{
                            height: 22,
                            fontSize: 12,
                            fontWeight: 600,
                            bgcolor: "#E8F5E9",
                            color: "#2E7D32",
                          }}
                        />
                      </Box>
                      <Box>
                        <strong>Type:</strong>{" "}
                        {capTypeLabel(pendingCapRequest?.type)}
                      </Box>
                      {String(pendingCapRequest?.type ?? "").toLowerCase() ===
                        "temporary" && (
                        <Box>
                          <strong>Dates:</strong>{" "}
                          {pendingCapRequest?.start_date || "-"} to{" "}
                          {pendingCapRequest?.end_date || "-"}
                        </Box>
                      )}
                      {pendingCapRequest?.reason && (
                        <Box>
                          <strong>Reason:</strong> {pendingCapRequest.reason}
                        </Box>
                      )}
                    </Stack>
                  </Box>
                  <Stack
                    direction="row"
                    spacing={1}
                    justifyContent="flex-start"
                    alignItems="center"
                    sx={{ flexShrink: 0 }}
                  >
                    <Button
                      variant="outlined"
                      color="success"
                      size="small"
                      disabled={Boolean(capRequestAction)}
                      startIcon={
                        capRequestAction === "approve" ? (
                          <CircularProgress size={14} color="inherit" />
                        ) : (
                          <IconCheck size={16} />
                        )
                      }
                      onClick={() => handleCapRequestAction("approve")}
                      sx={{ textTransform: "none", fontWeight: 600 }}
                    >
                      Approve
                    </Button>
                    <Button
                      variant="outlined"
                      color="error"
                      size="small"
                      disabled={Boolean(capRequestAction)}
                      startIcon={
                        capRequestAction === "reject" ? (
                          <CircularProgress size={14} color="inherit" />
                        ) : (
                          <IconX size={16} />
                        )
                      }
                      onClick={() => handleCapRequestAction("reject")}
                      sx={{ textTransform: "none", fontWeight: 600 }}
                    >
                      Reject
                    </Button>
                  </Stack>
                </Stack>
              </Alert>
            )}

            <Stack
              className="list-toolbar"
              justifyContent="space-between"
              direction={{ xs: "column", sm: "row" }}
              spacing={{ xs: 1, sm: 2, md: 4 }}
            >
              <Grid display="flex" gap={1} alignItems={"center"}>
                <TextField
                  id="search"
                  type="text"
                  size="small"
                  variant="outlined"
                  placeholder="Search..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  slotProps={{
                    input: {
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconSearch size={"16"} />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
                <Button
                  variant="contained"
                  onClick={() => setOpen(true)}
                  sx={{ mt: { xs: 1, sm: 0 }, minWidth: 32, px: 0 }}
                >
                  <IconFilter width={18} />
                </Button>

                <Dialog
                  open={open}
                  onClose={() => setOpen(false)}
                  fullWidth
                  maxWidth="sm"
                >
                  <DialogTitle
                    sx={{ m: 0, position: "relative", overflow: "visible" }}
                  >
                    Filters
                    <IconButton
                      aria-label="close"
                      onClick={() => setOpen(false)}
                      size="small"
                      sx={{
                        position: "absolute",
                        right: 12,
                        top: 8,
                        color: (theme) => theme.palette.grey[900],
                        backgroundColor: "transparent",
                        zIndex: 10,
                      }}
                    >
                      <IconX size={18} />
                    </IconButton>
                  </DialogTitle>
                  <DialogContent>
                    <Stack spacing={2} mt={1}>
                      <FilterSelect
                        label="Team member"
                        value={tempFilters.team === "All" ? "" : tempFilters.team}
                        options={uniqueUsers.map((member) => ({
                          value: member.id,
                          label: member.name,
                          searchText: (member.trade_name as string) || undefined,
                        }))}
                        onChange={(v) =>
                          setTempFilters({
                            ...tempFilters,
                            team: v,
                          })
                        }
                      />

                      <FilterSelect
                        label="Trade"
                        value={tempFilters.trade === "All" ? "" : tempFilters.trade}
                        options={uniqueTrades.map((tradeItem) => ({ value: tradeItem.id, label: tradeItem.name }))}
                        onChange={(v) =>
                          setTempFilters({
                            ...tempFilters,
                            trade: v,
                          })
                        }
                      />
                    </Stack>
                  </DialogContent>

                  <DialogActions>
                    <Button
                      onClick={() => {
                        setTempFilters({
                          team: "",
                          trade: "",
                        });
                        setFilters({
                          team: "",
                          trade: "",
                        });
                        setOpen(false);
                      }}
                      color="inherit"
                    >
                      Clear
                    </Button>

                    <Button
                      variant="contained"
                      onClick={() => {
                        setFilters(tempFilters);
                        setOpen(false);
                      }}
                    >
                      Apply
                    </Button>
                  </DialogActions>
                </Dialog>
              </Grid>
              <Stack direction={"row-reverse"} mb={1} mr={1}>
                <IconButton
                  sx={{ margin: "0px" }}
                  id="basic-button"
                  aria-controls={openMenu ? "basic-menu" : undefined}
                  aria-haspopup="true"
                  aria-expanded={openMenu ? "true" : undefined}
                  onClick={handleClick}
                >
                  <IconDotsVertical width={18} />
                </IconButton>
                <Menu
                  id="basic-menu"
                  anchorEl={anchorEl}
                  open={openMenu}
                  onClose={close}
                  slotProps={{ list: { "aria-labelledby": "basic-button" } }}
                >
                  <MenuItem
                    onClick={() => {
                      setOpenOtpDialog(true);
                      close();
                    }}
                  >
                    <ListItemIcon>
                      <IconUserPlus width={18} />
                    </ListItemIcon>
                    Join Company
                  </MenuItem>

                  <MenuItem
                    onClick={() => {
                      setOpenGenerateDialog(true);
                      handleClose();
                    }}
                  >
                    <ListItemIcon>
                      <IconRotate width={18} />
                    </ListItemIcon>
                    Create Code
                  </MenuItem>
                </Menu>

                <ColumnsButton onClick={handlePopoverOpen} sx={{ ml: 1 }} />
                <Button
                  color="primary"
                  variant="outlined"
                  onClick={handleOpenTeamHistory}
                  sx={{
                    whiteSpace: "nowrap",
                  }}
                >
                  Activity
                </Button>
                <Popover
                  open={Boolean(anchorEl2)}
                  anchorEl={anchorEl2}
                  onClose={handlePopoverClose}
                  anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                  transformOrigin={{ vertical: "top", horizontal: "right" }}
                  PaperProps={{
                    sx: {
                      width: 280,
                      mt: 1,
                      p: 1,
                      borderRadius: 2,
                      boxShadow: "0 12px 32px rgba(15, 23, 42, 0.14)",
                      border: "1px solid #e5e7eb",
                      maxHeight: "min(420px, calc(100vh - 140px))",
                      overflow: "hidden",
                    },
                  }}
                >
                  <TextField
                    size="small"
                    placeholder="Search columns..."
                    fullWidth
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    sx={{
                      mb: 1,
                      "& .MuiInputBase-root": {
                        borderRadius: 1.5,
                        backgroundColor: "#fff",
                      },
                    }}
                  />
                  <Box
                    sx={{
                      maxHeight: "calc(min(420px, calc(100vh - 140px)) - 64px)",
                      overflowY: "auto",
                      pr: 0.5,
                    }}
                  >
                    <FormGroup sx={{ gap: 0.25 }}>
                      {(() => {
                        const columnOptions = table
                          .getAllLeafColumns()
                          .filter((col: any) => {
                            const excludedColumns = ["conflicts", "select"];
                            if (excludedColumns.includes(col.id)) return false;

                            return col.id
                              .toLowerCase()
                              .includes(search.toLowerCase());
                          });
                        const allSelected =
                          columnOptions.length > 0 &&
                          columnOptions.every((col: any) => col.getIsVisible());
                        const someSelected = columnOptions.some((col: any) =>
                          col.getIsVisible(),
                        );

                        return (
                          <>
                            <FormControlLabel
                              control={
                                <CustomCheckbox
                                  size="small"
                                  checked={allSelected}
                                  indeterminate={!allSelected && someSelected}
                                  disabled={columnOptions.length === 0}
                                  onChange={(e) => {
                                    e.stopPropagation();
                                    columnOptions.forEach((col: any) =>
                                      col.toggleVisibility(e.target.checked),
                                    );
                                  }}
                                  onClick={(e) => e.stopPropagation()}
                                  sx={{
                                    p: 0.5,
                                    mr: 1,
                                  }}
                                />
                              }
                              sx={{
                                m: 0,
                                px: 0.75,
                                py: 0.375,
                                width: "100%",
                                borderRadius: 1.5,
                                alignItems: "center",
                                textTransform: "none",
                                borderBottom: "1px solid #eef2f7",
                                mb: 0.25,
                                "&:hover": {
                                  backgroundColor: "#f8fafc",
                                },
                                "& .MuiFormControlLabel-label": {
                                  fontSize: "0.875rem",
                                  lineHeight: 1.35,
                                  whiteSpace: "nowrap",
                                  fontWeight: 600,
                                },
                              }}
                              onClick={(e) => e.stopPropagation()}
                              label="Select All"
                            />
                            {columnOptions.map((col: any) => (
                              <FormControlLabel
                                key={col.id}
                                control={
                                  <CustomCheckbox
                                    size="small"
                                    checked={col.getIsVisible()}
                                    onChange={(e) => {
                                      e.stopPropagation();
                                      col.getToggleVisibilityHandler()(e);
                                    }}
                                    onClick={(e) => e.stopPropagation()}
                                    sx={{
                                      p: 0.5,
                                      mr: 1,
                                    }}
                                  />
                                }
                                sx={{
                                  m: 0,
                                  px: 0.75,
                                  py: 0.375,
                                  width: "100%",
                                  borderRadius: 1.5,
                                  alignItems: "center",
                                  textTransform: "none",
                                  "&:hover": {
                                    backgroundColor: "#f8fafc",
                                  },
                                  "& .MuiFormControlLabel-label": {
                                    fontSize: "0.875rem",
                                    lineHeight: 1.35,
                                    whiteSpace: "nowrap",
                                  },
                                }}
                                onClick={(e) => e.stopPropagation()}
                                label={
                                  col.columnDef.meta?.label ||
                                  (typeof col.columnDef.header === "string" &&
                                  col.columnDef.header.trim() !== ""
                                    ? col.columnDef.header
                                    : col.id
                                        .replace(/([A-Z])/g, " $1")
                                        .replace(/^./, (str: string) =>
                                          str.toUpperCase(),
                                        )
                                        .trim())
                                }
                              />
                            ))}
                          </>
                        );
                      })()}
                    </FormGroup>
                  </Box>
                </Popover>
                <GenerateCodeDialog
                  title="Create Code"
                  mode="create"
                  open={openGenerateDialog}
                  onClose={() => setOpenGenerateDialog(false)}
                  onGenerate={handleGenerateCode}
                />
                <JoinCompanyDialog
                  open={openOtpDialog}
                  onClose={() => setOpenOtpDialog(false)}
                  onSubmit={joinCompany}
                  otp={otp}
                  setOtp={setOtp}
                />
                {/* add User to team */}
                <Dialog
                  open={modelopen}
                  onClose={handleClose}
                  keepMounted
                  fullWidth
                  maxWidth="sm"
                >
                  <form onSubmit={handleSubmit}>
                    <DialogTitle>Add User To Team</DialogTitle>
                    <DialogContent dividers>
                      <TextField
                        select
                        label="User"
                        value={selectedUserId}
                        onChange={(e) => setSelectedUserId(e.target.value)}
                        fullWidth
                      >
                        <MenuItem value="">Select User</MenuItem>
                        {user.map((user, i) => (
                          <MenuItem key={i} value={user.id}>
                            {user.name}
                          </MenuItem>
                        ))}
                      </TextField>
                    </DialogContent>
                    <DialogActions>
                      <Button onClick={handleClose} color="error">
                        Cancel
                      </Button>
                      <Button type="submit" variant="contained" color="primary">
                        Submit
                      </Button>
                    </DialogActions>
                  </form>
                </Dialog>

                {selectedRowIds.size > 0 && (
                  <Button
                    variant="outlined"
                    color="error"
                    startIcon={<IconTrash width={18} />}
                    sx={{ marginRight: "5px" }}
                    onClick={() => {
                      const selectedIds = Array.from(selectedRowIds);
                      setUsersToDelete(selectedIds.filter(Boolean));
                      setActionSelectOpen(true);
                    }}
                  >
                    Remove
                  </Button>
                )}
                <Dialog
                  open={confirmOpen}
                  onClose={() => setConfirmOpen(false)}
                >
                  <DialogTitle>Confirm Deletion</DialogTitle>
                  <DialogContent>
                    <Typography color="textSecondary">
                      Are you sure you want to remove {usersToDelete.length}{" "}
                      user
                      {usersToDelete.length > 1 ? "s" : ""} from the team?
                    </Typography>
                  </DialogContent>
                  <DialogActions>
                    <Button
                      onClick={() => setConfirmOpen(false)}
                      variant="outlined"
                      color="primary"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={async () => {
                        try {
                          const payload = {
                            team_id: Number(teamId),
                            user_ids: usersToDelete.join(","),
                            company_id: id.company_id
                          };
                          const response = await api.post(
                            "team/remove-users-to-team",
                            payload,
                          );
                          toast.success(
                            response.data.message ||
                              "Users removed successfully",
                          );
                          setSelectedRowIds(new Set());
                          await fetchData(); // Refresh the table
                        } catch (error) {
                          console.error("Failed to remove users", error);
                        } finally {
                          setConfirmOpen(false);
                        }
                      }}
                      variant="outlined"
                      color="error"
                    >
                      Delete
                    </Button>
                  </DialogActions>
                </Dialog>

                <Dialog
                  open={actionSelectOpen}
                  onClose={() => setActionSelectOpen(false)}
                  fullWidth
                  maxWidth="xs"
                >
                  <DialogTitle>Action Selection</DialogTitle>
                  <DialogContent>
                    <Typography mb={2} mt={1}>
                      What would you like to do with the selected user(s)?
                    </Typography>
                    <Stack spacing={2}>
                      <Button
                        variant="outlined"
                        color="primary"
                        onClick={async () => {
                          setActionSelectOpen(false);
                          setMoveTeamOpen(true);
                          try {
                            const res = await api.get(
                              `team/get-team-member-list?company_id=${id.company_id}`,
                            );
                            const data =
                              res.data?.info?.data || res.data?.info || [];
                            const availableTeams = data.filter(
                              (t: any) =>
                                String(t.team_id) !== String(teamId) &&
                                String(t.id) !== String(teamId),
                            );
                            setTeamsList(availableTeams);
                          } catch (err) {
                            console.error("Failed to fetch teams", err);
                          }
                        }}
                      >
                        Move to another team
                      </Button>
                      <Button
                        variant="outlined"
                        color="error"
                        onClick={() => {
                          setActionSelectOpen(false);
                          setConfirmOpen(true);
                        }}
                      >
                        Remove from team
                      </Button>
                    </Stack>
                  </DialogContent>
                  <DialogActions>
                    <Button
                      onClick={() => setActionSelectOpen(false)}
                      color="inherit"
                    >
                      Cancel
                    </Button>
                  </DialogActions>
                </Dialog>

                <Dialog
                  open={moveTeamOpen}
                  onClose={() => {
                    setMoveTeamOpen(false);
                    setSelectedTargetTeamId("");
                  }}
                  fullWidth
                  maxWidth="sm"
                >
                  <DialogTitle>Move to Another Team</DialogTitle>
                  <DialogContent>
                    <Typography mb={2} mt={1}>
                      Select a team to move the selected user(s) to:
                    </Typography>
                    <TextField
                      select
                      fullWidth
                      label="Select Team"
                      value={selectedTargetTeamId}
                      onChange={(e) => setSelectedTargetTeamId(e.target.value)}
                    >
                      <MenuItem value="">Select Team</MenuItem>
                      {teamsList.map((t: any, idx: number) => {
                        const val = t.team_id || t.id;
                        return (
                          <MenuItem key={val || idx} value={val}>
                            {t.team_name || t.name || `Team ${val}`}
                          </MenuItem>
                        );
                      })}
                    </TextField>
                  </DialogContent>
                  <DialogActions>
                    <Button
                      onClick={() => {
                        setMoveTeamOpen(false);
                        setSelectedTargetTeamId("");
                      }}
                      color="inherit"
                    >
                      Cancel
                    </Button>
                    <Button
                      variant="contained"
                      color="primary"
                      disabled={!selectedTargetTeamId}
                      onClick={async () => {
                        try {
                          const payload = {
                            current_team_id: Number(teamId),
                            team_id: Number(selectedTargetTeamId),
                            user_ids: usersToDelete.join(","),
                          };
                          const response = await api.post(
                            "team/move-users-to-team",
                            payload,
                          );
                          toast.success(
                            response.data.message || "Users moved successfully",
                          );
                          setSelectedRowIds(new Set());
                          setMoveTeamOpen(false);
                          setSelectedTargetTeamId("");
                          await fetchData();
                        } catch (error) {
                          console.error("Failed to move users", error);
                        }
                      }}
                    >
                      Move
                    </Button>
                  </DialogActions>
                </Dialog>
              </Stack>
            </Stack>
            <Divider />
            <Box
              sx={{
                height: "calc(88vh - 100px)",
                display: "flex",
                flexDirection: "column",
              }}
            >
              <TableContainer
                sx={{
                  flex: 1,
                  minHeight: 0,
                  overflowX: "auto",
                  overflowY: "auto",
                }}
              >
                <Table stickyHeader aria-label="sticky table">
                  <TableHead>
                    {table.getHeaderGroups().map((headerGroup) => (
                      <TableRow key={headerGroup.id}>
                        {headerGroup.headers.map((header) => {
                          const isActive = header.column.getIsSorted();
                          const isAsc = header.column.getIsSorted() === "asc";
                          const isSortable = header.column.getCanSort();

                          return (
                            <TableCell
                              key={header.id}
                              align="center"
                              sx={{
                                paddingTop: "8px",
                                paddingBottom: "8px",
                                width:
                                  header.column.id === "actions"
                                    ? 120
                                    : header.column.id === "select"
                                      ? 30
                                      : "auto",
                              }}
                            >
                              <Box
                                onClick={header.column.getToggleSortingHandler()}
                                p={0}
                                sx={{
                                  cursor: isSortable ? "pointer" : "default",
                                  border: "2px solid transparent",
                                  borderRadius: "6px",
                                  display: "flex",
                                  justifyContent: "flex-start",
                                  "&:hover": { color: "#888" },
                                  "&:hover .hoverIcon": { opacity: 1 },
                                }}
                              >
                                <Typography variant="subtitle2" component="div">
                                  {flexRender(
                                    header.column.columnDef.header,
                                    header.getContext(),
                                  )}
                                </Typography>
                                {isSortable && (
                                  <Box
                                    component="span"
                                    className="hoverIcon"
                                    ml={0.5}
                                    sx={{
                                      transition: "opacity 0.2s",
                                      opacity: isActive ? 1 : 0,
                                      fontSize: "0.9rem",
                                      color: isActive ? "#000" : "#888",
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "space-between",
                                    }}
                                  >
                                    {isActive ? (isAsc ? "↑" : "↓") : "↑"}
                                  </Box>
                                )}
                              </Box>
                            </TableCell>
                          );
                        })}
                      </TableRow>
                    ))}
                  </TableHead>
                  <TableBody>
                    {fetchTeam ? (
                      <SkeletonLoader
                        columns={simpleColumns}
                        rowCount={simpleColumns.length}
                        hasAvatar={true}
                      />
                    ) : data.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={columns.length}>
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
                              style={{
                                maxWidth: "100%",
                                maxHeight: "100%",
                              }}
                              width={200}
                              height={200}
                            />
                          </Box>
                        </TableCell>
                      </TableRow>
                    ) : (
                      table.getRowModel().rows.map((row) => (
                        <TableRow key={row.id} hover sx={{ cursor: "pointer" }}>
                          {row.getVisibleCells().map((cell) => (
                            <TableCell key={cell.id} sx={{ padding: "8px 10px" }}>
                              {flexRender(
                                cell.column.columnDef.cell,
                                cell.getContext(),
                              )}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
              {data.length ? <Divider /> : <></>}
              <Divider />
              <TablePaginationFooter
                selectedCount={
                  typeof selectedRowIds !== "undefined"
                    ? selectedRowIds.size
                    : undefined
                }
                table={table}
                totalRows={table.getPrePaginationRowModel().rows.length}
                totalUsers={totalUsersListCount}
                workingMemberCount={workingUsersListCount}
              />
            </Box>
          </BlankCard>
        </Grid>
      </Grid>

      <Drawer
        anchor="right"
        open={openTeamHistory}
        onClose={handleCloseTeamHistory}
        PaperProps={{
          sx: {
            width: 500,
            maxWidth: "100%",
            backgroundColor: "#fff",
            display: "flex",
            flexDirection: "column",
          },
        }}
      >
        <PopupHeader
          title={
            data[0]?.team_name
              ? `${data[0]?.team_name} Activity`
              : "Team Activity"
          }
          onClose={handleCloseTeamHistory}
        />

        <Box sx={popupBodySx}>
          {history.length > 0 ? (
            <Box sx={{ flex: 1, overflowY: "auto" }}>
              <Box
                sx={{
                  maxHeight: history.length > 3 ? "auto" : "auto",
                  overflow: history.length > 3 ? "auto" : "visible",
                  pr: 0,
                }}
              >
                {history.map((item: any, index: number) => {
                  return (
                    <ActivityCard
                      key={item.id ?? index}
                      color="#FF7F00"
                      label={item.type_name || "Activity"}
                      userName={item.user_name}
                      message={item.message}
                      date={item.date}
                    />
                  );
                })}
              </Box>

              {history.length < historyTotal && (
                <Box display="flex" justifyContent="center" my={2}>
                  <Button
                    variant="outlined"
                    startIcon={
                      historyLoading ? (
                        <CircularProgress size={16} color="inherit" />
                      ) : null
                    }
                    onClick={() => fetchTeamHistory(historyPage + 1)}
                    disabled={historyLoading}
                  >
                    See More
                  </Button>
                </Box>
              )}
            </Box>
          ) : (
            <>
              <Typography className="f-14" color="text.secondary">
                No activity found for team.
              </Typography>
            </>
          )}
        </Box>
      </Drawer>

      <Drawer
        anchor="right"
        open={projectsOpen}
        onClose={() => !savingProjects && setProjectsOpen(false)}
        PaperProps={{
          sx: {
            width: 500,
            maxWidth: "100%",
            backgroundColor: "#fff",
            display: "flex",
            flexDirection: "column",
          },
        }}
      >
        <PopupHeader
          title="Team projects"
          subtitle={teamInfo?.team_name || data[0]?.team_name}
          onClose={() => setProjectsOpen(false)}
          disabled={savingProjects}
        />
        <Box sx={popupBodySx}>
          <Typography variant="body2" color="text.secondary" mb={1.5}>
            The team can work on these projects.
          </Typography>
          <Stack spacing={1}>
            {draftProjects.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No projects added.
              </Typography>
            ) : (
              draftProjects.map((project) => (
                <Stack
                  key={project.id}
                  direction="row"
                  spacing={1}
                  alignItems="center"
                  sx={{
                    border: "1px solid #e0e3e6",
                    borderRadius: "8px",
                    bgcolor: "#fff",
                    px: "12px",
                    py: "6px",
                    minHeight: 42,
                  }}
                >
                  <Typography
                    className="f-14"
                    noWrap
                    sx={{ flex: 1, minWidth: 0, fontWeight: 500 }}
                  >
                    {project.name}
                  </Typography>
                  {Number(project.working_count) > 0 && (
                    <Typography
                      variant="caption"
                      color="success.main"
                      flexShrink={0}
                    >
                      {project.working_count} working
                    </Typography>
                  )}
                  <IconButton
                    size="small"
                    aria-label="Remove project"
                    onClick={() =>
                      setDraftProjectIds((ids) =>
                        ids.filter((projectId) => projectId !== project.id),
                      )
                    }
                  >
                    <IconX size={16} />
                  </IconButton>
                </Stack>
              ))
            )}
          </Stack>
          <Autocomplete
            size="small"
            sx={{ mt: 1 }}
            options={projectOptions.filter(
              (p) => !draftProjectIds.includes(p.id),
            )}
            value={null}
            inputValue={projectSearch}
            onInputChange={(_, value, reason) =>
              setProjectSearch(reason === "reset" ? "" : value)
            }
            onChange={(_, option) => {
              if (option) setDraftProjectIds((ids) => [...ids, option.id]);
              setProjectSearch("");
            }}
            getOptionLabel={(option) => option.name}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            renderInput={(params) => (
              <CustomTextField {...params} placeholder="Add project" />
            )}
          />
        </Box>
        <PopupFooter>
          <Button
            color="inherit"
            variant="outlined"
            onClick={() => setProjectsOpen(false)}
            disabled={savingProjects}
          >
            Close
          </Button>
          <Button
            color="primary"
            variant="contained"
            onClick={() => saveTeamProjects()}
            disabled={savingProjects}
          >
            {savingProjects ? "Saving..." : "Save"}
          </Button>
        </PopupFooter>
      </Drawer>

      <Dialog
        open={removeWorkingOpen}
        onClose={() => !savingProjects && setRemoveWorkingOpen(false)}
      >
        <DialogTitle>Team members are working</DialogTitle>
        <DialogContent>
          <Typography color="textSecondary">
            Members of this team are working on{" "}
            {removedWorkingProjects
              .map((p) => `${p.name} (${p.working_count} working)`)
              .join(", ")}{" "}
            now. Remove the team from{" "}
            {removedWorkingProjects.length > 1 ? "these projects" : "this project"}{" "}
            anyway?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setRemoveWorkingOpen(false)}
            variant="outlined"
            color="primary"
            disabled={savingProjects}
          >
            Cancel
          </Button>
          <Button
            onClick={() => saveTeamProjects(true)}
            variant="outlined"
            color="error"
            disabled={savingProjects}
          >
            Remove
          </Button>
        </DialogActions>
      </Dialog>

      {teamId && (
        <EditTeam
          open={editDrawer}
          onClose={() => setEditDrawer(false)}
          teamId={Number(teamId)}
          teams={data}
          onWorkUpdated={fetchData}
        />
      )}
    </PermissionGuard>
  );
};

export default TablePagination;
