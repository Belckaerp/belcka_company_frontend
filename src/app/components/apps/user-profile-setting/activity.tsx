"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Box,
  Typography,
  Avatar,
  CircularProgress,
  Chip,
  Button,
  Dialog,
  DialogTitle,
  IconButton,
  DialogContent,
  DialogActions,
  Autocomplete,
  TextField,
  Checkbox,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from "@mui/material";
import {
  IconUsers,
  IconShoppingCart,
  IconClock,
  IconAlertCircle,
  IconEye,
  IconCoinRupee,
  IconUsersPlus,
  IconFilter,
  IconX,
  IconReceipt,
} from "@tabler/icons-react";
import { Stack } from "@mui/system";
import api from "@/utils/axios";
import { presentOptions, useVisibleFilterOptions } from "@/utils/uniqueFilterOptions";
import { userFilterOptions } from "@/utils/userSearch";
import {
  PaginationFooter,
  DEFAULT_PAGE_SIZE,
} from "@/app/components/common/TablePaginationFooter";
import toast from "react-hot-toast";
import { endOfMonth, format, startOfMonth } from "date-fns";
import DateRangePickerBox, { TOOLBAR_DATE_FIELD_SX } from "@/app/components/common/DateRangePickerBox";
import DiffChanges from "@/app/components/common/DiffChanges";
import {
  BILLING_FIELD_ORDER,
  DiffEntry,
  fallbackDiffsFromPayload,
} from "@/utils/diffDisplay";

// Bank/billing changes are listed in the billing form order, as on the Requests page.
const sortBillingDiffs = (diffs: DiffEntry[]): DiffEntry[] => {
  const rank = (key: string) => {
    const i = BILLING_FIELD_ORDER.indexOf(key);
    return i === -1 ? BILLING_FIELD_ORDER.length : i;
  };
  return diffs
    .map((diff, index) => ({ diff, index }))
    .sort((a, b) => rank(a.diff?.key) - rank(b.diff?.key) || a.index - b.index)
    .map(({ diff }) => diff);
};
import { useTranslation } from "react-i18next";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Actor {
  id: number;
  name: string;
  image: string | null;
}

interface ActivityItem {
  id: number;
  title: string;
  module: string;
  record_id: number | null;
  note: string | null;
  old_data?: any;
  new_data?: any;
  date_of_action: string;
  created_at: string;
  date?: string;
  time: string;
  company: { id: number; name: string; image: string | null } | null;
  added_by: Actor | null;
  edited_by: Actor | null;
  deleted_by?: Actor | null;
  diffs?: { key: string; old: any; new: any }[];
}

type ActorRole =
  | "added by"
  | "edited by"
  | "requested by"
  | "approved by"
  | "rejected by";

type UserFilters = {
  status: string[];
  type: string[];
};

const getActivityActor = (
  item: ActivityItem,
): { actor: Actor | null; role: ActorRole } => {
  const title = (item.title || "").toLowerCase();
  const isApproved = /approved by|has been approved|\bis approved\b/.test(
    title,
  );
  const isRejected = /rejected by|has been rejected|\bis rejected\b/.test(
    title,
  );
  const isRequested = /^requested\b|requested to\b/.test(title);

  if (isRejected) {
    return {
      actor: item.deleted_by || item.edited_by || item.added_by,
      role: "rejected by",
    };
  }

  if (isApproved) {
    return {
      actor: item.added_by || item.edited_by,
      role: "approved by",
    };
  }

  if (isRequested) {
    return {
      actor: item.edited_by || item.added_by,
      role: "requested by",
    };
  }

  if (item.edited_by) {
    return { actor: item.edited_by, role: "edited by" };
  }

  if (item.added_by) {
    return { actor: item.added_by, role: "added by" };
  }

  return { actor: null, role: "added by" };
};

interface ActivityGroup {
  label: string;
  date: string;
  items: ActivityItem[];
}

interface ActivityInfo {
  total: number;
  activities: ActivityItem[] | ActivityGroup[];
  start?: string | null;
  end?: string | null;
}

interface UserActivityProps {
  companyId: number;
  userId: number;
  active: boolean;
  isRemoveUser?: boolean;
  isArchivedUser?: boolean;
}

// ─── Module config ────────────────────────────────────────────────────────────

type ModuleCfg = {
  label: string;
  icon: React.ElementType;
  chipBg: string;
  chipColor: string;
  chipBorder: string;
  dotBg: string;
  dotColor: string;
};

