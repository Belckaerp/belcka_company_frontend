"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { useSession } from "next-auth/react";
import {
  Autocomplete,
  Avatar,
  Box,
  Button,
  ButtonBase,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  Stack,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
} from "@mui/material";
import { Theme } from "@mui/material/styles";
import {
  IconArrowLeft,
  IconBriefcase,
  IconCalendar,
  IconCheck,
  IconCircleCheck,
  IconClockStop,
  IconCurrentLocation,
  IconInfoCircle,
  IconMapPin,
  IconExternalLink,
  IconFileText,
  IconFilter,
  IconInbox,
  IconMessage,
  IconNotes,
  IconPaperclip,
  IconSearch,
  IconSparkles,
  IconTag,
  IconUser,
  IconX,
} from "@tabler/icons-react";

import api from "@/utils/axios";
import { pageTabsSx } from "@/utils/theme/compactTokens";
import EvidenceFilesDrawer, {
  EvidenceFile,
} from "@/app/components/common/EvidenceFilesDrawer";
import RejectReasonDialog from "@/app/components/common/RejectReasonDialog";
import { orderBillingDiffs, prepareDisplayDiffs } from "@/utils/diffDisplay";
import {
  REQUEST_MESSAGE_TRANSLATION_KEYS,
  formatRequestedOn,
  getRequestHref,
  getStatusColor,
  getStatusKey,
  getTypeColor,
  isBillingInfoRequest,
  isPendingRequest,
  isProjectCapacityRequest,
  needsRejectReason,
  postRequestAction,
} from "@/app/components/apps/requests/requestUtils";

type FilterOption = { id: number; name?: string };
type StatusTab = "all" | "pending" | "approved" | "rejected";

const STATUS_TABS: { key: StatusTab; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
];

// Requests are loaded page by page; scrolling near the end of the list loads the next page.
const PAGE_SIZE = 50;
// Request statuses the API filters on (3 pending, 5 approved, 12 rejected).
const STATUS_PARAM: Record<StatusTab, string | null> = {
  all: null,
  pending: "3",
  approved: "5",
  rejected: "12",
};

const defaultFilters = {
  users: "" as string | number,
  types: "" as string | number,
};

// Placeholder rows for the AI Verification card (no backend yet, shown disabled).
const AI_CHECKS = [
  "AI-generated image check",
  "Image metadata (date, device)",
  "Duplicate check (used before)",
];

const IMAGE_EXT = ["jpg", "jpeg", "png", "webp", "gif", "heic"];
const isImageFile = (file: EvidenceFile) =>
  IMAGE_EXT.includes(
    file.image_url.split("?")[0].split(".").pop()?.toLowerCase() ?? "",
  );

const cardSx = {
  borderRadius: "16px",
  border: "1px solid #eaeaea",
  bgcolor: "background.paper",
  boxShadow: "0px 4px 20px rgba(0, 0, 0, 0.05)",
};

function StatusBadge({ work, small }: { work: any; small?: boolean }) {
  const { t } = useTranslation();
  const color = getStatusColor(work);
  return (
    <Typography
      component="span"
      sx={{
        px: small ? 0.75 : 1.25,
        py: small ? 0.1 : 0.4,
        borderRadius: "12px",
        border: "1px solid",
        borderColor: color,
        color,
        bgcolor: `${color}12`,
        fontWeight: 500,
        fontSize: small ? "0.6rem" : "0.7rem",
        textTransform: "uppercase",
        whiteSpace: "nowrap",
      }}
    >
      {t(work.status_text)}
    </Typography>
  );
}

function SectionCard({
  title,
  action,
  children,
  sx,
}: {
  title: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  sx?: any;
}) {
  return (
    <Box sx={{ ...cardSx, p: 2, ...sx }}>
      <Box
        display="flex"
        alignItems="center"
        justifyContent="space-between"
        mb={1.5}
        gap={1}
      >
        <Typography variant="subtitle1" fontWeight={500}>
          {title}
        </Typography>
        {action}
      </Box>
      {children}
    </Box>
  );
}

function DetailRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <Box
      display="grid"
      gridTemplateColumns={{ xs: "1fr", sm: "180px 1fr" }}
      columnGap={2}
      rowGap={0.25}
      py={0.75}
    >
      <Box display="flex" alignItems="center" gap={1} color="text.secondary">
        {icon}
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
      </Box>
      <Typography
        component="div"
        variant="body2"
        fontWeight={500}
        sx={{ wordBreak: "break-word", whiteSpace: "pre-wrap" }}
      >
        {children}
      </Typography>
    </Box>
  );
}

