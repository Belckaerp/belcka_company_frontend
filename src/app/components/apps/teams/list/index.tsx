"use client";
import FilterSelect from "@/app/components/common/FilterSelect";
import React, {
  useEffect,
  useState,
  useMemo,
  useCallback,
  useRef,
} from "react";
import {
  readListingTableState,
  removeListingTableState,
  writeListingTableState,
} from "@/utils/listingTableStateStorage";
import {
  Avatar,
  Box,
  Button,
  Divider,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Stack,
  Tooltip,
} from "@mui/material";
import { createColumnHelper } from "@tanstack/react-table";
import {
  IconArchive,
  IconDotsVertical,
  IconEye,
  IconFilter,
  IconNotes,
  IconPencil,
  IconPlus,
  IconRotate,
  IconTrash,
  IconUsersGroup,
  IconX,
} from "@tabler/icons-react";
import api from "@/utils/axios";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import Link from "next/link";
import CustomCheckbox from "@/app/components/forms/theme-elements/CustomCheckbox";
import toast from "react-hot-toast";
import { TradeList } from "../team";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import GenerateCodeDialog from "../../modals/generate-code";
import { useRouter, useSearchParams } from "next/navigation";
import ArchiveTeam from "../archive";
import PermissionGuard from "@/app/auth/PermissionGuard";
import CreateTeam from "../create";
import TeamMembersLimit from "../team-members-limit";
import EditTeam from "../edit";
import { useServerTable } from "@/hooks/useServerTable";
import TablePaginationFooter, { normalizePageSize } from "@/app/components/common/TablePaginationFooter";
import { usePersistentColumnVisibility } from "@/hooks/usePersistentColumnVisibility";
import InventoryTable from "@/app/components/apps/inventory-new/shared/InventoryTable";
import ColumnVisibilityButton from "@/app/components/apps/inventory-new/shared/ColumnVisibilityButton";
import { ROW_CHECKBOX_CLASS } from "@/app/components/apps/inventory-new/shared/selectColumn";
import SearchField from "@/app/components/apps/surveys/shared/SearchField";
import {
  ConfirmModal,
  ModalField,
  ModalShell,
  modalDangerBtnSx,
  modalPrimaryBtnSx,
  modalTextBtnSx,
} from "@/app/components/apps/surveys/shared/FormModal";
import {
  actionSx,
  tableHeadSx,
  toolbarButtonSx,
  toolbarRowSx,
  toolbarSearchSx,
} from "@/app/components/apps/surveys/shared/listStyle";

// Teams list (/apps/teams/list) in the client's list look: search + filter on the left, Columns and a ⋮ menu
// (Add Team, Team Members Limit, Archived List, Generate Code) on the right; the table
// (☐ | Name | Company | Supervisor | Member Limit | Online | Actions) and the paging footer.
// Row actions: eye opens the team, pencil edits it, ⋮ holds Archive (own teams) or Delete (subcontractor teams).
// Same APIs as before.

const cellSx = { fontSize: ".875rem", color: "#11142d" };
const letterAvatarSx = { width: 28, height: 28, fontSize: "15px", bgcolor: "#777e89", color: "#fff" };
// Square 35px toolbar icon buttons (client's filter button and bordered "More" button)
const toolbarIconBtnSx = { "&&&": { minWidth: 35, width: 35, height: 35, minHeight: 35, p: 0 } };
const isSubcontractorTeam = (item: { is_subcontractor?: boolean; company_id?: number; subcontractor_company_id?: number }) =>
  item.is_subcontractor === true && item.company_id !== item.subcontractor_company_id;

dayjs.extend(customParseFormat);

export type TeamList = {
  id: number;
  team_id: number;
  team_member_ids: number[];
  supervisor_id: number;
  supervisor_name?: string;
  supervisor_image?: string;
  supervisor_email?: string;
  supervisor_phone?: string;
  max_members?: number;
  team_member_count?: number;
  working_member_count?: number;
  subcontractor_company_name?: string;
  is_subcontractor?: boolean;
  company_id?: number;
  subcontractor_company_id?: number;
  team_name?: string;
  name?: string;
  image?: string;
  is_active?: boolean;
  trade_id?: number;
  trade_name?: string;
  projects?: { id: number; name: string }[];
  users: any;
};