const MODULE_CONFIG: Record<string, ModuleCfg> = {
  users: {
    label: "User",
    icon: IconUsers,
    chipBg: "#EEF2FF",
    chipColor: "#4338CA",
    chipBorder: "#C7D2FE",
    dotBg: "#EEF2FF",
    dotColor: "#4338CA",
  },
  user_companies: {
    label: "Rate",
    icon: IconCoinRupee,
    chipBg: "#EEF2FF",
    chipColor: "#125018ff",
    chipBorder: "#cbfec7ff",
    dotBg: "#EEF2FF",
    dotColor: "#125018ff",
  },
  employee_orders: {
    label: "Orders",
    icon: IconShoppingCart,
    chipBg: "#FFF7ED",
    chipColor: "#C2410C",
    chipBorder: "#FED7AA",
    dotBg: "#FFF7ED",
    dotColor: "#C2410C",
  },
  user_worklogs: {
    label: "Worklogs",
    icon: IconClock,
    chipBg: "#F0FDF4",
    chipColor: "#15803D",
    chipBorder: "#BBF7D0",
    dotBg: "#F0FDF4",
    dotColor: "#15803D",
  },
  teams: {
    label: "Team",
    icon: IconUsersPlus,
    chipBg: "#F0FDF4",
    chipColor: "#9333EA",
    chipBorder: "#E9D5FF",
    dotBg: "#FDF4FF",
    dotColor: "#9333EA",
  },
  billing_infos: {
    label: "Billing Info",
    icon: IconReceipt,
    chipBg: "#f4fff7ff",
    chipColor: "#2E7D32",
    chipBorder: "#d5ffdeff",
    dotBg: "#f4fff4ff",
    dotColor: "#2E7D32",
  },
};

const FALLBACK_MODULE: ModuleCfg = {
  label: "Activity",
  icon: IconEye,
  chipBg: "#F1F5F9",
  chipColor: "#475569",
  chipBorder: "#CBD5E1",
  dotBg: "#F1F5F9",
  dotColor: "#475569",
};

// ─── Helpers ──────────────────────────────────────────────────────────────

const getInitials = (name: string): string =>
  name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

const flattenActivities = (
  activities?: ActivityItem[] | ActivityGroup[] | null,
): ActivityItem[] => {
  if (!Array.isArray(activities) || activities.length === 0) return [];
  if ("items" in (activities[0] as ActivityGroup)) {
    return (activities as ActivityGroup[]).flatMap(
      (group) => group.items || [],
    );
  }
  return activities as ActivityItem[];
};

const activityTableSx = {
  minWidth: 720,
  "& .MuiTableCell-root": {
    fontSize: 12,
    py: 1,
    px: { xs: 1, md: 1.25 },
    borderColor: "#EEF2F7",
    verticalAlign: "top",
  },
  "& .MuiTableCell-head": {
    fontWeight: 500,
    color: "text.secondary",
    fontSize: 11,
    letterSpacing: 0.3,
    bgcolor: "#F8FAFC",
    whiteSpace: "nowrap",
    zIndex: 3,
  },
};

const ActorCell: React.FC<{ actor: Actor; role: ActorRole }> = ({
  actor,
  role,
}) => {
  const isEdit = role === "edited by";
  const isRequested = role === "requested by";
  const isApproved = role === "approved by";
  const isRejected = role === "rejected by";
  return (
    <Box display="flex" alignItems="center" gap={0.75} minWidth={0}>
      <Avatar
        sx={{
          width: 22,
          height: 22,
          fontSize: 9,
          fontWeight: 500,
          flexShrink: 0,
          bgcolor: isRejected
            ? "#FEE2E2"
            : isApproved
              ? "#DCFCE7"
              : isRequested || isEdit
                ? "#FEF9C3"
                : "#DBEAFE",
          color: isRejected
            ? "#991B1B"
            : isApproved
              ? "#166534"
              : isRequested || isEdit
                ? "#92400E"
                : "#1E40AF",
        }}
      >
        {getInitials(actor.name)}
      </Avatar>
      {/* One line, so the row stays as short as the others. */}
      <Typography fontSize="0.8125rem" color="text.primary" noWrap minWidth={0}>
        <Box component="span" color="text.secondary">
          {role}{" "}
        </Box>
        {actor.name}
      </Typography>
    </Box>
  );
};

