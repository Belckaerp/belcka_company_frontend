import React, { useEffect, useState } from "react";
import { Box, MenuItem, TextField, InputAdornment } from '@mui/material';
import api from "@/utils/axios";
import {IconUsers} from '@tabler/icons-react';
import TradeFormModal, { TradeField } from "../trade-form-modal";

interface FormData {
  id: number;
  name: string;
  trade_category_id: string | number | null;
  company_id: number | null;
  status: boolean;
    max_members: number;
}

interface EditTradeProps {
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

const EditTrade: React.FC<EditTradeProps> = ({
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
  const [trade, setTrade] = useState<any[]>([]);
  useEffect(() => {
    if (!id || !open || !data) return;

    const record = data.find((item: any) => item.id === id);

    if (record) {
      setFormData({
        id: record.id,
        name: record.name || "",
        trade_category_id: record.category_id ?? null,
        company_id: companyId ?? null,
        status: record.status,
          max_members: record.max_members ?? 0,
      });
    }
  }, [id, open, data, companyId, setFormData]);

  // Fetch data
  const fetchCategories = async () => {
    try {
      const res = await api.get(
        `trade/trade-categories?company_id=${companyId}`
      );
      if (res.data) {
        setTrade(res.data.info);
      }
    } catch (err) {
      console.error("Failed to fetch trades", err);
    }
  };

  useEffect(() => {
    if (open == true) {
      fetchCategories();
    }
  }, [open]);

  return (
    <TradeFormModal
      open={open}
      title="Edit trade"
      onClose={onClose}
      onSubmit={EditTrade}
      isSaving={isSaving}
      canSave={!!formData.name?.trim() && !!formData.trade_category_id}
    >
      <TradeField id="trade-name" label="Trade name">
        <TextField
          id="trade-name"
          name="name"
          placeholder="e.g. Carpenter"
          value={formData.name}
          onChange={handleChange}
          inputProps={{ maxLength: 50 }}
          fullWidth
        />
      </TradeField>
      <TradeField id="trade-category" label="Category">
        <TextField
          id="trade-category"
          select
          fullWidth
          value={trade.some((c) => c.id === formData.trade_category_id) ? formData.trade_category_id : ""}
          onChange={(e) => setFormData({ ...formData, trade_category_id: Number(e.target.value) })}
          slotProps={{
            select: {
              displayEmpty: true,
              renderValue: (value) =>
                value === "" ? (
                  <Box component="span" sx={{ color: "#757575" }}>Select category</Box>
                ) : (
                  trade.find((c) => c.id === value)?.name
                ),
            },
          }}
        >
          {trade.map((category) => (
            <MenuItem key={category.id} value={category.id}>
              {category.name}
            </MenuItem>
          ))}
        </TextField>
      </TradeField>
      <TradeField id="trade-status" label="Status">
        <TextField
          id="trade-status"
          select
          fullWidth
          value={formData.status ? "active" : "inactive"}
          onChange={(e) => setFormData({ ...formData, status: e.target.value === "active" })}
        >
          <MenuItem value="active">Active</MenuItem>
          <MenuItem value="inactive">Inactive</MenuItem>
        </TextField>
      </TradeField>

                  {/*<Typography variant="h5" mt={3}>*/}
                  {/*    Max Members*/}
                  {/*</Typography>*/}
                  {/*<TextField*/}
                  {/*    name="max_members"*/}
                  {/*    type="number"*/}
                  {/*    placeholder="Enter max members limit..."*/}
                  {/*    fullWidth*/}
                  {/*    size="small"*/}
                  {/*    value={formData?.max_members ?? ""}*/}
                  {/*    onChange={(e) => {*/}
                  {/*        const val = e.target.value;*/}
                  {/*        setFormData((prev: any) => ({*/}
                  {/*            ...prev,*/}
                  {/*            max_members: val === "" ? "" : Math.min(1000, Math.max(1, parseInt(val))),*/}
                  {/*        }));*/}
                  {/*    }}*/}
                  {/*    inputProps={{ min: 1, max: 1000 }}*/}
                  {/*    InputProps={{*/}
                  {/*        startAdornment: (*/}
                  {/*            <InputAdornment position="start">*/}
                  {/*                <IconUsers size={16} />*/}
                  {/*            </InputAdornment>*/}
                  {/*        ),*/}
                  {/*    }}*/}
                  {/*/>*/}
    </TradeFormModal>
  );
};

export default EditTrade;
