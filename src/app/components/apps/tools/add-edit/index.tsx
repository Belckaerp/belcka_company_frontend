"use client";
import React, { useCallback, useEffect, useState } from "react";
import {
  Drawer,
  Box,
  IconButton,
  Typography,
  Button,
  Autocomplete,
} from "@mui/material";
import { IconArrowLeft, IconX } from "@tabler/icons-react";
import api from "@/utils/axios";
import toast from "react-hot-toast";
import CustomCheckbox from "@/app/components/forms/theme-elements/CustomCheckbox";
import CustomTextField from "@/app/components/forms/theme-elements/CustomTextField";

interface AddEditToolProps {
  open: boolean;
  onClose: () => void;
  onWorkUpdated?: () => void;
  companyId?: number | null;
  setId?: number | null;
}

const AddEditTool: React.FC<AddEditToolProps> = ({
  open,
  onClose,
  onWorkUpdated,
  companyId,
  setId,
}) => {
  const [products, setProducts] = useState<any[]>([]);
  const [stores, setStores] = useState<any[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [productId, setProductId] = useState("");
  const [storeId, setStoreId] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [trades, setTrades] = useState<any[]>([]);

  // trades
  const fetchTrades = async () => {
    try {
      const res = await api.get(
        `get-company-resources?flag=tradeList&company_id=${companyId}`,
      );
      if (res.data?.info) setTrades(res.data.info);
    } catch (err) {}
  };

  // Fetch all products/projects
  const fetchProjects = useCallback(async () => {
    if (!companyId) return;
    try {
      const res = await api.get(
        `get-inventory-resources?company_id=${companyId}&is_web=true`,
      );
      if (res.data) {
        setProducts(res.data.products);
        setStores(res.data.stores);
      }
    } catch (err) {
      console.error("Failed to fetch projects", err);
    }
  }, [companyId]);

  const fetchSetData = useCallback(async () => {
    if (!companyId || !setId) return;

    try {
      const res = await api.get(
        `product-tools/detail?company_id=${companyId}&id=${setId}`,
      );

      const setData = res.data?.info;

      if (setData) {
        setProductId(setData.product_id);
        setStoreId(setData.store_id);
        const preSelected = setData.trades.map((t: any) => t.trade_id);

        setSelectedIds(preSelected);
      }
    } catch (err) {
      console.error("Failed to fetch set data", err);
    }
  }, [companyId, setId]);

  useEffect(() => {
    if (open) {
      fetchProjects();
      fetchTrades();
    }
  }, [open, fetchProjects]);

  useEffect(() => {
    if (open && setId) {
      fetchSetData();
    }
  }, [open, setId]);

  useEffect(() => {
    if (open && !setId) {
      setSelectedIds([]);
      setProductId("");
    }
  }, [open, setId]);

  const handleCheckboxChange = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const allSelected =
    trades.length > 0 && trades.every((t) => selectedIds.includes(t.id));

  const handleSelectAll = () => {
    setSelectedIds(allSelected ? [] : trades.map((t) => t.id));
  };
  const handleSave = async () => {
    if (!companyId) return;

    if (!productId) {
      toast.error("Please select product!");
      return;
    }

    if (selectedIds.length === 0) {
      toast.error("Please select at least one trade");
      return;
    }

    setIsSaving(true);

    try {
      const payload: any = {
        company_id: companyId,
        product_id: productId,
        store_id: storeId,
        trade_ids: selectedIds.join(","),
      };
      if (setId) payload.id = setId;

      const res = await api.post("product-tools/manage-tools", payload);

      if (res.data?.IsSuccess) {
        toast.success(res.data.message);
        onWorkUpdated?.();
        onClose();
        setSelectedIds([]);
        setProductId("");
        setStoreId("");
      } else {
      }
    } catch (err: any) {
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: {
          width: 460,
          maxWidth: "100%",
          display: "flex",
          flexDirection: "column",
        },
      }}
    >
      <Box
        display="flex"
        alignItems="center"
        justifyContent="space-between"
        gap={1}
        px={2.5}
        py={1.5}
        borderBottom="1px solid"
        borderColor="divider"
      >
        <Box display="flex" alignItems="center" gap={1}>
          <IconButton size="small" onClick={onClose} aria-label="Back">
            <IconArrowLeft size={18} />
          </IconButton>
          <Typography fontSize="1rem" fontWeight={500} color="text.primary">
            {setId ? "Edit tools" : "Add tools"}
          </Typography>
        </Box>
        <IconButton size="small" onClick={onClose} aria-label="Close">
          <IconX size={18} />
        </IconButton>
      </Box>

      <Box sx={{ flex: 1, overflowY: "auto", px: 2.5, py: 2 }}>
        <Box mb={1.5}>
          <Typography variant="body2" fontWeight={500} mb={0.75}>
            Store
          </Typography>
          <Autocomplete
            fullWidth
            size="small"
            options={stores}
            disabled={setId ? true : false}
            value={stores.find((p) => p.id === storeId) || null}
            onChange={(e, val) => setStoreId(val?.id || "")}
            getOptionLabel={(option) => option.name}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            renderInput={(params) => (
              <CustomTextField {...params} placeholder="Select Store" />
            )}
          />
        </Box>

        <Box mb={2}>
          <Typography variant="body2" fontWeight={500} mb={0.75}>
            Product
          </Typography>
          <Autocomplete
            fullWidth
            size="small"
            options={products.filter((item) => item.status !== 4)}
            disabled={setId ? true : false}
            value={
              products.find((t: any) => t.id === Number(productId)) ?? null
            }
            onChange={(e, val) => setProductId(val?.id || "")}
            getOptionLabel={(option) => option.short_name ?? option.name}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            renderInput={(params) => (
              <CustomTextField {...params} placeholder="Select Product" />
            )}
          />
        </Box>

        {/* Trades List */}
        <Box
          display="flex"
          alignItems="center"
          justifyContent="space-between"
          mb={0.75}
        >
          <Typography variant="body2" fontWeight={500}>
            Trades
            <Typography component="span" fontSize="0.75rem" color="text.secondary" ml={0.75}>
              {selectedIds.length} of {trades.length} selected
            </Typography>
          </Typography>
          {trades.length > 0 && (
            <Button size="small" onClick={handleSelectAll}>
              {allSelected ? "Deselect all" : "Select all"}
            </Button>
          )}
        </Box>
        <Box
          sx={{
            border: "1px solid",
            borderColor: "divider",
            borderRadius: "8px",
            bgcolor: "background.paper",
            overflow: "hidden",
          }}
        >
          {trades.map((trade, i) => (
            <Box
              key={trade.id}
              component="label"
              display="flex"
              alignItems="center"
              gap={0.5}
              pl={0.5}
              pr={1.5}
              sx={{
                minHeight: 36,
                cursor: "pointer",
                borderTop: i === 0 ? "none" : "1px solid",
                borderColor: "divider",
                "&:hover": { bgcolor: "action.hover" },
              }}
            >
              <CustomCheckbox
                size="small"
                checked={selectedIds.includes(trade.id)}
                onChange={() => handleCheckboxChange(trade.id)}
              />
              <Typography fontSize="0.875rem">{trade.name}</Typography>
            </Box>
          ))}
        </Box>
      </Box>

      <Box
        display="flex"
        gap={1}
        px={2.5}
        py={1.5}
        borderTop="1px solid"
        borderColor="divider"
        sx={{ bgcolor: "#fafafa" }}
      >
        <Button variant="contained" onClick={handleSave} disabled={isSaving}>
          {isSaving ? "Saving..." : "Save"}
        </Button>
        <Button color="inherit" variant="outlined" onClick={onClose}>
          Close
        </Button>
      </Box>
    </Drawer>
  );
};

export default AddEditTool;
