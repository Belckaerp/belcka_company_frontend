import React, { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "@/utils/axios";
import ArchiveDrawer from "@/app/components/common/ArchiveDrawer";
import { ConfirmModal } from "@/app/components/apps/surveys/shared/FormModal";

// Archived projects in the shared drawer (as the other archived lists): restore or delete, each asked first in the
// client's confirm modal. Same APIs as before (project/archive-list, unarchive, delete); a restore closes the drawer
// and refreshes the list, as before.

interface ArchiveProjectProps {
  open: boolean;
  onClose: () => void;
  onWorkUpdated?: () => void;
  companyId?: number | null;
}

type ArchivedProject = {
  id: number;
  name: string;
  code?: string | null;
};

const ArchiveProject: React.FC<ArchiveProjectProps> = ({ open, onClose, onWorkUpdated, companyId }) => {
  const [data, setData] = useState<ArchivedProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<{ id: number; action: "restore" | "delete" } | null>(null);
  const [busy, setBusy] = useState(false);

  const fetchProjects = useCallback(async () => {
    if (!companyId) return;
    setLoading(true);
    try {
      const res = await api.get(`project/archive-list?company_id=${companyId}`);
      if (res.data) setData(res.data.info || []);
    } catch (err) {
      console.error("Failed to fetch archive projects", err);
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    if (open) fetchProjects();
  }, [open, fetchProjects]);

  const confirm = async () => {
    if (!selectedItem) return;
    setBusy(true);
    try {
      const payload = { id: selectedItem.id };
      if (selectedItem.action === "restore") {
        const response = await api.post("project/unarchive", payload);
        if (response.data.IsSuccess) {
          toast.success(response.data.message);
          fetchProjects();
          onWorkUpdated?.();
          onClose?.();
        } else {
          toast.error(response.data.message || "Failed to restore project");
        }
      } else {
        const response = await api.post("project/delete", payload);
        if (response.data.IsSuccess) {
          toast.success(response.data.message);
          fetchProjects();
          onWorkUpdated?.();
        } else {
          toast.error(response.data.message || "Failed to delete project");
        }
      }
    } catch (err) {
      console.error("Action failed", err);
      toast.error("Something went wrong");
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
      title="Archived projects"
      loading={loading}
      emptyText="No archived projects"
      items={data.map((item) => ({ id: item.id, name: item.name, subtitle: item.code || undefined }))}
      onRestore={(id) => setSelectedItem({ id: Number(id), action: "restore" })}
      onDelete={(id) => setSelectedItem({ id: Number(id), action: "delete" })}
    >
      <ConfirmModal
        open={!!selectedItem}
        title={restoring ? "Restore project" : "Delete project"}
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

export default ArchiveProject;
