"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Collapse,
  Divider,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  IconAlertTriangle,
  IconArrowBackUp,
  IconArrowLeft,
  IconArrowsMove,
  IconChevronDown,
  IconChevronRight,
  IconChevronsDown,
  IconChevronsUp,
  IconClipboard,
  IconCopy,
  IconDoor,
  IconDotsVertical,
  IconPencil,
  IconFolder,
  IconFolderPlus,
  IconHistory,
  IconListDetails,
  IconPlus,
  IconSearch,
  IconTrash,
  IconX,
} from "@tabler/icons-react";
import Image from "next/image";
import toast from "react-hot-toast";
import api from "@/utils/axios";
import SearchField from "@/app/components/apps/surveys/shared/SearchField";
import { NhfSheet, apiMessage, money, uomLabel } from "../nhf-rates/types";
import { AddToNhfDrawer, ElementDrawer, NameDrawer } from "./drawers";
import MultiAddDialog from "./MultiAddDialog";
import MoveToDialog from "./MoveToDialog";
import { HowItWorksButton, HowItWorksNotes } from "@/app/components/apps/surveys/shared/HowItWorks";
import { TemplateDetail as Detail, TplElement, TplNode, countEls, countGroups, pathOf, plural } from "./types";
import RowActions from "@/app/components/apps/surveys/shared/RowActions";
import { actionSx, pillSx, subLineSx, toolbarButtonSx, toolbarSearchSx } from "@/app/components/apps/surveys/shared/listStyle";
import { ConfirmModal as ConfirmDialog, modalDangerBtnSx } from "@/app/components/apps/surveys/shared/FormModal";
import { WARN_BG, WARN_BORDER, WARN_TEXT } from "@/app/components/apps/surveys/shared/colors";
import { useSettingsAccess } from "../access";

type NameDlg = { kind: "room" | "group" | "rename-node" | "rename-template"; parentId?: number; node?: TplNode } | null;
type DelDlg = { kind: "node"; node: TplNode } | { kind: "element"; element: TplElement } | { kind: "selected"; ids: number[] } | { kind: "template" } | null;

// ---------- copy / paste / move and undo ----------
type Clip = { elements: number[]; nodes: number[]; label: string; names: string[] };
type UndoStep = { label: string; run: () => Promise<unknown> };
const UNDO_STEPS = 10;

type Ctx = {
  sel: Set<number>;
  toggle: (id: number) => void;
  clip: Clip | null;
  pasteInto: (targetId: number) => void;
  closed: Record<number, boolean>;
  setClosed: React.Dispatch<React.SetStateAction<Record<number, boolean>>>;
  query: string;
  match: (e: TplElement) => boolean;
  visible: (n: TplNode) => boolean;
  onEdit: (e: TplElement) => void;
  onDelete: (e: TplElement) => void;
  onAddToNhf: (e: TplElement) => void;
  onAddHere: (nodeId: number) => void;
  onMenu: (anchor: HTMLElement, node: TplNode) => void;
};
const TreeCtx = createContext<Ctx | null>(null);

// client's look for the tree: 1px #e0e3e6 lines, light grey group rows, .875rem dark text, blue 30px actions
const LINE = "1px solid #e0e3e6";
const textSx = { fontSize: "0.875rem", lineHeight: 1.5, color: "#11142d", letterSpacing: "normal" };
const mutedSx = { ...textSx, color: "#777e89" };
const headSx = { ...textSx, fontWeight: 500 };
// small outlined button inside a row (Paste here, Add to NHF): 30px, 9px corners
const smallBtnSx = { "&&&": { minHeight: 30, height: 30, px: "10px", py: "4px", lineHeight: 1.5 }, borderRadius: "9px", fontWeight: 600, whiteSpace: "nowrap", minWidth: 0 };
const useTree = () => useContext(TreeCtx)!;

/** First names of a list, e.g. “Paint ceiling, Renew carpet +2 more”. */
const preview = (names: string[], max = 2) => (names.length <= max ? names.join(", ") : `${names.slice(0, max).join(", ")} +${names.length - max} more`);

const PasteHere: React.FC<{ targetId: number; compact?: boolean }> = ({ targetId, compact }) => {
  const c = useTree();
  if (!c.clip) return null;
  const btn = (
    <Button
      size="small"
      variant="outlined"
      startIcon={compact ? undefined : <IconClipboard size={15} />}
      onClick={(e) => {
        e.stopPropagation();
        c.pasteInto(targetId);
      }}
      sx={{ ...smallBtnSx, bgcolor: "#fff", borderColor: "#a0a8ce", ...(compact ? { "&&&": { minHeight: 26, height: 26, px: "6px", py: 0 } } : {}), "&:hover": { bgcolor: "primary.light", borderColor: "primary.main" } }}
    >
      {compact ? <IconClipboard size={15} /> : "Paste here"}
    </Button>
  );
  return compact ? <Tooltip title={`Paste ${c.clip.label} here`}>{btn}</Tooltip> : btn;
};

