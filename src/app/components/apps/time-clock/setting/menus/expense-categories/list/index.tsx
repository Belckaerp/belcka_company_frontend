"use client";
import React, { useState } from "react";
import { Box, Button, Dialog, Divider, IconButton, MenuItem, Select, Stack, Tooltip } from "@mui/material";
import { createColumnHelper } from "@tanstack/react-table";
import { IconArchive, IconPencil, IconPlus, IconX } from "@tabler/icons-react";
import toast from "react-hot-toast";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import { useTranslation } from "react-i18next";
import api from "@/utils/axios";
import { CATEGORY_SECTIONS, CategorySection, categorySection } from "../section";
import { useServerTable } from "@/hooks/useServerTable";
import TablePaginationFooter from "@/app/components/common/TablePaginationFooter";
import { usePersistentColumnVisibility } from "@/hooks/usePersistentColumnVisibility";
import InventoryTable from "@/app/components/apps/inventory-new/shared/InventoryTable";
import ColumnVisibilityButton from "@/app/components/apps/inventory-new/shared/ColumnVisibilityButton";
import { selectColumn } from "@/app/components/apps/inventory-new/shared/selectColumn";
import SearchField from "@/app/components/apps/surveys/shared/SearchField";
import { ConfirmModal, modalDangerBtnSx } from "@/app/components/apps/surveys/shared/FormModal";
import { actionSx, tableHeadSx, toolbarButtonSx, toolbarRowSx, toolbarSearchSx } from "@/app/components/apps/surveys/shared/listStyle";
import ExpenseCategoryForm from "../form";
import ArchiveExpenseCategory from "../archive";

// System Administration › General › Expense categories, in the client's list look (bookkeeper-general/Expense Category):
// a toolbar with search (Archive while rows are selected), Columns, Archived and Add category, then the table
// (Image | Name | Show in | Actions) and the paging footer. Edit and Archive are direct row buttons; add / edit open
// the client's centred modal. Same APIs as before.

export type ExpenseCategoryList = {
  id: number;
  name: string;
  company_name?: string;
  section?: string;
  image_url?: string;
  thumb_url?: string;
};

const PLACEHOLDER = "/images/products/product.svg";

const columnHelper = createColumnHelper<ExpenseCategoryList>();

