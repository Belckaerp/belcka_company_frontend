"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  ButtonBase,
  FormControlLabel,
  IconButton,
  Popover,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import {
  IconArchive,
  IconArrowDown,
  IconArrowUp,
  IconChevronDown,
  IconFolder,
  IconFolderOpen,
  IconLayoutGrid,
  IconPencil,
  IconPlus,
  IconSearch,
  IconTrash,
} from "@tabler/icons-react";
import { useSession } from "next-auth/react";
import toast from "react-hot-toast";
import api from "@/utils/axios";
import { usePermissions } from "@/hooks/usePermissions";
import { canAccessMenuItem } from "@/lib/permissions";
import { primaryTint } from "@/utils/theme/compactTokens";
import CustomCheckbox from "@/app/components/forms/theme-elements/CustomCheckbox";
import SkeletonLoader from "@/app/components/SkeletonLoader";
import SearchField from "@/app/components/apps/surveys/shared/SearchField";
import { ConfirmModal } from "@/app/components/apps/surveys/shared/FormModal";
import CreateTrade from "@/app/components/apps/settings/company-trades/create";
import EditTrade from "@/app/components/apps/settings/company-trades/edit";
import CreateTradeCategory from "@/app/components/apps/trade-categories/create";
import EditTradeCategory from "@/app/components/apps/trade-categories/edit";
import ArchiveTradeCategory from "@/app/components/apps/trade-categories/archive";

type Category = { id: number; name: string };
type Trade = { id: number; name: string; category_id: number; category_name?: string; status: boolean };
type SortKey = "trade" | "category" | "status";
type StatusFilter = "all" | "active" | "inactive";

const LINE = "#e0e3e6";
const SQUARE = { borderRadius: 0 } as const;
const MUTED = "#777e89";
const HOVER_BG = "#f3f5f6";
const PANEL_BG = "#f8f9fa";
const ACTIVE_PILL_BG = "#ced8ed";
const SELECTED_COUNT_BG = "#e0e6f3";

const STATUS_FILTERS: { key: StatusFilter; label: string }[] = [
  { key: "all", label: "All trades" },
  { key: "active", label: "Active" },
  { key: "inactive", label: "Inactive" },
];
const OPTIONAL_COLUMNS: { key: "category" | "status"; label: string }[] = [
  { key: "category", label: "Category" },
  { key: "status", label: "Status" },
];

const pickSx = (active: boolean) =>
  active ? { bgcolor: primaryTint, color: "primary.main" } : { "&:hover": { bgcolor: HOVER_BG } };

const countPillSx = (active: boolean) => ({
  fontSize: "0.76rem",
  lineHeight: 1.5,
  p: "2px 7px",
  borderRadius: "20px",
  fontWeight: 500,
  bgcolor: active ? ACTIVE_PILL_BG : LINE,
  color: active ? "primary.main" : "inherit",
});

const linkButtonSx = {
  display: "flex",
  alignItems: "center",
  gap: "4px",
  color: "primary.main",
  fontSize: "0.78rem",
  lineHeight: 1.5,
  p: "6px 2px",
  whiteSpace: "nowrap",
  "&:hover": { textDecoration: "underline" },
};

