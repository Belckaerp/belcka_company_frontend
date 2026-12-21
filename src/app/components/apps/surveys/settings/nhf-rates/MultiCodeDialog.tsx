"use client";

import React, { useEffect, useRef, useState } from "react";
import { Box, Button, CircularProgress, IconButton, Link, Stack, TextField, Tooltip, Typography } from "@mui/material";
import { IconPlus, IconTrash } from "@tabler/icons-react";
import { ModalShell, modalPrimaryBtnSx, modalSubtitleSx, modalTextBtnSx } from "@/app/components/apps/surveys/shared/FormModal";
import { actionSx } from "@/app/components/apps/surveys/shared/listStyle";
import api from "@/utils/axios";
import { uomOptions } from "@/app/components/apps/surveys/shared/units";
import { SearchSelect } from "@/app/components/apps/surveys/shared/SearchSelect";
import { NhfCode, NhfSheet, apiMessage } from "./types";
import { defaultUnit, unitFromText, useUnits } from "@/app/components/apps/surveys/shared/units";

type Row = { key: string; code: string; short_name: string; uom: string; rate: string; element_1: string; err?: string; note?: string; checking?: boolean };

// column headings of the rows (client table head: .875rem, 500, normal letter spacing)
const headSx = { fontSize: "0.875rem", fontWeight: 500, color: "#11142d", letterSpacing: "normal", lineHeight: 1.5 };

let seq = 0;
const newRow = (): Row => ({ key: `c${++seq}`, code: "", short_name: "", uom: defaultUnit(), rate: "", element_1: "" });
const isBlank = (r: Row) => !r.code.trim() && !r.short_name.trim() && !r.rate.trim() && !r.element_1.trim();
const keyOf = (code: string) => code.trim().toLowerCase();

