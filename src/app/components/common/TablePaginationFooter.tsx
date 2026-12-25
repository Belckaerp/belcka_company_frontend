import React from "react";
import { Stack, Box, Typography, MenuItem, IconButton } from "@mui/material";
import {
  IconChevronLeft,
  IconChevronRight,
  IconChevronsLeft,
  IconChevronsRight,
} from "@tabler/icons-react";
import CustomSelect from "@/app/components/forms/theme-elements/CustomSelect";
import { useTranslation } from "react-i18next";

// One footer for every list in the system: rows per page 50/100/250/500, 500 by default.
export const PAGE_SIZE_OPTIONS = [50, 100, 250, 500];
export const DEFAULT_PAGE_SIZE = 500;

/** A saved/unknown page size falls back to the default when it isn't one of the options. */
export const normalizePageSize = (value: unknown): number =>
  PAGE_SIZE_OPTIONS.includes(Number(value)) ? Number(value) : DEFAULT_PAGE_SIZE;

interface PaginationFooterProps {
  /** 0-based page. */
  page: number;
  pageSize: number;
  totalRows: number;
  /** Rows shown on this page; defaults to what page/pageSize/totalRows give. */
  visibleRows?: number;
  pageCount?: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  selectedCount?: number;
  totalUsers?: number;
  workingMemberCount?: number;
  sx?: any;
}

export const PaginationFooter: React.FC<PaginationFooterProps> = ({
  page,
  pageSize,
  totalRows,
  visibleRows,
  pageCount,
  onPageChange,
  onPageSizeChange,
  selectedCount = 0,
  totalUsers,
  workingMemberCount,
  sx,
}) => {
  const { t } = useTranslation();

  // "Showing 1 to 50 of 120 entries": the rows on this page (client's footer).
  const shown =
    visibleRows ?? Math.max(0, Math.min(pageSize, totalRows - page * pageSize));
  const firstRow = shown ? page * pageSize + 1 : 0;
  const lastRow = shown ? Math.min(Math.max(totalRows, shown), page * pageSize + shown) : 0;
  const pages = Math.max(1, pageCount ?? Math.ceil(totalRows / pageSize));
  const canPrev = page > 0;
  const canNext = page < pages - 1;

  // Pager buttons: 28px squares, grey, light blue on hover; a disabled one is faint.
  const pagerSx = {
    width: 28,
    minWidth: 28,
    height: 28,
    minHeight: 28,
    borderRadius: "7px",
    color: "#777e89",
    "&:hover": { bgcolor: "primary.light", color: "primary.main" },
    "&.Mui-disabled": { color: "#c4c8cd" },
    "& svg": { width: 16, height: 16 },
  };

  return (
    <Stack
      className="table-footer"
      gap={1}
      alignItems="center"
      direction={{ xs: "column", sm: "row" }}
      justifyContent="space-between"
      sx={sx}
    >
      <Box display="flex" alignItems="center" gap={1}>
        <Typography color="textSecondary" className="f-14">
          {selectedCount > 0
            ? t("table.selectedFrom", {
                selected: selectedCount,
                visible: shown,
                total: totalRows,
              })
            : t("table.showingEntries", {
                from: firstRow,
                to: lastRow,
                total: totalRows,
              })}
        </Typography>
        {(totalUsers !== undefined || workingMemberCount !== undefined) && (
          <Box sx={{ ml: 2, display: "flex", alignItems: "center", gap: 0.5 }}>
            {workingMemberCount !== undefined && (
              <Typography variant="h6" fontWeight={600} color="primary">
                {workingMemberCount}
              </Typography>
            )}

            {totalUsers !== undefined && (
              <Typography
                variant="body2"
                fontWeight={600}
                color="text.secondary"
              >
                / {totalUsers} {t("Working")}
              </Typography>
            )}
          </Box>
        )}
      </Box>
      {/* « ‹ 1 / 3 › »  then rows per page (client's footer) */}
      <Stack direction="row" alignItems="center" gap="2px" className="table-pagination">
        <IconButton
          size="small"
          sx={pagerSx}
          title={t("First page")}
          onClick={() => onPageChange(0)}
          disabled={!canPrev}
        >
          <IconChevronsLeft />
        </IconButton>
        <IconButton
          size="small"
          sx={pagerSx}
          title={t("Previous page")}
          onClick={() => onPageChange(page - 1)}
          disabled={!canPrev}
        >
          <IconChevronLeft />
        </IconButton>
        <Typography color="textSecondary" className="f-14" sx={{ px: "6px", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
          {page + 1} / {pages}
        </Typography>
        <IconButton
          size="small"
          sx={pagerSx}
          title={t("Next page")}
          onClick={() => onPageChange(page + 1)}
          disabled={!canNext}
        >
          <IconChevronRight />
        </IconButton>
        <IconButton
          size="small"
          sx={pagerSx}
          title={t("Last page")}
          onClick={() => onPageChange(pages - 1)}
          disabled={!canNext}
        >
          <IconChevronsRight />
        </IconButton>
        <CustomSelect
          size="small"
          value={pageSize}
          aria-label={t("Rows per page")}
          onChange={(e: { target: { value: any } }) =>
            onPageSizeChange(Number(e.target.value))
          }
          sx={{
            ml: "10px",
            minWidth: 68,
            "&&": { height: 32, minHeight: 32 },
            "& .MuiSelect-select": { fontSize: "0.8125rem", py: 0, pl: "11px", display: "flex", alignItems: "center" },
            "& .MuiOutlinedInput-notchedOutline": { borderColor: "#e0e3e6", borderRadius: "8px" },
            "& .MuiSelect-icon": { right: 4, width: 18 },
            borderRadius: "8px",
          }}
        >
          {PAGE_SIZE_OPTIONS.map((size) => (
            <MenuItem key={size} value={size}>
              {size}
            </MenuItem>
          ))}
        </CustomSelect>
      </Stack>
    </Stack>
  );
};

interface TablePaginationFooterProps {
  table: any;
  totalRows: number;
  selectedCount?: number;
  totalUsers?: number;
  workingMemberCount?: number;
  sx?: any;
}

/** The footer driven by a tanstack table. */
export const TablePaginationFooter: React.FC<TablePaginationFooterProps> = ({
  table,
  totalRows,
  selectedCount,
  ...rest
}) => {
  const rowSelection = table.getState().rowSelection;
  const tableSelectedCount = rowSelection
    ? Object.keys(rowSelection).filter((key) => rowSelection[key]).length
    : 0;
  const { pageIndex, pageSize } = table.getState().pagination;

  return (
    <PaginationFooter
      page={pageIndex}
      pageSize={pageSize}
      totalRows={totalRows}
      visibleRows={table.getRowModel().rows.length}
      pageCount={table.getPageCount()}
      onPageChange={(p) => table.setPageIndex(p)}
      onPageSizeChange={(size) => table.setPageSize(size)}
      selectedCount={selectedCount !== undefined ? selectedCount : tableSelectedCount}
      {...rest}
    />
  );
};

export default TablePaginationFooter;