// Requests tied to a worklog: they get the System Information card.
const SYSTEM_INFO_TABLES = ["user_worklogs", "penalty_details", "penalty_appeals"];
const hasSystemInfo = (work: any) =>
  SYSTEM_INFO_TABLES.includes(String(work?.table_name || "").toLowerCase());

type WorklogSystemInfo = {
  start: { location: string | null; inside_zone: boolean | null; device: string | null };
  stop: { location: string | null; inside_zone: boolean | null; device: string | null };
  auto_stop_work: boolean;
  penalty: {
    total_minutes: number;
    outside_area_minutes: number;
    auto_stop_minutes: number;
  };
};

const GOOD_COLOR = "#4CBC6D";
const BAD_COLOR = "#FF484B";
const MUTED_COLOR = "#9e9e9e";

function SystemInfoRow({
  icon,
  label,
  value,
  color,
  hint,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: string;
  hint?: string | null;
}) {
  return (
    <Box
      display="flex"
      alignItems="center"
      justifyContent="space-between"
      gap={1.5}
      py={0.75}
    >
      <Box
        display="flex"
        alignItems="center"
        gap={1}
        color="text.secondary"
        minWidth={0}
      >
        {icon}
        <Typography variant="body2" color="text.secondary" noWrap>
          {label}
        </Typography>
      </Box>
      <Tooltip title={hint || ""} placement="top" disableHoverListener={!hint}>
        <Box display="flex" alignItems="center" gap={0.75} flexShrink={0}>
          <Box
            sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: color }}
          />
          <Typography variant="body2" fontWeight={500} sx={{ color }}>
            {value}
          </Typography>
        </Box>
      </Tooltip>
    </Box>
  );
}

