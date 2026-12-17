import React, { useEffect, useState, useMemo } from "react";
import {
  Typography,
  Button,
  TextField,
  InputAdornment,
  Skeleton,
  Box,
} from "@mui/material";
import api from "@/utils/axios";
import toast from "react-hot-toast";
import { IconSearch } from "@tabler/icons-react";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import CustomTextField from "@/app/components/forms/theme-elements/CustomTextField";

interface StoreItem {
  id: number;
  name: string;
  max_limit: string | null;
}

export default function StoreLimit() {
  const [stores, setStores] = useState<StoreItem[]>([]);
  const [originalStores, setOriginalStores] = useState<StoreItem[]>([]);
  const [fetchStore, setFetchStore] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [currency, setCurrency] = useState<string>("£");

  const session = useSession();
  const user = session.data?.user as User & { company_id?: number | null };

  const fetchData = async () => {
    setFetchStore(true);
    try {
      const res = await api.get(`stores/get?company_id=${user?.company_id}`);
      if (res.data?.info) {
        const fetchedStores = res.data.info.map((s: any) => ({
          id: s.id,
          name: s.name,
          max_limit:
            s.max_limit !== null && s.max_limit !== undefined
              ? String(s.max_limit)
              : null,
        }));
        setStores(fetchedStores);
        setOriginalStores(fetchedStores.map((s: StoreItem) => ({ ...s })));
        if (res.data.info.length > 0) {
          setCurrency(res.data.info[0]?.currency || "£");
        }
      }
    } catch (err) {
      console.error("Failed to fetch stores data", err);
    } finally {
      setFetchStore(false);
    }
  };

  useEffect(() => {
    if (user?.company_id) {
      fetchData();
    }
  }, [user?.company_id]);

  const filteredStores = useMemo(() => {
    const s = searchTerm.toLowerCase().trim();
    return stores.filter((store) => {
      if (!s) return true;
      return store.name.toLowerCase().includes(s);
    });
  }, [stores, searchTerm]);

  const hasChanges = useMemo(() => {
    return stores.some((s) => {
      const orig = originalStores.find((o) => o.id === s.id);
      if (!orig) return false;
      const origLimit = orig.max_limit === null || orig.max_limit === "" ? null : Number(orig.max_limit);
      const newLimit = s.max_limit === null || s.max_limit === "" ? null : Number(s.max_limit);
      return origLimit !== newLimit;
    });
  }, [stores, originalStores]);

  const handleLimitChange = (id: number, value: string) => {
    const limit = value === "" ? null : value;
    setStores((prev) =>
      prev.map((s) => (s.id === id ? { ...s, max_limit: limit } : s)),
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        company_id: user?.company_id,
        limits: stores.map((s) => ({
          store_id: s.id,
          max_limit: s.max_limit === null || s.max_limit === "" ? null : Number(s.max_limit),
        })),
      };

      const res = await api.post("stores/update-max-limits", payload);
      if (res.data?.IsSuccess) {
        toast.success(res.data.message);
        setOriginalStores(stores.map((s) => ({ ...s })));
      } else {
        toast.error(res.data?.message || "Failed to update store limits");
      }
    } catch (err: any) {
      console.error("Failed to save store limits", err);
      toast.error("An error occurred while saving limits");
    } finally {
      setSaving(false);
      await fetchData();
    }
  };

  const isListViewEmpty = filteredStores.length === 0;

  const changedCount = stores.filter((s) => {
    const orig = originalStores.find((o) => o.id === s.id);
    if (!orig) return false;
    const a = orig.max_limit === null || orig.max_limit === "" ? null : Number(orig.max_limit);
    const b = s.max_limit === null || s.max_limit === "" ? null : Number(s.max_limit);
    return a !== b;
  }).length;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0, flex: 1 }}>
      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", px: 3, py: 2.5 }}>
        <Box sx={{ border: 1, borderColor: "divider", borderRadius: 2, overflow: "hidden" }}>
          {/* Section header: title, description and search */}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 2,
              px: 2.5,
              py: 1.5,
              bgcolor: "grey.50",
              borderBottom: 1,
              borderColor: "divider",
            }}
          >
            <Box>
              <Typography sx={{ fontSize: "0.9375rem", fontWeight: 500 }}>Store limits</Typography>
              <Typography variant="body2" color="text.secondary">
                Set the most a single order can cost in each store. Leave empty for no limit.
              </Typography>
            </Box>
            <TextField
              size="small"
              placeholder="Search stores..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconSearch size={16} />
                  </InputAdornment>
                ),
              }}
              sx={{ width: 240, bgcolor: "background.paper" }}
            />
          </Box>

          {/* Rows */}
          {fetchStore ? (
            Array.from(new Array(4)).map((_, idx) => (
              <Box key={idx} sx={{ px: 2.5, py: 1.25, borderTop: idx === 0 ? 0 : 1, borderColor: "divider" }}>
                <Skeleton variant="rounded" height={32} />
              </Box>
            ))
          ) : isListViewEmpty ? (
            <Box sx={{ py: 6, textAlign: "center" }}>
              <Typography sx={{ fontWeight: 500 }}>No stores found</Typography>
              <Typography variant="body2" color="text.secondary">
                {searchTerm ? `Nothing matches "${searchTerm}".` : "Add a store first to set its limit."}
              </Typography>
            </Box>
          ) : (
            filteredStores.map((store, index) => (
              <Box
                key={store.id}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 2,
                  px: 2.5,
                  py: 1,
                  borderTop: index === 0 ? 0 : 1,
                  borderColor: "divider",
                  "&:hover": { bgcolor: "action.hover" },
                }}
              >
                <Typography variant="body2" sx={{ fontWeight: 500 }} noWrap>
                  {store.name}
                </Typography>
                <CustomTextField
                  size="small"
                  placeholder="No limit"
                  value={store.max_limit !== null ? store.max_limit : ""}
                  onChange={(e: any) => {
                    const value = e.target.value;
                    if (value.length > 15) return;
                    if (!/^(\d+)?(\.\d{0,2})?$/.test(value)) return;
                    handleLimitChange(store.id, value);
                  }}
                  sx={{ width: 200, flexShrink: 0 }}
                  inputProps={{ inputMode: "decimal", maxLength: 15 }}
                  InputProps={{
                    startAdornment: <InputAdornment position="start">{currency}</InputAdornment>,
                  }}
                />
              </Box>
            ))
          )}
        </Box>
      </Box>

      {/* Footer */}
      {stores.length > 0 && (
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            gap: 1.5,
            px: 3,
            py: 1.5,
            borderTop: 1,
            borderColor: "divider",
          }}
        >
          {hasChanges && (
            <Typography variant="body2" color="text.secondary">
              {changedCount} unsaved {changedCount === 1 ? "change" : "changes"}
            </Typography>
          )}
          <Button
            onClick={handleSave}
            disabled={fetchStore || saving || !hasChanges}
            variant="contained"
            sx={{ minWidth: 120 }}
          >
            {saving ? "Saving..." : "Save changes"}
          </Button>
        </Box>
      )}
    </Box>
  );
}
