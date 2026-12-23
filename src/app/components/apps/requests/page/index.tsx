"use client";

import React, { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { useSession } from "next-auth/react";
import {
  Autocomplete,
  Avatar,
  Box,
  Button,
  CircularProgress,
  InputAdornment,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { ThemeProvider } from "@mui/material/styles";
import { IconChevronRight, IconClipboardCheck, IconPaperclip, IconSearch } from "@tabler/icons-react";

import api from "@/utils/axios";
import {
  presentOptions,
  uniqueOptionsFromRows,
  useVisibleFilterOptions,
} from "@/utils/uniqueFilterOptions";
import BlankCard from "@/app/components/shared/BlankCard";
import EvidenceFilesDrawer from "@/app/components/common/EvidenceFilesDrawer";
import { PaginationFooter } from "@/app/components/common/TablePaginationFooter";
import {
  formatRequestedOn,
  getStatusKey,
  isPendingRequest,
  postRequestAction,
} from "@/app/components/apps/requests/requestUtils";
import RequestReviewModal, {
  MODULE_ORDER,
  StatusPill,
  getRequestModule,
  getUntilText,
  translateRequestText,
} from "./RequestReview";

// System Administration › Admin General › Requests, in the same look as HR › Approvals: heading with the pending
// count, Pending / Approved / Rejected / All tabs, a toolbar (search, module, type, employee), the table
// (Employee | Module | Type | Request | Date | Until | Status | Action) and the paging footer. A row opens the
// "Review request" modal with the request's details and Approve / Reject. Same APIs as before.

type FilterOption = { id: number; name?: string; trade_name?: string | null };

// Request type id for a row as the Types filter knows it (rate changes are company
// requests whose message mentions "Rate"; the filter has its own id for them).
const rowFilterTypeId = (row: any) => {
  const type = Number(row?.request_type);
  if (type === 105 && `${row?.type_name ?? ""} ${row?.message ?? ""}`.includes("Rate")) return 9105;
  return type;
};
type StatusTab = "pending" | "approved" | "rejected" | "all";

const STATUS_TABS: { key: StatusTab; label: string }[] = [
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "all", label: "All" },
];

const defaultFilters = {
  users: "" as string | number,
  types: "" as string | number,
};

const statusOf = (work: any): StatusTab | string => (isPendingRequest(work) ? "pending" : getStatusKey(work));

// Same table and toolbar look as HR › Approvals.
const headSx = { bgcolor: "#f3f5f6", fontSize: "0.8rem", fontWeight: 600, color: "text.primary", whiteSpace: "nowrap", py: 1.25 } as const;
const cellSx = { fontSize: "0.85rem", py: 1 } as const;
const COLUMNS = ["Employee", "Module", "Type", "Request", "Date", "Until", "Status", "Action"];

// The evidence drawer opens over the review modal, so it sits above the modal's layer (and its file preview above it).
const drawerOverModal = (outer: any) => ({
  ...outer,
  zIndex: { ...outer.zIndex, drawer: outer.zIndex.modal + 1, modal: outer.zIndex.modal + 2 },
});

export default function RequestsPage() {
  const { t } = useTranslation();
  const session = useSession();
  const companyId = Number(
    (session.data?.user as { company_id?: string | number | null } | undefined)
      ?.company_id,
  );

  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusTab, setStatusTab] = useState<StatusTab>("pending");
  const [moduleFilter, setModuleFilter] = useState("");
  const [filters, setFilters] = useState(defaultFilters);
  const [allTypeOptions, setAllTypeOptions] = useState<FilterOption[]>([]);
  const [companyUserOptions, setCompanyUserOptions] = useState<FilterOption[]>([]);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(50);
  const [reviewId, setReviewId] = useState<number | null>(null);
  const [actioningType, setActioningType] = useState<"approve" | "reject" | null>(null);
  const [evidenceRequest, setEvidenceRequest] = useState<any | null>(null);

  const fetchFilterOptions = async () => {
    try {
      const res = await api.get("requests/get-filters");
      const info = res.data?.info || [];
      setAllTypeOptions(info.find((item: any) => item.key === "types")?.data || []);
      setCompanyUserOptions(info.find((item: any) => item.key === "users")?.data || []);
    } catch (err) {
      console.error("Failed to fetch request filters", err);
    }
  };

  // Status and module are filtered on the client, so the tab counts stay right; employee, type and search on the API.
  // No date range: the page lists every request of the company.
  const fetchRequests = async (silent = false) => {
    // Without company_id the API lists requests of every company.
    if (!companyId) return;
    try {
      if (!silent) setLoading(true);
      const param: any = {
        company_id: companyId,
      };
      const filterPayload: { users?: string; types?: string } = {};
      if (filters.users !== "") filterPayload.users = String(filters.users);
      if (filters.types !== "") filterPayload.types = String(filters.types);
      if (Object.keys(filterPayload).length) param.filters = filterPayload;
      if (debouncedSearch) param.search = debouncedSearch;

      const res = await api.post("requests/get-all-request", param);
      setData(res.data?.requests || []);
    } catch (err) {
      console.error("Failed to fetch requests", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFilterOptions();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchTerm.trim()), 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    fetchRequests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId, filters, debouncedSearch]);

  // Type and Employee only offer what the loaded requests show (employees keep their trade,
  // so they can be searched by trade); while one is applied the options seen before stay.
  const filtersActive = filters.users !== "" || filters.types !== "";
  const typeOptions = useVisibleFilterOptions(
    presentOptions(allTypeOptions, data, (option) => option.id, rowFilterTypeId),
    filtersActive,
  );
  const userOptions = useVisibleFilterOptions(
    useMemo(() => {
      const tradeByUserId = new Map(
        companyUserOptions.map((option) => [String(option.id), option.trade_name ?? null]),
      );
      return uniqueOptionsFromRows(data, "user_id", "user_name").map((option) => ({
        ...option,
        id: Number(option.id),
        trade_name: tradeByUserId.get(String(option.id)) ?? null,
      }));
    }, [data, companyUserOptions]),
    filtersActive,
  );

  // Modules present in the list, in a fixed order.
  const moduleOptions = useMemo(() => {
    const present = new Set(data.map((work) => getRequestModule(work.type_name)));
    return MODULE_ORDER.filter((m) => present.has(m));
  }, [data]);

  // Types of the chosen module (all of them when no module is chosen).
  const visibleTypeOptions = useMemo(
    () => (moduleFilter ? typeOptions.filter((o) => getRequestModule(o.name) === moduleFilter) : typeOptions),
    [typeOptions, moduleFilter],
  );

  const moduleRequests = useMemo(
    () => (moduleFilter ? data.filter((work) => getRequestModule(work.type_name) === moduleFilter) : data),
    [data, moduleFilter],
  );

  const counts = useMemo(() => {
    const result: Record<StatusTab, number> = { pending: 0, approved: 0, rejected: 0, all: moduleRequests.length };
    moduleRequests.forEach((work) => {
      const key = statusOf(work);
      if (key in result && key !== "all") result[key as StatusTab] += 1;
    });
    return result;
  }, [moduleRequests]);

  const pendingTotal = useMemo(() => data.filter(isPendingRequest).length, [data]);

  const visibleRequests = useMemo(
    () => (statusTab === "all" ? moduleRequests : moduleRequests.filter((work) => statusOf(work) === statusTab)),
    [moduleRequests, statusTab],
  );

  // Back to the first page whenever the list changes under it.
  useEffect(() => setPage(0), [statusTab, moduleFilter, filters, debouncedSearch, pageSize]);

  // A decision can empty the last page: step back to the new last one.
  useEffect(() => {
    const last = Math.max(0, Math.ceil(visibleRequests.length / pageSize) - 1);
    if (page > last) setPage(last);
  }, [visibleRequests.length, pageSize, page]);

  const pageRows = visibleRequests.slice(page * pageSize, (page + 1) * pageSize);

  // Looked up in all requests, so the modal keeps its request while the list refreshes.
  const reviewed = useMemo(() => data.find((work) => work.id === reviewId) ?? null, [data, reviewId]);

  const handleRequestAction = async (work: any, action: "approve" | "reject", reason?: string) => {
    if (!work?.id || actioningType) return;

    setActioningType(action);
    try {
      const res = await postRequestAction(work, action, reason?.trim());
      if (res.data?.IsSuccess) {
        toast.success(res.data.message);
        setReviewId(null);
        await fetchRequests(true);
      }
    } catch (err: any) {
      console.error(err, "error while approving or rejecting this request!");
      const message = err?.response?.data?.message || err?.message;
      if (message) toast.error(t(message));
    } finally {
      setActioningType(null);
    }
  };

  return (
    <BlankCard sx={{ display: "flex", flexDirection: "column" }}>
      <Box sx={{ height: "calc(100vh - var(--page-offset, 100px))", display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* Heading: title, grey line, the pending count (opens the Pending tab) */}
        <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1.5} flexWrap="wrap" sx={{ px: 2.4, py: 2.1, borderBottom: 1, borderColor: "divider" }}>
          <Box>
            <Typography sx={{ fontSize: "1.25rem", fontWeight: 600, letterSpacing: "-0.25px", mb: 0.5 }}>{t("Requests")}</Typography>
            <Typography sx={{ fontSize: "0.86rem", color: "text.secondary" }}>{t("Approval requests across all modules")}</Typography>
          </Box>
          <Stack
            component="button"
            type="button"
            direction="row"
            alignItems="center"
            gap={0.9}
            onClick={() => setStatusTab("pending")}
            sx={{ fontSize: "0.83rem", color: "primary.main", px: 1.4, py: 0.9, bgcolor: "primary.light", borderRadius: "8px", border: 0, cursor: "pointer", fontFamily: "inherit" }}
          >
            <IconClipboardCheck size={17} /> {pendingTotal} {t("pending")}
          </Stack>
        </Stack>

        {/* Status tabs with their counts */}
        <Stack direction="row" gap={0.9} sx={{ px: 2, py: 1.1, borderBottom: 1, borderColor: "divider", overflowX: "auto" }}>
          {STATUS_TABS.map((tab) => {
            const active = statusTab === tab.key;
            return (
              <Button
                key={tab.key}
                role="tab"
                aria-selected={active}
                onClick={() => setStatusTab(tab.key)}
                disableRipple
                sx={{ textTransform: "none", px: 1.75, py: 1, borderRadius: "7px", fontSize: "0.9rem", gap: 0.75, flexShrink: 0, fontWeight: active ? 500 : 400, color: active ? "primary.main" : "text.secondary", bgcolor: active ? "primary.light" : "transparent" }}
              >
                {t(tab.label)}
                <Box component="span" sx={{ bgcolor: "rgba(30, 77, 183, 0.08)", borderRadius: "20px", px: 0.9, py: "1px", fontSize: "0.8rem", color: "primary.main" }}>
                  {counts[tab.key]}
                </Box>
              </Button>
            );
          })}
        </Stack>

        {/* Toolbar: search, module, type, employee; how many are shown on the right */}
        <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap" sx={{ px: 2, py: 1.25, borderBottom: 1, borderColor: "divider" }}>
          <TextField
            size="small"
            placeholder={t("Search employee or request")}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            sx={{ width: { xs: "100%", sm: 260 } }}
            InputProps={{ startAdornment: <InputAdornment position="start"><IconSearch size={17} /></InputAdornment> }}
          />
          <TextField
            select
            size="small"
            value={moduleFilter}
            onChange={(e) => {
              const next = e.target.value;
              setModuleFilter(next);
              // the chosen type may not belong to the new module
              const type = typeOptions.find((o) => String(o.id) === String(filters.types));
              if (next && type && getRequestModule(type.name) !== next) setFilters({ ...filters, types: "" });
            }}
            sx={{ minWidth: 150 }}
            SelectProps={{ displayEmpty: true }}
            inputProps={{ "aria-label": t("Module") }}
          >
            <MenuItem value="">{t("All modules")}</MenuItem>
            {moduleOptions.map((m) => (
              <MenuItem key={m} value={m}>
                {t(m)}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            size="small"
            value={filters.types}
            onChange={(e) => setFilters({ ...filters, types: e.target.value })}
            sx={{ minWidth: 150 }}
            SelectProps={{ displayEmpty: true }}
            inputProps={{ "aria-label": t("Request type") }}
          >
            <MenuItem value="">{t("All types")}</MenuItem>
            {visibleTypeOptions.map((o) => (
              <MenuItem key={o.id} value={o.id}>
                {o.name ? t(o.name) : o.id}
              </MenuItem>
            ))}
          </TextField>
          <Autocomplete
            size="small"
            options={userOptions}
            getOptionLabel={(option) => (option.name ? t(option.name) : "")}
            getOptionKey={(option) => String(option.id)}
            isOptionEqualToValue={(option, value) => String(option.id) === String(value?.id)}
            value={userOptions.find((u) => String(u.id) === String(filters.users)) || null}
            onChange={(_, value) => setFilters({ ...filters, users: value ? value.id : "" })}
            sx={{ width: 200 }}
            renderInput={(params) => <TextField {...params} placeholder={t("All employees")} />}
          />
          <Typography sx={{ ml: "auto", fontSize: "0.85rem", color: "text.secondary", whiteSpace: "nowrap" }}>
            {visibleRequests.length} {t("shown")}
          </Typography>
        </Stack>

        <TableContainer sx={{ flex: 1, minHeight: 0, overflow: "auto" }}>
          <Table stickyHeader size="small" sx={{ minWidth: 980 }}>
            <TableHead>
              <TableRow>
                {COLUMNS.map((h) => (
                  <TableCell key={h} sx={headSx}>
                    {t(h)}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={COLUMNS.length} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={28} />
                  </TableCell>
                </TableRow>
              ) : pageRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={COLUMNS.length} align="center" sx={{ py: 6, color: "text.secondary" }}>
                    {t("No matching requests")}
                  </TableCell>
                </TableRow>
              ) : (
                pageRows.map((work) => {
                  const pending = isPendingRequest(work);
                  const request = translateRequestText(t, work.message) || "—";
                  return (
                    <TableRow key={work.id} hover sx={{ cursor: "pointer" }} onClick={() => setReviewId(work.id)}>
                      <TableCell sx={cellSx}>
                        <Stack direction="row" alignItems="center" gap={1.25} minWidth={0}>
                          <Avatar src={work.user_thumb_image || work.user_image || undefined} sx={{ width: 30, height: 30, fontSize: "0.85rem", bgcolor: "#777e89" }}>
                            {String(work.user_name || "?").charAt(0)}
                          </Avatar>
                          <Box sx={{ minWidth: 0 }}>
                            <Typography noWrap sx={{ fontSize: "0.86rem", fontWeight: 500 }}>
                              {work.user_name || "—"}
                            </Typography>
                            <Typography noWrap sx={{ fontSize: "0.75rem", color: "text.secondary" }}>
                              {work.trade_name || `#REQ-${work.id}`}
                            </Typography>
                          </Box>
                        </Stack>
                      </TableCell>
                      <TableCell sx={{ ...cellSx, whiteSpace: "nowrap" }}>{t(getRequestModule(work.type_name))}</TableCell>
                      <TableCell sx={{ ...cellSx, whiteSpace: "nowrap" }}>{t(work.type_name || "—")}</TableCell>
                      <TableCell sx={{ ...cellSx, maxWidth: 340 }}>
                        <Typography noWrap title={request} sx={{ fontSize: "0.85rem" }}>
                          {request}
                        </Typography>
                        {(work.project_name || work.files?.length > 0) && (
                          <Stack direction="row" alignItems="center" gap={0.75} sx={{ fontSize: "0.75rem", color: "text.secondary", minWidth: 0 }}>
                            {work.project_name && (
                              <Box component="span" sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                {work.project_name}
                              </Box>
                            )}
                            {work.files?.length > 0 && (
                              <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.25, color: "primary.main", flexShrink: 0 }}>
                                <IconPaperclip size={12} />
                                {work.files.length}
                              </Box>
                            )}
                          </Stack>
                        )}
                      </TableCell>
                      <TableCell sx={{ ...cellSx, whiteSpace: "nowrap" }}>{formatRequestedOn(work.date_added) || "—"}</TableCell>
                      <TableCell sx={{ ...cellSx, whiteSpace: "nowrap" }}>{getUntilText(work)}</TableCell>
                      <TableCell sx={cellSx}>
                        <StatusPill work={work} />
                      </TableCell>
                      <TableCell sx={cellSx}>
                        <Button
                          size="small"
                          endIcon={<IconChevronRight size={14} />}
                          onClick={(e) => (e.stopPropagation(), setReviewId(work.id))}
                          sx={{ textTransform: "none", minWidth: 0, px: 0.5 }}
                        >
                          {pending ? t("Review") : t("View")}
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <PaginationFooter
          page={page}
          pageSize={pageSize}
          totalRows={visibleRequests.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          sx={{ borderTop: 1, borderColor: "divider" }}
        />
      </Box>

      <RequestReviewModal
        work={reviewed}
        onClose={() => setReviewId(null)}
        onAction={handleRequestAction}
        actioningType={actioningType}
        onOpenEvidence={setEvidenceRequest}
      />

      <ThemeProvider theme={drawerOverModal}>
        <EvidenceFilesDrawer
          open={Boolean(evidenceRequest)}
          onClose={() => setEvidenceRequest(null)}
          files={evidenceRequest?.files ?? []}
          userName={evidenceRequest?.user_name}
          userImage={evidenceRequest?.user_thumb_image || evidenceRequest?.user_image}
          date={
            evidenceRequest
              ? [evidenceRequest.type_name, evidenceRequest.date].filter(Boolean).join(" · ")
              : undefined
          }
        />
      </ThemeProvider>
    </BlankCard>
  );
}
