import React, { useEffect } from "react";
import { TextField } from "@mui/material";
import TradeFormModal, { TradeField } from "@/app/components/apps/settings/company-trades/trade-form-modal";

interface FormData {
  id: number;
  name: string;
  company_id: number | null;
}

interface EditTradeCategoryProps {
  id: number | null;
  open: boolean;
  onClose: () => void;
  formData: FormData;
  setFormData: React.Dispatch<React.SetStateAction<FormData>>;
  EditTrade: (e: React.FormEvent) => void;
  companyId: number | null;
  isSaving: boolean;
  data: any;
}

const EditTradeCategory: React.FC<EditTradeCategoryProps> = ({
  id,
  open,
  onClose,
  formData,
  setFormData,
  EditTrade,
  companyId,
  isSaving,
  data,
}) => {
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };
  useEffect(() => {
    if (!id || !open || !data) return;

    const record = data.find((item: any) => item.id === id);

    if (record) {
      setFormData({
        id: record.id,
        name: record.name || "",
        company_id: companyId ?? null,
      });
    }
  }, [id, open, data, companyId, setFormData]);

  return (
    <TradeFormModal
      open={open}
      title="Edit category"
      onClose={onClose}
      onSubmit={EditTrade}
      isSaving={isSaving}
      canSave={!!formData.name?.trim()}
    >
      <TradeField id="category-name" label="Category name">
        <TextField
          id="category-name"
          name="name"
          autoFocus
          placeholder="e.g. Site trades"
          value={formData.name}
          onChange={handleChange}
          inputProps={{ maxLength: 30 }}
          fullWidth
        />
      </TradeField>
    </TradeFormModal>
  );
};

export default EditTradeCategory;