const userCompanyTypeLabel = (item: ActivityItem): string => {
  const oldData = item.old_data ?? {};
  const newData = item.new_data ?? {};
  const has = (key: string) =>
    Object.prototype.hasOwnProperty.call(newData, key);
  const changed = (key: string) =>
    has(key) && JSON.stringify(oldData[key]) !== JSON.stringify(newData[key]);
  const trade = has("rate_trade") || ["trade_id", "trade_name", "trade"].some(has);
  const rate =
    has("rate_trade") ||
    ["net_rate_perday", "net_rate_perhour", "rate"].some(changed);
  if (trade && rate) return "Trade & Rate";
  if (trade) return "Trade";
  if (rate) return "Rate";
  if (changed("permission_set_id")) return "Permission set";
  if (changed("user_role_id")) return "Role";
  const title = (item.title ?? "").trim().toLowerCase();
  if (title.startsWith("trade and rate")) return "Trade & Rate";
  if (title.startsWith("trade")) return "Trade";
  return MODULE_CONFIG.user_companies.label;
};

const TypeChip: React.FC<{ item: ActivityItem }> = ({ item }) => {
  const { t } = useTranslation();
  const mc = MODULE_CONFIG[item.module] ?? FALLBACK_MODULE;
  const label =
    item.module === "user_companies" ? userCompanyTypeLabel(item) : mc.label;
  return (
    <Chip
      label={t(label)}
      size="small"
      sx={{
        height: 18,
        fontSize: 10,
        fontWeight: 500,
        bgcolor: mc.chipBg,
        color: mc.chipColor,
        border: `0.5px solid ${mc.chipBorder}`,
        borderRadius: "4px",
        letterSpacing: 0.2,
      }}
    />
  );
};

// ─── Empty State ──────────────────────────────────────────────────────────────

