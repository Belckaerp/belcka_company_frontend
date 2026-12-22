"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import {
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
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  IconCheck,
  IconCircleCheck,
  IconClockStop,
  IconCurrentLocation,
  IconExternalLink,
  IconFileText,
  IconInfoCircle,
  IconMapPin,
  IconSparkles,
  IconX,
} from "@tabler/icons-react";
import { format, isValid, parse } from "date-fns";

import api from "@/utils/axios";
import { EvidenceFile } from "@/app/components/common/EvidenceFilesDrawer";
import { orderBillingDiffs, prepareDisplayDiffs } from "@/utils/diffDisplay";
import {
  REQUEST_MESSAGE_TRANSLATION_KEYS,
  formatRequestedOn,
  getRequestHref,
  getStatusKey,
  isBillingInfoRequest,
  isPendingRequest,
  needsRejectReason,
  rejectTakesReason,
} from "@/app/components/apps/requests/requestUtils";

// Review modal of the Requests list (as HR › Approvals' "Review request"): the request's key / value rows, then the
// per-type content the old detail pane showed (changes, evidence, AI verification, worklog system info),
// with Reject / Approve at the bottom while the request is pending.

const LINE = "#e0e3e6";
const TEXT = "#11142d";
const MUTED = "#777e89";

/* ------------------------------ Modules ------------------------------ */

// Requests carry no module, so each type is placed in the module it belongs to (client's "All modules" filter).
export const MODULE_ORDER = [
  "Time Tracking",
  "HR",
  "Bookkeeper",
  "Commercial",
  "Procurement",
  "Admin General",
  "Other",
];

const TYPE_MODULE: Record<string, string> = {
  worklog: "Time Tracking",
  "work log": "Time Tracking",
  timesheet: "Time Tracking",
  penalty: "Time Tracking",
  "penalty appeal": "Time Tracking",
  shift: "Time Tracking",
  adjustment: "Time Tracking",
  "user checklog": "Time Tracking",
  zone: "Time Tracking",
  "zone group": "Time Tracking",
  leave: "HR",
  holiday: "HR",
  user: "HR",
  "user account": "HR",
  certificates: "HR",
  "billing info": "Bookkeeper",
  rate: "Bookkeeper",
  trade: "Bookkeeper",
  company: "Bookkeeper",
  comapny: "Bookkeeper",
  payslip: "Bookkeeper",
  expense: "Bookkeeper",
  "bookkeeper invoice": "Bookkeeper",
  project: "Commercial",
  "project capacity": "Commercial",
  "weekend work": "Commercial",
  pricework: "Commercial",
  task: "Commercial",
  "purchase order": "Procurement",
  order: "Procurement",
  stock: "Procurement",
  store: "Procurement",
  supplier: "Procurement",
  "supplier product": "Procurement",
  product: "Procurement",
  "internal product": "Procurement",
  "hired product": "Procurement",
  category: "Procurement",
  "po invoice": "Procurement",
  "po collect": "Procurement",
  team: "Admin General",
  "team cap increase": "Admin General",
  "team trade member limits": "Admin General",
  "user group": "Admin General",
  permission: "Admin General",
  "company permission": "Admin General",
  "system permission": "Admin General",
};

export const getRequestModule = (typeName?: string | null) =>
  TYPE_MODULE[String(typeName || "").trim().toLowerCase()] ?? "Other";

/* ------------------------------ Dates ------------------------------ */

const toDate = (value?: string | null) => {
  if (!value) return null;
  const v = String(value);
  const d = /^\d{2}\/\d{2}\/\d{4}$/.test(v)
    ? parse(v, "dd/MM/yyyy", new Date())
    : new Date(v.length === 10 ? `${v}T00:00:00` : v);
  return isValid(d) ? d : null;
};

// "Until": end of a temporary cap, of a timesheet week, or the last weekend-work day ("-" when the request has none).
export const getUntilText = (work: any) => {
  const raw =
    work?.cap_end_date ??
    work?.week_end ??
    (Array.isArray(work?.dates) && work.dates.length ? work.dates[work.dates.length - 1] : null);
  const d = toDate(typeof raw === "object" && raw ? (raw.date ?? null) : raw);
  return d ? format(d, "d MMMM yyyy") : "-";
};