const ElementRow: React.FC<{ e: TplElement; depth: number }> = ({ e, depth }) => {
  const c = useTree();
  const { canEdit } = useSettingsAccess();
  const selected = c.sel.has(e.id);
  const notInNhf = e.nhf && !e.nhf.found;
  return (
    <Stack
      direction="row"
      alignItems="center"
      gap={1}
      sx={{
        pl: 1 + depth * 2.5,
        pr: 1,
        py: "6px",
        minHeight: 46,
        borderBottom: LINE,
        bgcolor: selected ? "primary.light" : "#fff",
        "&:hover": { bgcolor: selected ? "primary.light" : "#f6f8fb" },
        "&:hover .row-hint": { opacity: 1 },
      }}
    >
      {canEdit && <Checkbox
        size="small"
        className="row-hint"
        checked={selected}
        onChange={() => c.toggle(e.id)}
        sx={{ p: 0.25, opacity: selected || c.sel.size ? 1 : 0.45 }}
        slotProps={{ input: { "aria-label": `Select ${e.name}` } }}
      />}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography noWrap sx={{ ...textSx, fontWeight: 500 }}>{e.name}</Typography>
        {e.description && e.description.toLowerCase() !== e.name.toLowerCase() && (
          <Typography noWrap sx={subLineSx}>{e.description}</Typography>
        )}
      </Box>
      <Box sx={{ width: 110, textAlign: "left" }}>
        {e.code ? <Box component="span" sx={pillSx("grey")}>{e.code}</Box> : <Typography sx={subLineSx}>Custom</Typography>}
      </Box>
      <Typography sx={{ ...mutedSx, width: 60 }}>{uomLabel(e.uom)}</Typography>
      <Typography sx={{ ...mutedSx, width: 50, textAlign: "right" }}>{e.default_qty ?? "–"}</Typography>
      <Box sx={{ width: 120, textAlign: "right" }}>
        {notInNhf && !canEdit ? (
          <Box component="span" sx={pillSx("amber")}>Not in NHF</Box>
        ) : notInNhf ? (
          <Tooltip title="This code is not in any NHF sheet, so it has no price">
            <Button size="small" variant="outlined" sx={{ ...smallBtnSx, color: WARN_TEXT, borderColor: WARN_BORDER, "&:hover": { color: WARN_TEXT, borderColor: WARN_TEXT, bgcolor: WARN_BG } }} onClick={() => c.onAddToNhf(e)}>Add to NHF</Button>
          </Tooltip>
        ) : (
          <Tooltip title={e.nhf && e.nhf.found ? `Base rate from ${e.nhf.sheet_name}` : "Rate kept on this element"}>
            <Typography sx={{ ...textSx, fontWeight: 600 }}>{money(e.rate)}</Typography>
          </Tooltip>
        )}
      </Box>
      {/* client's row actions: pencil, and Delete in the ⋮ menu */}
      <Box sx={{ width: 68, display: canEdit ? "flex" : "none", justifyContent: "flex-end" }}>
        <RowActions name={e.name} onEdit={() => c.onEdit(e)} more={[{ label: "Delete", icon: <IconTrash size={16} />, danger: true, onClick: () => c.onDelete(e) }]} />
      </Box>
    </Stack>
  );
};

const GroupBlock: React.FC<{ g: TplNode; depth: number }> = ({ g, depth }) => {
  const c = useTree();
  const { canEdit } = useSettingsAccess();
  if (c.query && !c.visible(g)) return null;
  const isClosed = c.closed[g.id] && !c.query;
  return (
    <Box>
      <Stack direction="row" alignItems="center" gap={1} sx={{ pl: 1 + depth * 2.5, pr: 1, py: "5px", minHeight: 42, bgcolor: "#f8f9fa", borderBottom: LINE }}>
        <IconButton size="small" sx={{ ...actionSx, width: 26, height: 26, minHeight: 26, color: "#5a6169" }} onClick={() => c.setClosed((x) => ({ ...x, [g.id]: !x[g.id] }))} aria-label={isClosed ? "Open group" : "Close group"}>
          {isClosed ? <IconChevronRight size={16} /> : <IconChevronDown size={16} />}
        </IconButton>
        <IconFolder size={16} color="#7D92A9" />
        <Typography sx={{ ...textSx, fontWeight: 600, flex: 1 }} noWrap>{g.name}</Typography>
        <PasteHere targetId={g.id} />
        <Typography sx={{ ...subLineSx, whiteSpace: "nowrap" }}>{plural(countEls(g), "element")}</Typography>
        {canEdit && <Tooltip title="Add elements here"><IconButton onClick={() => c.onAddHere(g.id)} sx={actionSx} aria-label={`Add elements to ${g.name}`}><IconPlus size={17} /></IconButton></Tooltip>}
        {canEdit && <Tooltip title="More"><IconButton onClick={(e) => c.onMenu(e.currentTarget, g)} sx={actionSx} aria-label={`More actions for ${g.name}`}><IconDotsVertical size={17} /></IconButton></Tooltip>}
      </Stack>
      <Collapse in={!isClosed} unmountOnExit>
        {g.elements.filter(c.match).map((e) => <ElementRow key={e.id} e={e} depth={depth + 1} />)}
        {g.children.map((ch) => <GroupBlock key={ch.id} g={ch} depth={depth + 1} />)}
        {!g.elements.length && !g.children.length && (
          <Typography display="block" sx={{ ...subLineSx, pl: 6 + depth * 2.5, py: 1, borderBottom: LINE, bgcolor: "#fff" }}>
            No elements yet. Use <b>+</b> to add some, or paste copied elements here.
          </Typography>
        )}
      </Collapse>
    </Box>
  );
};

// One template: areas on the left, the selected area's groups and elements on the right.
// small heading inside an area: "Elements directly in …" and "Groups"
const SubHead: React.FC<{ icon: React.ReactNode; label: string }> = ({ icon, label }) => (
  <Stack direction="row" alignItems="center" gap={0.75} sx={{ px: 2, py: "6px", bgcolor: "#f8f9fa", borderBottom: LINE, color: "#777e89" }}>
    {icon}
    <Typography sx={{ ...subLineSx, fontWeight: 500 }}>{label}</Typography>
  </Stack>
);

