"use client";

import React, { useEffect, useState } from "react";
import {
  Autocomplete,
  Box,
  Button,
  createFilterOptions,
  Divider,
  Drawer,
  IconButton,
  TextField,
  Typography,
} from "@mui/material";
import {
  IconArrowLeft,
  IconClock,
  IconEdit,
  IconNotes,
  IconUsers,
  IconX,
} from "@tabler/icons-react";
import api from "@/utils/axios";
import Image from "next/image";
import toast from "react-hot-toast";
import CustomTextField from "@/app/components/forms/theme-elements/CustomTextField";
import { useSession } from "next-auth/react";
import Cookies from "js-cookie";
import { User } from "next-auth";

interface Props {
  open: boolean;
  onClose: () => void;
  companyId: number | null;
  formData: any;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  onChange: ({ id }: any) => void;
  onProductChange: ({ id }: any) => void;
  onUpdate: () => void;
  isSaving: boolean;
  editData?: any;
  is_product?: boolean;
}

const AdjustStock: React.FC<Props> = ({
  open,
  onClose,
  companyId,
  formData,
  setFormData,
  onUpdate,
  onChange,
  onProductChange,
  editData,
  is_product,
}) => {
  const [users, setUsers] = useState<any[]>([]);
  const [mode, setMode] = useState<"note" | "user">("note");
  const [products, setProducts] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [addresses, setAddresses] = useState<any[]>([]);
  const [productId, setProductId] = useState("");
  const [product, setProduct] = useState<any>([]);
  const [fetching, setFetching] = useState(false);

  const [adjustQty, setAdjustQty] = useState<number | string>("");
  const [loading, setLoading] = useState(false);

  const [isSubQty, setIsSubQty] = useState(false);
  const [showAddPackField, setShowAddPackField] = useState(false);

  const [packOffUnit, setPackOffUnit] = useState("");
  const [packOffQty, setPackOffQty] = useState(1);
  const session = useSession();

  const user = session.data?.user as User & { company_id?: number | null };
  const storedStore = Cookies.get(`user_store_${user.id}_${user.company_id}`);

  const store = storedStore ? JSON.parse(storedStore) : null;

  const filterOptions = createFilterOptions({
    stringify: (option: any) => {
      return [
        option.name,
        option.short_name,
        option.supplier_name,
        option.supplier?.name,
        option.supplier_code,
        option.uuid,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
    },

    matchFrom: "any",
  });

  const toggleMode = () => {
    setMode((prev) => (prev === "note" ? "user" : "note"));
  };

  const togglePackField = () => {
    setShowAddPackField((prev) => !prev);
  };

  useEffect(() => {
    if (!open) return;
    setProductId("");
    fetchResources();

    if (editData) {
      setFormData((prev: any) => ({
        ...prev,
        cutoff: editData.cutoff,
        user_id: null,
        note: "",
      }));

      setIsSubQty(editData.is_sub_qty);
      setPackOffQty(editData.pack_off_qty || 1);
      setPackOffUnit(editData.pack_off_unit || "");
    }
  }, [open]);

  const fetchExpenseResources = async () => {
    try {
      const res = await api.get("/expense/get-resources");
      if (res.data) {
        setProjects(res.data.projects || []);
        setAddresses(res.data.addresses || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (open) {
      fetchExpenseResources();
    }
  }, [open]);

  const filteredAddresses = React.useMemo(() => {
    if (!formData.project_id) return [];
    return addresses.filter(
      (addr) => addr.project_id === Number(formData.project_id),
    );
  }, [addresses, formData.project_id]);

  useEffect(() => {
    setFormData((prev: any) => ({ ...prev, address_id: null }));
  }, [formData.project_id, setFormData]);

  const fetchProducts = async () => {
    if (!productId || fetching) return;

    setFetching(true);
    try {
      const res = await api.get(
        `products/get?company_id=${companyId}&product_id=${productId}&is_products=true`,
      );
      if (res.data.info) {
        setProduct(res.data.info);
        setIsSubQty(res.data.info.is_sub_qty);
        setPackOffQty(res.data.info.pack_off_qty || 1);
        setPackOffUnit(res.data.info.pack_off_unit || "");
      }
    } catch (err) {
      console.error("Failed to fetch product", err);
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    if (productId) {
      fetchProducts();
    }
  }, [productId]);
  const fetchResources = async () => {
    try {
      const res = await api.get(
        `get-inventory-resources?company_id=${companyId}`,
      );

      setUsers(res.data.users);
      setProducts(res.data.products);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    if (adjustQty === "" || adjustQty === null) return;

    const value = Number(adjustQty);

    if (isNaN(value)) return;

    let newValue = value;
    if (value > 10000) newValue = 10000;
    if (value < -10000) newValue = -10000;

    if (newValue !== value) {
      setAdjustQty(newValue);
    }
  }, [adjustQty]);

  const handleCutoff = async () => {
    try {
      const payload = {
        id: Number(editData?.id),
        cutoff: formData.cutoff,
      };

      const res = await api.post("products/update-cutoff", payload);

      if (res.data.IsSuccess) {
        toast.success(res.data.message);
        onUpdate?.();
        onClose?.();
      }
    } catch (error) {
      console.error(error);
    }
  };

  const callHistory = (id: number) => {
    onChange?.(id);
  };

  const handleProductEdit = (id: number) => {
    onProductChange?.(id);
  };

  const submitStock = async (type: "add" | "deduct") => {
    if (adjustQty === "" || adjustQty === null || adjustQty === undefined) {
      toast.error("Quantity required!");
      return;
    }

    const parsedQty = Number(adjustQty);
    if (isNaN(parsedQty) || parsedQty <= 0) {
      toast.error("Please enter a valid quantity!");
      return;
    }

    if (is_product && !productId) {
      toast.error("Please select product!");
      return;
    }

    try {
      setLoading(true);

      let qty = Number(parsedQty.toFixed(2));

      if (type === "deduct") {
        qty = -Math.abs(qty);
      } else {
        qty = Math.abs(qty);
      }
      const payload: any = {
        store_id: Number(store?.id),
        product_id: is_product ? Number(productId) : editData?.product_id,
        qty: qty,
        reference: formData.note,
        user_id: formData.user_id,
        price: editData?.price,
        mode: "edit",
        is_sub_qty: isSubQty ? 1 : 0,
        project_id: formData.project_id || null,
        address_id: formData.address_id || null,
      };

      if (isSubQty) {
        payload.source = !showAddPackField ? "subQty" : "packSizeQty";
      }

      const res = await api.post("purchase-orders/edit-stock", payload);

      if (res.data.IsSuccess) {
        toast.success(res.data.message);
        onUpdate?.();
        onClose?.();
        setAdjustQty("");
      }
    } catch (error) {
    } finally {
      setLoading(false);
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
          borderRadius: 0,
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        },
      }}
    >
      <Box
        px={2.5}
        py={1.5}
        display="flex"
        alignItems="center"
        justifyContent="space-between"
        borderBottom="1px solid"
        borderColor="divider"
      >
        <Box display="flex" alignItems="center" gap={1}>
          <IconButton size="small" onClick={onClose} aria-label="Back">
            <IconArrowLeft size={18} />
          </IconButton>

          <Typography fontSize="1rem" fontWeight={500} color="text.primary">
            {is_product ? "Add Stock" : "Edit Stock"}
          </Typography>
        </Box>

        <Box display="flex" alignItems="center" gap={0.5}>
          {editData && (
            <>
              <IconButton size="small" onClick={() => callHistory(editData.id)}>
                <IconClock size={18} />
              </IconButton>

              <IconButton size="small" onClick={() => handleProductEdit(editData.id)}>
                <IconEdit size={18} />
              </IconButton>
            </>
          )}

          <IconButton size="small" onClick={onClose} aria-label="Close">
            <IconX size={18} />
          </IconButton>
        </Box>
      </Box>

      <Box sx={{ flex: 1, overflowY: "auto" }}>
        {!is_product && (
          <>
            <Box px={2.5} py={2} display="flex" alignItems="center" gap={1.5}>
              <Box
                sx={{
                  width: 56,
                  height: 56,
                  flexShrink: 0,
                  border: "1px solid",
                  borderColor: "divider",
                  borderRadius: "8px",
                  overflow: "hidden",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  bgcolor: "background.paper",
                }}
              >
                <Image
                  src={editData?.image_url || "/images/products/product.svg"}
                  alt="product"
                  width={56}
                  height={56}
                  style={{ objectFit: "contain" }}
                />
              </Box>

              <Box flex={1} minWidth={0}>
                <Typography fontSize="0.875rem" fontWeight={500} noWrap>
                  {editData?.short_name}
                </Typography>
                <Typography fontSize="0.75rem" color="text.secondary" noWrap>
                  {[editData?.supplier_code, editData?.supplier_name]
                    .filter(Boolean)
                    .join(" · ")}
                </Typography>
              </Box>

              <Box textAlign="right" flexShrink={0}>
                <Typography fontSize="0.75rem" color="text.secondary">
                  In stock
                </Typography>
                <Typography fontSize="1.25rem" fontWeight={500} lineHeight={1.2}>
                  {editData?.qty}
                </Typography>
                {editData?.is_sub_qty ? (
                  <Typography fontSize="0.75rem" color="text.secondary" noWrap>
                    ({editData?.sub_qty} {editData?.pack_off_unit})
                  </Typography>
                ) : null}
              </Box>
            </Box>

            <Divider />
          </>
        )}

        {is_product && (
          <Box px={2.5} pt={2}>
            <Typography variant="body2" fontWeight={500} mb={0.75}>
              Select Product
            </Typography>
            <Autocomplete
              fullWidth
              size="small"
              options={products}
              filterOptions={filterOptions}
              value={
                products.find((t: any) => t.id === Number(productId)) ?? null
              }
              onChange={(e, val) => setProductId(val?.id || "")}
              getOptionLabel={(option) =>
                option.short_name || option.name || ""
              }
              isOptionEqualToValue={(option, value) => option.id === value.id}
              renderOption={(props, option) => (
                <li {...props} key={option.id}>
                  {option.short_name || option.name}
                </li>
              )}
              renderInput={(params) => (
                <CustomTextField {...params} placeholder="Select Product" />
              )}
            />
          </Box>
        )}

        {/* LOW STOCK */}
        <Box px={2.5} pt={2}>
          <Typography variant="body2" fontWeight={500} mb={0.75}>
            Low Stock Indicator
          </Typography>

          <Box display="flex" gap={1} className="form_inputs">
            <TextField
              fullWidth
              size="small"
              value={formData.cutoff || ""}
              onChange={(e) =>
                setFormData((p: any) => ({
                  ...p,
                  cutoff: e.target.value,
                }))
              }
            />

            <Button variant="outlined" onClick={handleCutoff} sx={{ minWidth: 72 }}>
              Save
            </Button>
          </Box>
        </Box>
        {/* NOTE / USER */}
        <Box px={2.5} py={2}>
          <Typography variant="body2" fontWeight={500} mb={0.75}>
            {mode === "note" ? "Note / Reference" : "Select User"}
          </Typography>

          <Box display="flex" gap={1} className="form_inputs">
            {mode === "note" ? (
              <TextField
                fullWidth
                size="small"
                value={formData.note || ""}
                onChange={(e) =>
                  setFormData((p: any) => ({
                    ...p,
                    note: e.target.value,
                  }))
                }
              />
            ) : (
              <Autocomplete
                fullWidth
                size="small"
                options={users}
                value={users.find((t) => t.id === formData.user_id) ?? null}
                onChange={(_, newValue) => {
                  setFormData((prev: any) => ({
                    ...prev,
                    user_id: newValue?.id ?? null, // handle null case
                  }));
                }}
                getOptionLabel={(option) => option.name || ""}
                renderInput={(params) => (
                  <CustomTextField {...params} placeholder="Select User" />
                )}
              />
            )}

            <Button
              variant="outlined"
              onClick={toggleMode}
              aria-label={mode === "note" ? "Select a user instead" : "Write a note instead"}
              sx={{ minWidth: 72 }}
            >
              {mode === "note" ? (
                <IconNotes size={18} />
              ) : (
                <IconUsers size={18} />
              )}
            </Button>
          </Box>
        </Box>

        <Divider />

        {/* PROJECT / ADDRESS */}
        <Box px={2.5} py={2}>
          <Typography variant="body2" fontWeight={500} mb={0.75}>
            Project
          </Typography>
          <Autocomplete
            fullWidth
            size="small"
            options={projects}
            value={
              projects.find((t: any) => t.id === formData.project_id) ?? null
            }
            onChange={(e, val) =>
              setFormData((prev: any) => ({
                ...prev,
                project_id: val?.id || null,
              }))
            }
            getOptionLabel={(option) => option.name || ""}
            renderInput={(params) => (
              <CustomTextField {...params} placeholder="Select Project" />
            )}
            sx={{ mb: 1.5 }}
          />

          <Typography variant="body2" fontWeight={500} mb={0.75}>
            Address
          </Typography>
          <Autocomplete
            fullWidth
            size="small"
            options={filteredAddresses}
            value={
              filteredAddresses.find(
                (t: any) => t.id === formData.address_id,
              ) ?? null
            }
            onChange={(e, val) =>
              setFormData((prev: any) => ({
                ...prev,
                address_id: val?.id || null,
              }))
            }
            getOptionLabel={(option) => option.name || ""}
            renderInput={(params) => (
              <CustomTextField {...params} placeholder="Select Address" />
            )}
          />
        </Box>

        <Divider />

        {/* STOCK ADJUST */}
        <Box px={2.5} py={2}>
          <Typography variant="body2" fontWeight={500} mb={0.75}>
            Adjust Stock
          </Typography>

          <Box display="flex" gap={1} alignItems="stretch">
            <Button
              color="error"
              variant="outlined"
              onClick={() => submitStock("deduct")}
              disabled={loading}
              sx={{ minWidth: 72 }}
            >
              Deduct
            </Button>

            <Box className="input-with-unit">
              <TextField
                fullWidth
                size="small"
                id="packOffQty"
                type="text"
                inputMode="decimal"
                placeholder="Quantity"
                value={adjustQty}
                onChange={(e) => {
                  const val = e.target.value;

                  // Allow empty, integers, and up to 2 decimal places
                  if (/^\d*(\.\d{0,2})?$/.test(val)) {
                    const num = Number(val);
                    // Allow intermediate "." while typing (e.g. ".5" / "1.")
                    if (val === "" || Number.isNaN(num) || num <= 10000) {
                      setAdjustQty(val);
                    }
                  }
                }}
                onKeyDown={(e) => {
                  // Block non-numeric keys that browsers may allow on text inputs
                  if (["e", "E", "+", "-"].includes(e.key)) {
                    e.preventDefault();
                  }
                }}
              />
              {!showAddPackField && packOffUnit && (
                <span className="unit">{packOffUnit}</span>
              )}
            </Box>
            <Button
              color="success"
              variant="outlined"
              onClick={() => submitStock("add")}
              disabled={loading}
              sx={{ minWidth: 72 }}
            >
              Add
            </Button>
          </Box>

          {isSubQty && packOffUnit && (
            <Box mt={1} display="flex" justifyContent="end">
              <Typography
                variant="caption"
                fontWeight={500}
                sx={{ cursor: "pointer", textAlign: "end" }}
                color="primary"
                onClick={togglePackField}
              >
                {showAddPackField ? "Deduct from Pack" : "Add a Pack"}
              </Typography>
            </Box>
          )}
        </Box>
      </Box>

      <Box
        display="flex"
        gap={1}
        px={2.5}
        py={1.5}
        mt="auto"
        borderTop="1px solid"
        borderColor="divider"
        sx={{ bgcolor: "#fafafa" }}
      >
        <Button color="inherit" variant="outlined" onClick={onClose}>
          Close
        </Button>
      </Box>
    </Drawer>
  );
};

export default AdjustStock;
