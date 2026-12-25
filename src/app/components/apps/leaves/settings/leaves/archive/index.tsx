import React, { useEffect, useState } from "react";
import ArchiveDrawer from "@/app/components/common/ArchiveDrawer";
import { ConfirmModal } from "@/app/components/apps/surveys/shared/FormModal";
import api from "@/utils/axios";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import toast from "react-hot-toast";
import { LEAVE_TYPES } from "../form";

// Archived leave categories in the shared drawer (as Expense categories): restore or delete, each asked first in the
// client's confirm modal. Same APIs as before (company-leaves/archive-list, unarchive, delete).

interface ArchiveLeaveProps {
  open: boolean;
  onClose: () => void;
  onWorkUpdated?: () => void;
}

export type LeaveList = {
  id: number;
  name: string;
  type: string;
};

const ArchiveLeave: React.FC<ArchiveLeaveProps> = ({ open, onClose, onWorkUpdated }) => {
  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<LeaveList[]>([]);
  const session = useSession();
  const user = session.data?.user as User & { company_id?: number | null };
  const [selectedItem, setSelectedItem] = useState<{ id: number; action: "restore" | "delete" } | null>(null);
  const [busy, setBusy] = useState(false);

  const fetchArchived = async () => {
    try {
      setLoading(true);
      const res = await api.get(`company-leaves/archive-list?company_id=${user.company_id}`);
      if (res.data?.info) {
        setData(res.data.info);
      }
    } catch (err) {
      console.error("Failed to fetch archived leaves", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) fetchArchived();
  }, [open]);

  const confirm = async () => {
    if (!selectedItem) return;
    setBusy(true);
    try {
      const payload = { id: selectedItem.id };
      if (selectedItem.action === "restore") {
        const response = await api.post("company-leaves/unarchive", payload);
        if (response.data.IsSuccess == true) {
          toast.success(response.data.message);
          onWorkUpdated?.();
        }
      } else {
        const response = await api.post(`/company-leaves/delete`, payload);
        if (response.data.IsSuccess == true) {
          toast.success(response.data.message);
        }
      }
      fetchArchived();
    } catch (err) {
      console.error("Action failed", err);
    } finally {
      setBusy(false);
      setSelectedItem(null);
    }
  };

  const name = data.find((d) => d.id === selectedItem?.id)?.name;
  const restoring = selectedItem?.action === "restore";

  return (
    <ArchiveDrawer
      open={open}
      onClose={onClose}
      title="Archived leave categories"
      loading={loading}
      emptyText="No archived leave categories"
      items={data.map((item) => ({ id: item.id, name: item.name, subtitle: LEAVE_TYPES[item.type] ?? item.type }))}
      onRestore={(id) => setSelectedItem({ id: Number(id), action: "restore" })}
      onDelete={(id) => setSelectedItem({ id: Number(id), action: "delete" })}
    >
      <ConfirmModal
        open={!!selectedItem}
        title={restoring ? "Restore leave category" : "Delete leave category"}
        message={
          <>
            {restoring ? "Restore" : "Delete"} <b>{name}</b>? {!restoring && "This cannot be undone."}
          </>
        }
        confirmLabel={restoring ? "Restore" : "Delete"}
        confirmColor={restoring ? "primary" : "error"}
        busy={busy}
        onClose={() => setSelectedItem(null)}
        onConfirm={confirm}
      />
    </ArchiveDrawer>
  );
};

export default ArchiveLeave;
