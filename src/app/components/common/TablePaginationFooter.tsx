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

interface TablePaginationFooterProps {
  table: any;
  totalRows: number;
  selectedCount?: number;
  totalUsers?: number;
  workingMemberCount?: number;
}

export const TablePaginationFooter: React.FC<TablePaginationFooterProps> = ({
  table,
  totalRows,
  selectedCount,
  totalUsers,
  workingMemberCount,
}) => {
  const { t } = useTranslation();
  const tableSelectedCount = table.getState().rowSelection
    ? Object.keys(table.getState().rowSelection).filter(
        (key) => table.getState().rowSelection[key],
      ).length
    : 0;

  const finalSelectedCount =
    selectedCount !== undefined ? selectedCount : tableSelectedCount;

  // "Showing 1 to 50 of 120 entries": the rows on this page (client's footer).
  const { pageIndex, pageSize } = table.getState().pagination;
  const visibleRows = table.getRowModel().rows.length;
  const firstRow = visibleRows ? pageIndex * pageSize + 1 : 0;
  const lastRow = visibleRows ? Math.min(Math.max(totalRows, visibleRows), pageIndex * pageSize + visibleRows) : 0;
  const pageCount = Math.max(1, table.getPageCount());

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
    >
      <Box display="flex" alignItems="center" gap={1}>
        <Typography color="textSecondary" className="f-14">
          {finalSelectedCount > 0
            ? t("table.selectedFrom", {
                selected: finalSelectedCount,
                visible: visibleRows,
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
          onClick={() => table.setPageIndex(0)}
          disabled={!table.getCanPreviousPage()}
        >
          <IconChevronsLeft />
        </IconButton>
        <IconButton
          size="small"
          sx={pagerSx}
          title={t("Previous page")}
          onClick={() => table.previousPage()}
          disabled={!table.getCanPreviousPage()}
        >
          <IconChevronLeft />
        </IconButton>
        <Typography color="textSecondary" className="f-14" sx={{ px: "6px", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
          {pageIndex + 1} / {pageCount}
        </Typography>
        <IconButton
          size="small"
          sx={pagerSx}
          title={t("Next page")}
          onClick={() => table.nextPage()}
          disabled={!table.getCanNextPage()}
        >
          <IconChevronRight />
        </IconButton>
        <IconButton
          size="small"
          sx={pagerSx}
          title={t("Last page")}
          onClick={() => table.setPageIndex(table.getPageCount() - 1)}
          disabled={!table.getCanNextPage()}
        >
          <IconChevronsRight />
        </IconButton>
        <CustomSelect
          size="small"
          value={pageSize}
          aria-label={t("Rows per page")}
          onChange={(e: { target: { value: any } }) =>
            table.setPageSize(Number(e.target.value))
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
          {[50, 100, 250, 500].map((size) => (
            <MenuItem key={size} value={size}>
              {size}
            </MenuItem>
          ))}
        </CustomSelect>
      </Stack>
    </Stack>
  );
};

export default TablePaginationFooter;