const ExpenseCategoryListPage = () => {
  const { t } = useTranslation();
  const [data, setData] = useState<ExpenseCategoryList[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRowIds, setSelectedRowIds] = useState<Set<number>>(new Set());

  // Add / edit (formFor: null = closed, 0 = add, id = edit)
  const [formFor, setFormFor] = useState<number | null>(null);
  const [archiveDrawerOpen, setArchiveDrawerOpen] = useState(false);
  // Archive (one row or the selected rows)
  const [toArchive, setToArchive] = useState<number[]>([]);
  const [archiving, setArchiving] = useState(false);
  const [togglingIds, setTogglingIds] = useState<Set<number>>(new Set());
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const session = useSession();
  const company = session.data?.user as User & { company_id?: number | null };
  const { columnVisibility, onColumnVisibilityChange } = usePersistentColumnVisibility({
    storageKey: `cv_${company?.company_id}_${company?.id}_expense_categories`,
    enabled: !!company?.id,
  });

  const fetchExpenseCategories = async () => {
    if (!company?.company_id) return;
    setLoading(true);
    try {
      let url = `expense-categories/get?company_id=${company.company_id}&page=${pagination.pageIndex + 1}&limit=${pagination.pageSize}`;
      if (searchTerm) url += `&search=${encodeURIComponent(searchTerm)}`;
      const res = await api.get(url);
      if (res.data) {
        setData(res.data.info || []);
        setPageCount(res.data.data?.totalPages || 0);
        setTotalRows(res.data.data?.totalItems || 0);
      }
    } catch (err) {
      console.error("Failed to fetch expense categories", err);
    } finally {
      setLoading(false);
    }
  };

  // Show in dropdown: which section's expense list (project Procurement or Vehicles) shows this category's expenses.
  const changeSection = async (item: ExpenseCategoryList, section: CategorySection) => {
    if (togglingIds.has(item.id) || section === categorySection(item)) return;
    setTogglingIds((prev) => new Set(prev).add(item.id));
    try {
      const res = await api.post("expense-categories/toggle-change", {
        id: item.id,
        section,
        company_id: company?.company_id,
      });
      if (res.data.IsSuccess === true) {
        toast.success(t("Expense category updated successfully"));
        fetchExpenseCategories();
      } else {
        toast.error(res.data.message || t("Failed to update"));
      }
    } catch {
      toast.error(t("Failed to update"));
    } finally {
      setTogglingIds((prev) => {
        const next = new Set(prev);
        next.delete(item.id);
        return next;
      });
    }
  };

  const archive = async () => {
    setArchiving(true);
    try {
      const res = await api.post("expense-categories/archive", { ex_category_ids: toArchive.join(",") });
      toast.success(res.data.message);
      setSelectedRowIds((prev) => {
        const next = new Set(prev);
        toArchive.forEach((id) => next.delete(id));
        return next;
      });
      await fetchExpenseCategories();
    } catch {
      toast.error(t("Failed to archive"));
    } finally {
      setArchiving(false);
      setToArchive([]);
    }
  };

  const columns = [
    selectColumn(data, selectedRowIds, setSelectedRowIds),
    columnHelper.accessor("thumb_url", {
      id: "image",
      header: () => t("Image"),
      enableSorting: false,
      meta: { width: 90 },
      cell: ({ row }) => (
        <Box
          component="button"
          type="button"
          aria-label={t("View image")}
          onClick={(e: React.MouseEvent) => {
            e.stopPropagation();
            setPreviewImage(row.original.image_url || PLACEHOLDER);
          }}
          sx={{ display: "block", width: 44, height: 44, p: 0, border: "1px solid #e0e3e6", borderRadius: "8px", overflow: "hidden", bgcolor: "#f3f5f6", cursor: "zoom-in" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={row.original.thumb_url || PLACEHOLDER} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
        </Box>
      ),
    }),
    columnHelper.accessor("name", {
      id: "name",
      header: () => t("Name"),
      meta: { width: 280 },
      cell: ({ row }) => (
        <Box component="span" sx={{ fontSize: ".875rem", fontWeight: 500, color: "#11142d" }}>
          {row.original.name ?? "-"}
        </Box>
      ),
    }),
    columnHelper.display({
      id: "show_in",
      header: () => t("Show in"),
      meta: { width: 170 },
      cell: ({ row }) => (
        <Select
          size="small"
          value={categorySection(row.original)}
          disabled={togglingIds.has(row.original.id)}
          onClick={(e) => e.stopPropagation()}
          // the menu is portalled but its clicks still bubble to the row (which opens the edit form)
          MenuProps={{ onClick: (e) => e.stopPropagation() }}
          onChange={(e) => changeSection(row.original, e.target.value as CategorySection)}
          inputProps={{ "aria-label": `${t("Show in")} ${row.original.name}` }}
          sx={{ height: 34, width: 150, borderRadius: "7px", fontSize: ".85rem", "& .MuiOutlinedInput-notchedOutline": { borderColor: "#dce0e4" } }}
        >
          {CATEGORY_SECTIONS.map((s) => (
            <MenuItem key={s.value} value={s.value}>
              {t(s.label)}
            </MenuItem>
          ))}
        </Select>
      ),
    }),
    columnHelper.display({
      id: "actions",
      header: () => t("Actions"),
      // the only auto column: takes the spare width, so the columns sit together on the left
      meta: { width: "auto" },
      cell: ({ row }) => (
        <Stack direction="row" gap="4px">
          <Tooltip title={t("Edit")}>
            <IconButton aria-label={`${t("Edit")} ${row.original.name}`} onClick={() => setFormFor(row.original.id)} sx={actionSx}>
              <IconPencil size={16} />
            </IconButton>
          </Tooltip>
          <Tooltip title={t("Archive")}>
            <IconButton aria-label={`${t("Archive")} ${row.original.name}`} onClick={() => setToArchive([row.original.id])} sx={actionSx}>
              <IconArchive size={16} />
            </IconButton>
          </Tooltip>
        </Stack>
      ),
    }),
  ];

  const { table, pagination, setPageCount, totalRows, setTotalRows } = useServerTable({
    data,
    columns,
    fetchData: fetchExpenseCategories,
    debounceDependencies: [searchTerm, company?.company_id],
    state: { columnVisibility },
    onColumnVisibilityChange,
  });

  return (
    <Box sx={{ height: "calc(100vh - var(--page-offset, 100px))", display: "flex", flexDirection: "column" }}>
      {/* Toolbar: search (and Archive while rows are selected); Columns, Archived and Add category on the right */}
      <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ xs: "stretch", sm: "center" }} justifyContent="space-between" gap={1} sx={toolbarRowSx}>
        <Stack direction="row" alignItems="center" gap="7px" flexWrap="wrap">
          <SearchField iconStart placeholder={t("Search...")} value={searchTerm} onChange={setSearchTerm} sx={toolbarSearchSx} />
        </Stack>
        <Stack direction="row" alignItems="center" justifyContent="end" gap="7px">
          <Button variant="outlined" startIcon={<IconArchive size={16} />} onClick={() => setArchiveDrawerOpen(true)} sx={toolbarButtonSx}>
            {t("Archived")}
          </Button>
          {selectedRowIds.size > 0 && (
            <Button
              variant="outlined"
              startIcon={<IconArchive size={16} />}
              onClick={() => setToArchive(Array.from(selectedRowIds))}
              sx={[modalDangerBtnSx, { "&&&": { height: 35, minHeight: 35, py: 0 } }]}
            >
              {t("Archive")} {selectedRowIds.size}
            </Button>
          )}
          <ColumnVisibilityButton table={table} label={t("Columns")} sx={toolbarButtonSx} />
          <Button variant="contained" startIcon={<IconPlus size={16} />} onClick={() => setFormFor(0)} sx={toolbarButtonSx}>
            {t("Add category")}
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
          "&& thead .header-checkbox": { height: "auto !important", width: "auto !important", p: "0 !important" },
          "& table": { minWidth: 560 },
          ...tableHeadSx,
        }}
      >
        <InventoryTable table={table} loading={loading} rowCount={data.length} onRowClick={(row: ExpenseCategoryList) => setFormFor(row.id)} />
      </Box>
      <Divider />
      <TablePaginationFooter selectedCount={selectedRowIds.size} table={table} totalRows={totalRows} />

      {/* Add / edit */}
      <ExpenseCategoryForm
        open={formFor !== null}
        categoryId={formFor || null}
        companyId={company?.company_id}
        onClose={() => setFormFor(null)}
        onSaved={fetchExpenseCategories}
      />

      {/* Archived categories */}
      <ArchiveExpenseCategory open={archiveDrawerOpen} onClose={() => setArchiveDrawerOpen(false)} onWorkUpdated={fetchExpenseCategories} />

      {/* Archive one or the selected categories */}
      <ConfirmModal
        open={toArchive.length > 0}
        title={t("Archive expense category")}
        message={t("expenseCategory.archiveConfirm", { count: toArchive.length })}
        confirmLabel={t("Archive")}
        busy={archiving}
        onClose={() => setToArchive([])}
        onConfirm={archive}
      />

      {/* Full image */}
      <Dialog
        open={!!previewImage}
        onClose={() => setPreviewImage(null)}
        maxWidth={false}
        slotProps={{ backdrop: { sx: { bgcolor: "rgba(0,0,0,.75)" } }, paper: { sx: { bgcolor: "transparent", boxShadow: "none", m: 2 } } }}
      >
        <IconButton
          aria-label={t("Close")}
          onClick={() => setPreviewImage(null)}
          sx={{ position: "fixed", top: 16, right: 16, bgcolor: "#fff", "&:hover": { bgcolor: "primary.light", color: "primary.main" } }}
        >
          <IconX size={18} />
        </IconButton>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={previewImage || ""} alt="" style={{ maxWidth: "85vw", maxHeight: "80vh", objectFit: "contain", borderRadius: 9 }} />
      </Dialog>
    </Box>
  );
};

export default ExpenseCategoryListPage;