const EmptyState: React.FC = () => {
  const { t } = useTranslation();

  return (
    <Box
      display="flex"
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
      height="60%"
      gap={1.5}
      minHeight={300}
    >
      <Box
        sx={{
          width: 52,
          height: 52,
          borderRadius: "50%",
          bgcolor: "action.hover",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <IconAlertCircle size={24} color="#94a3b8" />
      </Box>
      <Typography fontWeight={500} fontSize="0.875rem" color="text.secondary">
        {t("No activity found")}
      </Typography>
    </Box>
  );
};

// Type filter value → activity `module` (as the server maps it).
const TYPE_MODULES: Record<string, string> = {
  User: "users",
  "Billing info": "billing_infos",
  "Company Rate": "user_companies",
  Team: "teams",
  Penalty: "penalty_details",
};

const DEFAULT_USER_FILTERS: UserFilters = {
  type: [],
  status: [],
};

// ─── Main Component ───────────────────────────────────────────────────────────
const UserActivity: React.FC<UserActivityProps> = ({
  companyId,
  userId,
  active,
  isRemoveUser = false,
  isArchivedUser = false,
}) => {
  const [loading, setLoading] = useState(false);
  const [info, setInfo] = useState<ActivityInfo | null>(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(DEFAULT_PAGE_SIZE);
  const [totalItems, setTotalItems] = useState(0);
  const [startDate, setStartDate] = useState<Date | null>(() => startOfMonth(new Date()));
  const [endDate, setEndDate] = useState<Date | null>(() => endOfMonth(new Date()));

  const [filters, setFilters] = useState<UserFilters>(DEFAULT_USER_FILTERS);
  const [tempFilters, setTempFilters] = useState(filters);
  const [open, setOpen] = useState(false);
  const { t } = useTranslation();
  const status = [
    { id: "Pending Approval", name: "Pending Approval" },
    { id: "Approved", name: "Approved" },
    { id: "Rejected", name: "Rejected" },
  ];
  const types = [
    { id: "User", name: "Personal Info" },
    { id: "Billing info", name: "Billing info" },
    { id: "Company Rate", name: "Company Rate" },
    { id: "Team", name: "Team" },
    // { id: "Penalty", name: "Penalty" }
  ];

  const fetchActivity = useCallback(async () => {
    if (!userId || !companyId) return;
    setLoading(true);
    try {
      const res = await api.get("user/get-activity", {
        params: {
          user_id: Number(userId),
          is_web: true,
          company_id: Number(companyId),
          page: page + 1,
          limit: rowsPerPage,
          get_diffs: 1,
          ...(startDate && endDate
            ? {
                start_date: format(startDate, "dd/MM/yyyy"),
                end_date: format(endDate, "dd/MM/yyyy"),
              }
            : {}),
          ...(filters.type.length > 0 ? { types: filters.type.join(",") } : {}),
          ...(filters.status.length > 0
            ? { statuses: filters.status.join(",") }
            : {}),
          ...(isRemoveUser ? { is_remove_user: 1 } : {}),
          ...(isArchivedUser ? { is_archived_user: 1 } : {}),
        },
      });
      if (res.data?.IsSuccess) {
        setInfo(res.data.info ?? null);
        setTotalItems(
          Number(res.data?.data?.totalItems ?? res.data?.info?.total ?? 0),
        );
      } else {
        toast.error(res.data?.message || "Failed to load activity");
      }
    } catch {
      toast.error("Failed to load activity");
    } finally {
      setLoading(false);
    }
  }, [
    userId,
    companyId,
    isRemoveUser,
    isArchivedUser,
    filters,
    page,
    rowsPerPage,
    startDate,
    endDate,
  ]);

  useEffect(() => {
    if (!userId || !active) return;
    fetchActivity();
  }, [active, userId, fetchActivity]);

  const rows = flattenActivities(info?.activities);
  const total = totalItems || info?.total || 0;

  // Status / Type filters only offer the values present in the loaded activity.
  const activityFiltersActive = filters.type.length > 0 || filters.status.length > 0;
  const statusOptions = useVisibleFilterOptions(
    presentOptions(status, rows, (o) => o.id, (r) => {
      const title = String(r.title ?? "").toLowerCase();
      if (title.includes("approved")) return "Approved";
      if (title.includes("rejected")) return "Rejected";
      if (title.includes("requested")) return "Pending Approval";
      return "";
    }),
    activityFiltersActive,
  );
  const typeOptions = useVisibleFilterOptions(
    presentOptions(types, rows, (o) => TYPE_MODULES[o.id], (r) => r.module),
    activityFiltersActive,
  );

  const handleFilterValueChange = (key: keyof UserFilters, value: string[]) => {
    setTempFilters((prev) => ({
      ...prev,
      [key]: value.map(String).filter(Boolean),
    }));
  };

  const normalizeUserFilters = (
    filters?: Partial<Record<keyof UserFilters, string | string[]>>,
  ): UserFilters => {
    const normalizeValue = (value?: string | string[]) => {
      const values = Array.isArray(value) ? value : value ? [value] : [];
      return values.filter((item) => item && item !== "All");
    };

    return {
      type: normalizeValue(filters?.type),
      status: normalizeValue(filters?.status),
    };
  };

  const renderFilterSelect = (
    label: string,
    key: keyof UserFilters,
    options: any[],
    showAvatar = false,
  ) => {
    const value = tempFilters[key];
    const selectedOptions = options.filter((option) =>
      value.includes(String(option.id)),
    );
    const allSelected =
      options.length > 0 &&
      options.every((option) => value.includes(String(option.id)));

    return (
      <Stack
        direction="row"
        spacing={0}
        alignItems="stretch"
        sx={{ width: "100%", minWidth: 0 }}
      >
        <Autocomplete
          multiple
          disableCloseOnSelect
          options={options}
          value={selectedOptions}
          getOptionLabel={(option) =>
            option.user_code
              ? `${option.name} (${option.user_code})`
              : option.name
          }
          isOptionEqualToValue={(option, selectedOption) =>
            String(option.id) === String(selectedOption.id)
          }
          filterOptions={userFilterOptions}
          onChange={(_, selected) => {
            handleFilterValueChange(
              key,
              selected.map((option) => String(option.id)),
            );
          }}
          renderTags={(tagValue, getTagProps) =>
            tagValue.map((option, index) => {
              const { key: chipKey, ...tagProps } = getTagProps({ index });

              return (
                <Chip
                  key={chipKey}
                  label={option.name}
                  color="primary"
                  size="small"
                  {...tagProps}
                  sx={{
                    borderRadius: "4px",
                    "& .MuiChip-deleteIcon": {
                      color: "rgba(255,255,255,0.85)",
                      "&:hover": { color: "#fff" },
                    },
                  }}
                />
              );
            })
          }
          renderOption={(props, option, { selected }) => {
            const { key: optionKey, ...optionProps } = props;

            return (
              <Box
                component="li"
                key={optionKey}
                {...optionProps}
                sx={{
                  color: selected ? "#fff" : "inherit",
                  bgcolor: selected ? "#0b57d0 !important" : "transparent",
                  "&.Mui-focused": {
                    bgcolor: selected ? "#0b57d0 !important" : "#f5f5f5",
                  },
                }}
              >
                <Box
                  display="flex"
                  alignItems="center"
                  gap={1.5}
                  minWidth={0}
                  width="100%"
                >
                  {showAvatar && (
                    <Avatar
                      src={
                        option.user_thumb_image ||
                        option.user_image ||
                        undefined
                      }
                      alt={option.name}
                      sx={{ width: 32, height: 32, fontSize: "0.875rem" }}
                    >
                      {option.name?.[0]?.toUpperCase()}
                    </Avatar>
                  )}
                  <Typography
                    component="span"
                    variant="body1"
                    className="f-14"
                    sx={{
                      flex: 1,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {option.name}
                    {option.user_code ? ` (${option.user_code})` : ""}
                  </Typography>
                  {selected && (
                    <Typography
                      component="span"
                      sx={{ fontSize: 16, lineHeight: 1 }}
                    >
                      ✓
                    </Typography>
                  )}
                </Box>
              </Box>
            );
          }}
          noOptionsText={t("filter.noOptionsFound", {
            label: label.toLowerCase(),
          })}
          slotProps={{
            paper: {
              sx: {
                mt: 1,
                boxShadow: "0 10px 30px rgba(0,0,0,0.12)",
              },
            },
            listbox: {
              sx: {
                maxHeight: 360,
                py: 0,
                "& .MuiAutocomplete-option": {
                  minHeight: 36,
                },
              },
            },
          }}
          renderInput={(params) => (
            <TextField
              {...params}
              placeholder={selectedOptions.length ? "" : label}
              size="small"
            />
          )}
          sx={{
            flex: 1,
            minWidth: 0,
            "& .MuiOutlinedInput-root": {
              minHeight: 36,
              alignItems: "center",
              borderTopRightRadius: 0,
              borderBottomRightRadius: 0,
              "& fieldset": { borderColor: "#e0e0e0" },
              "&:hover fieldset": { borderColor: "#0d5ef4" },
              "&.Mui-focused fieldset": { borderColor: "#0d5ef4" },
            },
          }}
        />
        <Box
          onClick={() => {
            const allOptionValues = options.map((option) => String(option.id));
            handleFilterValueChange(key, allSelected ? [] : allOptionValues);
          }}
          sx={{
            width: { xs: 100, sm: 110 },
            minHeight: 36,
            display: "flex",
            alignItems: "center",
            gap: 1.5,
            px: 2,
            border: "1px solid",
            borderColor:
              allSelected || value.length > 0 ? "#0d5ef4" : "#e0e0e0",
            borderLeft: 0,
            borderTopLeftRadius: 0,
            borderBottomLeftRadius: 0,
            borderTopRightRadius: "6px",
            borderBottomRightRadius: "6px",
            cursor: "pointer",
            color: "#6b687d",
            userSelect: "none",
            transition: "border-color 150ms ease",
            "&:hover": {
              borderColor: "#0d5ef4",
            },
          }}
        >
          <Checkbox
            checked={allSelected}
            indeterminate={!allSelected && value.length > 0}
            size="small"
            sx={{
              p: 0,
              pointerEvents: "none",
            }}
          />
          <Typography component="span" className="f-14">
            {t("All")}
          </Typography>
        </Box>
      </Stack>
    );
  };

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "80vh",
        overflow: "hidden",
      }}
    >
      {/* ── Top bar ── */}
      <Box
        sx={{
          px: 2,
          py: 1,
          bgcolor: "background.paper",
          borderBottom: "0.5px solid",
          borderColor: "divider",
          flexShrink: 0,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 1,
          flexWrap: "wrap",
        }}
      >
        <DateRangePickerBox
          from={startDate}
          to={endDate}
          onChange={(range) => {
            if (range.from && range.to) {
              setStartDate(range.from);
              setEndDate(range.to);
              setPage(0);
            }
          }}
          buttonLabelAlign="left"
          buttonMinWidth={0}
          buttonSx={TOOLBAR_DATE_FIELD_SX}
        />
        <Button
          variant="contained"
          onClick={() => {
            setTempFilters(filters);
            setOpen(true);
          }}
          aria-label="Open filters"
          sx={{ minWidth: 32, px: 0 }}
        >
          <IconFilter size={18} />
        </Button>
      </Box>

      {/* filters */}
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        fullWidth
        maxWidth="sm"
        PaperProps={{
          sx: {
            width: { xs: "calc(100vw - 24px)", sm: "100%" },
            maxWidth: 600,
            m: { xs: 1.5, sm: 4 },
            overflow: "visible",
          },
        }}
      >
        <DialogTitle sx={{ m: 0, position: "relative", overflow: "visible" }}>
          {t("Filters")}
          <IconButton
            aria-label="close"
            onClick={() => setOpen(false)}
            size="small"
            sx={{
              position: "absolute",
              right: 16,
              top: 14,
              zIndex: 10,
            }}
          >
            <IconX size={18} />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ overflowX: "hidden" }}>
          <Stack spacing={2} mt={1} sx={{ width: "100%", minWidth: 0 }}>
            {renderFilterSelect(t("Statuses"), "status", statusOptions)}
            {renderFilterSelect(t("Types"), "type", typeOptions)}
          </Stack>
        </DialogContent>

        <DialogActions>
          <Button
            onClick={() => {
              setTempFilters(DEFAULT_USER_FILTERS);
              setFilters(DEFAULT_USER_FILTERS);
              setPage(0);
              setOpen(false);
            }}
            color="inherit"
          >
            {t("Clear")}
          </Button>
          <Button
            variant="contained"
            onClick={() => {
              setFilters(normalizeUserFilters(tempFilters));
              setPage(0);
              setOpen(false);
            }}
          >
            {t("Apply")}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Body ── */}
      <Box
        sx={{
          p: 2,
          flex: 1,
          height: "80vh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {loading && rows.length === 0 ? (
          <Box
            display="flex"
            justifyContent="center"
            alignItems="center"
            minHeight={300}
            flex={1}
          >
            <CircularProgress size={30} thickness={4} />
          </Box>
        ) : total === 0 ? (
          <EmptyState />
        ) : (
          <Box
            sx={{
              flex: 1,
              minHeight: 0,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <TableContainer sx={{ flex: 1, minHeight: 0, overflow: "auto" }}>
              <Table
                stickyHeader
                size="small"
                aria-label="user activity"
                sx={activityTableSx}
              >
                <TableHead>
                  <TableRow>
                    <TableCell>Message</TableCell>
                    <TableCell sx={{ width: 130 }}>Type</TableCell>
                    <TableCell sx={{ width: 180 }}>By</TableCell>
                    <TableCell sx={{ width: 150 }}>Date</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((item) => {
                    const { actor, role } = getActivityActor(item);
                    const rawDiffs = Array.isArray(item.diffs)
                      ? item.diffs
                      : fallbackDiffsFromPayload(item.old_data, item.new_data);
                    const diffs = item.module === "billing_infos"
                      ? sortBillingDiffs(rawDiffs)
                      : rawDiffs;
                    return (
                      <TableRow key={item.id}>
                        <TableCell
                          sx={{
                            whiteSpace: "normal",
                            wordBreak: "break-word",
                          }}
                        >
                          <Box
                            display="flex"
                            alignItems="center"
                            justifyContent="space-between"
                            gap={1}
                          >
                            <Box minWidth={0} flex={1}>
                              <Typography
                                className="f-14"
                                color="text.primary"
                                lineHeight={1.5}
                              >
                                {item.title}
                              </Typography>
                              {item.note && (
                                <Typography
                                  fontSize="0.75rem"
                                  color="text.secondary"
                                  mt={0.25}
                                >
                                  Note: {item.note}
                                </Typography>
                              )}
                            </Box>
                            <DiffChanges diffs={diffs} variant="icon" />
                          </Box>
                        </TableCell>
                        <TableCell>
                          <TypeChip item={item} />
                        </TableCell>
                        <TableCell>
                          {actor ? (
                            <ActorCell actor={actor} role={role} />
                          ) : (
                            "-"
                          )}
                        </TableCell>
                        <TableCell sx={{ whiteSpace: "nowrap" }}>
                          {item.date ? `${item.date} ${item.time}` : item.time}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {!loading && rows.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4}>No activities found</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            <PaginationFooter
              page={page}
              pageSize={rowsPerPage}
              totalRows={total}
              onPageChange={setPage}
              onPageSizeChange={(n) => {
                setRowsPerPage(n);
                setPage(0);
              }}
              sx={{
                flexShrink: 0,
                borderTop: "1px solid",
                borderColor: "divider",
                bgcolor: "background.paper",
              }}
            />
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default UserActivity;