export type UserList = {
  id: number;
  name: string;
};


type TeamFilters = {
  team: string;
  supervisor: string;
  project: string;
};

type TeamsTableCookieState = {
  searchTerm?: string;
  filters?: Partial<TeamFilters>;
  pagination?: {
    pageIndex?: number;
    pageSize?: number;
  };
};

const DEFAULT_TEAM_FILTERS: TeamFilters = {
  team: "",
  supervisor: "",
  project: "",
};

const getTeamsTableStateKey = (
  userId?: number | string,
  companyId?: number | string | null,
) => (userId && companyId ? `teams_table_state_${userId}_${companyId}` : "");

const normalizeTeamFilterValue = (value?: string | number | null) => {
  if (value === undefined || value === null || value === "All") return "";
  return String(value);
};

const normalizeTeamFilters = (
  filters?: Partial<TeamFilters> | Record<string, string | number>,
): TeamFilters => ({
  team: normalizeTeamFilterValue(filters?.team),
  supervisor: normalizeTeamFilterValue(filters?.supervisor),
  project: normalizeTeamFilterValue(filters?.project),
});

const readTeamsTableStateCookie = (key: string): TeamsTableCookieState => {
  if (!key) return {};

  const saved = readListingTableState(key);
  if (!saved) return {};

  try {
    return JSON.parse(saved);
  } catch (error) {
    console.error("Failed to parse teams table state cookie", error);
    removeListingTableState(key);
    return {};
  }
};