const HardHatIcon: React.FC<{ size?: number }> = ({ size = 17 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M10 10V5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5" />
    <path d="M14 6a6 6 0 0 1 6 6v3" />
    <path d="M4 15v-3a6 6 0 0 1 6-6" />
    <rect x="2" y="15" width="20" height="4" rx="1" />
  </svg>
);

const StatusBadge: React.FC<{ active: boolean }> = ({ active }) => (
  <Box
    component="span"
    sx={{
      display: "inline-flex",
      alignItems: "center",
      gap: "6px",
      p: "4px 9px",
      borderRadius: "6px",
      fontSize: "0.78rem",
      lineHeight: 1.5,
      "&&&": { fontWeight: "600 !important" },
      whiteSpace: "nowrap",
      color: active ? "#28744e" : "#6a737e",
      bgcolor: active ? "#e4f3e9" : "#e9ecee",
      "& i": { width: 6, height: 6, borderRadius: "50%", bgcolor: active ? "#37a16a" : "#939ba5" },
    }}
  >
    <i />
    {active ? "Active" : "Inactive"}
  </Box>
);

const TradesWorkspace: React.FC<{ isAdmin: boolean }> = ({ isAdmin }) => {
  const { data: session } = useSession();
  const companyId = (session?.user as { company_id?: number } | undefined)?.company_id;
  const { permissions } = usePermissions();
  const canTrades = canAccessMenuItem({ slug: "admin_company_trades" }, permissions, isAdmin);
  const canCategories = canAccessMenuItem({ slug: "admin_trade_categories" }, permissions, isAdmin);

  const [categories, setCategories] = useState<Category[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryId, setCategoryId] = useState<number | "all">("all");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<{ key: SortKey; asc: boolean }>({ key: "trade", asc: true });
  const [hidden, setHidden] = useState<Array<"category" | "status">>([]);
  const [columnsAnchor, setColumnsAnchor] = useState<HTMLElement | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [saving, setSaving] = useState(false);
  const [tradeForm, setTradeForm] = useState<any>({ id: 0, name: "", trade_category_id: null, company_id: null, status: true, max_members: null });
  const [createTradeOpen, setCreateTradeOpen] = useState(false);
  const [editTradeId, setEditTradeId] = useState<number | null>(null);
  const [categoryForm, setCategoryForm] = useState<any>({ id: 0, name: "", company_id: null });
  const [createCategoryOpen, setCreateCategoryOpen] = useState(false);
  const [editCategoryId, setEditCategoryId] = useState<number | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<Category | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [archivedOpen, setArchivedOpen] = useState(false);

  const load = useCallback(async () => {
    if (!companyId) return;
    try {
      const [cats, list] = await Promise.all([
        api.get(`trade/trade-categories?company_id=${companyId}`),
        canTrades ? api.get(`trade/get-trades?company_id=${companyId}`) : Promise.resolve(null),
      ]);
      setCategories(Array.isArray(cats?.data?.info) ? cats.data.info : []);
      setTrades(Array.isArray(list?.data?.info) ? list.data.info : []);
    } catch (err) {
      console.error("Failed to load trades", err);
    } finally {
      setLoading(false);
    }
  }, [companyId, canTrades]);

  useEffect(() => {
    load();
  }, [load]);

  const categoryName = useCallback(
    (trade: Trade) => trade.category_name ?? categories.find((c) => c.id === trade.category_id)?.name ?? "Unassigned",
    [categories],
  );
  const counts = useMemo(() => {
    const map = new Map<number, number>();
    trades.forEach((t) => map.set(t.category_id, (map.get(t.category_id) ?? 0) + 1));
    return map;
  }, [trades]);
  const chosen = categoryId === "all" ? undefined : categories.find((c) => c.id === categoryId);
  const categoryTrades = useMemo(
    () => (categoryId === "all" ? trades : trades.filter((t) => t.category_id === categoryId)),
    [trades, categoryId],
  );
  const activeCount = categoryTrades.filter((t) => t.status).length;
  const filtered = useMemo(() => {
    const words = query.toLowerCase().trim();
    const value = (t: Trade) =>
      sort.key === "trade" ? t.name : sort.key === "category" ? categoryName(t) : t.status ? "Active" : "Inactive";
    return categoryTrades
      .filter((t) => filter === "all" || (filter === "active") === Boolean(t.status))
      .filter((t) => `${t.name} ${categoryName(t)}`.toLowerCase().includes(words))
      .sort((a, b) => value(a).localeCompare(value(b)) * (sort.asc ? 1 : -1));
  }, [categoryTrades, filter, query, sort, categoryName]);

  const selectCategory = (id: number | "all") => {
    setCategoryId(id);
    setQuery("");
    setFilter("all");
    setSelected(new Set());
  };

  const keepInView = (tradeCategoryId: number, active: boolean) => {
    if (categoryId !== "all" && tradeCategoryId && tradeCategoryId !== categoryId) selectCategory(tradeCategoryId);
    if (filter !== "all" && (filter === "active") !== active) setFilter("all");
  };

  const addTrade = () => {
    setTradeForm({
      name: "",
      trade_category_id: categoryId === "all" ? null : categoryId,
      company_id: companyId,
      max_members: null,
    });
    setCreateTradeOpen(true);
  };

  const createTrade = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post("trade/create-trade", { ...tradeForm, company_id: companyId });
      if (res.data?.IsSuccess) {
        toast.success(res.data.message);
        setCreateTradeOpen(false);
        keepInView(tradeForm.trade_category_id, true);
        await load();
      } else if (res.data?.message) toast.error(res.data.message);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const updateTrade = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post("trade/edit-trade", { ...tradeForm, company_id: companyId });
      if (res.data?.IsSuccess) {
        toast.success(res.data.message);
        setEditTradeId(null);
        keepInView(tradeForm.trade_category_id, Boolean(tradeForm.status));
        await load();
      } else if (res.data?.message) toast.error(res.data.message);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const deleteTrades = async () => {
    setSaving(true);
    try {
      const res = await api.post("trade/company/delete-bulk-trade-status", {
        company_id: companyId,
        trade_ids: Array.from(selected).join(","),
      });
      toast.success(res.data?.message);
      setSelected(new Set());
      setDeleteOpen(false);
      await load();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const addCategory = () => {
    setCategoryForm({ name: "", trade_category_id: null, company_id: companyId });
    setCreateCategoryOpen(true);
  };

  const createCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post("trade/create-trade-category", { ...categoryForm, company_id: companyId });
      if (res.data?.IsSuccess) {
        toast.success(res.data.message);
        setCreateCategoryOpen(false);
        await load();
        if (res.data?.info?.id) selectCategory(res.data.info.id);
      } else if (res.data?.message) toast.error(res.data.message);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const updateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post("trade/update-trade-category", { ...categoryForm, company_id: companyId });
      if (res.data?.IsSuccess) {
        toast.success(res.data.message);
        setEditCategoryId(null);
        await load();
      } else if (res.data?.message) toast.error(res.data.message);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const archiveCategory = async () => {
    if (!archiveTarget) return;
    setSaving(true);
    try {
      const res = await api.post("trade/archive-trade-category", { ids: String(archiveTarget.id) });
      toast.success(res.data?.message);
      if (categoryId === archiveTarget.id) selectCategory("all");
      setArchiveTarget(null);
      await load();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const showCategory = !hidden.includes("category");
  const showStatus = !hidden.includes("status");
  const columnCount = 3 + (showCategory ? 1 : 0) + (showStatus ? 1 : 0);
  const allChecked = filtered.length > 0 && filtered.every((t) => selected.has(t.id));
  const someChecked = filtered.some((t) => selected.has(t.id));
  const toggleAll = (checked: boolean) =>
    setSelected((old) => {
      const next = new Set(old);
      filtered.forEach((t) => (checked ? next.add(t.id) : next.delete(t.id)));
      return next;
    });
  const toggleOne = (id: number) =>
    setSelected((old) => {
      const next = new Set(old);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const sortHeader = (column: SortKey, label: string) => {
    const on = sort.key === column;
    return (
      <ButtonBase
        onClick={() => setSort((old) => ({ key: column, asc: old.key !== column || !old.asc }))}
        aria-sort={on ? (sort.asc ? "ascending" : "descending") : "none"}
        sx={{ p: "2px", gap: "7px", fontWeight: "inherit", fontSize: "inherit", color: "inherit", justifyContent: "flex-start" }}
      >
        {label}
        {on && (sort.asc ? <IconArrowUp size={13} /> : <IconArrowDown size={13} />)}
      </ButtonBase>
    );
  };

  const noPermission = (
    <Typography sx={{ p: 4 }} color="text.secondary">
      You don&apos;t have permission to view trades.
    </Typography>
  );

  return (
    <Box sx={{ ...SQUARE, flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }} aria-label="Trades workspace">
      <Box
        sx={{
          ...SQUARE,
          flexShrink: 0,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "16px",
          p: "20px 22px 18px",
          borderBottom: `1px solid ${LINE}`,
          "@media (max-width:720px)": { p: "13px" },
        }}
      >
        <Typography component="h2" sx={{ fontSize: "1.42rem", fontWeight: 600, letterSpacing: "-0.3px", lineHeight: 1.5 }}>
          Trades
        </Typography>
        <Box
          sx={{
            display: "flex",
            gap: "6px",
            alignItems: "center",
            whiteSpace: "nowrap",
            color: MUTED,
            fontSize: "0.83rem",
            lineHeight: 1.5,
            "& b": { color: "text.primary", fontWeight: 500 },
            "@media (max-width:720px)": { display: "none" },
          }}
        >
          <Box component="span" sx={{ display: "inline-flex", color: "primary.main", mr: "2px" }}>
            <HardHatIcon size={17} />
          </Box>
          <b>{trades.length}</b> trades <span>·</span> <b>{categories.length}</b> categories
        </Box>
      </Box>

      <Box
        sx={{
          ...SQUARE,
          flex: 1,
          minHeight: 0,
          display: "grid",
          gridTemplateColumns: "minmax(214px,246px) minmax(0,1fr)",
          "@media (max-width:1050px)": { gridTemplateColumns: "205px minmax(0,1fr)" },
          "@media (max-width:720px)": { gridTemplateColumns: "160px minmax(0,1fr)" },
        }}
      >
        <Box
          component="aside"
          aria-label="Trade categories"
          sx={{ ...SQUARE, minHeight: 0, overflow: "auto", borderRight: `1px solid ${LINE}`, p: "12px 10px", bgcolor: PANEL_BG }}
        >
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", p: "0 4px 7px 9px" }}>
            <Typography component="h3" sx={{ fontSize: "0.92rem", fontWeight: 600, letterSpacing: "-0.025em", lineHeight: 1.5 }}>
              Categories
            </Typography>
            {canCategories && (
              <ButtonBase onClick={addCategory} sx={linkButtonSx}>
                <IconPlus size={15} /> Add category
              </ButtonBase>
            )}
          </Box>
          <ButtonBase
            onClick={() => selectCategory("all")}
            aria-pressed={categoryId === "all"}
            sx={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-start",
              gap: "10px",
              textAlign: "left",
              p: "12px 10px",
              borderRadius: "8px",
              fontSize: "0.88rem",
              lineHeight: 1.5,
              ...pickSx(categoryId === "all"),
            }}
          >
            <IconLayoutGrid size={18} />
            <Box component="span" sx={{ flex: 1 }}>
              All trades
            </Box>
            <Box component="b" sx={countPillSx(categoryId === "all")}>
              {trades.length}
            </Box>
          </ButtonBase>
          <Box sx={{ display: "flex", flexDirection: "column", gap: "4px", mt: "8px" }}>
            {categories.map((category) => {
              const active = categoryId === category.id;
              return (
                <Box
                  key={category.id}
                  sx={{ display: "flex", alignItems: "center", gap: "2px", borderRadius: "8px", pr: "3px", minWidth: 0, ...pickSx(active) }}
                >
                  <ButtonBase
                    onClick={() => selectCategory(category.id)}
                    aria-pressed={active}
                    sx={{
                      minWidth: 0,
                      flex: 1,
                      display: "flex",
                      gap: "10px",
                      alignItems: "center",
                      justifyContent: "flex-start",
                      p: "11px 5px 11px 10px",
                      textAlign: "left",
                      "& > svg": { color: active ? "primary.main" : MUTED, flexShrink: 0 },
                      "@media (max-width:720px)": { gap: "6px", p: "10px 4px", "& > svg": { display: "none" } },
                    }}
                  >
                    {active ? <IconFolderOpen size={19} /> : <IconFolder size={19} />}
                    <Box component="span" sx={{ minWidth: 0, display: "flex", flexDirection: "column" }}>
                      <Box
                        component="strong"
                        sx={{ fontSize: "0.88rem", fontWeight: 600, lineHeight: 1.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                      >
                        {category.name}
                      </Box>
                      <Box component="small" sx={{ fontSize: "0.75rem", lineHeight: 1.5, color: MUTED, whiteSpace: "nowrap" }}>
                        {counts.get(category.id) ?? 0} trades
                      </Box>
                    </Box>
                  </ButtonBase>
                  {canCategories && (
                    <>
                      <IconButton
                        aria-label={`Edit ${category.name}`}
                        title="Edit category"
                        onClick={() => setEditCategoryId(category.id)}
                        sx={{ width: 30, height: 30, minWidth: 30, minHeight: 30, p: 0, flexShrink: 0, color: MUTED }}
                      >
                        <IconPencil size={15} />
                      </IconButton>
                      <IconButton
                        aria-label={`Archive ${category.name}`}
                        title="Archive category"
                        onClick={() => setArchiveTarget(category)}
                        sx={{ width: 30, height: 30, minWidth: 30, minHeight: 30, p: 0, flexShrink: 0, color: MUTED }}
                      >
                        <IconArchive size={15} />
                      </IconButton>
                    </>
                  )}
                </Box>
              );
            })}
          </Box>
          {canCategories && (
            <ButtonBase onClick={() => setArchivedOpen(true)} sx={{ ...linkButtonSx, color: MUTED, mt: "10px", ml: "9px" }}>
              <IconArchive size={15} /> Archived categories
            </ButtonBase>
          )}
        </Box>

        {!canTrades ? (
          noPermission
        ) : (
          <Box sx={{ ...SQUARE, display: "flex", flexDirection: "column", minHeight: 0, minWidth: 0 }}>
            <Box sx={{ ...SQUARE, display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", p: "14px 17px 9px", flexShrink: 0 }}>
              <Typography
                component="h3"
                noWrap
                sx={{ fontSize: "1.12rem", fontWeight: 600, letterSpacing: "-0.025em", lineHeight: 1.5, minWidth: 0 }}
              >
                {chosen?.name ?? "All trades"}
              </Typography>
              <Button
                variant="contained"
                startIcon={<IconPlus size={16} />}
                onClick={addTrade}
                sx={{ flexShrink: 0, whiteSpace: "nowrap", "&&": { px: "16px", gap: "7px" }, "& .MuiButton-startIcon": { m: 0 } }}
              >
                Add trade
              </Button>
            </Box>

            <Box
              sx={{
                ...SQUARE,
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: "8px",
                p: "6px 17px 13px",
                borderBottom: `1px solid ${LINE}`,
                flexShrink: 0,
                "@media (max-width:720px)": { px: "9px" },
              }}
            >
              <SearchField
                iconStart
                value={query}
                onChange={setQuery}
                placeholder="Search trades..."
                sx={{
                  width: 210,
                  flex: "0 0 210px",
                  "@media (max-width:1050px)": { width: 175, flexBasis: "175px" },
                  "&& .MuiInputBase-root.MuiOutlinedInput-root": { height: 36, borderRadius: "9px", pl: "14px", pr: "14px", fontSize: "0.86rem" },
                  "&& .MuiInputAdornment-positionStart": { ml: 0, mr: "5px", flexShrink: 0, "& svg": { flexShrink: 0 } },
                  "&& .MuiInputBase-input": { pl: 0 },
                  "& .MuiInputBase-input::placeholder": { color: "#a2a5aa", opacity: 1 },
                }}
              />
              <Box sx={{ display: "flex", alignItems: "center", gap: "3px" }}>
                {STATUS_FILTERS.map((s) => {
                  const on = filter === s.key;
                  const n = s.key === "all" ? categoryTrades.length : s.key === "active" ? activeCount : categoryTrades.length - activeCount;
                  return (
                    <ButtonBase
                      key={s.key}
                      aria-pressed={on}
                      onClick={() => setFilter(s.key)}
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        borderRadius: "7px",
                        p: "8px 9px",
                        fontSize: "0.8rem",
                        lineHeight: 1.5,
                        whiteSpace: "nowrap",
                        color: on ? "primary.main" : MUTED,
                        bgcolor: on ? primaryTint : "transparent",
                        "&:hover": { color: "primary.main", bgcolor: primaryTint },
                        "@media (max-width:1050px)": { p: "8px 6px" },
                        "& b": {
                          fontSize: "0.74rem",
                          fontWeight: 500,
                          lineHeight: 1.5,
                          borderRadius: "10px",
                          p: "1px 5px",
                          bgcolor: on ? SELECTED_COUNT_BG : LINE,
                          color: on ? "primary.main" : MUTED,
                        },
                      }}
                    >
                      {s.label}
                      <b>{n}</b>
                    </ButtonBase>
                  );
                })}
              </Box>
              <Box sx={{ flex: 1, "@media (max-width:1050px)": { display: "none" } }} />
              {selected.size > 0 && (
                <Button variant="outlined" color="error" startIcon={<IconTrash size={16} />} onClick={() => setDeleteOpen(true)}>
                  Delete ({selected.size})
                </Button>
              )}
              <Button
                variant="outlined"
                startIcon={<IconLayoutGrid size={16} />}
                endIcon={<IconChevronDown size={13} />}
                aria-expanded={Boolean(columnsAnchor)}
                onClick={(e) => setColumnsAnchor(e.currentTarget)}
                sx={{ "&&&": { px: "10px", py: "7px", gap: "7px", lineHeight: 1.5, minHeight: 34 }, "& .MuiButton-startIcon, & .MuiButton-endIcon": { m: 0 } }}
              >
                Columns
              </Button>
              <Popover
                open={Boolean(columnsAnchor)}
                anchorEl={columnsAnchor}
                onClose={() => setColumnsAnchor(null)}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                transformOrigin={{ vertical: "top", horizontal: "right" }}
                slotProps={{ paper: { sx: { mt: "6px", width: 170, py: "6px" } } }}
              >
                {[{ key: "trade", label: "Trade" }, ...OPTIONAL_COLUMNS, { key: "actions", label: "Actions" }].map((c) => {
                  const fixed = c.key === "trade" || c.key === "actions";
                  const optional = c.key as "category" | "status";
                  return (
                    <FormControlLabel
                      key={c.key}
                      label={c.label}
                      disabled={fixed}
                      control={
                        <CustomCheckbox
                          checked={fixed || !hidden.includes(optional)}
                          onChange={() =>
                            setHidden((old) => (old.includes(optional) ? old.filter((h) => h !== optional) : [...old, optional]))
                          }
                        />
                      }
                      sx={{ m: 0, px: "12px", py: "3px", width: "100%", gap: "8px", "&:hover": { bgcolor: primaryTint } }}
                    />
                  );
                })}
              </Popover>
            </Box>

            <TableContainer sx={{ flex: 1, minHeight: 0, overflow: "auto" }}>
              <Table stickyHeader sx={{ "--table-row-height": "53px" }} aria-label="Trades">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ width: 50, minWidth: 50, px: 0, py: "8px" }}>
                      <CustomCheckbox
                        checked={allChecked}
                        indeterminate={someChecked && !allChecked}
                        onChange={(e) => toggleAll(e.target.checked)}
                        inputProps={{ "aria-label": "Select all trades" }}
                        sx={{ display: "flex", width: "fit-content", mx: "auto" }}
                      />
                    </TableCell>
                    <TableCell sx={{ py: "8px", px: "12px", minWidth: 155 }}>
                      {sortHeader("trade", "Trade")}
                    </TableCell>
                    {showCategory && (
                      <TableCell sx={{ py: "8px", px: "12px", minWidth: 145 }}>
                        {sortHeader("category", "Category")}
                      </TableCell>
                    )}
                    {showStatus && (
                      <TableCell sx={{ py: "8px", px: "12px", minWidth: 110 }}>
                        {sortHeader("status", "Status")}
                      </TableCell>
                    )}
                    <TableCell sx={{ py: "8px", px: "12px", width: 110, minWidth: 90 }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading ? (
                    <SkeletonLoader columns={Array.from({ length: columnCount }, (_, i) => ({ name: String(i) }))} rowCount={8} />
                  ) : filtered.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={columnCount} sx={{ borderBottom: 0 }}>
                        <Box
                          sx={{ minHeight: 190, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "9px", color: MUTED }}
                        >
                          <IconSearch size={28} />
                          <Typography component="strong" sx={{ color: "text.primary", fontSize: "0.96rem", fontWeight: 600 }}>
                            No matching trades
                          </Typography>
                          <Typography component="span" sx={{ fontSize: "0.875rem", color: MUTED }}>
                            {query || filter !== "all" ? "Try another search or status filter." : "Add a trade to this category."}
                          </Typography>
                          {(query || filter !== "all") && (
                            <Button
                              variant="outlined"
                              onClick={() => {
                                setQuery("");
                                setFilter("all");
                              }}
                            >
                              Clear filters
                            </Button>
                          )}
                        </Box>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filtered.map((trade) => {
                      const checked = selected.has(trade.id);
                      return (
                        <TableRow
                          key={trade.id}
                          hover
                          selected={checked}
                          onClick={() => setEditTradeId(trade.id)}
                          sx={{ cursor: "pointer" }}
                        >
                          <TableCell sx={{ px: 0 }} onClick={(e) => e.stopPropagation()}>
                            <CustomCheckbox
                              checked={checked}
                              onChange={() => toggleOne(trade.id)}
                              inputProps={{ "aria-label": `Select ${trade.name}` }}
                              sx={{ display: "flex", width: "fit-content", mx: "auto" }}
                            />
                          </TableCell>
                          <TableCell sx={{ p: "8px 13px" }}>
                            <Typography noWrap sx={{ fontSize: "0.875rem", "&&&": { fontWeight: "500 !important" } }}>
                              {trade.name}
                            </Typography>
                          </TableCell>
                          {showCategory && (
                            <TableCell sx={{ p: "8px 13px" }}>
                              <Typography noWrap sx={{ fontSize: "0.875rem", color: MUTED }}>
                                {categoryName(trade)}
                              </Typography>
                            </TableCell>
                          )}
                          {showStatus && (
                            <TableCell sx={{ p: "8px 13px" }}>
                              <StatusBadge active={Boolean(trade.status)} />
                            </TableCell>
                          )}
                          <TableCell sx={{ p: "8px 13px" }}>
                            <IconButton
                              aria-label={`Edit ${trade.name}`}
                              title="Edit trade"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditTradeId(trade.id);
                              }}
                              sx={{ width: 31, height: 31, minWidth: 31, minHeight: 31, p: 0, color: "primary.main" }}
                            >
                              <IconPencil size={16} />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            <Box
              sx={{
                ...SQUARE,
                flexShrink: 0,
                height: 52,
                display: "flex",
                alignItems: "center",
                borderTop: `1px solid ${LINE}`,
                borderBottom: `1px solid ${LINE}`,
                mb: "10px",
                p: "0 30px 0 34px",
                color: MUTED,
                fontSize: "0.8rem",
                whiteSpace: "nowrap",
                "@media (max-width:720px)": { px: "16px" },
              }}
            >
              <span>
                {filtered.length} of {categoryTrades.length} trades
              </span>
              <Box sx={{ flex: 1 }} />
              <span>
                {activeCount} active · {categoryTrades.length - activeCount} inactive
              </span>
            </Box>
          </Box>
        )}
      </Box>

      <CreateTrade
        open={createTradeOpen}
        onClose={() => {
          setCreateTradeOpen(false);
          load();
        }}
        formData={tradeForm}
        setFormData={setTradeForm}
        handleSubmit={createTrade}
        companyId={companyId ?? null}
        isSaving={saving}
      />
      <EditTrade
        open={editTradeId !== null}
        onClose={() => setEditTradeId(null)}
        id={editTradeId}
        data={trades}
        formData={tradeForm}
        setFormData={setTradeForm}
        EditTrade={updateTrade}
        companyId={companyId ?? null}
        isSaving={saving}
      />
      <CreateTradeCategory
        open={createCategoryOpen}
        onClose={() => setCreateCategoryOpen(false)}
        formData={categoryForm}
        setFormData={setCategoryForm}
        handleSubmit={createCategory}
        companyId={companyId ?? null}
        isSaving={saving}
      />
      <EditTradeCategory
        open={editCategoryId !== null}
        onClose={() => setEditCategoryId(null)}
        id={editCategoryId}
        data={categories}
        formData={categoryForm}
        setFormData={setCategoryForm}
        EditTrade={updateCategory}
        companyId={companyId ?? null}
        isSaving={saving}
      />
      <ConfirmModal
        open={deleteOpen}
        title="Delete trades"
        message={`Delete ${selected.size} trade${selected.size === 1 ? "" : "s"} from the company trades?`}
        confirmLabel="Delete"
        busy={saving}
        onClose={() => setDeleteOpen(false)}
        onConfirm={deleteTrades}
      />
      <ConfirmModal
        open={archiveTarget !== null}
        title="Archive category"
        message={`Archive "${archiveTarget?.name ?? ""}"? You can restore it from Archived categories.`}
        confirmLabel="Archive"
        busy={saving}
        onClose={() => setArchiveTarget(null)}
        onConfirm={archiveCategory}
      />
      <ArchiveTradeCategory open={archivedOpen} onClose={() => setArchivedOpen(false)} onWorkUpdated={load} />
    </Box>
  );
};

export default TradesWorkspace;
