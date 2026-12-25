"use client";

import React, { useCallback, useRef, useState } from "react";
import {
  Box,
  Button,
  Divider,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import { createColumnHelper } from "@tanstack/react-table";
import { IconPlus, IconTrash, IconUpload } from "@tabler/icons-react";
import toast from "react-hot-toast";
import api from "@/utils/axios";
import SearchField from "@/app/components/apps/surveys/shared/SearchField";
import { useServerTable } from "@/hooks/useServerTable";
import TablePaginationFooter from "@/app/components/common/TablePaginationFooter";
import InventoryTable from "@/app/components/apps/inventory-new/shared/InventoryTable";
import { ConfirmModal as ConfirmDialog } from "@/app/components/apps/surveys/shared/FormModal";
import { apiMessage } from "../nhf-rates/types";
import { NameDrawer } from "./drawers";
import ImportTemplateDialog from "./ImportTemplateDialog";
import TemplateDetail from "./TemplateDetail";
import { TemplateRow, plural } from "./types";
import { useSettingsAccess } from "../access";
import { HowItWorksButton, HowItWorksNotes } from "@/app/components/apps/surveys/shared/HowItWorks";
import RowActions from "@/app/components/apps/surveys/shared/RowActions";
import { ddmmyyyy, pillSx, subLineSx, toolbarButtonSx, toolbarRowSx, toolbarSearchSx, tableHeadSx } from "@/app/components/apps/surveys/shared/listStyle";

const columnHelper = createColumnHelper<TemplateRow>();
const num = (v: number) => <Typography className="f-14">{v.toLocaleString("en-GB")}</Typography>;

// Survey › Settings › Templates: the list; a template opens in the same place.
const Templates: React.FC = () => {
  const { canEdit } = useSettingsAccess();
  const [openId, setOpenId] = useState<number | null>(null);
  const [all, setAll] = useState<TemplateRow[]>([]);
  const [data, setData] = useState<TemplateRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [nameDlg, setNameDlg] = useState<{ row: TemplateRow | null } | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [toDelete, setToDelete] = useState<TemplateRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [help, setHelp] = useState(false);

  const lastQuery = useRef("");
  // The shared table hook moves back to page 1 when the search / filters change, but calls this fetch before the new page
  // is set, so it would still ask for the old page (empty list). A changed query always asks for page 1.
  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const res = await api.get("survey-templates");
      const rows: TemplateRow[] = res.data.data;
      setAll(rows);
      const q = searchTerm.trim().toLowerCase();
      const list = q ? rows.filter((r) => r.name.toLowerCase().includes(q)) : rows;
      const same = q === lastQuery.current;
      lastQuery.current = q;
      const start = same ? pagination.pageIndex * pagination.pageSize : 0;
      setData(list.slice(start, start + pagination.pageSize));
      setTotalRows(list.length);
      setPageCount(Math.ceil(list.length / pagination.pageSize));
    } catch (e) {
      toast.error(apiMessage(e, "Could not load the templates."));
    }
    setLoading(false);
  };

  const columns = [
    columnHelper.accessor("name", {
      header: "Template",
      cell: ({ row }) => (
        <Box sx={{ cursor: "pointer", minWidth: 0 }} onClick={() => setOpenId(row.original.id)}>
          <Typography className="f-14" fontWeight={500}>{row.original.name}</Typography>
          <Typography sx={subLineSx}>
            {row.original.source === "import" ? `Imported${row.original.source_file ? ` · ${row.original.source_file}` : ""}` : "Made by hand"}
          </Typography>
        </Box>
      ),
    }),
    columnHelper.accessor("rooms", { header: "Areas", cell: ({ getValue }) => num(getValue()) }),
    columnHelper.accessor("groups", { header: "Groups", cell: ({ getValue }) => num(getValue()) }),
    columnHelper.accessor("elements", { header: "Elements", cell: ({ getValue }) => num(getValue()) }),
    columnHelper.display({
      id: "nhf",
      header: "NHF check",
      cell: ({ row }) =>
        row.original.not_in_nhf ? (
          <Tooltip title="Elements whose code is not in any NHF sheet (no price yet)">
            <Box component="span" sx={pillSx("amber")}>{`${row.original.not_in_nhf} not in NHF`}</Box>
          </Tooltip>
        ) : row.original.elements ? (
          <Box component="span" sx={pillSx("green")}>All priced</Box>
        ) : (
          <Typography className="f-14">-</Typography>
        ),
    }),
    columnHelper.accessor("updated_at", { header: "Updated", cell: ({ getValue }) => <Typography className="f-14">{ddmmyyyy(getValue())}</Typography> }),
    columnHelper.display({
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <RowActions
          name={row.original.name}
          onView={() => setOpenId(row.original.id)}
          viewTitle="Open"
          onEdit={canEdit ? () => setNameDlg({ row: row.original }) : undefined}
          editTitle="Rename"
          more={canEdit ? [{ label: "Delete", icon: <IconTrash size={16} />, danger: true, onClick: () => setToDelete(row.original) }] : undefined}
        />
      ),
    }),
  ];

  const { table, pagination, setPageCount, totalRows, setTotalRows } = useServerTable({
    data,
    columns,
    fetchData: fetchTemplates,
    debounceDependencies: [searchTerm, openId],
    enableSorting: false,
  });

  const saveName = async (name: string): Promise<string | null> => {
    try {
      if (nameDlg?.row) {
        const res = await api.put(`survey-templates/${nameDlg.row.id}`, { name });
        toast.success(res.data.message);
        setNameDlg(null);
        fetchTemplates();
      } else {
        const res = await api.post("survey-templates", { name });
        toast.success(res.data.message);
        setNameDlg(null);
        setOpenId(res.data.data.id);
      }
      return null;
    } catch (e) {
      return apiMessage(e, "Could not save.");
    }
  };

  const doDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      const res = await api.delete(`survey-templates/${toDelete.id}`);
      toast.success(res.data.message);
      setToDelete(null);
      fetchTemplates();
    } catch (e) {
      toast.error(apiMessage(e, "Could not delete the template."));
    }
    setDeleting(false);
  };

  const back = useCallback(() => setOpenId(null), []);
  if (openId) return <TemplateDetail id={openId} onBack={back} />;

  return (
    <Box sx={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      {/* Toolbar (client's design): search on the left; How it works, Import from Excel, Add template on the right */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        alignItems={{ xs: "stretch", sm: "center" }}
        justifyContent="space-between"
        gap={1}
        sx={toolbarRowSx}
      >
        <Stack direction="row" alignItems="center" justifyContent="end" gap="7px" flexWrap="wrap">
          <SearchField iconStart placeholder="Search templates..." value={searchTerm} onChange={setSearchTerm} sx={toolbarSearchSx} />
          {canEdit && (
            <Button variant="contained" startIcon={<IconUpload size={15} />} onClick={() => setImportOpen(true)} sx={toolbarButtonSx}>
              Import from Excel
            </Button>
          )}
        </Stack>
        <Stack direction="row" alignItems="center" justifyContent="end" gap="7px" flexWrap="wrap">
          <HowItWorksButton outlined open={help} onClick={() => setHelp((x) => !x)} sx={toolbarButtonSx} />
          {canEdit && (
            <>
              <Button variant="contained" startIcon={<IconPlus size={16} />} onClick={() => setNameDlg({ row: null })} sx={toolbarButtonSx}>
                Add template
              </Button>
            </>
          )}
        </Stack>
      </Stack>
      <HowItWorksNotes
        open={help}
        onClose={() => setHelp(false)}
        sx={{ mx: 2, mb: 1.5 }}
        points={[
          <>A <b>template</b> is the checklist the surveyor works through: <b>areas</b> (e.g. Kitchen) › <b>groups</b> › <b>elements</b>, each element with its NHF code.</>,
          <>Every new survey copies the template it is created with. Changing a template later does not change surveys already made.</>,
          <><b>Import from Excel</b> builds a template from a sheet (area, group, element, code). <b>Add template</b> starts an empty one to fill by hand.</>,
          <>The template keeps only the <b>code</b>. The description, unit and rate come from <b>NHF rates</b>, so a rate change there shows here at once.</>,
          <><b>NHF check</b> shows how many elements have a code that is in no NHF sheet (no price yet). Open the template to fix them.</>,
          <>Deleting a template removes it from new surveys only; surveys already made keep their copy. Only a company admin can add, change or delete templates.</>,
        ]}
      />
      <Divider />
      {/* 60px rows, 12px cell padding (client's template list) */}
      <Box sx={{ "--table-row-height": "60px", flex: 1, minHeight: 130, display: "flex", flexDirection: "column", "& .MuiTableCell-root": { px: "12px" }, ...tableHeadSx }}>
        <InventoryTable table={table} loading={loading} rowCount={data.length} />
      </Box>
      <Divider />
      <TablePaginationFooter table={table} totalRows={totalRows} />

      <NameDrawer
        open={!!nameDlg}
        title={nameDlg?.row ? "Rename template" : "Add template"}
        label="Template name"
        placeholder="e.g. Camden Voids SOW"
        hint={nameDlg?.row ? undefined : "Then add the areas, groups and elements, or import them from Excel."}
        initial={nameDlg?.row?.name ?? ""}
        submitLabel={nameDlg?.row ? "Save" : "Add template"}
        onClose={() => setNameDlg(null)}
        onSave={saveName}
      />
      <ImportTemplateDialog
        open={importOpen}
        templateNames={all.map((t) => t.name)}
        onClose={() => setImportOpen(false)}
        onImported={(id) => {
          setImportOpen(false);
          setOpenId(id);
        }}
      />
      <ConfirmDialog
        open={!!toDelete}
        title="Delete template"
        confirmLabel="Delete"
        confirmColor="error"
        busy={deleting}
        onClose={() => setToDelete(null)}
        onConfirm={doDelete}
        message={toDelete ? <>Delete the template <b>{toDelete.name}</b> with {plural(toDelete.rooms, "area")} and {plural(toDelete.elements, "element")}?</> : ""}
      />
    </Box>
  );
};

export default Templates;