/** NHF rates › Add element: several codes at once. Each code must be new in this sheet (checked as you type). */
const MultiCodeDialog: React.FC<{
  open: boolean;
  sheet: NhfSheet | null;
  onClose: () => void;
  onSaved: (message: string) => void;
  /** The full form for one code (long description, Element 2 and 3). */
  onMoreOptions: () => void;
}> = ({ open, sheet, onClose, onSaved, onMoreOptions }) => {
  const [rows, setRows] = useState<Row[]>([newRow()]);
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState("");
  const [inSheet, setInSheet] = useState<Record<string, boolean>>({});
  const { codes } = useUnits();
  const refs = useRef<Record<string, HTMLInputElement | null>>({});
  const focusKey = useRef<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const first = newRow();
    setRows([first]);
    setFormErr("");
    setInSheet({});
    focusKey.current = first.key;
  }, [open]);
  useEffect(() => {
    if (focusKey.current && refs.current[focusKey.current]) {
      refs.current[focusKey.current]?.focus();
      focusKey.current = null;
    }
  });

  const update = (key: string, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch, err: "err" in patch ? patch.err : undefined } : r)));
  const addRow = () => {
    const r = newRow();
    focusKey.current = r.key;
    setRows((rs) => [...rs, r]);
  };
  const removeRow = (key: string) => setRows((rs) => (rs.length === 1 ? [newRow()] : rs.filter((r) => r.key !== key)));

  // is the code already in this sheet? (and is it in another sheet?)
  const check = async (codes: string[]) => {
    if (!sheet) return;
    const list = [...new Set(codes.map((c) => c.trim()).filter(Boolean))].filter((c) => inSheet[keyOf(c)] === undefined);
    if (!list.length) return;
    setRows((rs) => rs.map((r) => (list.some((c) => keyOf(c) === keyOf(r.code)) ? { ...r, checking: true } : r)));
    const found: Record<string, boolean> = {};
    const other: Record<string, string> = {};
    await Promise.all(
      list.map(async (c) => {
        try {
          const res = await api.get(`nhf-rates/sheets/${sheet.id}/codes?${new URLSearchParams({ search: c, page: "1", limit: "20" })}`);
          found[keyOf(c)] = (res.data.data as NhfCode[]).some((x) => keyOf(x.code) === keyOf(c));
        } catch {
          found[keyOf(c)] = false;
        }
      }),
    );
    try {
      const res = await api.get(`nhf-rates/lookup?codes=${encodeURIComponent(list.join(","))}`);
      (res.data.data as any[]).forEach((h) => h.found && h.sheet_id !== sheet.id && (other[keyOf(h.code)] = h.sheet_name));
    } catch {
      /* only a hint */
    }
    setInSheet((m) => ({ ...m, ...found }));
    setRows((rs) =>
      rs.map((r) =>
        list.some((c) => keyOf(c) === keyOf(r.code))
          ? { ...r, checking: false, note: other[keyOf(r.code)] ? `Also in ${other[keyOf(r.code)]}; the sheet with the later effective date is used.` : undefined }
          : r,
      ),
    );
  };

  // rows from Excel: Code, Short name, UOM, Base rate, Element 1 (tab separated)
  const onPaste = (key: string) => (e: React.ClipboardEvent) => {
    const text = e.clipboardData.getData("text");
    if (!/[\t\n]/.test(text.trim())) return;
    e.preventDefault();
    const parsed = text
      .replace(/\r/g, "")
      .split("\n")
      .filter((l) => l.trim())
      .map((l) => {
        const [code = "", short_name = "", uom = "", rate = "", element_1 = ""] = l.split("\t").map((c) => c.trim());
        return { ...newRow(), code, short_name, uom: uom ? unitFromText(uom) || uom.trim().toLowerCase() : defaultUnit(), rate: rate.replace(/[£,\s]/g, ""), element_1 };
      });
    setRows((rs) => {
      const at = rs.findIndex((r) => r.key === key);
      const cur = rs[at];
      return [...rs.slice(0, at), ...(isBlank(cur) ? [] : [cur]), ...parsed, ...rs.slice(at + 1).filter((r) => !isBlank(r))];
    });
    check(parsed.map((p) => p.code));
  };

  const filled = rows.filter((r) => !isBlank(r));
  // problems shown live: code already in the sheet, or twice in the list
  const counts: Record<string, number> = {};
  filled.forEach((r) => r.code.trim() && (counts[keyOf(r.code)] = (counts[keyOf(r.code)] ?? 0) + 1));
  const liveErr = (r: Row) =>
    !r.code.trim() ? undefined : inSheet[keyOf(r.code)] ? `Code ${r.code.trim()} is already in ${sheet?.name}` : counts[keyOf(r.code)] > 1 ? `Code ${r.code.trim()} is twice in the list` : undefined;

  const submit = async () => {
    setFormErr("");
    if (!sheet) return;
    if (!filled.length) return setFormErr("Add at least one code");
    let bad = false;
    setRows((rs) =>
      rs.map((r) => {
        if (isBlank(r)) return r;
        const err = !r.code.trim()
          ? "Enter a code"
          : !r.short_name.trim()
            ? "Enter a short name"
            : r.rate.trim() === "" || Number.isNaN(Number(r.rate))
              ? "Enter the base rate as a number"
              : !codes.includes(r.uom)
                ? `Unit “${r.uom}” is not in Survey settings › Units. Add it there, or pick another unit.`
                : liveErr(r);
        if (err) bad = true;
        return { ...r, err };
      }),
    );
    if (bad) return;
    setBusy(true);
    try {
      const res = await api.post(`nhf-rates/sheets/${sheet.id}/codes/bulk`, {
        codes: filled.map((r) => ({ code: r.code.trim(), short_name: r.short_name.trim(), uom: r.uom, rate: Number(r.rate), element_1: r.element_1.trim() || undefined })),
      });
      onSaved(res.data.message);
    } catch (x: any) {
      const rowErrors: { index: number; message: string }[] | undefined = x?.response?.data?.row_errors;
      if (rowErrors?.length) {
        const byKey: Record<string, string> = {};
        rowErrors.forEach((e) => filled[e.index] && (byKey[filled[e.index].key] = e.message));
        setRows((rs) => rs.map((r) => (byKey[r.key] ? { ...r, err: byKey[r.key] } : r)));
      }
      setFormErr(apiMessage(x, "Could not add the codes."));
    }
    setBusy(false);
  };

  const enterNext = (i: number) => (e: React.KeyboardEvent) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    if (i === rows.length - 1) addRow();
    else refs.current[rows[i + 1].key]?.focus();
  };

  return (
    // client's centred modal, wide for the rows
    <ModalShell
      open={open}
      width={1100}
      title={`Add elements · ${sheet?.name ?? ""}`}
      subtitle={
        <>
          Add one or many codes. Each code can be in this sheet once. Press <b>Enter</b> for a new row, or paste rows from Excel (Code, Short name, UOM, Base rate, Element 1).
        </>
      }
      onClose={onClose}
      busy={busy}
      contentSx={{ gap: 0 }}
      footerStart={
        formErr ? (
          <Typography sx={{ fontSize: "0.875rem", color: "error.main" }}>{formErr}</Typography>
        ) : (
          <Typography sx={modalSubtitleSx}>
            {filled.length} {filled.length === 1 ? "code" : "codes"} ·{" "}
            <Link component="button" type="button" onClick={onMoreOptions} sx={{ verticalAlign: "baseline", fontSize: "inherit" }}>
              One code with all details
            </Link>
          </Typography>
        )
      }
      footer={
        <>
          <Button onClick={onClose} disabled={busy} sx={modalTextBtnSx}>
            Close
          </Button>
          <Button variant="contained" onClick={submit} disabled={busy} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <IconPlus size={16} />} sx={modalPrimaryBtnSx}>
            {filled.length > 1 ? `Add ${filled.length} elements` : "Add element"}
          </Button>
        </>
      }
    >
      <Box sx={{ overflowX: "auto" }}>
        <Box sx={{ minWidth: 900 }}>
          <Stack direction="row" gap="8px" sx={{ px: "4px", pb: "8px", borderBottom: "1px solid #e0e3e6" }}>
            {[["#", 28], ["Code *", 150], ["Short name *", 0], ["UOM", 130], ["Base rate (£) *", 120], ["Element 1", 180], ["", 30]].map(([l, w]) => (
              <Typography key={String(l) || "x"} sx={{ ...headSx, ...(w ? { width: Number(w), flexShrink: 0 } : { flex: 1 }) }}>
                {l}
              </Typography>
            ))}
          </Stack>
          {rows.map((r, i) => {
            const err = r.err ?? liveErr(r);
            return (
              <Box key={r.key} sx={{ px: "4px", py: "8px", borderBottom: "1px solid #e0e3e6", bgcolor: err ? "#fff5f5" : undefined }}>
                <Stack direction="row" gap="8px" alignItems="center">
                  <Typography sx={{ fontSize: "0.875rem", color: "#777e89", width: 28, flexShrink: 0 }}>{i + 1}</Typography>
                  <TextField
                    size="small"
                    placeholder="e.g. 432899"
                    value={r.code}
                    inputRef={(el) => (refs.current[r.key] = el)}
                    onChange={(e) => update(r.key, { code: e.target.value, note: undefined })}
                    onBlur={() => r.code.trim() && check([r.code])}
                    onPaste={onPaste(r.key)}
                    onKeyDown={enterNext(i)}
                    error={!!err}
                    sx={{ width: 150, flexShrink: 0 }}
                    slotProps={{ input: { endAdornment: r.checking ? <CircularProgress size={14} /> : undefined } }}
                  />
                  <TextField size="small" sx={{ flex: 1 }} placeholder="e.g. towel rail: renew heated" value={r.short_name} onChange={(e) => update(r.key, { short_name: e.target.value })} onPaste={onPaste(r.key)} onKeyDown={enterNext(i)} />
                  <SearchSelect clearable={false} options={uomOptions(codes, r.uom)} value={r.uom} onChange={(v) => v && update(r.key, { uom: v })} fullWidth={false} sx={{ width: 130, flexShrink: 0 }} />
                  <TextField size="small" placeholder="0.00" value={r.rate} onChange={(e) => update(r.key, { rate: e.target.value })} onKeyDown={enterNext(i)} sx={{ width: 120, flexShrink: 0 }} slotProps={{ htmlInput: { inputMode: "decimal" } }} />
                  <TextField size="small" placeholder="Optional" value={r.element_1} onChange={(e) => update(r.key, { element_1: e.target.value })} onKeyDown={enterNext(i)} sx={{ width: 180, flexShrink: 0 }} />
                  <Tooltip title="Remove row">
                    <IconButton onClick={() => removeRow(r.key)} sx={{ ...actionSx, color: "#b74653", "&:hover": { bgcolor: "#fbeff1", color: "#b74653" } }}>
                      <IconTrash size={16} />
                    </IconButton>
                  </Tooltip>
                </Stack>
                {(err || r.note) && (
                  <Typography variant="caption" display="block" sx={{ pl: "36px", pt: "4px", color: err ? "error.main" : "#777e89" }}>
                    {err ?? r.note}
                  </Typography>
                )}
              </Box>
            );
          })}
          <Button startIcon={<IconPlus size={16} />} onClick={addRow} sx={{ ...modalTextBtnSx, color: "primary.main", mt: "10px" }}>
            Add row
          </Button>
          <Typography sx={{ ...modalSubtitleSx, mt: "6px" }}>Base rate without uplift: the uplift is added per project.</Typography>
        </Box>
      </Box>
    </ModalShell>
  );
};

export default MultiCodeDialog;
