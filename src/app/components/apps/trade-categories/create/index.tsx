import React from "react";
import { TextField } from "@mui/material";
import TradeFormModal, { TradeField } from "@/app/components/apps/settings/company-trades/trade-form-modal";

interface FormData {
  name: string;
  trade_category_id: string | number | null;
  company_id: string | number;
}

interface CreateTradeCategoryProps {
  open: boolean;
  onClose: () => void;
  formData: FormData;
  setFormData: React.Dispatch<React.SetStateAction<FormData>>;
  handleSubmit: (e: React.FormEvent) => void;
  companyId: number | null;
  isSaving: boolean;
}

const CreateTradeCategory: React.FC<CreateTradeCategoryProps> = ({
  open,
  onClose,
  formData,
  setFormData,
  handleSubmit,
  companyId,
  isSaving,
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

  return (
    <TradeFormModal
      open={open}
      title="Add category"
      onClose={onClose}
      onSubmit={handleSubmit}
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

export default CreateTradeCategory;