/* ------------------------------ Status badge ------------------------------ */

// Same soft badge as HR › Approvals.
const BADGE: Record<string, { bg: string; color: string }> = {
  pending: { bg: "#fff0d4", color: "#956208" },
  approved: { bg: "#e3f2e9", color: "#30775b" },
  rejected: { bg: "#fae6e9", color: "#b74653" },
};

export function StatusPill({ work }: { work: any }) {
  const { t } = useTranslation();
  const key = isPendingRequest(work) ? "pending" : getStatusKey(work);
  const tone = BADGE[key] ?? { bg: "#eef0f2", color: "#5a6169" };
  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        borderRadius: "5px",
        px: 1,
        py: 0.5,
        fontSize: "0.77rem",
        fontWeight: 600,
        whiteSpace: "nowrap",
        textTransform: "capitalize",
        bgcolor: tone.bg,
        color: tone.color,
      }}
    >
      {t(work?.status_text || key)}
    </Box>
  );
}

/* ------------------------------ Blocks ------------------------------ */

const IMAGE_EXT = ["jpg", "jpeg", "png", "webp", "gif", "heic"];
const isImageFile = (file: EvidenceFile) =>
  IMAGE_EXT.includes(file.image_url.split("?")[0].split(".").pop()?.toLowerCase() ?? "");

// Placeholder rows for the AI Verification card (no backend yet, shown disabled).
const AI_CHECKS = ["AI-generated image check", "Image metadata (date, device)", "Duplicate check (used before)"];

// A block in the modal: 1px grey border, 9px corners, title on the left and an optional action on the right.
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
    <Box sx={{ border: `1px solid ${LINE}`, borderRadius: "9px", bgcolor: "#fff", p: "14px 16px", ...sx }}>
      <Box display="flex" alignItems="center" justifyContent="space-between" gap={1} mb="10px">
        <Typography component="div" sx={{ fontSize: ".92rem", fontWeight: 600, color: TEXT, display: "flex", alignItems: "center", gap: "6px" }}>
          {title}
        </Typography>
        {action}
      </Box>
      {children}
    </Box>
  );
}

// Requests tied to a worklog: they get the System Information card.
const SYSTEM_INFO_TABLES = ["user_worklogs", "penalty_details", "penalty_appeals"];
const hasSystemInfo = (work: any) => SYSTEM_INFO_TABLES.includes(String(work?.table_name || "").toLowerCase());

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
    <Box display="flex" alignItems="center" justifyContent="space-between" gap={1.5} py={0.75}>
      <Box display="flex" alignItems="center" gap={1} color={MUTED} minWidth={0}>
        {icon}
        <Typography variant="body2" color="text.secondary" noWrap>
          {label}
        </Typography>
      </Box>
      <Tooltip title={hint || ""} placement="top" disableHoverListener={!hint}>
        <Box display="flex" alignItems="center" gap={0.75} flexShrink={0}>
          <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: color }} />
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
      .get("requests/worklog-system-info", { params: { request_log_id: requestId } })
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
        <>
          <IconInfoCircle size={17} />
          {t("System Information")}
        </>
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
            value={info.penalty.total_minutes > 0 ? `${info.penalty.total_minutes} ${t("min")}` : t("None")}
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

/* ------------------------------ Modal ------------------------------ */

export const translateRequestText = (t: (key: string) => string, value?: string | null) =>
  value ? REQUEST_MESSAGE_TRANSLATION_KEYS.reduce((message, key) => message.replaceAll(key, t(key)), value) : "";

type Props = {
  work: any | null;
  onClose: () => void;
  onAction: (work: any, action: "approve" | "reject", reason?: string) => void;
  actioningType: "approve" | "reject" | null;
  onOpenEvidence: (work: any) => void;
};