const TablePagination = () => {
  const session = useSession();
  const id = session.data?.user as User & {
    company_id?: number | null;
    id?: string;
  };

  const { columnVisibility, onColumnVisibilityChange } =
    usePersistentColumnVisibility({
      storageKey: `cv_${id?.company_id}_${id?.id}_teamList`,
      enabled: !!id?.id,
    });

  const [data, setData] = useState<TeamList[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [fetchTeam, setFetchTeam] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState("");
  const rerender = React.useReducer(() => ({}), {})[1];
  const [selectedRowIds, setSelectedRowIds] = useState<Set<number>>(new Set());
  const handleSelectAllRows = (checked: boolean) => {
    if (checked) {
      const allIds = data.map((item: any) => item.team_id);
      setSelectedRowIds(new Set(allIds));
    } else {
      setSelectedRowIds(new Set());
    }
  };

  const [archiveDrawerOpen, setarchiveDrawerOpen] = useState(false);

  const [filters, setFilters] = useState<TeamFilters>(DEFAULT_TEAM_FILTERS);
  const [tempFilters, setTempFilters] = useState(filters);
  const [open, setOpen] = useState(false);
  const teamsTableStateKey = useMemo(
    () => getTeamsTableStateKey(id?.id, id?.company_id),
    [id?.id, id?.company_id],
  );
  const restoredTableStateKeyRef = useRef("");
  const skipNextDependencyPageResetRef = useRef(false);
  const [isTableStateReady, setIsTableStateReady] = useState(false);

  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  const openMenu = Boolean(anchorEl);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [trade, setTrade] = useState<TradeList[]>([]);
  const [usersToDelete, setUsersToDelete] = useState<number[]>([]);
  const [openConfirm, setOpenConfirm] = useState(false);
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null);
  const [openGenerateDialog, setOpenGenerateDialog] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const projectId = searchParams ? searchParams.get("project_id") : "";
  const [createDrawer, setCreateDrawer] = useState(false);
  const [editDrawer, setEditDrawer] = useState(false);
  const [editTeamId, setEditTeamId] = useState<number | null>(null);
  const [teamMembersLimit, setTeamMembersLimit] = useState(false);

  const handleEditClick = (teamId: number) => {
    setEditTeamId(teamId);
    setEditDrawer(true);
  };
  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };
  const handleClose = () => {
    setAnchorEl(null);
  };

  // Fetch data
  const fetchTeams = async (restorePage?: number) => {
    if (!isTableStateReady) return;

    setFetchTeam(true);
    try {
      let url = `team/get-team-member-list?page=${pagination.pageIndex + 1}&limit=${pagination.pageSize}`;

      if (filters.project && filters.project !== "All") {
        url += `&project_id=${filters.project}`;
      }
      if (searchTerm) {
        url += `&search=${encodeURIComponent(searchTerm)}`;
      }
      if (filters.team && filters.team !== "All") {
        url += `&team_ids=${filters.team}`;
      }
      if (filters.supervisor && filters.supervisor !== "All") {
        url += `&supervisor_ids=${filters.supervisor}`;
      }

      const res = await api.get(url);
      if (res.data) {
        const responseData =
          res.data.info?.data || res.data.info || res.data.data || [];
        setData(responseData);

        const pagMeta =
          res.data.data?.totalPages !== undefined ||
          res.data.data?.totalItems !== undefined
            ? res.data.data
            : res.data.info && res.data.info.totalPages !== undefined
              ? res.data.info
              : res.data.data || {};

        if (pagMeta.totalItems !== undefined) {
          setTotalRows(pagMeta.totalItems);
        } else if (pagMeta.total !== undefined) {
          setTotalRows(pagMeta.total);
        }

        if (pagMeta.totalPages !== undefined) {
          setPageCount(pagMeta.totalPages);
        } else if (pagMeta.last_page !== undefined) {
          setPageCount(pagMeta.last_page);
        }

        if (restorePage !== undefined) {
          setTimeout(() => {
            setPagination((prev) => ({ ...prev, pageIndex: restorePage }));
          }, 0);
        }
      }
    } catch (err) {
      console.error("Failed to fetch trades", err);
    } finally {
      setFetchTeam(false);
    }
  };

  useEffect(() => {
    const fetchTrades = async () => {
      try {
        const res = await api.get(
          `get-company-resources?flag=tradeList&company_id=${id.company_id}`,
        );
        if (res.data) setTrade(res.data.info);
      } catch (err) {
        console.error("Failed to fetch trades", err);
      }
    };
    fetchTrades();
  }, [id?.company_id]);

  const handleGenerateCode = async (): Promise<string> => {
    try {
      const response = await api.post(
        `team/company-generate-code?company_id=${id.company_id}`,
      );
      toast.success(response.data.message);
      return response.data.info.company_otp;
    } catch (error) {
      // toast.error("Failed to generate code.");
      throw error;
    }
  };

  // UseCallback to memoize these functions
  const handleEdit = useCallback(
    (id: number) => {
      router.push(`/apps/teams/edit/${id}`);
    },
    [router],
  );

  const handleDeleteClick = (teamId: number) => {
    setSelectedTeamId(teamId);
    setOpenConfirm(true);
  };

  const handleConfirmDelete = async () => {
    if (selectedTeamId) {
      try {
        const payload = {
          team_id: Number(selectedTeamId),
          company_id: Number(id.company_id),
        };
        const response = await api.post(`team/delete-subcontractor`, payload);
        toast.success(response.data.message);
        fetchTeams();
      } catch (error) {
        console.error("Failed to remove users", error);
      } finally {
        setConfirmOpen(false);
      }
    }
    setOpenConfirm(false);
    setSelectedTeamId(null);
  };

  const handleCancelDelete = () => {
    setOpenConfirm(false);
    setSelectedTeamId(null);
  };

  const uniqueTrades = useMemo(() => {
    const map = new Map();
    data.forEach((item) => {
      if (item.name && item.team_id) {
        map.set(item.team_id, item.name);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [data]);

  const uniqueSupervisors = useMemo(() => {
    const map = new Map();
    data.forEach((item) => {
      if (item.supervisor_name && item.supervisor_id) {
        map.set(item.supervisor_id, item.supervisor_name);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [data]);

  const projects = useMemo(() => {
    const map = new Map<number, string>();
    data.forEach((item) => {
      (item.projects ?? []).forEach((project) => {
        const projectId = Number(project?.id);
        const name = String(project?.name || "").trim();
        if (!Number.isFinite(projectId) || projectId <= 0 || !name) return;
        map.set(projectId, name);
      });
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [data]);

  const [rowMenuAnchor, setRowMenuAnchor] = useState<HTMLElement | null>(null);
  const [rowMenuTeam, setRowMenuTeam] = useState<TeamList | null>(null);
  const closeRowMenu = () => {
    setRowMenuAnchor(null);
    setRowMenuTeam(null);
  };
  const openTeam = (teamId: number) => router.push(`/apps/teams/team?team_id=${teamId}`);

  const columnHelper = createColumnHelper<TeamList>();
  const columns = [
    {
      id: "select",
      header: () => (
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
        const isChecked = selectedRowIds.has(item.team_id);
        return (
          <Stack direction="row" alignItems="center" sx={{ pl: 1 }}>
            <CustomCheckbox
              className={isSubcontractorTeam(item) ? undefined : ROW_CHECKBOX_CLASS}
              checked={isChecked}
              onClick={(e) => e.stopPropagation()}
              disabled={isSubcontractorTeam(item)}
              onChange={(e) => {
                e.stopPropagation();
                e.preventDefault();
                const newSelected = new Set(selectedRowIds);
                if (isChecked) {
                  newSelected.delete(item.team_id);
                } else {
                  newSelected.add(item.team_id);
                }
                setSelectedRowIds(newSelected);
              }}
              sx={{
                opacity: isChecked ? 1 : 0,
                pointerEvents: isChecked ? "auto" : "none",
                transition: "opacity 0.2s ease",
              }}
            />
          </Stack>
        );
      },
    },
    columnHelper.accessor("name", {
      id: "name",
      header: () => "Name",
      enableSorting: true,
      cell: ({ row }) => {
        const item = row.original;
        const name = item.name ?? "";
        return (
          <Link href={`/apps/teams/team?team_id=${item.team_id}`} passHref style={{ textDecoration: "none", minWidth: 0 }}>
            <Stack direction="row" alignItems="center" gap="10px" sx={{ minWidth: 0 }}>
              <Avatar src={item.image || undefined} alt={name} sx={letterAvatarSx}>
                {(name || "?").charAt(0).toUpperCase()}
              </Avatar>
              <Box
                component="span"
                sx={{
                  ...cellSx,
                  // subcontractor teams keep their highlight colour
                  ...(isSubcontractorTeam(item) && { color: "secondary.main" }),
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  "&:hover": { color: "primary.main" },
                }}
              >
                {item.name ?? "-"}
              </Box>
            </Stack>
          </Link>
        );
      },
    }),

    columnHelper.accessor((row) => row?.subcontractor_company_name, {
      id: "subcontractorCompanyName",
      header: () => "Company",
      meta: { label: "Company" },
      cell: (info) => (
        <Box component="span" sx={cellSx}>
          {info.getValue() ?? "-"}
        </Box>
      ),
    }),

    columnHelper.accessor("supervisor_name", {
      id: "supervisorName",
      header: () => "Supervisor",
      meta: { label: "Supervisor" },
      cell: (info) => {
        const row = info.row.original;
        const name = info.getValue();
        return (
          <Stack direction="row" alignItems="center" gap="8px" sx={{ minWidth: 0 }}>
            <Avatar src={row.supervisor_image || undefined} alt={name} sx={{ width: 24, height: 24, fontSize: "12px" }}>
              {name ? name.charAt(0).toUpperCase() : undefined}
            </Avatar>
            <Box component="span" sx={{ ...cellSx, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {name ?? "-"}
            </Box>
          </Stack>
        );
      },
    }),

    columnHelper.accessor((row) => row?.max_members, {
      id: "teamMemberLimit",
      header: () => "Member Limit",
      meta: { label: "Member Limit", width: 130 },
      cell: (info) => (
        <Box component="span" sx={cellSx}>
          {info.getValue() ?? "-"}
        </Box>
      ),
    }),

    columnHelper.accessor((row) => row?.team_member_count, {
      id: "teamMemberCount",
      header: () => "Online",
      meta: { label: "Online", width: 100 },
      cell: (info) => (
        <Box component="span" sx={cellSx}>
          {info.row.original.working_member_count + `/` + info.getValue()}
        </Box>
      ),
    }),

    columnHelper.display({
      id: "actions",
      header: "Actions",
      meta: { width: 120 },
      cell: ({ row }) => {
        const item = row.original;
        const subcontractor = isSubcontractorTeam(item);
        return (
          <Stack direction="row" gap="1px">
            <Tooltip title="View">
              <IconButton aria-label={`Open ${item.name ?? "team"}`} onClick={() => openTeam(item.team_id)} sx={actionSx}>
                <IconEye size={17} />
              </IconButton>
            </Tooltip>
            {!subcontractor && (
              <Tooltip title="Edit">
                <IconButton aria-label={`Edit ${item.name ?? "team"}`} onClick={() => handleEditClick(item.team_id)} sx={actionSx}>
                  <IconPencil size={15} />
                </IconButton>
              </Tooltip>
            )}
            <Tooltip title="More actions">
              <IconButton
                aria-label={`More actions for ${item.name ?? "team"}`}
                onClick={(e) => {
                  setRowMenuAnchor(e.currentTarget);
                  setRowMenuTeam(item);
                }}
                sx={actionSx}
              >
                <IconDotsVertical size={17} />
              </IconButton>
            </Tooltip>
          </Stack>
        );
      },
    }),
  ];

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
    fetchData: fetchTeams,
    debounceDependencies: [
      searchTerm,
      filters,
      projectId,
      isTableStateReady,
    ],
    state: { columnVisibility },
    onColumnVisibilityChange,
    shouldResetPageOnDebounce: () => {
      // Keep the cookie-restore skip until the user changes search/filters.
      return !skipNextDependencyPageResetRef.current;
    },
  });
  const rows = table.getRowModel().rows;

  useEffect(() => {
    if (!teamsTableStateKey) {
      setIsTableStateReady(false);
      restoredTableStateKeyRef.current = "";
      return;
    }
    if (restoredTableStateKeyRef.current === teamsTableStateKey) {
      if (!projectId) return;
      const urlProjectId = String(projectId);
      setFilters((prev) =>
        prev.project === urlProjectId ? prev : { ...prev, project: urlProjectId },
      );
      setTempFilters((prev) =>
        prev.project === urlProjectId
          ? prev
          : { ...prev, project: urlProjectId },
      );
      return;
    }

    const savedState = readTeamsTableStateCookie(teamsTableStateKey);
    const savedPagination = savedState.pagination;
    const hasSavedState =
      savedState.searchTerm !== undefined ||
      savedState.filters !== undefined ||
      savedState.pagination !== undefined;

    skipNextDependencyPageResetRef.current = hasSavedState;
    restoredTableStateKeyRef.current = teamsTableStateKey;

    setSearchTerm(savedState.searchTerm ?? "");
    const restoredFilters = normalizeTeamFilters(savedState.filters);
    if (projectId) {
      restoredFilters.project = String(projectId);
    }
    setFilters(restoredFilters);
    setTempFilters(restoredFilters);

    if (
      typeof savedPagination?.pageIndex === "number" &&
      savedPagination.pageIndex >= 0 &&
      typeof savedPagination?.pageSize === "number" &&
      savedPagination.pageSize > 0
    ) {
      setPagination({
        pageIndex: savedPagination.pageIndex,
        pageSize: normalizePageSize(savedPagination.pageSize),
      });
    }

    setIsTableStateReady(true);
  }, [teamsTableStateKey, setPagination, projectId]);

  useEffect(() => {
    if (!teamsTableStateKey || !isTableStateReady) return;
    if (restoredTableStateKeyRef.current !== teamsTableStateKey) return;

    writeListingTableState(
      teamsTableStateKey,
      JSON.stringify({
        searchTerm,
        filters,
        pagination: {
          pageIndex: pagination.pageIndex,
          pageSize: pagination.pageSize,
        },
      }),
    );
  }, [
    teamsTableStateKey,
    isTableStateReady,
    searchTerm,
    filters,
    pagination.pageIndex,
    pagination.pageSize,
  ]);

  const hasActiveFilters =
    Boolean(filters.team && filters.team !== "All") ||
    Boolean(filters.supervisor && filters.supervisor !== "All") ||
    Boolean(filters.project && filters.project !== "All");

  const syncProjectQuery = (project: string) => {
    const params = new URLSearchParams(searchParams?.toString() ?? "");
    if (project && project !== "All") {
      params.set("project_id", project);
    } else {
      params.delete("project_id");
    }
    const next = params.toString();
    if (next === (searchParams?.toString() ?? "")) return;
    router.replace(next ? `/apps/teams/list?${next}` : "/apps/teams/list");
  };

  const handleClearAppliedFilters = (event: React.MouseEvent) => {
    event.stopPropagation();
    skipNextDependencyPageResetRef.current = false;
    setTempFilters(DEFAULT_TEAM_FILTERS);
    setFilters(DEFAULT_TEAM_FILTERS);
    syncProjectQuery("");
    setPagination((prev) =>
      prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 },
    );
  };

  const [archiving, setArchiving] = useState(false);
  const archiveTeams = async () => {
    setArchiving(true);
    try {
      const payload = {
        team_ids: usersToDelete.join(","),
      };
      const response = await api.post("team/archive-teams", payload);
      toast.success(response.data.message);
      setSelectedRowIds(new Set());
      await fetchTeams();
    } catch (error: any) {
      console.log(error);
    } finally {
      setArchiving(false);
      setConfirmOpen(false);
    }
  };

  const applyClearedFilters = () => {
    skipNextDependencyPageResetRef.current = false;
    setTempFilters(DEFAULT_TEAM_FILTERS);
    setFilters(DEFAULT_TEAM_FILTERS);
    syncProjectQuery("");
    setPagination((prev) =>
      prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 },
    );
    setOpen(false);
  };

  const applyFilters = () => {
    const nextFilters = normalizeTeamFilters(tempFilters);
    skipNextDependencyPageResetRef.current = false;
    setFilters(nextFilters);
    syncProjectQuery(nextFilters.project);
    setPagination((prev) =>
      prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 },
    );
    setOpen(false);
  };

  return (
    <PermissionGuard permission="Teams">
      <Box
        sx={{
          height: "calc(100vh - var(--page-offset, 100px))",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Toolbar: search, filter (and clear / Archive) on the left; Columns and ⋮ on the right */}
        <Stack
          direction={{ xs: "column", sm: "row" }}
          alignItems={{ xs: "stretch", sm: "center" }}
          justifyContent="space-between"
          gap={1}
          sx={toolbarRowSx}
        >
          <Stack direction="row" alignItems="center" gap="7px" flexWrap="wrap">
            <SearchField
              iconStart
              placeholder="Search..."
              value={searchTerm}
              onChange={(v) => {
                skipNextDependencyPageResetRef.current = false;
                setSearchTerm(v);
                setPagination((prev) =>
                  prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 },
                );
              }}
              sx={toolbarSearchSx}
            />
            <Tooltip title="Filters">
              <Button
                variant="contained"
                aria-label="Filters"
                onClick={() => {
                  setTempFilters(filters);
                  setOpen(true);
                }}
                sx={[toolbarButtonSx, toolbarIconBtnSx]}
              >
                <IconFilter size={16} />
              </Button>
            </Tooltip>
            {hasActiveFilters && (
              <Tooltip title="Clear filters">
                <Button
                  variant="outlined"
                  aria-label="Clear filters"
                  onClick={handleClearAppliedFilters}
                  sx={[modalDangerBtnSx, toolbarIconBtnSx]}
                >
                  <IconX size={16} />
                </Button>
              </Tooltip>
            )}
            {selectedRowIds.size > 0 && (
              <Button
                variant="outlined"
                startIcon={<IconArchive size={16} />}
                onClick={() => {
                  setUsersToDelete(Array.from(selectedRowIds));
                  setConfirmOpen(true);
                }}
                sx={[modalDangerBtnSx, { "&&&": { height: 35, minHeight: 35, py: 0 } }]}
              >
                Archive {selectedRowIds.size}
              </Button>
            )}
          </Stack>
          <Stack direction="row" alignItems="center" justifyContent="end" gap="7px" flexWrap="wrap">
            <ColumnVisibilityButton table={table} label="Columns" sx={toolbarButtonSx} />
            <Tooltip title="More">
              <Button
                variant="outlined"
                id="teams-more-button"
                aria-label="More"
                aria-controls={openMenu ? "teams-more-menu" : undefined}
                aria-haspopup="true"
                aria-expanded={openMenu ? "true" : undefined}
                onClick={handleClick}
                sx={[toolbarButtonSx, toolbarIconBtnSx]}
              >
                <IconDotsVertical size={19} />
              </Button>
            </Tooltip>
          </Stack>
        </Stack>
        <Divider />

        {/* Toolbar ⋮ menu */}
        <Menu
          id="teams-more-menu"
          anchorEl={anchorEl}
          open={openMenu}
          onClose={handleClose}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
          transformOrigin={{ vertical: "top", horizontal: "right" }}
          slotProps={{ list: { "aria-labelledby": "teams-more-button" } }}
        >
          <MenuItem
            onClick={() => {
              setCreateDrawer(true);
              handleClose();
            }}
          >
            <ListItemIcon>
              <IconPlus width={18} />
            </ListItemIcon>
            Add Team
          </MenuItem>
          <MenuItem
            onClick={() => {
              setTeamMembersLimit(true);
              handleClose();
            }}
          >
            <ListItemIcon>
              <IconUsersGroup width={18} />
            </ListItemIcon>
            Team Members Limit
          </MenuItem>
          <MenuItem
            onClick={() => {
              setarchiveDrawerOpen(true);
              handleClose();
            }}
          >
            <ListItemIcon>
              <IconNotes width={18} />
            </ListItemIcon>
            Archived List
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
            Generate Code
          </MenuItem>
        </Menu>

        {/* Row ⋮ menu: Archive for own teams, Delete for subcontractor teams */}
        <Menu
          anchorEl={rowMenuAnchor}
          open={Boolean(rowMenuAnchor)}
          onClose={closeRowMenu}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
          transformOrigin={{ vertical: "top", horizontal: "right" }}
        >
          {rowMenuTeam && isSubcontractorTeam(rowMenuTeam) ? (
            <MenuItem
              onClick={() => {
                if (rowMenuTeam) handleDeleteClick(rowMenuTeam.team_id);
                closeRowMenu();
              }}
              sx={{ color: "#b74653" }}
            >
              <ListItemIcon sx={{ color: "#b74653" }}>
                <IconTrash size={17} />
              </ListItemIcon>
              Delete
            </MenuItem>
          ) : (
            <MenuItem
              onClick={() => {
                if (rowMenuTeam) {
                  setUsersToDelete([rowMenuTeam.team_id]);
                  setConfirmOpen(true);
                }
                closeRowMenu();
              }}
              sx={{ color: "#b74653" }}
            >
              <ListItemIcon sx={{ color: "#b74653" }}>
                <IconArchive size={17} />
              </ListItemIcon>
              Archive
            </MenuItem>
          )}
        </Menu>

        {/* Filters */}
        <ModalShell
          open={open}
          title="Filters"
          onClose={() => setOpen(false)}
          width={600}
          footer={
            <>
              <Button onClick={applyClearedFilters} sx={modalTextBtnSx}>
                Clear
              </Button>
              <Button variant="contained" onClick={applyFilters} sx={modalPrimaryBtnSx}>
                Apply
              </Button>
            </>
          }
        >
          <ModalField label="Project">
            <FilterSelect
              label=""
              value={normalizeTeamFilterValue(tempFilters.project)}
              options={projects.map((project) => ({ value: String(project.id), label: project.name }))}
              onChange={(v) =>
                setTempFilters({
                  ...tempFilters,
                  project: normalizeTeamFilterValue(v),
                })
              }
            />
          </ModalField>
          <ModalField label="Team">
            <FilterSelect
              label=""
              value={normalizeTeamFilterValue(tempFilters.team)}
              options={uniqueTrades.map((trade) => ({ value: String(trade.id), label: trade.name }))}
              onChange={(v) =>
                setTempFilters({
                  ...tempFilters,
                  team: normalizeTeamFilterValue(v),
                })
              }
            />
          </ModalField>
          <ModalField label="Supervisor">
            <FilterSelect
              label=""
              value={normalizeTeamFilterValue(tempFilters.supervisor)}
              options={uniqueSupervisors.map((supervisor) => ({ value: String(supervisor.id), label: supervisor.name }))}
              onChange={(v) =>
                setTempFilters({
                  ...tempFilters,
                  supervisor: normalizeTeamFilterValue(v),
                })
              }
            />
          </ModalField>
        </ModalShell>

        {/* Archive one or the selected teams */}
        <ConfirmModal
          open={confirmOpen}
          title={usersToDelete.length > 1 ? `Archive ${usersToDelete.length} teams?` : "Archive team?"}
          message={`Are you sure you want to archive ${usersToDelete.length} team${usersToDelete.length > 1 ? "s" : ""} from the teams?`}
          confirmLabel="Archive"
          busy={archiving}
          onClose={() => setConfirmOpen(false)}
          onConfirm={archiveTeams}
        />

        {/* Delete subcontractor team */}
        <ConfirmModal
          open={openConfirm}
          title="Delete team?"
          message="Are you sure you want to remove this subcontractor team?"
          confirmLabel="Delete"
          onClose={handleCancelDelete}
          onConfirm={handleConfirmDelete}
        />

        <GenerateCodeDialog
          title="Generate Code"
          mode="generate"
          open={openGenerateDialog}
          onClose={() => setOpenGenerateDialog(false)}
          onGenerate={handleGenerateCode}
        />

        {/* Archive team list */}
        <ArchiveTeam
          open={archiveDrawerOpen}
          onClose={() => setarchiveDrawerOpen(false)}
          onWorkUpdated={fetchTeams}
        />

        {/* Create team */}
        <CreateTeam
          open={createDrawer}
          onClose={() => setCreateDrawer(false)}
          onWorkUpdated={fetchTeams}
        />

        {/* Team Members Limit */}
        <TeamMembersLimit
          open={teamMembersLimit}
          onClose={() => setTeamMembersLimit(false)}
          onWorkUpdated={fetchTeams}
        />

        {editTeamId && (
          <EditTeam
            open={editDrawer}
            onClose={() => setEditDrawer(false)}
            teamId={editTeamId}
            teams={data}
            onWorkUpdated={fetchTeams}
          />
        )}

        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            flex: 1,
            minHeight: 130,
            "& .MuiTableCell-root": { px: "12px" },
            "&& thead .header-checkbox": { height: "auto !important", width: "auto !important", p: "0 !important" },
            "& table": { minWidth: 900 },
            ...tableHeadSx,
          }}
        >
          <InventoryTable
            table={table}
            loading={fetchTeam}
            rowCount={data.length}
            onRowClick={(item: TeamList) => {
              if (!isSubcontractorTeam(item)) openTeam(item.team_id);
            }}
          />
        </Box>
        <Divider />
        <TablePaginationFooter
          selectedCount={selectedRowIds.size}
          table={table}
          totalRows={totalRows}
        />
      </Box>
    </PermissionGuard>
  );
};

export default TablePagination;
