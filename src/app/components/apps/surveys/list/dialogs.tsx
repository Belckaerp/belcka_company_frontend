"use client";

import React, { useEffect, useState } from "react";
import { Avatar, Box, Button, Radio, Stack, Typography } from "@mui/material";
import toast from "react-hot-toast";
import api from "@/utils/axios";
import { userMatchesSearch } from "@/utils/userSearch";
import { apiMessage } from "../settings/nhf-rates/types";
import { ModalShell, modalPrimaryBtnSx, modalSubtitleSx, modalTextBtnSx } from "../shared/FormModal";
import SearchField from "../shared/SearchField";
import { pillSx } from "../shared/listStyle";
import { NO_SURVEYORS_TEXT, SurveyOptions, SurveyRow } from "./types";

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((x) => x[0]?.toUpperCase())
    .join("");

// ---------- assign a surveyor ----------
export const AssignDialog: React.FC<{
  survey: SurveyRow | null;
  surveyors: SurveyOptions["surveyors"];
  onClose: () => void;
  onAssigned: () => void;
}> = ({ survey, surveyors, onClose, onAssigned }) => {
  const [pick, setPick] = useState<number | null>(null);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setPick(survey?.surveyor?.id ?? null);
    setQ("");
  }, [survey]);
  // name or trade name
  const list = surveyors.filter((u) => userMatchesSearch(u, q, u.name));
  const assign = async () => {
    if (!survey || !pick) return;
    setBusy(true);
    try {
      const res = await api.post(`surveys/${survey.id}/assign`, { surveyor_id: pick });
      toast.success(res.data.message);
      onAssigned();
    } catch (e) {
      toast.error(apiMessage(e, "Could not assign the survey."));
    }
    setBusy(false);
  };
  return (
    // client's centred modal: search, then one card per surveyor
    <ModalShell
      open={!!survey}
      width={500}
      title={`Assign survey · ${survey?.reference ?? ""}`}
      subtitle={[survey?.title, survey?.address?.name].filter(Boolean).join(" · ")}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button onClick={onClose} disabled={busy} sx={modalTextBtnSx}>
            Close
          </Button>
          <Button variant="contained" disabled={!pick || busy} onClick={assign} sx={modalPrimaryBtnSx}>
            {busy ? "Assigning..." : "Assign"}
          </Button>
        </>
      }
    >
      <SearchField value={q} onChange={setQ} placeholder="Search surveyors..." fullWidth autoFocus iconStart />
      <Stack spacing="8px" sx={{ maxHeight: 320, overflowY: "auto", mt: "-5px" }}>
        {list.map((u) => (
          <Stack
            key={u.id}
            direction="row"
            spacing="12px"
            alignItems="center"
            onClick={() => setPick(u.id)}
            sx={{
              px: "12px",
              py: "9px",
              borderRadius: "8px",
              cursor: "pointer",
              border: "1px solid",
              borderColor: pick === u.id ? "primary.main" : "#e0e3e6",
              bgcolor: pick === u.id ? "primary.light" : "#fff",
              "&:hover": { borderColor: "primary.main" },
            }}
          >
            <Radio size="small" checked={pick === u.id} sx={{ p: 0 }} />
            <Avatar src={u.image ?? undefined} sx={{ width: 30, height: 30, fontSize: 12 }}>
              {initials(u.name)}
            </Avatar>
            <Typography sx={{ fontSize: "0.875rem", fontWeight: 500, color: "#11142d", flex: 1, minWidth: 0 }} noWrap>
              {u.name}
            </Typography>
            <Box component="span" sx={pillSx(u.open_surveys ? "blue" : "grey")}>
              {u.open_surveys} open
            </Box>
          </Stack>
        ))}
        {!list.length && (
          <Typography sx={{ ...modalSubtitleSx, textAlign: "center", py: 2 }}>
            {surveyors.length ? "No surveyor matches the search." : NO_SURVEYORS_TEXT}
          </Typography>
        )}
      </Stack>
    </ModalShell>
  );
};