function WorklogSystemInfoCard({ requestId }: { requestId: number }) {
  const { t } = useTranslation();
  const [info, setInfo] = useState<WorklogSystemInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setInfo(null);
    api
      .get("requests/worklog-system-info", {
        params: { request_log_id: requestId },
      })
      .then((res) => {
        if (!cancelled) setInfo(res.data?.info ?? null);
      })
      .catch((err) => console.error("Failed to fetch worklog system info", err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [requestId]);

  const zoneValue = (inside: boolean | null) =>
    inside === null
      ? { value: t("No GPS data"), color: MUTED_COLOR }
      : inside
        ? { value: t("Inside working zone"), color: GOOD_COLOR }
        : { value: t("Outside working zone"), color: BAD_COLOR };

  return (
    <SectionCard
      title={
        <Box display="flex" alignItems="center" gap={0.75}>
          <IconInfoCircle size={18} />
          {t("System Information")}
        </Box>
      }
    >
      {loading ? (
        <Box display="flex" justifyContent="center" py={2}>
          <CircularProgress size={22} />
        </Box>
      ) : !info ? (
        <Typography variant="body2" color="text.secondary">
          {t("System information is not available.")}
        </Typography>
      ) : (
        <>
          <SystemInfoRow
            icon={<IconMapPin size={18} />}
            label={t("GPS location (Start)")}
            hint={info.start.location}
            {...zoneValue(info.start.inside_zone)}
          />
          <SystemInfoRow
            icon={<IconCurrentLocation size={18} />}
            label={t("GPS location (Stop)")}
            hint={info.stop.location}
            {...zoneValue(info.stop.inside_zone)}
          />
          <SystemInfoRow
            icon={<IconClockStop size={18} />}
            label={t("Auto Stop Work")}
            value={info.auto_stop_work ? t("Triggered") : t("Not triggered")}
            color={info.auto_stop_work ? BAD_COLOR : GOOD_COLOR}
          />
          <SystemInfoRow
            icon={<IconInfoCircle size={18} />}
            label={t("Penalty")}
            value={
              info.penalty.total_minutes > 0
                ? `${info.penalty.total_minutes} ${t("min")}`
                : t("None")
            }
            color={info.penalty.total_minutes > 0 ? BAD_COLOR : GOOD_COLOR}
            hint={
              info.penalty.total_minutes > 0
                ? [
                    info.penalty.outside_area_minutes > 0 &&
                      `${t("Outside Area Penalty")}: ${info.penalty.outside_area_minutes} ${t("min")}`,
                    info.penalty.auto_stop_minutes > 0 &&
                      `${t("Autostop Work Penalty")}: ${info.penalty.auto_stop_minutes} ${t("min")}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")
                : null
            }
          />
        </>
      )}
    </SectionCard>
  );
}

type RequestsPageProps = {
  // Shown inside a drawer (Bookkeeper's Requests button): fills the drawer instead of the viewport.
  embedded?: boolean;
  // After a request is approved or rejected, e.g. so Bookkeeper reloads its timesheets and badge.
  onMutated?: () => void | Promise<void>;
};

export default function RequestsPage({ embedded = false, onMutated }: RequestsPageProps = {}) {
  const { t } = useTranslation();
  // List and detail side by side from lg; below that one panel at a time.
  const splitView = useMediaQuery((theme: Theme) => theme.breakpoints.up("md"));
  const session = useSession();
  const companyId = Number(
    (session.data?.user as { company_id?: string | number | null } | undefined)
      ?.company_id,
  );

  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [pagesLoaded, setPagesLoaded] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [pendingTotal, setPendingTotal] = useState(0);
  // Only the latest list request may set the list (tab / search changes can overlap).
  const requestSeqRef = useRef(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusTab, setStatusTab] = useState<StatusTab>("all");
  const [filters, setFilters] = useState(defaultFilters);
  const [tempFilters, setTempFilters] = useState(defaultFilters);
  const [filterOpen, setFilterOpen] = useState(false);
  const [typeOptions, setTypeOptions] = useState<FilterOption[]>([]);
  const [userOptions, setUserOptions] = useState<FilterOption[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [actioningType, setActioningType] = useState<
    "approve" | "reject" | null
  >(null);
  const [rejectTarget, setRejectTarget] = useState<any | null>(null);
  const [evidenceRequest, setEvidenceRequest] = useState<any | null>(null);

  const translateRequestText = (value?: string | null) =>
    value
      ? REQUEST_MESSAGE_TRANSLATION_KEYS.reduce(
          (message, key) => message.replaceAll(key, t(key)),
          value,
        )
      : "";

  const fetchFilterOptions = async () => {
    try {
      const res = await api.get("requests/get-filters");
      const info = res.data?.info || [];
      setTypeOptions(
        info.find((item: any) => item.key === "types")?.data || [],
      );
      setUserOptions(
        info.find((item: any) => item.key === "users")?.data || [],
      );
    } catch (err) {
      console.error("Failed to fetch request filters", err);
    }
  };

  // The status tab, filters and search are applied by the API. No date range: the page lists
  // every request of the company. `page` 1 replaces the list; later pages are appended.
  // `pages` > 1 on page 1 reloads that many pages at once (after an approve / reject).
  const fetchRequests = async ({
    page = 1,
    pages = 1,
    silent = false,
  }: { page?: number; pages?: number; silent?: boolean } = {}) => {
    // Without company_id the API lists requests of every company.
    if (!companyId) return;
    const seq = ++requestSeqRef.current;
    try {
      if (page > 1) setLoadingMore(true);
      else if (!silent) setLoading(true);
      const param: any = {
        company_id: companyId,
        page,
        limit: PAGE_SIZE * pages,
      };
      const status = STATUS_PARAM[statusTab];
      if (status) param.status = status;
      const filterPayload: { users?: string; types?: string } = {};
      if (filters.users !== "") filterPayload.users = String(filters.users);
      if (filters.types !== "") filterPayload.types = String(filters.types);
      if (Object.keys(filterPayload).length) param.filters = filterPayload;
      if (debouncedSearch) param.search = debouncedSearch;

      const res = await api.post("requests/get-all-request", param);
      if (seq !== requestSeqRef.current) return;
      const rows: any[] = res.data?.requests || [];
      const loaded = page === 1 ? pages : page;
      setData((prev) => {
        if (page === 1) return rows;
        const seen = new Set(prev.map((work) => work.id));
        return [...prev, ...rows.filter((work) => !seen.has(work.id))];
      });
      setPagesLoaded(loaded);
      setHasMore(loaded * PAGE_SIZE < Number(res.data?.data?.totalItems ?? 0));
      setPendingTotal(Number(res.data?.pending ?? 0));
    } catch (err) {
      console.error("Failed to fetch requests", err);
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  };

  const loadMore = () => {
    if (loading || loadingMore || !hasMore) return;
    fetchRequests({ page: pagesLoaded + 1 });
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
  }, [companyId, filters, debouncedSearch, statusTab]);

  // The pending badge uses the API total, so it is right whichever tab and page is loaded.
  const counts = { pending: pendingTotal };

  // The list is already filtered to the open tab by the API.
  const visibleRequests = data;

  // Keep a request selected: the current one while it is still listed, else the first.
  useEffect(() => {
    if (visibleRequests.some((work) => work.id === selectedId)) return;
    setSelectedId(visibleRequests[0]?.id ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleRequests]);

  const selected = useMemo(
    () => visibleRequests.find((work) => work.id === selectedId) ?? null,
    [visibleRequests, selectedId],
  );

  const handleRequestAction = async (
    work: any,
    action: "approve" | "reject",
    reason?: string,
  ) => {
    if (!work?.id || actioningType) return;

    if (action === "reject" && needsRejectReason(work) && !reason?.trim()) {
      setRejectTarget(work);
      return;
    }

    setActioningType(action);
    try {
      const res = await postRequestAction(work, action, reason?.trim());
      if (res.data?.IsSuccess) {
        toast.success(res.data.message);
        setRejectTarget(null);
        // Reload the pages already shown, so the list keeps its length and scroll position.
        await fetchRequests({ pages: Math.max(1, pagesLoaded), silent: true });
        await onMutated?.();
      }
    } catch (err: any) {
      console.error(err, "error while approving or rejecting this request!");
      const message = err?.response?.data?.message || err?.message;
      if (message) toast.error(t(message));
    } finally {
      setActioningType(null);
    }
  };

  const hasActiveFilters = Object.values(filters).some((v) => v !== "");

  /* ------------------------------ List panel ------------------------------ */

  const listPanel = (
    <Box
      sx={{
        ...cardSx,
        display: "flex",
        flexDirection: "column",
        minHeight: 0,
        height: "100%",
        overflow: "hidden",
      }}
    >
      <Box
        sx={{ flex: 1, overflowY: "auto", p: 1 }}
        onScroll={(e) => {
          const el = e.currentTarget;
          if (el.scrollHeight - el.scrollTop - el.clientHeight < 200) loadMore();
        }}
      >
        {loading ? (
          <Box display="flex" justifyContent="center" py={8}>
            <CircularProgress size={32} />
          </Box>
        ) : visibleRequests.length === 0 ? (
          <Box textAlign="center" py={8} color="text.secondary">
            <IconInbox size={36} stroke={1.5} />
            <Typography variant="body2" color="text.secondary" mt={1}>
              {t("No requests found.")}
            </Typography>
          </Box>
        ) : (
          <>
          {visibleRequests.map((work) => {
            const active = work.id === selectedId;
            return (
              <ButtonBase
                key={work.id}
                onClick={() => {
                  setSelectedId(work.id);
                  setMobileDetailOpen(true);
                }}
                sx={{
                  width: "100%",
                  display: "flex",
                  alignItems: "flex-start",
                  textAlign: "left",
                  gap: 1.5,
                  p: 1.5,
                  mb: 0.5,
                  borderRadius: "12px",
                  border: "1px solid",
                  borderColor: active ? "primary.main" : "transparent",
                  bgcolor: active ? "primary.light" : "transparent",
                  transition: "background-color 0.15s",
                  "&:hover": {
                    bgcolor: active ? "primary.light" : "action.hover",
                  },
                }}
              >
                <Avatar
                  src={work.user_thumb_image || work.user_image}
                  alt={work.user_name}
                  sx={{ width: 32, height: 32 }}
                />
                <Box flex={1} minWidth={0}>
                  <Box
                    display="flex"
                    justifyContent="space-between"
                    alignItems="center"
                    gap={1}
                  >
                    <Typography
                      variant="subtitle2"
                      fontWeight={500}
                      noWrap
                      title={work.user_name}
                    >
                      {work.user_name}
                    </Typography>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      flexShrink={0}
                    >
                      #REQ-{work.id}
                    </Typography>
                  </Box>
                  <Box
                    display="flex"
                    justifyContent="space-between"
                    alignItems="center"
                    gap={1}
                  >
                    <Typography
                      variant="caption"
                      fontWeight={500}
                      sx={{ color: getTypeColor(work) }}
                      noWrap
                    >
                      {t(work.type_name)}
                    </Typography>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      flexShrink={0}
                    >
                      {formatRequestedOn(work.date_added)}
                    </Typography>
                  </Box>
                  <Box
                    display="flex"
                    justifyContent="space-between"
                    alignItems="center"
                    gap={1}
                    mt={0.5}
                  >
                    <Box
                      display="flex"
                      alignItems="center"
                      gap={0.5}
                      minWidth={0}
                      color="text.secondary"
                    >
                      {work.project_name && (
                        <>
                          <IconBriefcase size={13} style={{ flexShrink: 0 }} />
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            noWrap
                          >
                            {work.project_name}
                          </Typography>
                        </>
                      )}
                      {work.files?.length > 0 && (
                        <Box
                          display="inline-flex"
                          alignItems="center"
                          gap={0.25}
                          ml={work.project_name ? 0.75 : 0}
                          color="primary.main"
                        >
                          <IconPaperclip size={12} />
                          <Typography variant="caption" fontWeight={500}>
                            {work.files.length}
                          </Typography>
                        </Box>
                      )}
                    </Box>
                    <StatusBadge work={work} small />
                  </Box>
                </Box>
              </ButtonBase>
            );
          })}
          {hasMore && (
            <Box display="flex" justifyContent="center" py={1.5}>
              {loadingMore ? (
                <CircularProgress size={20} />
              ) : (
                <Button size="small" onClick={loadMore}>
                  {t("Load more")}
                </Button>
              )}
            </Box>
          )}
          </>
        )}
      </Box>
    </Box>
  );

  /* ----------------------------- Detail panel ----------------------------- */

  const renderDetail = (work: any) => {
    const href = getRequestHref(work);
    const diffs = prepareDisplayDiffs(
      isBillingInfoRequest(work)
        ? orderBillingDiffs(work.diff_data)
        : work.diff_data,
    );
    const files: EvidenceFile[] = work.files ?? [];
    const canAct = isPendingRequest(work) && work.can_approve !== false;
    const isRejected = getStatusKey(work) === "rejected";
    // Holiday (leave) requests don't carry evidence, so hide that section.
    const isLeaveRequest = work.leave_id != null;

    return (
      <Box
        sx={{
          ...cardSx,
          display: "flex",
          flexDirection: "column",
          minHeight: 0,
          height: "100%",
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <Box
          display="flex"
          alignItems="center"
          gap={{ xs: 1, sm: 2 }}
          p={{ xs: 1.5, sm: 2 }}
          borderBottom="1px solid #eaeaea"
        >
          {!splitView && (
            <IconButton
              onClick={() => setMobileDetailOpen(false)}
              sx={{ ml: -0.5 }}
            >
              <IconArrowLeft size={20} />
            </IconButton>
          )}
          <Avatar
            src={work.user_thumb_image || work.user_image}
            alt={work.user_name}
            sx={{ width: { xs: 40, sm: 52 }, height: { xs: 40, sm: 52 } }}
          />
          <Box flex={1} minWidth={0}>
            <Typography
              variant="h5"
              fontWeight={500}
              noWrap
              sx={{ fontSize: { xs: "1rem", sm: undefined } }}
            >
              {work.user_name}
            </Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              #REQ-{work.id} · {t(work.type_name)}
            </Typography>
          </Box>
          <StatusBadge work={work} />
          {href && (
            <Tooltip title={t("Open")}>
              <IconButton component={Link} href={href}>
                <IconExternalLink size={20} />
              </IconButton>
            </Tooltip>
          )}
        </Box>

        {/* Body */}
        <Box sx={{ flex: 1, overflowY: "auto", p: { xs: 1.5, sm: 2 } }}>
          <Box
            display="grid"
            gridTemplateColumns={{
              // One column while the list sits beside it; two once there's room.
              xs: "1fr",
              xl: "minmax(0, 7fr) minmax(0, 5fr)",
            }}
            gap={2}
            alignItems="start"
          >
            <Stack spacing={2} minWidth={0}>
              <SectionCard title={t("Request Details")}>
                <DetailRow icon={<IconTag size={16} />} label={t("Type")}>
                  <Box
                    component="span"
                    sx={{
                      px: 1,
                      py: 0.25,
                      borderRadius: "8px",
                      bgcolor: getTypeColor(work),
                      color: "#fff",
                      fontSize: 11,
                      fontWeight: 500,
                      textTransform: "uppercase",
                      letterSpacing: 0.5,
                    }}
                  >
                    {t(work.type_name)}
                  </Box>
                </DetailRow>
                <DetailRow
                  icon={<IconMessage size={16} />}
                  label={t("Request")}
                >
                  {translateRequestText(work.message) || "—"}
                </DetailRow>
                {work.project_name && (
                  <DetailRow
                    icon={<IconBriefcase size={16} />}
                    label={t("Project")}
                  >
                    {work.project_name}
                  </DetailRow>
                )}
                {work.date && (
                  <DetailRow
                    icon={<IconCalendar size={16} />}
                    label={t("Date")}
                  >
                    {work.date}
                  </DetailRow>
                )}
                <DetailRow
                  icon={<IconCalendar size={16} />}
                  label={t("Requested on")}
                >
                  {formatRequestedOn(work.date_added) || "—"}
                </DetailRow>
                <DetailRow
                  icon={<IconNotes size={16} />}
                  label={t("Explanation")}
                >
                  {work.request_note || t("Not provided")}
                </DetailRow>
                {!isPendingRequest(work) && work.action_by && (
                  <DetailRow
                    icon={<IconUser size={16} />}
                    label={isRejected ? t("Rejected by") : t("Approved by")}
                  >
                    {work.action_by}
                  </DetailRow>
                )}
                {isRejected && work.reject_reason && (
                  <Box
                    mt={1}
                    px={1.25}
                    py={0.75}
                    sx={{
                      borderRadius: "8px",
                      borderLeft: `3px solid ${getStatusColor(work)}`,
                      bgcolor: `${getStatusColor(work)}0D`,
                    }}
                  >
                    <Typography
                      variant="caption"
                      fontWeight={500}
                      color={getStatusColor(work)}
                      display="block"
                    >
                      {t("Rejection note")}
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}
                    >
                      {work.reject_reason}
                    </Typography>
                  </Box>
                )}
              </SectionCard>

              <SectionCard title={t("Changes")}>
                {diffs.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    {t("No changes to compare.")}
                  </Typography>
                ) : (
                  <Box
                    sx={{
                      borderRadius: "12px",
                      border: "1px solid #eaeaea",
                      overflow: "hidden",
                    }}
                  >
                    <Box
                      display="grid"
                      gridTemplateColumns="minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1fr)"
                      sx={{ bgcolor: "grey.100", px: 1.5, py: 1 }}
                    >
                      <Typography variant="caption" fontWeight={500} />
                      <Typography variant="caption" fontWeight={500}>
                        {t("Current")}
                      </Typography>
                      <Typography variant="caption" fontWeight={500}>
                        {t("Requested")}
                      </Typography>
                    </Box>
                    {diffs.map((diff) => {
                      const changed = diff.new != null;
                      return (
                        <Box
                          key={diff.key}
                          display="grid"
                          gridTemplateColumns="minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1fr)"
                          alignItems="center"
                          sx={{
                            px: 1.5,
                            py: 1,
                            borderTop: "1px solid #eaeaea",
                          }}
                        >
                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ textTransform: "capitalize" }}
                          >
                            {t(diff.label)}
                          </Typography>
                          {diff.old != null ? (
                            <Typography
                              variant="body2"
                              fontWeight={500}
                              sx={{
                                color: changed ? "#C62828" : "text.primary",
                                wordBreak: "break-word",
                              }}
                            >
                              {String(diff.old)}
                            </Typography>
                          ) : (
                            // Field was empty before this request.
                            <Typography
                              variant="body2"
                              color="text.disabled"
                              fontStyle="italic"
                            >
                              {t("Not set")}
                            </Typography>
                          )}
                          <Box>
                            <Typography
                              component="span"
                              variant="body2"
                              fontWeight={500}
                              sx={{
                                px: changed ? 1 : 0,
                                py: 0.25,
                                borderRadius: "6px",
                                color: changed ? "#2E7D32" : "text.primary",
                                bgcolor: changed ? "#E8F5E9" : "transparent",
                                wordBreak: "break-word",
                              }}
                            >
                              {changed
                                ? String(diff.new)
                                : diff.old != null
                                  ? String(diff.old)
                                  : "—"}
                            </Typography>
                          </Box>
                        </Box>
                      );
                    })}
                  </Box>
                )}
              </SectionCard>
            </Stack>

            <Stack spacing={2} minWidth={0}>
              {!isLeaveRequest && (
                <SectionCard
                  title={`${t("Evidence")} (${files.length})`}
                  action={
                    files.length > 0 && (
                      <Button
                        size="small"
                        onClick={() => setEvidenceRequest(work)}
                        sx={{ textTransform: "none" }}
                      >
                        {t("View all")}
                      </Button>
                    )
                  }
                >
                  {files.length === 0 ? (
                    <Typography variant="body2" color="text.secondary">
                      {t("No evidence attached.")}
                    </Typography>
                  ) : (
                    <Box
                      display="grid"
                      gridTemplateColumns="repeat(3, minmax(0, 1fr))"
                      gap={1}
                    >
                      {files.slice(0, 6).map((file) => (
                        <ButtonBase
                          key={file.id}
                          onClick={() => setEvidenceRequest(work)}
                          sx={{
                            aspectRatio: "4 / 3",
                            borderRadius: "10px",
                            overflow: "hidden",
                            border: "1px solid #eaeaea",
                            bgcolor: "grey.100",
                            color: "text.secondary",
                          }}
                        >
                          {isImageFile(file) ? (
                            <Box
                              component="img"
                              src={file.thumb_url || file.image_url}
                              alt=""
                              loading="lazy"
                              sx={{
                                width: "100%",
                                height: "100%",
                                objectFit: "cover",
                              }}
                            />
                          ) : (
                            <IconFileText size={28} stroke={1.5} />
                          )}
                        </ButtonBase>
                      ))}
                    </Box>
                  )}
                </SectionCard>
              )}

              {/* AI Verification: design only for now, no logic behind it yet. */}
              <SectionCard
                title={
                  <Box display="flex" alignItems="center" gap={0.75}>
                    <IconSparkles size={18} />
                    {t("AI Verification")}
                  </Box>
                }
                action={
                  <Chip
                    size="small"
                    label={t("Coming soon")}
                    sx={{ height: 22, fontSize: 11, fontWeight: 500 }}
                  />
                }
                sx={{
                  opacity: 0.55,
                  pointerEvents: "none",
                  userSelect: "none",
                  bgcolor: "grey.50",
                }}
              >
                {AI_CHECKS.map((label) => (
                  <Box
                    key={label}
                    display="flex"
                    alignItems="center"
                    justifyContent="space-between"
                    gap={1}
                    py={0.75}
                  >
                    <Box
                      display="flex"
                      alignItems="center"
                      gap={1}
                      color="text.secondary"
                    >
                      <IconCircleCheck size={18} />
                      <Typography variant="body2">{t(label)}</Typography>
                    </Box>
                    <Typography variant="body2" color="text.secondary">
                      —
                    </Typography>
                  </Box>
                ))}
              </SectionCard>

              {hasSystemInfo(work) && (
                <WorklogSystemInfoCard requestId={work.id} />
              )}
            </Stack>
          </Box>
        </Box>

        {/* Actions */}
        {canAct && (
          <Box
            display="flex"
            justifyContent="flex-end"
            gap={1.5}
            p={{ xs: 1.5, sm: 2 }}
            borderTop="1px solid #eaeaea"
            sx={{ "& .MuiButton-root": { flex: { xs: 1, sm: "0 0 auto" } } }}
          >
            <Button
              variant="outlined"
              color="error"
              disabled={Boolean(actioningType)}
              startIcon={
                actioningType === "reject" ? (
                  <CircularProgress size={14} color="inherit" />
                ) : (
                  <IconX size={18} />
                )
              }
              onClick={() => handleRequestAction(work, "reject")}
              sx={{ minWidth: 130, fontWeight: 500 }}
            >
              {t("Reject")}
            </Button>
            <Button
              variant="contained"
              color="success"
              disabled={Boolean(actioningType)}
              startIcon={
                actioningType === "approve" ? (
                  <CircularProgress size={14} color="inherit" />
                ) : (
                  <IconCheck size={18} />
                )
              }
              onClick={() => handleRequestAction(work, "approve")}
              sx={{ minWidth: 130, fontWeight: 500, color: "#fff" }}
            >
              {t("Approve")}
            </Button>
          </Box>
        )}
      </Box>
    );
  };

  const emptyDetail = (
    <Box
      sx={{
        ...cardSx,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        color: "text.secondary",
        minHeight: 300,
      }}
    >
      <IconInbox size={42} stroke={1.5} />
      <Typography variant="body2" color="text.secondary" mt={1}>
        {loading ? t("Loading...") : t("Select a request to see its details.")}
      </Typography>
    </Box>
  );

  const showList = splitView || !mobileDetailOpen || !selected;
  const showDetail = splitView || (mobileDetailOpen && selected);

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        gap: 2,
        height: embedded ? "100%" : { md: "calc(100vh - 140px)" },
        minHeight: embedded ? 0 : { md: 560 },
      }}
    >
      {/* Toolbar: status tabs on the left, search and filters on the right; on phones they wrap. */}
      <Box
        display="flex"
        flexWrap={{ xs: "wrap", md: "nowrap" }}
        alignItems="center"
        justifyContent="space-between"
        columnGap={2}
        sx={{
          ...cardSx,
          boxShadow: "none",
          borderRadius: "12px",
          px: 2,
          minWidth: 0,
        }}
      >
        <Tabs
          value={statusTab}
          onChange={(_, value: StatusTab) => setStatusTab(value)}
          variant="scrollable"
          scrollButtons={false}
          sx={[pageTabsSx, { px: 0, flex: { xs: "1 1 100%", md: "0 1 auto" }, minWidth: 0 }]}
        >
          {STATUS_TABS.map((tab) => (
            <Tab
              key={tab.key}
              value={tab.key}
              label={
                <Stack direction="row" alignItems="center" spacing={0.75}>
                  <span>{t(tab.label)}</span>
                  {/* Only Pending shows how many are waiting. */}
                  {tab.key === "pending" && counts.pending > 0 && (
                    <Box
                      component="span"
                      sx={{
                        minWidth: 18,
                        height: 18,
                        px: 0.75,
                        borderRadius: "9px",
                        fontSize: "0.75rem",
                        lineHeight: "18px",
                        textAlign: "center",
                        bgcolor: statusTab === "pending" ? "primary.main" : "grey.200",
                        color: statusTab === "pending" ? "#fff" : "text.secondary",
                      }}
                    >
                      {counts.pending}
                    </Box>
                  )}
                </Stack>
              }
            />
          ))}
        </Tabs>

        <Box
          display="flex"
          alignItems="center"
          justifyContent="flex-end"
          gap={1}
          minWidth={0}
          sx={{ flex: { xs: "1 1 100%", md: "1 1 0" }, py: 1 }}
        >
          <TextField
            placeholder={t("Search...")}
            size="small"
            sx={{
              flex: "1 1 0",
              minWidth: 0,
              maxWidth: { md: 300 },
            }}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconSearch size={16} />
                </InputAdornment>
              ),
            }}
          />
          <Button
            variant={hasActiveFilters ? "contained" : "outlined"}
            color="primary"
            onClick={() => {
              setTempFilters(filters);
              setFilterOpen(true);
            }}
            aria-label={t("Filters")}
            title={t("Filters")}
            sx={{ flexShrink: 0, minWidth: 32, width: 32, height: 32, p: 0 }}
          >
            <IconFilter size={18} />
          </Button>
        </Box>
      </Box>

      {/* List + detail */}
      <Box
        display="grid"
        gridTemplateColumns={{
          xs: "1fr",
          md: "minmax(280px, 5fr) minmax(0, 7fr)",
          lg: "minmax(300px, 4fr) minmax(0, 8fr)",
          xl: "minmax(340px, 3fr) minmax(0, 8fr)",
        }}
        gap={2}
        sx={{ flex: 1, minHeight: 0 }}
      >
        {showList && (
          <Box minHeight={0} sx={{ height: { xs: "70vh", md: "100%" } }}>
            {listPanel}
          </Box>
        )}
        {showDetail && (
          <Box minHeight={0} sx={{ height: { xs: "auto", md: "100%" } }}>
            {selected ? renderDetail(selected) : emptyDetail}
          </Box>
        )}
      </Box>

      <EvidenceFilesDrawer
        open={Boolean(evidenceRequest)}
        onClose={() => setEvidenceRequest(null)}
        files={evidenceRequest?.files ?? []}
        userName={evidenceRequest?.user_name}
        userImage={
          evidenceRequest?.user_thumb_image || evidenceRequest?.user_image
        }
        date={
          evidenceRequest
            ? [evidenceRequest.type_name, evidenceRequest.date]
                .filter(Boolean)
                .join(" · ")
            : undefined
        }
      />

      <RejectReasonDialog
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        onConfirm={(reason) =>
          handleRequestAction(rejectTarget, "reject", reason)
        }
        title={
          isProjectCapacityRequest(rejectTarget)
            ? t("Reject capacity request")
            : t("Reject Billing Info Request")
        }
        message={
          isProjectCapacityRequest(rejectTarget)
            ? t("Add a reason for rejecting this capacity change.")
            : undefined
        }
        loading={actioningType === "reject"}
      />

      <Dialog
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle sx={{ m: 0, position: "relative" }}>
          {t("Filters")}
          <IconButton
            aria-label={t("Close")}
            onClick={() => setFilterOpen(false)}
            sx={{ position: "absolute", right: 12, top: 8 }}
          >
            <IconX size={18} />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <Autocomplete
              options={userOptions}
              getOptionLabel={(option) => (option.name ? t(option.name) : "")}
              getOptionKey={(option) => String(option.id)}
              isOptionEqualToValue={(option, value) =>
                String(option.id) === String(value?.id)
              }
              value={
                userOptions.find(
                  (u) => String(u.id) === String(tempFilters.users),
                ) || null
              }
              onChange={(_, value) =>
                setTempFilters({ ...tempFilters, users: value ? value.id : "" })
              }
              renderInput={(params) => (
                <TextField {...params} label={t("User")} fullWidth />
              )}
            />
            <Autocomplete
              options={typeOptions}
              getOptionLabel={(option) => (option.name ? t(option.name) : "")}
              getOptionKey={(option) => String(option.id)}
              isOptionEqualToValue={(option, value) =>
                String(option.id) === String(value?.id)
              }
              value={
                typeOptions.find(
                  (o) => String(o.id) === String(tempFilters.types),
                ) || null
              }
              onChange={(_, value) =>
                setTempFilters({ ...tempFilters, types: value ? value.id : "" })
              }
              renderInput={(params) => (
                <TextField {...params} label={t("Types")} fullWidth />
              )}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button
            color="inherit"
            onClick={() => {
              setTempFilters(defaultFilters);
              setFilters(defaultFilters);
              setFilterOpen(false);
            }}
          >
            {t("Clear")}
          </Button>
          <Button
            variant="contained"
            onClick={() => {
              setFilters(tempFilters);
              setFilterOpen(false);
            }}
          >
            {t("Apply")}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
