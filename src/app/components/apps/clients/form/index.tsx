"use client";

import React, { useEffect, useState } from "react";
import { Autocomplete, Box, Button, CircularProgress, TextField } from "@mui/material";
import toast from "react-hot-toast";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import api from "@/utils/axios";
import {
  ModalField,
  ModalShell,
  modalOutlinedBtnSx,
  modalPrimaryBtnSx,
} from "@/app/components/apps/surveys/shared/FormModal";

// Add / edit a company client in the client's centred modal: first and last name, email, projects and the login
// expiry date, two fields a row. Same APIs as the old Add Client and Edit Client forms:
// expense/get-resources (projects), company-clients/get (one client), company-clients/registration and company-clients/edit.

type Project = { id: number; name: string };

type Props = {
  open: boolean;
  /** null: add a new client */
  clientId: number | null;
  onClose: () => void;
  /** after a save; `inviteLink` is set when a new client was added */
  onSaved: (inviteLink?: string | null) => void;
};

// Disabled blue button (client's .button.primary:disabled): the same blue, faded, white text.
const disabledPrimarySx = { "&.Mui-disabled": { bgcolor: "primary.main", color: "#fff", opacity: 0.4 } };

const ClientForm: React.FC<Props> = ({ open, clientId, onClose, onSaved }) => {
  const session = useSession();
  const user = session.data?.user as User & { company_id?: number | null };

  const [projects, setProjects] = useState<Project[]>([]);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [selectedProjects, setSelectedProjects] = useState<Project[]>([]);
  const [expireDate, setExpireDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // projects to pick from
  useEffect(() => {
    if (!open || !user?.company_id) return;
    api
      .get("expense/get-resources")
      .then((res) => {
        if (res.data?.IsSuccess) setProjects(res.data?.projects || []);
      })
      .catch((err) => console.error("Failed to fetch resources", err));
  }, [open, user?.company_id]);

  // empty for Add; the client's values for Edit (once the projects are known, to show the chosen ones)
  useEffect(() => {
    if (!open) return;
    if (!clientId) {
      setFirstName("");
      setLastName("");
      setEmail("");
      setSelectedProjects([]);
      setExpireDate("");
      return;
    }
    if (!projects.length) return;
    setLoading(true);
    api
      .get(`company-clients/get?company_id=${user?.company_id}&client_id=${clientId}`)
      .then((res) => {
        const client = res.data?.info?.[0];
        if (!client) return;
        setFirstName(client.first_name || "");
        setLastName(client.last_name || "");
        setEmail(client.email || "");
        setExpireDate(client.expire_date ? String(client.expire_date).split("T")[0] : "");
        const ids = String(client.project_ids || "")
          .split(",")
          .map((s: string) => parseInt(s.trim()))
          .filter((n: number) => !isNaN(n));
        setSelectedProjects(projects.filter((p) => ids.includes(p.id)));
      })
      .catch((err) => console.error("Failed to fetch client", err))
      .finally(() => setLoading(false));
  }, [open, clientId, projects, user?.company_id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        first_name: firstName,
        last_name: lastName,
        email,
        user_role_id: 3,
        company_id: user?.company_id,
        project_ids: selectedProjects.map((p) => p.id).join(","),
        expire_date: expireDate,
      };
      const response = clientId
        ? await api.post("company-clients/edit", { id: clientId, ...payload })
        : await api.post("company-clients/registration", payload);
      if (response.data?.IsSuccess) {
        toast.success(response.data.message);
        onSaved(clientId ? undefined : response.data.info?.invited_link ?? null);
      }
    } catch {
      // the API interceptor shows the error
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      open={open}
      title={clientId ? "Edit client" : "Add client"}
      subtitle={clientId ? undefined : "The client gets an invite link to see their projects"}
      onClose={onClose}
      onSubmit={handleSubmit}
      busy={saving}
      width={700}
      footer={
        <>
          <Button variant="outlined" onClick={onClose} disabled={saving} sx={[modalOutlinedBtnSx, { "&&&": { py: "8px" } }]}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={saving || loading} sx={[modalPrimaryBtnSx, disabledPrimarySx]}>
            {saving ? "Saving..." : clientId ? "Save changes" : "Add client"}
          </Button>
        </>
      }
    >
      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
          <CircularProgress size={28} />
        </Box>
      ) : (
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: "17px" }}>
          <ModalField label="First name">
            <TextField id="client-first-name" fullWidth autoFocus value={firstName} onChange={(e) => setFirstName(e.target.value)} />
          </ModalField>
          <ModalField label="Last name">
            <TextField id="client-last-name" fullWidth value={lastName} onChange={(e) => setLastName(e.target.value)} />
          </ModalField>
          <ModalField label="Email address">
            <TextField id="client-email" type="email" fullWidth value={email} onChange={(e) => setEmail(e.target.value)} />
          </ModalField>
          <ModalField label="Projects">
            <Autocomplete
              multiple
              fullWidth
              id="client-projects"
              options={projects}
              value={selectedProjects}
              onChange={(_, v) => setSelectedProjects(v)}
              getOptionLabel={(o) => o?.name || ""}
              isOptionEqualToValue={(o, v) => o.id === v.id}
              // chips and the typing space on one line, so the field stays as tall as the others
              slotProps={{ chip: { size: "small" } }}
              sx={{ "& .MuiAutocomplete-inputRoot": { py: "5px" }, "&& .MuiAutocomplete-input": { minWidth: "20px", py: "4px" } }}
              renderInput={(params) => <TextField {...params} placeholder={selectedProjects.length ? "" : "Select projects"} />}
            />
          </ModalField>
          <ModalField label="Login expires on">
            <TextField id="client-expire-date" type="date" fullWidth value={expireDate} onChange={(e) => setExpireDate(e.target.value)} />
          </ModalField>
        </Box>
      )}
    </ModalShell>
  );
};

export default ClientForm;