const TemplateDetail: React.FC<{ id: number; onBack: () => void }> = ({ id, onBack }) => {
  const { canEdit } = useSettingsAccess();
  const [t, setT] = useState<Detail | null>(null);
  const [sheets, setSheets] = useState<NhfSheet[]>([]);
  const [roomId, setRoomId] = useState<number | null>(null);
  const [closed, setClosed] = useState<Record<number, boolean>>({});
  const [q, setQ] = useState("");
  const [help, setHelp] = useState(false);
  const [nameDlg, setNameDlg] = useState<NameDlg>(null);
  const [elDlg, setElDlg] = useState<{ nodeId: number | null; element: TplElement | null } | null>(null);
  const [addDlg, setAddDlg] = useState<number | null>(null);
  const [nhfDlg, setNhfDlg] = useState<TplElement | null>(null);
  const [del, setDel] = useState<DelDlg>(null);
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState<{ anchor: HTMLElement; node: TplNode } | null>(null);
  const [nhfAnchor, setNhfAnchor] = useState<HTMLElement | null>(null);
  const [sel, setSel] = useState<Set<number>>(new Set());
  const [clip, setClip] = useState<Clip | null>(null);
  const [moveDlg, setMoveDlg] = useState<{ elements: number[]; nodes: number[]; label: string } | null>(null);
  const [undo, setUndo] = useState<UndoStep[]>([]);
  const [undoHidden, setUndoHidden] = useState(false);
  const [undoBusy, setUndoBusy] = useState(false);

  const load = useCallback(async (): Promise<Detail | null> => {
    try {
      const [res, sh] = await Promise.all([api.get(`survey-templates/${id}`), api.get("nhf-rates/sheets")]);
      const d: Detail = res.data.data;
      setT(d);
      setSheets((sh.data.data as NhfSheet[]).filter((s) => s.current_version));
      setRoomId((cur) => (cur && d.rooms.some((r) => r.id === cur) ? cur : d.rooms[0]?.id ?? null));
      return d;
    } catch (e) {
      toast.error(apiMessage(e, "Could not load the template."));
      onBack();
      return null;
    }
  }, [id, onBack]);
  useEffect(() => {
    load();
  }, [load]);

  const room = useMemo(() => t?.rooms.find((r) => r.id === roomId) ?? null, [t, roomId]);
  const totals = useMemo(
    () => (t ? { rooms: t.rooms.length, groups: t.rooms.reduce((a, r) => a + countGroups(r), 0), els: t.rooms.reduce((a, r) => a + countEls(r), 0) } : null),
    [t],
  );
  const roomSkipped = t && room ? t.skipped.filter((s) => s.room_name === room.name).length : 0;
  // elements whose code is in no NHF sheet (so they have no price), one entry per code with the first area it is in
  const nhfMissing = useMemo(() => {
    const byCode = new Map<string, { code: string; roomId: number; roomName: string; count: number }>();
    let els = 0;
    t?.rooms.forEach((r) => {
      const walk = (n: TplNode) => {
        n.elements.forEach((e) => {
          if (!e.code || !e.nhf || e.nhf.found) return;
          els++;
          const k = e.code.toLowerCase();
          const cur = byCode.get(k);
          if (cur) cur.count++;
          else byCode.set(k, { code: e.code, roomId: r.id, roomName: r.name, count: 1 });
        });
        n.children.forEach(walk);
      };
      walk(r);
    });
    return { els, codes: [...byCode.values()] };
  }, [t]);
  const nodeName = useCallback((nid: number) => (t ? pathOf(t.rooms, nid).slice(-1)[0]?.name ?? "" : ""), [t]);
  const elementById = useCallback(
    (eid: number, d: Detail | null = t): TplElement | null => {
      if (!d) return null;
      const walk = (n: TplNode): TplElement | null => n.elements.find((e) => e.id === eid) ?? n.children.map(walk).find(Boolean) ?? null;
      return d.rooms.map(walk).find(Boolean) ?? null;
    },
    [t],
  );

  // ---------- undo (up to 10 steps; the bar's Undo takes back the newest) ----------
  const pushUndo = (label: string, run: () => Promise<unknown>) => {
    setUndo((s) => [...s.slice(-(UNDO_STEPS - 1)), { label, run }]);
    setUndoHidden(false);
  };
  const lastUndo = undo[undo.length - 1];
  const undoLast = async () => {
    if (!lastUndo || undoBusy) return;
    setUndoBusy(true);
    try {
      await lastUndo.run();
      toast.success(`Undone: ${lastUndo.label}`);
      setUndo((s) => s.slice(0, -1));
    } catch (e) {
      toast.error(apiMessage(e, "Could not undo it. The template has changed since."));
      setUndo((s) => s.slice(0, -1));
    }
    await load();
    setUndoBusy(false);
  };

  // ---------- API helpers ----------
  const paste = async (body: { element_ids?: number[]; node_ids?: number[]; target_id: number; mode: "copy" | "move" }) => (await api.post(`survey-templates/${id}/paste`, body)).data;
  const undoPaste = (data: any) => async () => {
    if (data.element_ids?.length) await api.post(`survey-templates/${id}/elements/delete`, { ids: data.element_ids });
    for (const n of data.node_ids ?? []) await api.delete(`survey-templates/nodes/${n}`);
    if (data.moved?.length) await api.put(`survey-templates/${id}/elements/place`, { items: data.moved });
    if (data.moved_nodes?.length) await api.put(`survey-templates/${id}/nodes/place`, { items: data.moved_nodes });
  };
  const nothingDone = (data: any) => !data.element_ids?.length && !data.node_ids?.length && !data.moved?.length && !data.moved_nodes?.length;

  // ---------- selection / clipboard ----------
  const toggle = (eid: number) =>
    setSel((s) => {
      const n = new Set(s);
      if (n.has(eid)) n.delete(eid);
      else n.add(eid);
      return n;
    });
  const selNames = [...sel].map((x) => elementById(x)?.name).filter((x): x is string => !!x);
  const copySelected = () => {
    if (!sel.size) return;
    const label = sel.size === 1 ? `“${selNames[0] ?? "element"}”` : `${sel.size} elements`;
    setClip({ elements: [...sel], nodes: [], label, names: selNames });
    setSel(new Set());
    toast.success(`${label} copied. Use Paste here on any group or area.`);
  };
  const pasteInto = async (targetId: number) => {
    if (!clip) return;
    try {
      const res = await paste({ element_ids: clip.elements, node_ids: clip.nodes, target_id: targetId, mode: "copy" });
      const d = await load();
      if (nothingDone(res.data)) return toast(res.message, { icon: "ℹ️" });
      toast.success(res.message);
      pushUndo(`paste into ${nodeName(targetId)}`, undoPaste(res.data));
      // one element pasted into its own group: open the copy so it can be renamed
      const src = clip.elements.length === 1 && !clip.nodes.length ? elementById(clip.elements[0], d) : null;
      if (src && src.node_id === targetId && res.data.element_ids.length === 1) {
        const copy = elementById(res.data.element_ids[0], d);
        if (copy) setElDlg({ nodeId: copy.node_id, element: copy });
      }
      if (targetId !== roomId && d?.rooms.some((r) => r.id === targetId)) setRoomId(targetId);
    } catch (e) {
      toast.error(apiMessage(e, "Could not paste."));
    }
  };
  const moveTo = async (targetId: number) => {
    if (!moveDlg) return;
    try {
      const res = await paste({ element_ids: moveDlg.elements, node_ids: moveDlg.nodes, target_id: targetId, mode: "move" });
      setMoveDlg(null);
      setSel(new Set());
      const name = nodeName(targetId);
      await load();
      if (nothingDone(res.data)) return toast(res.message, { icon: "ℹ️" });
      toast.success(res.message);
      pushUndo(`move ${moveDlg.label} to ${name}`, undoPaste(res.data));
    } catch (e) {
      toast.error(apiMessage(e, "Could not move."));
    }
  };

  // keyboard: Ctrl/⌘+C copies the selection, Ctrl/⌘+V pastes into the open area, Ctrl/⌘+Z undoes, Esc clears
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (nameDlg || elDlg || addDlg || moveDlg || del || nhfDlg) return;
      const el = e.target as HTMLElement;
      // typing in a text box keeps the normal copy / paste / undo; a ticked checkbox does not count
      const typing = !!el && (el.isContentEditable || el.tagName === "TEXTAREA" || (el.tagName === "INPUT" && !["checkbox", "radio", "button"].includes((el as HTMLInputElement).type)));
      if (typing) return;
      const mod = e.metaKey || e.ctrlKey;
      const k = e.key.toLowerCase();
      if (mod && k === "c" && sel.size && !window.getSelection()?.toString()) {
        e.preventDefault();
        copySelected();
      } else if (mod && k === "v" && clip && roomId) {
        e.preventDefault();
        pasteInto(roomId);
      } else if (mod && k === "z" && !e.shiftKey && lastUndo) {
        e.preventDefault();
        undoLast();
      } else if (e.key === "Escape" && (sel.size || clip)) {
        // clear the selection / clipboard only; do not close Survey Settings
        e.preventDefault();
        e.stopPropagation();
        if (sel.size) setSel(new Set());
        else setClip(null);
      }
    };
    // capture phase: runs before the drawer's own Esc handling
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });

  // ---------- names / delete ----------
  const saveName = async (name: string): Promise<string | null> => {
    if (!nameDlg || !t) return null;
    try {
      let res;
      if (nameDlg.kind === "room") res = await api.post(`survey-templates/${t.id}/nodes`, { name });
      else if (nameDlg.kind === "group") res = await api.post(`survey-templates/${t.id}/nodes`, { name, parent_id: nameDlg.parentId });
      else if (nameDlg.kind === "rename-node") res = await api.put(`survey-templates/nodes/${nameDlg.node!.id}`, { name });
      else res = await api.put(`survey-templates/${t.id}`, { name });
      toast.success(res.data.message);
      if (nameDlg.kind === "room" && res.data.data?.id) setRoomId(res.data.data.id);
      if (nameDlg.kind === "group" && nameDlg.parentId) setClosed((c) => ({ ...c, [nameDlg.parentId!]: false }));
      setNameDlg(null);
      await load();
      return null;
    } catch (e) {
      return apiMessage(e, "Could not save.");
    }
  };

  const doDelete = async () => {
    if (!del || !t) return;
    setBusy(true);
    try {
      let res;
      if (del.kind === "node") res = await api.delete(`survey-templates/nodes/${del.node.id}`);
      else if (del.kind === "element") res = await api.post(`survey-templates/${t.id}/elements/delete`, { ids: [del.element.id] });
      else if (del.kind === "selected") res = await api.post(`survey-templates/${t.id}/elements/delete`, { ids: del.ids });
      else res = await api.delete(`survey-templates/${t.id}`);
      setDel(null);
      toast.success(res.data.message);
      if (del.kind === "template") onBack();
      else {
        const ids = del.kind === "element" ? [del.element.id] : del.kind === "selected" ? del.ids : [];
        if (del.kind === "selected") setSel(new Set());
        if (ids.length) pushUndo(del.kind === "element" ? `delete “${del.element.name}”` : `delete ${plural(ids.length, "element")}`, () => api.post(`survey-templates/${t.id}/elements/restore`, { ids }));
        await load();
      }
    } catch (e) {
      toast.error(apiMessage(e, "Could not delete."));
    }
    setBusy(false);
  };

  // search inside the area: keep matching elements (and the groups that hold them)
  const query = q.trim().toLowerCase();
  const match = (e: TplElement) => !query || e.name.toLowerCase().includes(query) || (e.code ?? "").toLowerCase().includes(query) || (e.description ?? "").toLowerCase().includes(query);
  const visible = (n: TplNode): boolean => n.elements.some(match) || n.children.some(visible);

  if (!t || !totals) {
    return <Box textAlign="center" py={6}><CircularProgress size={28} /></Box>;
  }

  const allIds: number[] = [];
  const collect = (n: TplNode) => n.children.forEach((c) => { allIds.push(c.id); collect(c); });
  if (room) collect(room);
  // elements of the open area that the search shows (for "select all")
  const shownEls: number[] = [];
  const collectEls = (n: TplNode) => {
    n.elements.filter(match).forEach((e) => shownEls.push(e.id));
    n.children.forEach(collectEls);
  };
  if (room) collectEls(room);
  const allShownSelected = shownEls.length > 0 && shownEls.every((x) => sel.has(x));
  const barMode: "sel" | "clip" | "undo" | null = sel.size ? "sel" : clip ? "clip" : lastUndo && !undoHidden ? "undo" : null;

  const ctx: Ctx = {
    sel,
    toggle,
    clip,
    pasteInto,
    closed,
    setClosed,
    query,
    match,
    visible,
    onEdit: (e) => setElDlg({ nodeId: e.node_id, element: e }),
    onDelete: (e) => setDel({ kind: "element", element: e }),
    onAddToNhf: (e) => setNhfDlg(e),
    onAddHere: (nid) => setAddDlg(nid),
    onMenu: (anchor, n) => setMenu({ anchor, node: n }),
  };

  const undoButton = (
    <Tooltip title={lastUndo ? `Undo: ${lastUndo.label} (Ctrl/⌘ + Z)` : "Nothing to undo yet"}>
      <span>
        <Button size="small" startIcon={undoBusy ? <CircularProgress size={14} color="inherit" /> : <IconArrowBackUp size={16} />} disabled={!lastUndo || undoBusy} onClick={undoLast} sx={{ ...smallBtnSx, "&&&": { minHeight: 34, height: 34, px: "12px", py: "6px" }, color: "#11142d", "&:hover": { bgcolor: "primary.light" } }}>
          Undo{undo.length > 1 ? ` (${undo.length})` : ""}
        </Button>
      </span>
    </Tooltip>
  );
  const badge = (content: React.ReactNode, tone: "primary" | "grey") => (
    <Box sx={{ minWidth: 34, height: 34, px: 1, borderRadius: "9px", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 600, fontSize: "0.875rem", flexShrink: 0, bgcolor: tone === "primary" ? "primary.main" : "#eef0f2", color: tone === "primary" ? "#fff" : "#5a6169" }}>
      {content}
    </Box>
  );

  return (
    <TreeCtx.Provider value={ctx}>
      <Box sx={{ flex: 1, minHeight: 0, height: "100%", display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* header */}
        <Stack sx={{ px: "17px", pt: "4px", pb: "10px" }} direction={{ xs: "column", md: "row" }} alignItems={{ md: "center" }} gap={1}>
          <Stack direction="row" alignItems="center" gap={1}>
            <Tooltip title="Back to templates"><IconButton onClick={onBack} aria-label="Back to templates" sx={{ ...actionSx, width: 36, height: 36, color: "#11142d" }}><IconArrowLeft size={20} /></IconButton></Tooltip>
            <Box>
              <Typography component="h2" sx={{ fontSize: "1.285rem", fontWeight: 500, lineHeight: 1.4, color: "#11142d" }}>{t.name}</Typography>
              <Typography sx={mutedSx}>
                {plural(totals.rooms, "area")} · {plural(totals.groups, "group")} · {plural(totals.els, "element")}
                {t.source === "import" && t.source_file ? ` · imported from ${t.source_file}` : ""}
                {nhfMissing.els > 0 && (
                  <>
                    {" · "}
                    <Tooltip title="These codes are in no NHF sheet, so their elements have no price. Click to see them.">
                      <Box
                        component="button"
                        type="button"
                        onClick={(e: React.MouseEvent<HTMLElement>) => setNhfAnchor(e.currentTarget)}
                        sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, verticalAlign: "bottom", p: 0, border: 0, bgcolor: "transparent", font: "inherit", color: WARN_TEXT, fontWeight: 600, textDecoration: "underline", cursor: "pointer" }}
                      >
                        <IconAlertTriangle size={15} />
                        {plural(nhfMissing.codes.length, "code")} not in NHF
                      </Box>
                    </Tooltip>
                  </>
                )}
              </Typography>
            </Box>
            <Menu anchorEl={nhfAnchor} open={!!nhfAnchor} onClose={() => setNhfAnchor(null)} slotProps={{ paper: { sx: { maxWidth: 380 } } }}>
              <Typography component="div" sx={{ ...subLineSx, px: 2, pt: 0.5, pb: 1, whiteSpace: "normal" }}>
                {plural(nhfMissing.els, "element")} {nhfMissing.els === 1 ? "has" : "have"} no price. Open one and click <b>Add to NHF</b> to give its code a base rate.
              </Typography>
              <Divider />
              {nhfMissing.codes.map((m) => (
                <MenuItem
                  key={m.code}
                  onClick={() => {
                    setNhfAnchor(null);
                    setRoomId(m.roomId);
                    setQ(m.code);
                  }}
                >
                  <ListItemIcon><IconSearch size={16} /></ListItemIcon>
                  <Typography sx={{ ...textSx, flex: 1 }}><b>{m.code}</b> · {m.roomName}</Typography>
                  {m.count > 1 && <Typography sx={{ ...subLineSx, ml: 2 }}>{m.count} elements</Typography>}
                </MenuItem>
              ))}
            </Menu>
          </Stack>
          <Stack direction="row" gap={1} ml={{ md: "auto" }} alignItems="center">
            <HowItWorksButton open={help} onClick={() => setHelp((x) => !x)} />
            {canEdit && (
              <>
                <Button variant="outlined" startIcon={<IconPencil size={15} />} onClick={() => setNameDlg({ kind: "rename-template" })} sx={toolbarButtonSx}>Rename</Button>
                <Button variant="outlined" startIcon={<IconTrash size={15} />} onClick={() => setDel({ kind: "template" })} sx={{ ...modalDangerBtnSx, ...toolbarButtonSx, "&&.MuiButton-outlined:hover": { bgcolor: "#fbeff1", color: "#b74653", borderColor: "#b74653" } }}>Delete</Button>
              </>
            )}
          </Stack>
        </Stack>
        <HowItWorksNotes
          open={help}
          onClose={() => setHelp(false)}
          sx={{ mx: "17px", mb: 1 }}
          points={[
            <><b>Areas</b> are on the left (e.g. General, Kitchen). Click one to see its <b>groups</b> and <b>elements</b> on the right.</>,
            <>Each element has an <b>NHF code</b>. Its description, unit and rate are read from <b>NHF rates</b>; an element whose code is in no NHF sheet shows <b>Add to NHF</b> (no price yet).</>,
            <><b>Add area</b>, <b>Add group</b> and <b>Add element</b> build the tree. Add element takes one or many rows, and you can paste rows from Excel.</>,
            <>Tick elements to <b>copy</b>, <b>move</b> or <b>delete</b> them together. Ctrl/⌘+C copies, Ctrl/⌘+V pastes into the open area, Ctrl/⌘+Z undoes (last 10 steps).</>,
            <>The surveyor sees this same tree in the app, in this order. Changes here apply to <b>new surveys only</b>; surveys already made keep their own copy.</>,
          ]}
        />
        <Divider sx={{ borderColor: "#e0e3e6" }} />

        {!t.rooms.length ? (
          <Box sx={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 1, py: 6 }}>
            <Image src="/images/no-data.png" alt="No areas" width={150} height={150} />
            <Typography sx={{ fontSize: "1.1rem", fontWeight: 500, color: "#11142d" }}>This template has no areas yet</Typography>
            <Typography sx={mutedSx}>Start with the first area, for example General or Kitchen.</Typography>
            {canEdit && <Button variant="contained" startIcon={<IconPlus size={16} />} sx={{ ...toolbarButtonSx, mt: 1 }} onClick={() => setNameDlg({ kind: "room" })}>Add area</Button>}
          </Box>
        ) : (
          <Box sx={{ flex: 1, minHeight: 0, overflow: "hidden", display: "flex", flexDirection: { xs: "column", md: "row" } }}>
            {/* areas */}
            <Box sx={{ width: { md: 250 }, flexShrink: 0, borderRight: { md: LINE }, borderBottom: { xs: LINE, md: 0 }, p: "10px", overflowY: "auto" }}>
              <Typography sx={{ ...subLineSx, fontWeight: 500, px: 1, py: 0.5 }}>Areas ({t.rooms.length})</Typography>
              {t.rooms.map((r) => {
                const active = r.id === roomId;
                return (
                  <Stack
                    key={r.id}
                    direction="row"
                    alignItems="center"
                    gap={1}
                    onClick={() => {
                      setRoomId(r.id);
                      setQ("");
                    }}
                    sx={{ px: "10px", minHeight: 36, borderRadius: "7px", cursor: "pointer", bgcolor: active ? "primary.light" : "transparent", color: active ? "primary.main" : "#777e89", "&:hover": { bgcolor: "primary.light", color: "primary.main" } }}
                  >
                    <IconDoor size={17} />
                    <Typography noWrap sx={{ ...textSx, color: "inherit", flex: 1, fontWeight: active ? 500 : 400 }}>{r.name}</Typography>
                    <PasteHere targetId={r.id} compact />
                    <Typography sx={{ ...subLineSx, color: "inherit" }}>{countEls(r)}</Typography>
                  </Stack>
                );
              })}
              {canEdit && (
                <Button fullWidth startIcon={<IconPlus size={16} />} sx={{ ...toolbarButtonSx, mt: 1, borderRadius: "9px", fontWeight: 600, border: "1px dashed #a0a8ce", "&:hover": { bgcolor: "primary.light", borderColor: "primary.main" } }} onClick={() => setNameDlg({ kind: "room" })}>
                  Add area
                </Button>
              )}
            </Box>

            {/* selected area */}
            {room && (
              <Box sx={{ flex: 1, minWidth: 0, minHeight: 0, display: "flex", flexDirection: "column", position: "relative" }}>
                <Stack direction="row" alignItems="center" flexWrap="wrap" columnGap={1.5} rowGap={1} sx={{ px: "17px", py: "10px", minHeight: 56 }}>
                  <Box sx={{ minWidth: 140 }}>
                    <Typography noWrap sx={{ fontSize: "1rem", fontWeight: 500, lineHeight: 1.5, color: "#11142d" }}>{room.name}</Typography>
                    <Typography noWrap component="div" sx={subLineSx}>
                      {plural(countGroups(room), "group")} · {plural(countEls(room), "element")}
                      {roomSkipped > 0 && (
                        <>
                          {" · "}
                          {canEdit ? (
                            <Box component="span" sx={{ color: WARN_TEXT, fontWeight: 600, cursor: "pointer", textDecoration: "underline" }} onClick={() => setElDlg({ nodeId: room.id, element: null })}>
                              {roomSkipped} skipped at import
                            </Box>
                          ) : (
                            <Box component="span" sx={{ color: WARN_TEXT, fontWeight: 600 }}>
                              {roomSkipped} skipped at import
                            </Box>
                          )}
                        </>
                      )}
                    </Typography>
                  </Box>
                  <SearchField placeholder={`Search in ${room.name}...`} value={q} onChange={setQ} iconStart sx={{ ...toolbarSearchSx, flex: "1 1 220px", maxWidth: 320, width: "auto" }} />
                  <Stack direction="row" gap={0.5} ml="auto" flexWrap="wrap" alignItems="center">
                    {allIds.length > 0 && (
                      <>
                        <Tooltip title="Expand all groups">
                          <span>
                            <IconButton sx={actionSx} disabled={allIds.every((x) => !closed[x])} onClick={() => setClosed((c) => ({ ...c, ...Object.fromEntries(allIds.map((x) => [x, false])) }))}>
                              <IconChevronsDown size={18} />
                            </IconButton>
                          </span>
                        </Tooltip>
                        <Tooltip title="Collapse all groups">
                          <span>
                            <IconButton sx={actionSx} disabled={allIds.every((x) => closed[x])} onClick={() => setClosed((c) => ({ ...c, ...Object.fromEntries(allIds.map((x) => [x, true])) }))}>
                              <IconChevronsUp size={18} />
                            </IconButton>
                          </span>
                        </Tooltip>
                        <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />
                      </>
                    )}
                    <PasteHere targetId={room.id} />
                    {canEdit && (
                      <>
                        <Button variant="outlined" startIcon={<IconFolderPlus size={16} />} onClick={() => setNameDlg({ kind: "group", parentId: room.id })} sx={toolbarButtonSx}>Add group</Button>
                        <Button variant="contained" startIcon={<IconPlus size={16} />} onClick={() => setAddDlg(room.id)} sx={toolbarButtonSx}>Add element</Button>
                        <RowActions
                          name={room.name}
                          onEdit={() => setNameDlg({ kind: "rename-node", node: room })}
                          editTitle="Rename area"
                          more={[{ label: "Delete area", icon: <IconTrash size={16} />, danger: true, onClick: () => setDel({ kind: "node", node: room }) }]}
                        />
                      </>
                    )}
                  </Stack>
                </Stack>
                <Divider sx={{ borderColor: "#e0e3e6" }} />
                {/* column heads, as the client's table head */}
                <Stack direction="row" alignItems="center" gap={1} sx={{ pl: 1, pr: 1, minHeight: 42, bgcolor: "#fff", borderBottom: LINE }}>
                  <Tooltip title={allShownSelected ? "Clear selection" : `Select all in ${room.name}`}>
                    <Checkbox
                      style={canEdit ? undefined : { display: "none" }}
                      size="small"
                      sx={{ p: 0.25 }}
                      disabled={!shownEls.length}
                      checked={allShownSelected}
                      indeterminate={!allShownSelected && shownEls.some((x) => sel.has(x))}
                      onChange={() => setSel(allShownSelected ? new Set() : new Set(shownEls))}
                      slotProps={{ input: { "aria-label": `Select all in ${room.name}` } }}
                    />
                  </Tooltip>
                  <Typography sx={{ ...headSx, flex: 1 }}>Element</Typography>
                  <Typography sx={{ ...headSx, width: 110 }}>Code</Typography>
                  <Typography sx={{ ...headSx, width: 60 }}>UOM</Typography>
                  <Typography sx={{ ...headSx, width: 50, textAlign: "right" }}>Qty</Typography>
                  <Typography sx={{ ...headSx, width: 120, textAlign: "right" }}>Rate</Typography>
                  <Box sx={{ width: 68 }} />
                </Stack>
                <Box sx={{ flex: 1, overflowY: "auto", pb: barMode ? 11 : 0 }}>
                  {room.elements.some(match) && room.children.length > 0 && <SubHead icon={<IconListDetails size={14} />} label={`Elements directly in ${room.name}`} />}
                  {room.elements.filter(match).map((e) => <ElementRow key={e.id} e={e} depth={0} />)}
                  {room.elements.some(match) && room.children.some(visible) && <SubHead icon={<IconFolder size={14} />} label="Groups" />}
                  {room.children.map((g) => <GroupBlock key={g.id} g={g} depth={0} />)}
                  {!query && !barMode && (room.elements.length > 0 || room.children.length > 0) && (
                    <Typography component="div" sx={{ ...subLineSx, px: 2, py: 1.25 }}>
                      Tip: tick rows to copy, move or delete them together, then use <b>Paste here</b> on any group or area. Every change can be undone. On a
                      group, <b>+</b> adds elements and <b>⋮</b> renames, copies, moves or deletes it.
                    </Typography>
                  )}
                  {!room.elements.length && !room.children.length && (
                    <Box sx={{ textAlign: "center", py: 5 }}>
                      <Typography sx={{ ...textSx, fontWeight: 600 }}>Nothing in {room.name} yet.</Typography>
                      <Typography sx={mutedSx}>
                        Use <b>Add group</b> above for a group such as Floor, Window or Door, or <b>Add element</b> to add one directly to the area.
                      </Typography>
                    </Box>
                  )}
                  {query && !room.elements.some(match) && !room.children.some(visible) && (
                    <Typography sx={{ ...mutedSx, textAlign: "center", py: 4 }}>No element matches “{q.trim()}” in {room.name}.</Typography>
                  )}
                </Box>

                {/* action bar: selection, clipboard or the last change (Undo) */}
                {barMode && (
                  <Paper
                    elevation={0}
                    role="toolbar"
                    aria-label="Selected elements"
                    sx={{
                      position: "absolute",
                      left: 16,
                      right: 16,
                      bottom: 12,
                      px: 1.5,
                      py: 1,
                      borderRadius: "9px",
                      border: LINE,
                      bgcolor: "#fff",
                      boxShadow: "0 10px 30px rgba(0,0,0,.14)",
                      display: "flex",
                      alignItems: "center",
                      gap: 1,
                      flexWrap: "wrap",
                    }}
                  >
                    {barMode === "sel" && (
                      <>
                        <Stack direction="row" alignItems="center" gap={1.25} sx={{ flex: 1, minWidth: 180 }}>
                          {badge(sel.size, "primary")}
                          <Box sx={{ minWidth: 0 }}>
                            <Typography sx={{ ...textSx, fontWeight: 600, lineHeight: 1.3 }}>{sel.size === 1 ? "element selected" : "elements selected"}</Typography>
                            <Typography noWrap sx={subLineSx}>{preview(selNames)}</Typography>
                          </Box>
                        </Stack>
                        <Tooltip title="Copy (Ctrl/⌘ + C), then use Paste here on any group or area">
                          <Button size="small" variant="contained" startIcon={<IconCopy size={16} />} onClick={copySelected} sx={toolbarButtonSx}>Copy</Button>
                        </Tooltip>
                        <Button size="small" variant="outlined" startIcon={<IconArrowsMove size={16} />} onClick={() => setMoveDlg({ elements: [...sel], nodes: [], label: plural(sel.size, "element") })} sx={toolbarButtonSx}>
                          Move to…
                        </Button>
                        <Button size="small" variant="outlined" startIcon={<IconTrash size={16} />} onClick={() => setDel({ kind: "selected", ids: [...sel] })} sx={{ ...modalDangerBtnSx, ...toolbarButtonSx, "&&.MuiButton-outlined:hover": { bgcolor: "#fbeff1", color: "#b74653", borderColor: "#b74653" } }}>
                          Delete
                        </Button>
                        <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />
                        {undoButton}
                        <Tooltip title="Clear selection (Esc)"><IconButton onClick={() => setSel(new Set())} aria-label="Clear selection" sx={{ ...actionSx, color: "#777e89" }}><IconX size={18} /></IconButton></Tooltip>
                      </>
                    )}
                    {barMode === "clip" && clip && (
                      <>
                        <Stack direction="row" alignItems="center" gap={1.25} sx={{ flex: 1, minWidth: 200 }}>
                          {badge(<IconClipboard size={18} />, "primary")}
                          <Box sx={{ minWidth: 0 }}>
                            <Typography sx={{ ...textSx, fontWeight: 600, lineHeight: 1.3 }}>{clip.label} copied</Typography>
                            <Typography noWrap sx={subLineSx}>
                              {clip.names.length ? `${preview(clip.names)} · ` : ""}use Paste here on any group or area
                            </Typography>
                          </Box>
                        </Stack>
                        <Button size="small" variant="contained" startIcon={<IconClipboard size={16} />} onClick={() => pasteInto(room.id)} sx={toolbarButtonSx}>
                          Paste into {room.name}
                        </Button>
                        <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />
                        {undoButton}
                        <Tooltip title="Cancel copy (Esc)"><IconButton onClick={() => setClip(null)} aria-label="Cancel copy" sx={{ ...actionSx, color: "#777e89" }}><IconX size={18} /></IconButton></Tooltip>
                      </>
                    )}
                    {barMode === "undo" && lastUndo && (
                      <>
                        <Stack direction="row" alignItems="center" gap={1.25} sx={{ flex: 1, minWidth: 200 }}>
                          {badge(<IconHistory size={18} />, "grey")}
                          <Box sx={{ minWidth: 0 }}>
                            <Typography sx={{ ...textSx, fontWeight: 600, lineHeight: 1.3 }}>Last change</Typography>
                            <Typography noWrap sx={subLineSx}>
                              {lastUndo.label.charAt(0).toUpperCase() + lastUndo.label.slice(1)}
                              {undo.length > 1 ? ` · ${undo.length} changes can be undone` : ""}
                            </Typography>
                          </Box>
                        </Stack>
                        {undoButton}
                        <Tooltip title="Hide"><IconButton onClick={() => setUndoHidden(true)} aria-label="Hide" sx={{ ...actionSx, color: "#777e89" }}><IconX size={18} /></IconButton></Tooltip>
                      </>
                    )}
                  </Paper>
                )}
              </Box>
            )}
          </Box>
        )}
      </Box>

      <Menu anchorEl={menu?.anchor} open={!!menu} onClose={() => setMenu(null)} slotProps={{ paper: { sx: { minWidth: 190, borderRadius: "6px", "& .MuiMenuItem-root": { fontSize: "0.875rem", minHeight: 36 }, "& .MuiListItemIcon-root": { color: "#777e89", minWidth: 30 } } } }}>
        <MenuItem onClick={() => { if (menu) setNameDlg({ kind: "group", parentId: menu.node.id }); setMenu(null); }}>
          <ListItemIcon><IconFolderPlus size={16} /></ListItemIcon>Add sub-group
        </MenuItem>
        <MenuItem onClick={() => { if (menu) setNameDlg({ kind: "rename-node", node: menu.node }); setMenu(null); }}>
          <ListItemIcon><IconPencil size={16} /></ListItemIcon>Rename group
        </MenuItem>
        <MenuItem
          onClick={() => {
            if (menu) {
              setClip({ elements: [], nodes: [menu.node.id], label: `Group “${menu.node.name}”`, names: [] });
              toast.success(`Group “${menu.node.name}” copied. Use Paste here on any group or area.`);
            }
            setMenu(null);
          }}
        >
          <ListItemIcon><IconCopy size={16} /></ListItemIcon>Copy group
        </MenuItem>
        <MenuItem onClick={() => { if (menu) setMoveDlg({ elements: [], nodes: [menu.node.id], label: `group “${menu.node.name}”` }); setMenu(null); }}>
          <ListItemIcon><IconArrowsMove size={16} /></ListItemIcon>Move group to…
        </MenuItem>
        <Divider />
        <MenuItem sx={{ color: "#e33e42" }} onClick={() => { if (menu) setDel({ kind: "node", node: menu.node }); setMenu(null); }}>
          <ListItemIcon sx={{ "&&": { color: "#e33e42" } }}><IconTrash size={16} /></ListItemIcon>Delete group
        </MenuItem>
      </Menu>

      <NameDrawer
        open={!!nameDlg}
        title={nameDlg?.kind === "room" ? "Add area" : nameDlg?.kind === "group" ? "Add group" : nameDlg?.kind === "rename-template" ? "Rename template" : "Rename"}
        label={nameDlg?.kind === "rename-template" ? "Template name" : "Name"}
        placeholder={nameDlg?.kind === "room" ? "e.g. Bedroom 3" : nameDlg?.kind === "group" ? "e.g. Window" : undefined}
        hint={nameDlg?.kind === "group" ? "A group holds elements and can hold sub-groups." : undefined}
        initial={nameDlg?.kind === "rename-node" ? nameDlg.node?.name : nameDlg?.kind === "rename-template" ? t.name : ""}
        submitLabel={nameDlg?.kind === "room" ? "Add area" : nameDlg?.kind === "group" ? "Add group" : "Save"}
        onClose={() => setNameDlg(null)}
        onSave={saveName}
      />
      <MultiAddDialog
        open={addDlg !== null}
        template={t}
        nodeId={addDlg}
        sheets={sheets}
        onClose={() => setAddDlg(null)}
        onSaved={async (m, ids) => {
          toast.success(m);
          setAddDlg(null);
          if (ids.length) pushUndo(`add ${plural(ids.length, "element")}`, () => api.post(`survey-templates/${t.id}/elements/delete`, { ids }));
          await load();
        }}
        onMoreOptions={(nid) => {
          setAddDlg(null);
          setElDlg({ nodeId: nid, element: null });
        }}
      />
      <ElementDrawer
        open={!!elDlg}
        template={t}
        nodeId={elDlg?.nodeId ?? null}
        element={elDlg?.element ?? null}
        sheets={sheets}
        onClose={() => setElDlg(null)}
        onSaved={async (m) => {
          toast.success(m);
          setElDlg(null);
          await load();
        }}
        onSkippedChanged={load}
      />
      <AddToNhfDrawer
        open={!!nhfDlg}
        template={t}
        element={nhfDlg}
        sheets={sheets}
        onClose={() => setNhfDlg(null)}
        onSaved={async () => {
          setNhfDlg(null);
          await load();
        }}
      />
      <MoveToDialog open={!!moveDlg} template={t} label={moveDlg?.label ?? ""} groupIds={moveDlg?.nodes ?? []} onClose={() => setMoveDlg(null)} onMove={moveTo} />
      <ConfirmDialog
        open={!!del}
        title={del?.kind === "template" ? "Delete template" : "Delete"}
        confirmLabel="Delete"
        confirmColor="error"
        busy={busy}
        onClose={() => setDel(null)}
        onConfirm={doDelete}
        message={
          del?.kind === "template" ? (
            <>Delete the template <b>{t.name}</b> with {plural(totals.rooms, "area")} and {plural(totals.els, "element")}?</>
          ) : del?.kind === "node" ? (
            <>Delete <b>{del.node.name}</b> and everything inside it ({plural(countGroups(del.node), "group")}, {plural(countEls(del.node), "element")})? This cannot be undone.</>
          ) : del?.kind === "element" ? (
            <>Delete <b>{del.element.name}</b>? You can undo it from the bar at the bottom.</>
          ) : del?.kind === "selected" ? (
            <>Delete <b>{plural(del.ids.length, "element")}</b>? You can undo it from the bar at the bottom.</>
          ) : (
            ""
          )
        }
      />
    </TreeCtx.Provider>
  );
};

export default TemplateDetail;
