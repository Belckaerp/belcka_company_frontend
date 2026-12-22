import React, { useEffect, useState } from "react";
import { Avatar, Box, Button, CircularProgress, Drawer, IconButton, Stack, Tooltip, Typography } from "@mui/material";
import { IconArrowBackUp, IconArrowLeft, IconX } from "@tabler/icons-react";
import api from "@/utils/axios";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import toast from "react-hot-toast";
import { AxiosResponse } from "axios";
import { ConfirmModal, modalCloseIconSx } from "@/app/components/apps/surveys/shared/FormModal";
import { actionSx } from "@/app/components/apps/surveys/shared/listStyle";

// Archived clients: the right drawer in the client's drawer look (.drawer: grey, 66px heading with back and ✕,
// a scrolling body, Close at the bottom). Each archived client is a row with Restore. Same APIs as before:
// company-clients/archive-list and company-clients/unarchive.

interface ArchiveClientProps {
  open: boolean;
  onClose: () => void;
  onWorkUpdated?: () => void;
}

export type ClientList = {
  id: number;
  company_id?: number;
  name?: string;
  email: string;
  status: string;
  invite_date: string;
  expired_on: string;
  projects: string;
  company_name: string;
};

const LINE = "#e0e3e6";
const MUTED = "#777e89";
const TEXT = "#11142d";

const ArchiveClient: React.FC<ArchiveClientProps> = ({ open, onClose, onWorkUpdated }) => {
  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<ClientList[]>([]);
  const session = useSession();
  const user = session.data?.user as User & { company_id?: number | null };
  const [selectedItem, setSelectedItem] = useState<{ id: number; action: "restore" | "delete" } | null>(null);
  const [busy, setBusy] = useState(false);

  const fetchArchiveAddress = async () => {
    try {
      setLoading(true);
      const res: AxiosResponse<any> = await api.get(`company-clients/archive-list?company_id=${user.company_id}`);
      if (res.data?.info) setData(res.data.info);
    } catch (err) {
      console.error("Failed to fetch archive client", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open == true) fetchArchiveAddress();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleConfirmAction = async () => {
    if (!selectedItem) return;
    setBusy(true);
    try {
      const payload = { id: selectedItem.id };
      const response: AxiosResponse<any> =
        selectedItem.action === "restore"
          ? await api.post("company-clients/unarchive", payload)
          : await api.post(`/company-locations/delete`, payload);
      if (response.data.IsSuccess == true) {
        toast.success(response.data.message);
        onWorkUpdated?.();
      }
      fetchArchiveAddress();
    } catch (err) {
      console.error("Action failed", err);
    } finally {
      setBusy(false);
      setSelectedItem(null);
    }
  };

  const selectedName = data.find((c) => c.id === selectedItem?.id)?.name;

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          sx: {
            width: 500,
            maxWidth: "100%",
            bgcolor: "#f8f8f8",
            boxShadow: "-6px 0 18px rgba(0,0,0,.06)",
            display: "flex",
            flexDirection: "column",
          },
        },
      }}
    >
      {/* .drawer-header: 66px, back, title, ✕ */}
      <Box sx={{ display: "flex", alignItems: "center", gap: "4px", height: 66, flex: "0 0 66px", p: "0 5px 0 8px", borderBottom: `1px solid ${LINE}` }}>
        <IconButton aria-label="Back" onClick={onClose} sx={modalCloseIconSx}>
          <IconArrowLeft size={20} />
        </IconButton>
        <Typography component="h2" sx={{ flex: 1, fontSize: "1rem", fontWeight: 600, lineHeight: 1.5, color: TEXT }}>
          Archived clients
        </Typography>
        <IconButton aria-label="Close" onClick={onClose} sx={modalCloseIconSx}>
          <IconX size={20} />
        </IconButton>
      </Box>

      {/* .drawer-body */}
      <Box sx={{ p: "14px 16px", flex: 1, minHeight: 0, overflow: "auto" }}>
        {loading && !data.length ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
            <CircularProgress size={26} />
          </Box>
        ) : data.length === 0 ? (
          <Typography sx={{ textAlign: "center", color: MUTED, fontSize: "0.875rem", py: 5 }}>No archived clients.</Typography>
        ) : (
          <Box sx={{ border: `1px solid ${LINE}`, borderRadius: "9px", bgcolor: "#fff", overflow: "hidden" }}>
            {data.map((item, index) => (
              <Stack
                key={item.id ?? index}
                direction="row"
                alignItems="center"
                gap="12px"
                sx={{ minHeight: 56, p: "8px 8px 8px 14px", borderTop: index ? `1px solid ${LINE}` : 0 }}
              >
                <Avatar sx={{ width: 30, height: 30, m: "0 !important", fontSize: "17px !important", bgcolor: "#777e89 !important", color: "#fff !important" }}>
                  {(item.name ?? "").charAt(0).toUpperCase()}
                </Avatar>
                <Box
                  component="span"
                  title={item.name}
                  sx={{ flex: 1, minWidth: 0, ml: "0 !important", fontSize: "0.875rem", fontWeight: 500, color: TEXT, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                >
                  {item.name || "-"}
                </Box>
                <Tooltip title="Restore">
                  <IconButton aria-label={`Restore ${item.name ?? "client"}`} onClick={() => setSelectedItem({ id: item.id, action: "restore" })} sx={actionSx}>
                    <IconArrowBackUp size={17} />
                  </IconButton>
                </Tooltip>
              </Stack>
            ))}
          </Box>
        )}
      </Box>

      {/* .drawer-footer */}
      <Box sx={{ display: "flex", alignItems: "center", gap: "14px", p: "15px 16px", flexShrink: 0, borderTop: `1px solid ${LINE}` }}>
        <Button onClick={onClose} sx={{ height: 37, minWidth: 80, color: MUTED, bgcolor: "transparent", fontWeight: 600, borderRadius: "9px", "&:hover": { bgcolor: "primary.light", color: TEXT } }}>
          Close
        </Button>
      </Box>

      <ConfirmModal
        open={!!selectedItem}
        title={selectedItem?.action === "restore" ? "Restore client" : "Delete client"}
        confirmLabel={selectedItem?.action === "restore" ? "Restore" : "Delete"}
        confirmColor={selectedItem?.action === "restore" ? "primary" : "error"}
        busy={busy}
        onClose={() => setSelectedItem(null)}
        onConfirm={handleConfirmAction}
        message={
          selectedItem?.action === "restore"
            ? `Are you sure you want to restore ${selectedName ? `"${selectedName}"` : "this client"}?`
            : "Are you sure you want to delete this client?"
        }
      />
    </Drawer>
  );
};

export default ArchiveClient;