// Same modal as HR › Approvals' "Review request": grey label column with the value beside it, an optional note,
// Reject (red outlined) and Approve (primary, check icon). The request's own content follows the rows.
const RequestReviewModal: React.FC<Props> = ({ work, onClose, onAction, actioningType, onOpenEvidence }) => {
  const { t } = useTranslation();
  const [note, setNote] = useState("");

  // A fresh note for every request opened.
  useEffect(() => setNote(""), [work?.id]);

  if (!work) return null;

  const href = getRequestHref(work);
  const diffs = prepareDisplayDiffs(isBillingInfoRequest(work) ? orderBillingDiffs(work.diff_data) : work.diff_data);
  const files: EvidenceFile[] = work.files ?? [];
  const canAct = isPendingRequest(work) && work.can_approve !== false;
  const isRejected = getStatusKey(work) === "rejected";
  // Holiday (leave) requests don't carry evidence, so hide that section.
  const isLeaveRequest = work.leave_id != null;
  const busy = Boolean(actioningType);
  // The note is the rejection reason: only the generic request API stores one; billing info and capacity need it.
  const showNote = canAct && rejectTakesReason(work);
  const reasonRequired = needsRejectReason(work);

  const reject = () => {
    if (reasonRequired && !note.trim()) {
      toast.error(t("Please add a reason for rejecting this request."));
      return;
    }
    onAction(work, "reject", note.trim() || undefined);
  };

  // Key / value rows: 120px grey label, value beside it.
  const rows: [string, React.ReactNode][] = [
    [t("Employee"), work.user_name || "—"],
    [t("Module"), t(getRequestModule(work.type_name))],
    [t("Type"), `${t(work.type_name || "—")} · #REQ-${work.id}`],
    [t("Request"), translateRequestText(t, work.message) || "—"],
    ...(work.project_name ? ([[t("Project"), work.project_name]] as [string, React.ReactNode][]) : []),
    [t("Date"), formatRequestedOn(work.date_added) || "—"],
    [t("Until"), getUntilText(work)],
    ...(work.date ? ([[t("Submitted"), work.date]] as [string, React.ReactNode][]) : []),
    [t("Status"), <StatusPill key="status" work={work} />],
    [t("Details"), work.request_note || "—"],
    ...(!isPendingRequest(work) && work.action_by
      ? ([[isRejected ? t("Rejected by") : t("Approved by"), work.action_by]] as [string, React.ReactNode][])
      : []),
    ...(isRejected && work.reject_reason
      ? ([[t("Rejection note"), <Box key="reason" component="span" sx={{ color: "#b74653" }}>{work.reject_reason}</Box>]] as [
          string,
          React.ReactNode,
        ][])
      : []),
  ];

  return (
    <Dialog open onClose={() => !busy && onClose()} fullWidth maxWidth="sm" PaperProps={{ sx: { maxWidth: 720 } }}>
      <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        {t("Review request")}
        <IconButton size="small" onClick={onClose} disabled={busy} aria-label={t("Close")}>
          <IconX size={18} />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Box
          component="dl"
          sx={{
            display: "grid",
            gridTemplateColumns: "120px minmax(0, 1fr)",
            rowGap: 1.25,
            columnGap: 2,
            m: 0,
            fontSize: "0.88rem",
            "& dt": { color: "text.secondary" },
            "& dd": { m: 0, overflowWrap: "anywhere", whiteSpace: "pre-wrap" },
          }}
        >
          {rows.map(([label, value]) => (
            <React.Fragment key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </React.Fragment>
          ))}
        </Box>
        {showNote && (
          <TextField
            fullWidth
            multiline
            minRows={2}
            sx={{ mt: 2 }}
            label={reasonRequired ? t("Note (required to reject)") : t("Note (optional)")}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        )}

        {/* The request's own content (as the old detail pane): changes, evidence, system info, AI verification */}
        <Stack spacing={2} mt={2.5}>
          <SectionCard title={t("Changes")}>
            {diffs.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                {t("No changes to compare.")}
              </Typography>
            ) : (
              <Box sx={{ borderRadius: "8px", border: `1px solid ${LINE}`, overflow: "hidden" }}>
                <Box
                  display="grid"
                  gridTemplateColumns="minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1fr)"
                  sx={{ bgcolor: "#f3f5f6", px: 1.5, py: 1 }}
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
                      sx={{ px: 1.5, py: 1, borderTop: `1px solid ${LINE}` }}
                    >
                      <Typography variant="body2" color="text.secondary" sx={{ textTransform: "capitalize" }}>
                        {t(diff.label)}
                      </Typography>
                      {diff.old != null ? (
                        <Typography
                          variant="body2"
                          fontWeight={500}
                          sx={{ color: changed ? "#C62828" : "text.primary", wordBreak: "break-word" }}
                        >
                          {String(diff.old)}
                        </Typography>
                      ) : (
                        // Field was empty before this request.
                        <Typography variant="body2" color="text.disabled" fontStyle="italic">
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
                          {changed ? String(diff.new) : diff.old != null ? String(diff.old) : "—"}
                        </Typography>
                      </Box>
                    </Box>
                  );
                })}
              </Box>
            )}
          </SectionCard>

          {!isLeaveRequest && (
            <SectionCard
              title={`${t("Evidence")} (${files.length})`}
              action={
                files.length > 0 && (
                  <Button size="small" onClick={() => onOpenEvidence(work)} sx={{ textTransform: "none", minHeight: 0, py: "2px" }}>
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
                <Box display="grid" gridTemplateColumns={{ xs: "repeat(3, minmax(0, 1fr))", sm: "repeat(6, minmax(0, 1fr))" }} gap={1}>
                  {files.slice(0, 6).map((file) => (
                    <ButtonBase
                      key={file.id}
                      onClick={() => onOpenEvidence(work)}
                      sx={{
                        aspectRatio: "4 / 3",
                        borderRadius: "8px",
                        overflow: "hidden",
                        border: `1px solid ${LINE}`,
                        bgcolor: "#f3f5f6",
                        color: "text.secondary",
                      }}
                    >
                      {isImageFile(file) ? (
                        <Box
                          component="img"
                          src={file.thumb_url || file.image_url}
                          alt=""
                          loading="lazy"
                          sx={{ width: "100%", height: "100%", objectFit: "cover" }}
                        />
                      ) : (
                        <IconFileText size={26} stroke={1.5} />
                      )}
                    </ButtonBase>
                  ))}
                </Box>
              )}
            </SectionCard>
          )}

          {hasSystemInfo(work) && <WorklogSystemInfoCard requestId={work.id} />}

          {/* AI Verification: design only for now, no logic behind it yet. */}
          <SectionCard
            title={
              <>
                <IconSparkles size={17} />
                {t("AI Verification")}
              </>
            }
            action={<Chip size="small" label={t("Coming soon")} sx={{ height: 22, fontSize: 11, fontWeight: 500 }} />}
            sx={{ opacity: 0.55, pointerEvents: "none", userSelect: "none", bgcolor: "#fafbfb" }}
          >
            {AI_CHECKS.map((label) => (
              <Box key={label} display="flex" alignItems="center" justifyContent="space-between" gap={1} py={0.5}>
                <Box display="flex" alignItems="center" gap={1} color="text.secondary">
                  <IconCircleCheck size={18} />
                  <Typography variant="body2">{t(label)}</Typography>
                </Box>
                <Typography variant="body2" color="text.secondary">
                  —
                </Typography>
              </Box>
            ))}
          </SectionCard>
        </Stack>
      </DialogContent>
      <DialogActions>
        {href && (
          <Button component={Link} href={href} startIcon={<IconExternalLink size={16} />} sx={{ mr: "auto", textTransform: "none" }}>
            {t("Open in module")}
          </Button>
        )}
        {canAct ? (
          <>
            <Button
              variant="outlined"
              color="error"
              disabled={busy}
              startIcon={actioningType === "reject" ? <CircularProgress size={14} color="inherit" /> : <IconX size={15} />}
              onClick={reject}
            >
              {t("Reject")}
            </Button>
            <Button
              variant="contained"
              disabled={busy}
              startIcon={actioningType === "approve" ? <CircularProgress size={14} color="inherit" /> : <IconCheck size={16} />}
              onClick={() => onAction(work, "approve")}
            >
              {t("Approve")}
            </Button>
          </>
        ) : (
          <Button variant="outlined" onClick={onClose}>
            {t("Close")}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default RequestReviewModal;
