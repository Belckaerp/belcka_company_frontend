"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Avatar,
  Box,
  CircularProgress,
  Divider,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  Tooltip,
  Typography,
} from "@mui/material";
import toast from "react-hot-toast";
import api from "@/utils/axios";
import ReviewRequestModal, { ReviewButton, ReviewStatusPill } from "@/app/components/common/ReviewRequestModal";
import { t } from "i18next";
import {
  pillTabsSx,
  statusBadgeSx,
  type StatusTone,
} from "@/utils/theme/compactTokens";
import SearchField from "@/app/components/apps/surveys/shared/SearchField";
import {
  DEFAULT_PAGE_SIZE,
  PaginationFooter,
} from "@/app/components/common/TablePaginationFooter";

type CapacityRequest = {
  request_id: number;
  current_capacity?: number | null;
  requested_capacity?: number | null;
  note?: string | null;
  status?: number;
  status_text?: string | null;
  requested_by_name?: string | null;
  requested_by_image?: string | null;
  requested_at?: string | null;
  approved_by_name?: string | null;
  approved_by_image?: string | null;
  approved_at?: string | null;
  rejected_by_name?: string | null;
  rejected_by_image?: string | null;
  rejected_at?: string | null;
  reject_reason?: string | null;
};

type StatusKey = "pending" | "approved" | "rejected" | "other";
type FilterKey = "all" | "pending" | "approved" | "rejected";

const PENDING_STATUS = 3;

const avatarSx = { width: 30, height: 30 };

const capacityLabel = (value: unknown) => {
  const amount = Number(value ?? 0);
  return amount > 0 ? String(amount) : "0";
};

const formatWhen = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const statusKeyOf = (item: CapacityRequest): StatusKey => {
  const label = String(item.status_text || "").toLowerCase();
  if (Number(item.status) === PENDING_STATUS || label === "pending") {
    return "pending";
  }
  if (label === "approved" || Number(item.status) === 5) return "approved";
  if (label === "rejected" || Number(item.status) === 12) return "rejected";
  return "other";
};

const STATUS_META: Record<StatusKey, { label: string; tone: StatusTone }> = {
  pending: { label: "Pending", tone: "amber" },
  approved: { label: "Approved", tone: "green" },
  rejected: { label: "Rejected", tone: "red" },
  other: { label: "Closed", tone: "grey" },
};

