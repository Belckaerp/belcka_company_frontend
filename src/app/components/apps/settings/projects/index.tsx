"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Divider,
  IconButton,
  MenuItem,
  Select,
  Stack,
  TextField,
  Tooltip,
} from "@mui/material";
import {
  IconArchive,
  IconBuilding,
  IconFilter,
  IconPencil,
  IconPlus,
} from "@tabler/icons-react";
import {
  createColumnHelper,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import toast from "react-hot-toast";
import api from "@/utils/axios";
import TablePaginationFooter from "@/app/components/common/TablePaginationFooter";
import ListFiltersDialog from "@/app/components/common/ListFiltersDialog";
import FilterSelect from "@/app/components/common/FilterSelect";
import IOSSwitch from "@/app/components/common/IOSSwitch";
import {
  policySelectMenuProps,
  policySelectSx,
} from "@/app/components/common/PolicyCard";
import InventoryTable from "@/app/components/apps/inventory-new/shared/InventoryTable";
import { selectColumn } from "@/app/components/apps/inventory-new/shared/selectColumn";
import SearchField from "@/app/components/apps/surveys/shared/SearchField";
import {
  ConfirmModal,
  modalDangerBtnSx,
} from "@/app/components/apps/surveys/shared/FormModal";
import {
  actionSx,
  tableHeadSx,
  toolbarButtonSx,
  toolbarRowSx,
  toolbarSearchSx,
} from "@/app/components/apps/surveys/shared/listStyle";
import EditProject from "@/app/components/apps/projects/edit";
import CreateProject from "@/app/components/apps/projects/create";
import ArchiveProject from "@/app/components/apps/addresses/list/archive-project-list";

// System Administration › Project, in the client's list look: search, All sections filter, Archived and Add project
// in the toolbar (Archive while rows are selected); the table (Project with its icon | Code | Section | Start date |
// Worker limit | Last activity | Actions) and the paging footer. Edit, Archive and the active switch are direct row
// actions; a row click opens Edit. All projects come at once with their section (project/get?is_web=true), so the
// search and the section filter work in the page. Same APIs as before for add, edit, status and archive.

type ProjectRow = {
  id: number;
  name: string;
  code?: string | null;
  uuid?: string | null;
  formatted_start_date?: string | null;
  last_activity?: string | null;
  project_limit?: number | null;
  status?: number | boolean;
  section_id?: number | null;
};

type ProjectFilters = {
  status: string;
  startFrom: string;
  startTo: string;
  activityFrom: string;
  activityTo: string;
};

const emptyFilters: ProjectFilters = {
  status: "",
  startFrom: "",
  startTo: "",
  activityFrom: "",
  activityTo: "",
};
const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "closed", label: "Closed" },
];

// The list's dates come as dd/MM/yyyy; the date inputs give yyyy-MM-dd. Both become yyyymmdd numbers.
const dateKey = (value?: string | null) => {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(
    String(value || "").trim(),
  );
  return match
    ? Number(match[3]) * 10000 + Number(match[2]) * 100 + Number(match[1])
    : undefined;
};
const inputKey = (value: string) =>
  value ? Number(value.replace(/-/g, "")) : undefined;
const inRange = (key: number | undefined, from: string, to: string) => {
  if (!from && !to) return true;
  if (key === undefined) return false;
  const min = inputKey(from);
  const max = inputKey(to);
  return (min === undefined || key >= min) && (max === undefined || key <= max);
};

type Section = { id: number | null; name: string };

const initialFormData = {
  name: "",
  address: "",
  budget: "",
  description: "",
  code: "", // empty and 0 are both saved as no code (the list then shows the generated one)
  team_ids: "",
  user_ids: "",
  company_id: 0,
  workzone_ids: "",
  project_limit: "",
  allow_work: true,
};

const NO_SECTION = "none";
const ALL_SECTIONS = "all";
const columnHelper = createColumnHelper<ProjectRow>();
const cellSx = { fontSize: ".875rem", color: "#11142d" };

