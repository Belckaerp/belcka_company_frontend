import React, { useEffect, useState } from "react";
import ArchiveDrawer from "@/app/components/common/ArchiveDrawer";
import { ConfirmModal } from "@/app/components/apps/surveys/shared/FormModal";
import api from "@/utils/axios";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import toast from "react-hot-toast";
import { formatHolidayDate } from "../form";

// Archived holidays in the shared drawer (as Leave categories): restore or delete, each asked first in the client's
// confirm modal. Same APIs as before (holiday/archive-list, unarchive, delete).

interface ArchiveHolidayProps {
  open: boolean;
  onClose: () => void;
  onWorkUpdated?: () => void;
}

type ArchivedHoliday = {
  id: number;
  title: string;
  start_date: string;
  end_date: string;
  total_day: string;
  added_by_name?: string;
};

const ArchiveHoliday: React.FC<ArchiveHolidayProps> = ({ open, onClose, onWorkUpdated }) => {
  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<ArchivedHoliday[]>([]);
  const session = useSession();
  const user = session.data?.user as User & { company_id?: number | null };
  const [selectedItem, setSelectedItem] = useState<{ id: number; action: "restore" | "delete" } | null>(null);
  const [busy, setBusy] = useState(false);

  const fetchArchived = async () => {
    try {
      setLoading(true);
      const res = await api.get(`holiday/archive-list?company_id=${user.company_id}`);
      if (res.data?.info) {
        setData(res.data.info);
      }
    } catch (err) {
      console.error("Failed to fetch archived holidays", err);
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
      const restoring = selectedItem.action === "restore";
      const response = await api.post(restoring ? "holiday/unarchive" : "holiday/delete", payload);
      if (response.data.IsSuccess) {
        toast.success(response.data.message);
        onWorkUpdated?.();
      } else {
        toast.error(response.data.message || (restoring ? "Failed to restore holiday" : "Failed to delete holiday"));
      }
      fetchArchived();
    } catch (err) {
      console.error("Action failed", err);
      toast.error("Something went wrong");
    } finally {
      setBusy(false);
      setSelectedItem(null);
    }
  };

  const name = data.find((d) => d.id === selectedItem?.id)?.title;
  const restoring = selectedItem?.action === "restore";

  const subtitle = (item: ArchivedHoliday) => {
    const days = Number(item.total_day);
    const parts = [
      `${formatHolidayDate(item.start_date)} – ${formatHolidayDate(item.end_date)}`,
      item.total_day ? `${item.total_day} ${days === 1 ? "day" : "days"}` : null,
      item.added_by_name ? `Added by ${item.added_by_name}` : null,
    ];
    return parts.filter(Boolean).join(" · ");
  };

  return (
    <ArchiveDrawer
      open={open}
      onClose={onClose}
      title="Archived holidays"
      loading={loading}
      emptyText="No archived holidays"
      items={data.map((item) => ({ id: item.id, name: item.title, subtitle: subtitle(item) }))}
      onRestore={(id) => setSelectedItem({ id: Number(id), action: "restore" })}
      onDelete={(id) => setSelectedItem({ id: Number(id), action: "delete" })}
    >
      <ConfirmModal
        open={!!selectedItem}
        title={restoring ? "Restore holiday" : "Delete holiday"}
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

export default ArchiveHoliday;
