"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Box, Button, List, ListItemButton, ListItemIcon, ListItemText, Radio, Typography } from "@mui/material";
import { IconDoor, IconFolder } from "@tabler/icons-react";
import { ModalShell, modalPrimaryBtnSx, modalSubtitleSx, modalTextBtnSx } from "@/app/components/apps/surveys/shared/FormModal";
import SearchField from "@/app/components/apps/surveys/shared/SearchField";
import { allPlaces } from "./MultiAddDialog";
import { TemplateDetail, TplNode, pathOf } from "./types";

/** "Move to…": pick the area or group that the selected elements / group go into. */
const MoveToDialog: React.FC<{
  open: boolean;
  template: TemplateDetail;
  label: string;
  /** Groups being moved: they and their sub-groups cannot be the target. */
  groupIds: number[];
  onClose: () => void;
  onMove: (targetId: number) => Promise<unknown>;
}> = ({ open, template, label, groupIds, onClose, onMove }) => {
  const [target, setTarget] = useState<number | null>(null);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) {
      setTarget(null);
      setQ("");
    }
  }, [open]);

  const blocked = useMemo(() => {
    const out = new Set<number>();
    const add = (n: TplNode) => {
      out.add(n.id);
      n.children.forEach(add);
    };
    groupIds.forEach((g) => {
      const n = pathOf(template.rooms, g).slice(-1)[0];
      if (n) add(n);
    });
    return out;
  }, [template, groupIds]);
  const places = allPlaces(template.rooms).filter((p) => !blocked.has(p.id) && (!q.trim() || p.label.toLowerCase().includes(q.trim().toLowerCase())));

  const move = async () => {
    if (!target) return;
    setBusy(true);
    await onMove(target);
    setBusy(false);
  };

  return (
    // client's centred modal: search, then the list of areas and groups
    <ModalShell
      open={open}
      width={560}
      title={`Move ${label}`}
      subtitle="Choose the area or group to move it to."
      onClose={onClose}
      busy={busy}
      contentSx={{ gap: "10px", px: 0, pb: "8px" }}
      footer={
        <>
          <Button onClick={onClose} disabled={busy} sx={modalTextBtnSx}>
            Close
          </Button>
          <Button variant="contained" disabled={!target || busy} onClick={move} sx={modalPrimaryBtnSx}>
            {busy ? "Moving..." : "Move here"}
          </Button>
        </>
      }
    >
      <Box sx={{ px: "24px" }}>
        <SearchField value={q} onChange={setQ} placeholder="Search areas and groups..." fullWidth autoFocus iconStart />
      </Box>
      <List dense sx={{ maxHeight: 420, overflowY: "auto", py: 0, borderTop: "1px solid #e0e3e6", borderBottom: "1px solid #e0e3e6", bgcolor: "#fff" }}>
        {places.map((p) => (
          <ListItemButton
            key={p.id}
            selected={target === p.id}
            onClick={() => setTarget(p.id)}
            sx={{
              pl: `${24 + (q.trim() ? 0 : p.depth * 20)}px`,
              pr: "24px",
              py: "5px",
              "&:hover": { bgcolor: "primary.light" },
              "&.Mui-selected, &.Mui-selected:hover": { bgcolor: "primary.light" },
            }}
          >
            <Radio size="small" checked={target === p.id} sx={{ p: 0.5, mr: 0.5 }} />
            <ListItemIcon sx={{ minWidth: 28 }}>{p.kind === "room" ? <IconDoor size={17} color="#1e4db7" /> : <IconFolder size={17} color="#7D92A9" />}</ListItemIcon>
            <ListItemText
              primary={q.trim() ? p.label : p.label.split(" › ").slice(-1)[0]}
              slotProps={{ primary: { sx: { fontSize: "0.875rem", fontWeight: p.kind === "room" ? 600 : 400, color: "#11142d" } } }}
            />
          </ListItemButton>
        ))}
        {!places.length && <Typography sx={{ ...modalSubtitleSx, px: "24px", py: 2 }}>No area or group matches.</Typography>}
      </List>
    </ModalShell>
  );
};

export default MoveToDialog;