const AdminProjects = () => {
  const session = useSession();
  const user = session.data?.user as User & { company_id?: number | null };
  const [data, setData] = useState<ProjectRow[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sectionFilter, setSectionFilter] = useState<string>(ALL_SECTIONS);
  const [filters, setFilters] = useState<ProjectFilters>(emptyFilters);
  const [tempFilters, setTempFilters] = useState<ProjectFilters>(emptyFilters);
  const [filterOpen, setFilterOpen] = useState(false);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [editSectionId, setEditSectionId] = useState("");
  const [selectedRowIds, setSelectedRowIds] = useState<Set<number>>(new Set());
  const [switchLoadingIds, setSwitchLoadingIds] = useState<Set<number>>(
    new Set(),
  );
  const [archiveListOpen, setArchiveListOpen] = useState(false);
  const [toArchive, setToArchive] = useState<number[]>([]);
  const [archiving, setArchiving] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [formData, setFormData] = useState<any>(initialFormData);
  const [isSaving, setIsSaving] = useState(false);

  const fetchProjects = async () => {
    if (!user?.company_id) return;
    setLoading(true);
    try {
      const res = await api.get(
        `project/get?company_id=${user.company_id}&is_web=true`,
      );
      const rows = Array.isArray(res.data?.info)
        ? res.data.info
        : Array.isArray(res.data?.info?.data)
          ? res.data.info.data
          : [];
      setData(rows);
      setSections(
        Array.isArray(res.data?.sections)
          ? res.data.sections.map((s: any) => ({
              id: s.id ?? null,
              name: s.name,
            }))
          : [],
      );
    } catch (error) {
      console.error(error);
      toast.error("Failed to load projects");
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.company_id]);

  const sectionName = useMemo(() => {
    const map = new Map<number, string>();
    sections.forEach((s) => s.id && map.set(Number(s.id), s.name));
    return (id?: number | null) => (id ? (map.get(Number(id)) ?? null) : null);
  }, [sections]);

  const namedSections = sections.filter((s) => s.id);
  const hasUnsectioned = data.some((p) => !p.section_id);

  const shownRows = useMemo(() => {
    const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return data.filter((p) => {
      if (sectionFilter === NO_SECTION && p.section_id) return false;
      if (
        sectionFilter !== ALL_SECTIONS &&
        sectionFilter !== NO_SECTION &&
        String(p.section_id ?? "") !== sectionFilter
      )
        return false;
      if (
        filters.status &&
        (Number(p.status) === 1 ? "active" : "closed") !== filters.status
      )
        return false;
      if (
        !inRange(
          dateKey(p.formatted_start_date),
          filters.startFrom,
          filters.startTo,
        )
      )
        return false;
      if (
        !inRange(
          dateKey(p.last_activity),
          filters.activityFrom,
          filters.activityTo,
        )
      )
        return false;
      if (!words.length) return true;
      const text = [p.name, p.code, p.uuid, sectionName(p.section_id)]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return words.every((w) => text.includes(w));
    });
  }, [data, search, sectionFilter, sectionName, filters]);

  const activeFilterCount =
    Number(Boolean(filters.status)) +
    Number(Boolean(filters.startFrom || filters.startTo)) +
    Number(Boolean(filters.activityFrom || filters.activityTo));

  const handleCreate = () => {
    setFormData({ ...initialFormData, company_id: user?.company_id || 0 });
    setCreateOpen(true);
  };

  const handleCreateSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    try {
      const res = await api.post("project/create", formData);
      if (res.data?.IsSuccess) {
        toast.success(res.data.message || "Project created successfully");
        setCreateOpen(false);
        fetchProjects();
      } else {
        toast.error(res.data?.message || "Failed to create project");
      }
    } catch (error) {
      console.error(error);
      toast.error("Failed to create project");
    } finally {
      setIsSaving(false);
    }
  };

  const handleEdit = async (project: ProjectRow) => {
    if (!user?.company_id) return;
    try {
      const res = await api.get(
        `project/get?company_id=${user.company_id}&project_id=${project.id}`,
      );
      const projectRow = Array.isArray(res.data?.info)
        ? res.data.info[0]
        : res.data?.info;
      setSelectedProject(projectRow || project);
      setEditSectionId(project.section_id ? String(project.section_id) : "");
      setEditOpen(true);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load project");
    }
  };

  const handleEditSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    try {
      const res = await api.put("project/update", formData);
      if (res.data?.IsSuccess) {
        const projectId = Number(formData.id || selectedProject?.id);
        const current = data.find((row) => row.id === projectId);
        const target = editSectionId ? Number(editSectionId) : null;
        if (
          current &&
          (current.section_id ? Number(current.section_id) : null) !== target
        ) {
          const sectionRes = await api.post("project/section-order", {
            company_id: user.company_id,
            projects: [
              {
                id: projectId,
                section_id: target,
                section_order:
                  data.filter(
                    (row) =>
                      (row.section_id ? Number(row.section_id) : null) ===
                      target,
                  ).length + 1,
              },
            ],
          });
          if (!sectionRes.data?.IsSuccess) {
            toast.error(
              sectionRes.data?.message ||
                "Project saved, but its section could not be changed",
            );
          }
        }
        toast.success(res.data.message || "Project updated successfully");
        setEditOpen(false);
        fetchProjects();
      } else {
        toast.error(res.data?.message || "Failed to update project");
      }
    } catch (error) {
      console.error(error);
      toast.error("Failed to update project");
    } finally {
      setIsSaving(false);
    }
  };

  const changeStatus = async (project: ProjectRow, checked: boolean) => {
    setSwitchLoadingIds((current) => new Set(current).add(project.id));
    try {
      const result = await api.post("project/change-status", {
        id: project.id,
        company_id: user.company_id,
        status: checked,
      });
      if (result.data?.IsSuccess) {
        setData((current) =>
          current.map((row) =>
            row.id === project.id ? { ...row, status: checked ? 1 : 0 } : row,
          ),
        );
        toast.success(
          result.data.message ||
            (checked
              ? "Project marked as active!"
              : "Project marked as closed!"),
        );
      } else {
        toast.error(result.data?.message || "Failed to change status");
      }
    } catch (error) {
      console.error(error);
      toast.error("Failed to change status");
    } finally {
      setSwitchLoadingIds((current) => {
        const next = new Set(current);
        next.delete(project.id);
        return next;
      });
    }
  };

  // Archive one row or the selected rows (project/archive takes one id, as before).
  const archive = async () => {
    setArchiving(true);
    try {
      let allSuccess = true;
      for (const id of toArchive) {
        const res = await api.post("project/archive", { id });
        if (
          !res.data?.IsSuccess &&
          !res.data?.isSuccess &&
          !res.data?.success &&
          !(res.status >= 200 && res.status < 300)
        ) {
          allSuccess = false;
        }
      }
      if (allSuccess)
        toast.success(
          toArchive.length > 1
            ? "Projects archived successfully."
            : "Project archived successfully.",
        );
      else toast.error("Some projects failed to archive.");
      setSelectedRowIds((prev) => {
        const next = new Set(prev);
        toArchive.forEach((id) => next.delete(id));
        return next;
      });
      fetchProjects();
    } catch (error) {
      console.error(error);
      toast.error("Error archiving projects.");
    } finally {
      setArchiving(false);
      setToArchive([]);
    }
  };

  const columns = [
    selectColumn(shownRows, selectedRowIds, setSelectedRowIds),
    columnHelper.accessor("name", {
      id: "name",
      header: () => "Project",
      meta: { width: 300 },
      cell: ({ row }) => (
        <Stack
          direction="row"
          alignItems="center"
          gap="10px"
          sx={{ minWidth: 0 }}
        >
          <Box
            sx={{
              width: 35,
              height: 35,
              borderRadius: "9px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "primary.main",
              bgcolor: "primary.light",
              flexShrink: 0,
            }}
          >
            <IconBuilding size={17} />
          </Box>
          <Box
            component="span"
            sx={{
              ...cellSx,
              fontWeight: 500,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {row.original.name || "-"}
          </Box>
        </Stack>
      ),
    }),
    columnHelper.accessor((row) => row.uuid || row.code || "", {
      id: "code",
      header: () => "Code",
      sortingFn: "alphanumeric",
      meta: { width: 110 },
      cell: ({ row }) => (
        <Box component="span" sx={cellSx}>
          {row.original.uuid || row.original.code || "-"}
        </Box>
      ),
    }),
    columnHelper.accessor((row) => sectionName(row.section_id) ?? undefined, {
      id: "section",
      header: () => "Section",
      sortingFn: "text",
      sortUndefined: "last",
      meta: { width: 160 },
      cell: ({ row }) => (
        <Box component="span" sx={cellSx}>
          {sectionName(row.original.section_id) ?? "-"}
        </Box>
      ),
    }),
    columnHelper.accessor((row) => dateKey(row.formatted_start_date), {
      id: "formatted_start_date",
      header: () => "Start date",
      sortingFn: "basic",
      sortUndefined: "last",
      meta: { width: 120 },
      cell: ({ row }) => (
        <Box component="span" sx={cellSx}>
          {row.original.formatted_start_date ?? "-"}
        </Box>
      ),
    }),
    columnHelper.accessor((row) => row.project_limit ?? undefined, {
      id: "project_limit",
      header: () => "Worker limit",
      sortingFn: "basic",
      sortUndefined: "last",
      meta: { width: 120 },
      cell: ({ row }) => {
        const limit = row.original.project_limit;
        return (
          <Box component="span" sx={cellSx}>
            {limit === 0 || limit ? limit : "-"}
          </Box>
        );
      },
    }),
    columnHelper.accessor((row) => dateKey(row.last_activity), {
      id: "last_activity",
      header: () => "Last activity",
      sortingFn: "basic",
      sortUndefined: "last",
      meta: { width: 130 },
      cell: ({ row }) => (
        <Box component="span" sx={cellSx}>
          {row.original.last_activity ?? "-"}
        </Box>
      ),
    }),
    columnHelper.accessor((row) => (Number(row.status) === 1 ? 1 : 0), {
      id: "actions",
      header: () => "Actions",
      sortingFn: "basic",
      meta: { width: 140 },
      cell: ({ row }) => {
        const project = row.original;
        const active = Number(project.status) === 1;
        return (
          <Stack
            direction="row"
            alignItems="center"
            gap="4px"
            onClick={(e) => e.stopPropagation()}
          >
            <Tooltip title="Edit">
              <IconButton
                aria-label={`Edit ${project.name}`}
                onClick={() => void handleEdit(project)}
                sx={actionSx}
              >
                <IconPencil size={16} />
              </IconButton>
            </Tooltip>
            <Tooltip title="Archive">
              <IconButton
                aria-label={`Archive ${project.name}`}
                onClick={() => setToArchive([project.id])}
                sx={actionSx}
              >
                <IconArchive size={16} />
              </IconButton>
            </Tooltip>
            <Tooltip
              title={
                active
                  ? "Active: switch off to close"
                  : "Closed: switch on to make active"
              }
            >
              <span style={{ display: "inline-flex", marginLeft: 6 }}>
                <IOSSwitch
                  checked={active}
                  disabled={switchLoadingIds.has(project.id)}
                  onChange={(event) =>
                    void changeStatus(project, event.target.checked)
                  }
                  inputProps={{ "aria-label": `${project.name} active` }}
                />
              </span>
            </Tooltip>
          </Stack>
        );
      },
    }),
  ];

  const table = useReactTable({
    data: shownRows,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 500 } },
    getRowId: (r) => String(r.id),
  });

  return (
    <Box
      sx={{
        height: "calc(100vh - var(--page-offset, 100px))",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Toolbar: search, section filter (and Archive while rows are selected); Archived and Add project on the right */}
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
            placeholder="Search projects"
            value={search}
            onChange={setSearch}
            sx={toolbarSearchSx}
          />
          <Select
            value={sectionFilter}
            onChange={(e) => setSectionFilter(String(e.target.value))}
            sx={[
              policySelectSx,
              { height: 35, minWidth: 170, bgcolor: "#fff" },
            ]}
            MenuProps={policySelectMenuProps as any}
            inputProps={{ "aria-label": "Filter by section" }}
          >
            <MenuItem value={ALL_SECTIONS}>All sections</MenuItem>
            {namedSections.map((s) => (
              <MenuItem key={String(s.id)} value={String(s.id)}>
                {s.name}
              </MenuItem>
            ))}
            {hasUnsectioned && namedSections.length > 0 && (
              <MenuItem value={NO_SECTION}>No section</MenuItem>
            )}
          </Select>

          <Button
            variant="contained"
            onClick={() => {
              setTempFilters(filters);
              setFilterOpen(true);
            }}
            sx={toolbarButtonSx}
          >
            <IconFilter width={18} />
          </Button>
        </Stack>
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="end"
          gap="7px"
          flexWrap="wrap"
        >
          <Button
            variant="outlined"
            startIcon={<IconArchive size={16} />}
            onClick={() => setArchiveListOpen(true)}
            sx={toolbarButtonSx}
          >
            Archived
          </Button>
          {selectedRowIds.size > 0 && (
            <Button
              variant="outlined"
              startIcon={<IconArchive size={16} />}
              onClick={() => setToArchive(Array.from(selectedRowIds))}
              sx={[
                modalDangerBtnSx,
                { "&&&": { height: 35, minHeight: 35, py: 0, px: "12px" } },
              ]}
            >
              Archive {selectedRowIds.size}
            </Button>
          )}
          <Button
            variant="contained"
            startIcon={<IconPlus size={16} />}
            onClick={handleCreate}
            sx={toolbarButtonSx}
          >
            Add project
          </Button>
        </Stack>
      </Stack>
      <Divider />

      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          minHeight: 130,
          "& .MuiTableCell-root": { px: "12px" },
          "&& thead .header-checkbox": {
            height: "auto !important",
            width: "auto !important",
            p: "0 !important",
          },
          "& table": { minWidth: 1100 },
          ...tableHeadSx,
        }}
      >
        <InventoryTable
          table={table}
          loading={loading}
          rowCount={shownRows.length}
          onRowClick={(row: ProjectRow) => void handleEdit(row)}
        />
      </Box>
      <Divider />
      <TablePaginationFooter
        selectedCount={selectedRowIds.size}
        table={table}
        totalRows={shownRows.length}
      />

      <ArchiveProject
        open={archiveListOpen}
        companyId={Number(user?.company_id)}
        onClose={() => setArchiveListOpen(false)}
        onWorkUpdated={fetchProjects}
      />
      {createOpen && (
        <CreateProject
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          formData={formData}
          setFormData={setFormData}
          handleSubmit={handleCreateSubmit}
          isSaving={isSaving}
        />
      )}
      {editOpen && (
        <EditProject
          open={editOpen}
          onClose={() => setEditOpen(false)}
          formData={formData}
          setFormData={setFormData}
          handleSubmit={handleEditSubmit}
          isSaving={isSaving}
          project={selectedProject}
          sections={namedSections.map((s) => ({
            id: Number(s.id),
            name: s.name,
          }))}
          sectionId={editSectionId}
          onSectionChange={setEditSectionId}
        />
      )}

      <ListFiltersDialog
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        onClear={() => {
          setTempFilters(emptyFilters);
          setFilters(emptyFilters);
          setFilterOpen(false);
        }}
        onApply={() => {
          setFilters(tempFilters);
          setFilterOpen(false);
        }}
      >
        <FilterSelect
          label="Status"
          options={STATUS_OPTIONS}
          value={tempFilters.status}
          onChange={(value) =>
            setTempFilters({ ...tempFilters, status: String(value || "") })
          }
        />
        {(
          [
            ["Start date", "startFrom", "startTo"],
            ["Last activity", "activityFrom", "activityTo"],
          ] as const
        ).map(([label, fromKey, toKey]) => (
          <Stack key={label} direction="row" gap={2}>
            <TextField
              type="date"
              size="small"
              fullWidth
              label={`${label} from`}
              value={tempFilters[fromKey]}
              onChange={(e) =>
                setTempFilters({ ...tempFilters, [fromKey]: e.target.value })
              }
              InputLabelProps={{ shrink: true }}
              inputProps={{ max: tempFilters[toKey] || undefined }}
            />
            <TextField
              type="date"
              size="small"
              fullWidth
              label={`${label} to`}
              value={tempFilters[toKey]}
              onChange={(e) =>
                setTempFilters({ ...tempFilters, [toKey]: e.target.value })
              }
              InputLabelProps={{ shrink: true }}
              inputProps={{ min: tempFilters[fromKey] || undefined }}
            />
          </Stack>
        ))}
      </ListFiltersDialog>

      {/* Archive one or the selected projects */}
      <ConfirmModal
        open={toArchive.length > 0}
        title={
          toArchive.length > 1
            ? `Archive ${toArchive.length} projects?`
            : "Archive project?"
        }
        message={
          toArchive.length > 1
            ? "They move to Archived, where you can restore them."
            : `${data.find((d) => d.id === toArchive[0])?.name ?? "This project"} moves to Archived, where you can restore it.`
        }
        confirmLabel="Archive"
        busy={archiving}
        onClose={() => setToArchive([])}
        onConfirm={archive}
      />
    </Box>
  );
};

export default AdminProjects;