const ProjectCapacityRequests = ({
  projectId,
  companyId,
  isAdmin,
  refreshKey = 0,
  onCountChange,
  onAction,
}: {
  projectId: number;
  companyId?: number | null;
  isAdmin: boolean;
  refreshKey?: number;
  onCountChange?: (total: number) => void;
  onAction?: () => void;
}) => {
  const [rows, setRows] = useState<CapacityRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<number | null>(null);
  const [actionType, setActionType] = useState<"approve" | "reject" | null>(
    null,
  );
  // The request open in the review modal
  const [reviewId, setReviewId] = useState<number | null>(null);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  const loadRequests = useCallback(async () => {
    if (!projectId || !companyId) return;
    setLoading(true);
    try {
      const res = await api.get(
        `project/capacity-requests?company_id=${companyId}&project_id=${projectId}`,
      );
      const list = Array.isArray(res.data?.info) ? res.data.info : [];
      setRows(list);
      onCountChange?.(Number(res.data?.data?.total ?? list.length));
    } catch (error) {
      console.error(error);
      setRows([]);
      onCountChange?.(0);
    } finally {
      setLoading(false);
    }
  }, [projectId, companyId, refreshKey, onCountChange]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  useEffect(() => {
    setPage(0);
  }, [filter, search]);

  const runAction = async (
    requestId: number,
    action: "approve" | "reject",
    reason?: string,
  ) => {
    if (!requestId || actionId) return;
    setActionId(requestId);
    setActionType(action);
    try {
      const res = await api.post(
        `project/manage-projects/capacity-request/${action}`,
        {
          request_id: requestId,
          company_id: Number(companyId),
          ...(action === "reject" ? { reason: reason?.trim() || "" } : {}),
        },
      );
      if (res.data?.IsSuccess) {
        toast.success(res.data.message);
        setReviewId(null);
        await loadRequests();
        onAction?.();
      }
    } catch {
      // Axios interceptor already shows the error toast.
    } finally {
      setActionId(null);
      setActionType(null);
    }
  };

  const counts = useMemo(() => {
    const next = { all: rows.length, pending: 0, approved: 0, rejected: 0 };
    rows.forEach((item) => {
      const key = statusKeyOf(item);
      if (key === "pending" || key === "approved" || key === "rejected") {
        next[key] += 1;
      }
    });
    return next;
  }, [rows]);

  const query = search.trim().toLowerCase();
  const visibleRows = rows.filter((item) => {
    if (filter !== "all" && statusKeyOf(item) !== filter) return false;
    if (!query) return true;
    return [
      item.requested_by_name,
      item.note,
      item.approved_by_name,
      item.rejected_by_name,
      item.reject_reason,
    ].some((value) => String(value || "").toLowerCase().includes(query));
  });
  const pageCount = Math.max(1, Math.ceil(visibleRows.length / pageSize));
  const pageRows = visibleRows.slice(page * pageSize, (page + 1) * pageSize);

  const filters: { key: FilterKey; label: string }[] = [
    { key: "all", label: "All" },
    { key: "pending", label: "Pending" },
    { key: "approved", label: "Approved" },
    { key: "rejected", label: "Rejected" },
  ];

  const review = rows.find((item) => item.request_id === reviewId) ?? null;

  // Review modal rows (as HR › Approvals / Requests)
  const reviewRows = (item: CapacityRequest): [string, React.ReactNode][] => {
    const status = statusKeyOf(item);
    const reviewer = item.approved_by_name || item.rejected_by_name;
    return [
      ["Employee", item.requested_by_name || "Unknown user"],
      ["Module", "Commercial"],
      ["Type", "Project capacity"],
      ["Request", `Capacity ${capacityLabel(item.current_capacity)} → ${capacityLabel(item.requested_capacity)}`],
      ["Date", formatWhen(item.requested_at)],
      [
        "Status",
        <ReviewStatusPill
          key="status"
          status={status}
          label={status === "other" ? item.status_text || STATUS_META.other.label : STATUS_META[status].label}
        />,
      ],
      ["Details", item.note || "—"],
      ...(reviewer
        ? ([[status === "rejected" ? "Rejected by" : "Approved by", `${reviewer} · ${formatWhen(item.approved_at || item.rejected_at)}`]] as [string, React.ReactNode][])
        : []),
      ...(item.reject_reason ? ([["Rejection", item.reject_reason]] as [string, React.ReactNode][]) : []),
    ];
  };

  const headings = [
    "Requested by",
    "Requested at",
    "Current",
    "Requested",
    "Note",
    "Status",
    "Reviewed by",
    "Actions",
  ];

  return (
    <Box
      sx={{
        height: "100%",
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
        bgcolor: "background.paper",
      }}
    >
      <Tabs
        value={filter}
        onChange={(_, value: FilterKey) => setFilter(value)}
        variant="scrollable"
        scrollButtons={false}
        sx={[
          pillTabsSx,
          {
            px: "16px",
            py: "9px",
            borderBottom: 1,
            borderColor: "divider",
            flexShrink: 0,
          },
        ]}
      >
        {filters.map((item) => (
          <Tab
            key={item.key}
            value={item.key}
            disableRipple
            label={
              item.key === "pending" && !loading
                ? `${t(item.label)} ${counts.pending}`
                : t(item.label)
            }
          />
        ))}
      </Tabs>

      <Stack
        className="list-toolbar"
        direction="row"
        alignItems="center"
        spacing={1}
        flexWrap="wrap"
        useFlexGap
        sx={{ borderBottom: 1, borderColor: "divider", flexShrink: 0 }}
      >
        <SearchField
          iconStart
          value={search}
          onChange={setSearch}
          placeholder="Search..."
        />
      </Stack>

      <TableContainer sx={{ flex: 1, minHeight: 0, overflow: "auto" }}>
        <Table stickyHeader aria-label="project capacity requests">
          <TableHead>
            <TableRow>
              {headings.map((heading) => (
                <TableCell key={heading}>{heading}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={headings.length} sx={{ border: 0 }}>
                  <Stack alignItems="center" py={6}>
                    <CircularProgress size={28} />
                  </Stack>
                </TableCell>
              </TableRow>
            ) : visibleRows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={headings.length} sx={{ border: 0 }}>
                  <Typography
                    color="text.secondary"
                    align="center"
                    sx={{ py: 6 }}
                  >
                    {rows.length === 0
                      ? "No capacity requests for this project."
                      : query
                        ? "No requests match your search."
                        : `No ${filter} requests.`}
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              pageRows.map((item) => {
                const status = statusKeyOf(item);
                const meta = STATUS_META[status];
                const pending = status === "pending";
                const busy = actionId === item.request_id;
                const requester = item.requested_by_name || "Unknown user";
                const reviewer =
                  item.approved_by_name || item.rejected_by_name || "";
                const reviewerImage =
                  item.approved_by_image || item.rejected_by_image;
                const reviewedAt = item.approved_at || item.rejected_at;
                return (
                  <TableRow
                    key={item.request_id}
                    hover
                    onClick={() => setReviewId(item.request_id)}
                    sx={{ cursor: "pointer" }}
                  >
                    <TableCell>
                      <Stack direction="row" alignItems="center">
                        <Avatar
                          src={item.requested_by_image || undefined}
                          alt={requester}
                          sx={avatarSx}
                        >
                          {requester.charAt(0)}
                        </Avatar>
                        <Typography variant="body2" noWrap>
                          {requester}
                        </Typography>
                      </Stack>
                    </TableCell>
                    <TableCell>{formatWhen(item.requested_at)}</TableCell>
                    <TableCell>{capacityLabel(item.current_capacity)}</TableCell>
                    <TableCell>
                      {capacityLabel(item.requested_capacity)}
                    </TableCell>
                    <TableCell sx={{ maxWidth: 280 }}>
                      <Tooltip
                        title={item.note || ""}
                        disableHoverListener={!item.note}
                      >
                        <Typography variant="body2" noWrap>
                          {item.note || "—"}
                        </Typography>
                      </Tooltip>
                      {item.reject_reason ? (
                        <Tooltip title={item.reject_reason}>
                          <Typography
                            noWrap
                            sx={{ fontSize: "0.78rem", color: "error.main" }}
                          >
                            Rejection: {item.reject_reason}
                          </Typography>
                        </Tooltip>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <Box
                        component="span"
                        sx={{
                          ...statusBadgeSx(meta.tone),
                          textTransform: "capitalize",
                        }}
                      >
                        {status === "other"
                          ? item.status_text || meta.label
                          : meta.label}
                      </Box>
                    </TableCell>
                    <TableCell>
                      {reviewer ? (
                        <Stack direction="row" alignItems="center">
                          <Avatar
                            src={reviewerImage || undefined}
                            alt={reviewer}
                            sx={avatarSx}
                          >
                            {reviewer.charAt(0)}
                          </Avatar>
                          <Box minWidth={0}>
                            <Typography variant="body2" noWrap>
                              {reviewer}
                            </Typography>
                            <Typography variant="subtitle1" noWrap>
                              {formatWhen(reviewedAt)}
                            </Typography>
                          </Box>
                        </Stack>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell>
                      <ReviewButton
                        pending={pending && isAdmin}
                        onClick={() => setReviewId(item.request_id)}
                      />
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Divider />
      <PaginationFooter
        page={page}
        pageSize={pageSize}
        totalRows={visibleRows.length}
        visibleRows={pageRows.length}
        pageCount={pageCount}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(0);
        }}
      />

      <ReviewRequestModal
        open={Boolean(review)}
        onClose={() => setReviewId(null)}
        rows={review ? reviewRows(review) : []}
        canDecide={Boolean(review && isAdmin && statusKeyOf(review) === "pending")}
        rejectNote="required"
        busy={review && actionId === review.request_id ? actionType : null}
        onApprove={() => {
          if (review) return runAction(review.request_id, "approve");
        }}
        onReject={(reason) => {
          if (review) return runAction(review.request_id, "reject", reason);
        }}
      />
    </Box>
  );
};

export default ProjectCapacityRequests;
