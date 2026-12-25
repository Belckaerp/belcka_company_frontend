import React, { useEffect, useState } from "react";
import ArchiveDrawer from "@/app/components/common/ArchiveDrawer";
import api from "@/utils/axios";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { ConfirmModal } from "@/app/components/apps/surveys/shared/FormModal";

// Archived expense categories (shared ArchiveDrawer): restore or delete one, after a confirm in the client's modal.
// Same APIs: expense-categories/archive-list, unarchive, delete.

interface ArchiveExpenseCategoryProps {
  open: boolean;
  onClose: () => void;
  onWorkUpdated?: () => void;
}

type ArchivedCategory = { id: number; name: string };

const ArchiveExpenseCategory: React.FC<ArchiveExpenseCategoryProps> = ({ open, onClose, onWorkUpdated }) => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<ArchivedCategory[]>([]);
  const [busy, setBusy] = useState(false);
  const [selectedItem, setSelectedItem] = useState<{ id: number; action: "restore" | "delete" } | null>(null);
  const session = useSession();
  const user = session.data?.user as User & { company_id?: number | null };

  const fetchArchived = async () => {
    try {
      setLoading(true);
      const res = await api.get(`expense-categories/archive-list?company_id=${user.company_id}`);
      if (res.data?.info) setData(res.data.info);
    } catch (err) {
      console.error("Failed to fetch archived expense categories", err);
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
      const url = selectedItem.action === "restore" ? "expense-categories/unarchive" : "/expense-categories/delete";
      const res = await api.post(url, { id: selectedItem.id });
      if (res.data.IsSuccess == true) {
        toast.success(res.data.message);
        onWorkUpdated?.();
      }
      await fetchArchived();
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
      title={t("Archived expense categories")}
      loading={loading}
      emptyText={t("No archived expense categories")}
      items={data.map((item) => ({ id: item.id, name: item.name }))}
      onRestore={(id) => setSelectedItem({ id: Number(id), action: "restore" })}
      onDelete={(id) => setSelectedItem({ id: Number(id), action: "delete" })}
    >
      <ConfirmModal
        open={!!selectedItem}
        title={restoring ? t("Restore expense category") : t("Delete expense category")}
        message={
          <>
            {restoring ? t("Restore") : t("Delete")} <b>{name}</b>?{" "}
            {!restoring && t("This cannot be undone.")}
          </>
        }
        confirmLabel={restoring ? t("Restore") : t("Delete")}
        confirmColor={restoring ? "primary" : "error"}
        busy={busy}
        onClose={() => setSelectedItem(null)}
        onConfirm={confirm}
      />
    </ArchiveDrawer>
  );
};

export default ArchiveExpenseCategory;
