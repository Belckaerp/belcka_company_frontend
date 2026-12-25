"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Avatar,
  Box,
  Button,
  CircularProgress,
  Divider,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import toast from "react-hot-toast";
import api from "@/utils/axios";
import CustomCheckbox from "@/app/components/forms/theme-elements/CustomCheckbox";
import SearchField from "@/app/components/apps/surveys/shared/SearchField";
import {
  DEFAULT_PAGE_SIZE,
  PaginationFooter,
} from "@/app/components/common/TablePaginationFooter";

type FavoriteProductsProps = {
  projectId: number | null;
  companyId?: number | null;
};

const centredSx = { mx: "auto", "& span": { ml: 0 } };
const headings = ["Product", "Code", "Supplier code", "Supplier"];

const FavoriteProducts = ({ projectId, companyId }: FavoriteProductsProps) => {
  const [search, setSearch] = useState("");
  const [products, setProducts] = useState<any[]>([]);
  const [savedIds, setSavedIds] = useState<number[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingFavorites, setLoadingFavorites] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  useEffect(() => {
    if (!companyId) return;
    let cancelled = false;
    setLoadingProducts(true);
    api
      .get(`get-inventory-resources?company_id=${companyId}&is_web=true`)
      .then((res) => {
        if (!cancelled) setProducts(res.data?.products || []);
      })
      .catch((err) => console.error("Failed to fetch inventory resource", err))
      .finally(() => {
        if (!cancelled) setLoadingProducts(false);
      });
    return () => {
      cancelled = true;
    };
  }, [companyId]);

  useEffect(() => {
    if (!projectId) return;
    let cancelled = false;
    setLoadingFavorites(true);
    api
      .get(`project/get-favorite?company_id=${companyId}&project_id=${projectId}`)
      .then((response) => {
        if (cancelled || !response.data?.IsSuccess) return;
        const ids: number[] =
          response.data?.info?.[0]?.products?.map(
            (item: any) => item.product_id,
          ) || [];
        setSavedIds(ids);
        setSelectedIds(ids);
      })
      .catch((error) =>
        console.error("Failed to fetch favorite products:", error),
      )
      .finally(() => {
        if (!cancelled) setLoadingFavorites(false);
      });
    return () => {
      cancelled = true;
    };
  }, [projectId, companyId]);

  useEffect(() => {
    setPage(0);
  }, [search]);

  const savedSet = useMemo(() => new Set(savedIds), [savedIds]);
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const dirty =
    selectedIds.length !== savedIds.length ||
    selectedIds.some((id) => !savedSet.has(id));
  const loading = loadingProducts || loadingFavorites;

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products
      .filter(
        (item) =>
          !query ||
          [
            item.short_name,
            item.name,
            item.uuid,
            item.supplier_code,
            item.supplier_name,
          ].some((value) => String(value ?? "").toLowerCase().includes(query)),
      )
      .sort(
        (a, b) => Number(savedSet.has(b.id)) - Number(savedSet.has(a.id)),
      );
  }, [products, search, savedSet]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageRows = filtered.slice(page * pageSize, (page + 1) * pageSize);
  const selectedInView = filtered.filter((item) =>
    selectedSet.has(item.id),
  ).length;
  const allSelected =
    filtered.length > 0 && selectedInView === filtered.length;

  const toggle = (id: number) =>
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );

  const toggleAll = (checked: boolean) => {
    const viewIds = filtered.map((item) => item.id);
    setSelectedIds((prev) =>
      checked
        ? Array.from(new Set([...prev, ...viewIds]))
        : prev.filter((id) => !viewIds.includes(id)),
    );
  };

  const handleSave = async () => {
    if (!projectId || loadingFavorites) return;
    setIsSaving(true);
    try {
      const response = await api.post("project/favorite-products", {
        id: projectId,
        product_ids: selectedIds.join(","),
      });
      if (response.data.IsSuccess) {
        toast.success(response.data.message || "Favorites saved.");
        setSavedIds(selectedIds);
      } else {
        toast.error(response.data.message || "Failed to save favorites.");
      }
    } catch (error) {
      console.error("Save failed:", error);
      toast.error("Failed to save favorites.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Box
      sx={{
        height: "100%",
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
        bgcolor: "background.paper",
      }}
    >
      <Stack
        className="list-toolbar"
        direction="row"
        alignItems="center"
        spacing={1}
        flexWrap="wrap"
        useFlexGap
        sx={{ borderBottom: 1, borderColor: "divider", flexShrink: 0 }}
      >
        <SearchField
          iconStart
          value={search}
          onChange={setSearch}
          placeholder="Search..."
        />
        <Typography variant="body2" color="text.secondary" sx={{ ml: 1 }}>
          {selectedIds.length} selected
        </Typography>
        <Box sx={{ flex: 1 }} />
        <Button
          color="inherit"
          variant="outlined"
          disabled={!dirty || isSaving}
          onClick={() => setSelectedIds(savedIds)}
        >
          Cancel
        </Button>
        <Button
          variant="contained"
          disabled={!dirty || isSaving || loadingFavorites || !projectId}
          onClick={handleSave}
        >
          {isSaving ? "Saving..." : "Save"}
        </Button>
      </Stack>

      <TableContainer sx={{ flex: 1, minHeight: 0, overflow: "auto" }}>
        <Table stickyHeader aria-label="favorite products">
          <TableHead>
            <TableRow>
              <TableCell sx={{ width: 50, px: 0 }}>
                <Stack direction="row" alignItems="center">
                  <CustomCheckbox
                    className="header-checkbox"
                    checked={allSelected}
                    indeterminate={selectedInView > 0 && !allSelected}
                    disabled={loading || filtered.length === 0}
                    sx={centredSx}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      toggleAll(e.target.checked)
                    }
                  />
                </Stack>
              </TableCell>
              {headings.map((heading) => (
                <TableCell key={heading}>{heading}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={headings.length + 1} sx={{ border: 0 }}>
                  <Stack alignItems="center" py={6}>
                    <CircularProgress size={28} />
                  </Stack>
                </TableCell>
              </TableRow>
            ) : pageRows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={headings.length + 1} sx={{ border: 0 }}>
                  <Typography
                    color="text.secondary"
                    align="center"
                    sx={{ py: 6 }}
                  >
                    No products found
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              pageRows.map((product) => {
                const name = product.short_name ?? product.name ?? "";
                return (
                  <TableRow
                    key={product.id}
                    hover
                    onClick={() => toggle(product.id)}
                    sx={{ cursor: "pointer" }}
                  >
                    <TableCell sx={{ width: 50, px: 0 }}>
                      <Stack direction="row" alignItems="center">
                        <CustomCheckbox
                          checked={selectedSet.has(product.id)}
                          sx={centredSx}
                          onClick={(e: React.MouseEvent) => e.stopPropagation()}
                          onChange={() => toggle(product.id)}
                        />
                      </Stack>
                    </TableCell>
                    <TableCell sx={{ maxWidth: 420 }}>
                      <Stack direction="row" alignItems="center">
                        <Avatar
                          variant="rounded"
                          src={
                            product.image_url || "/images/products/product.svg"
                          }
                          alt={name}
                          sx={{
                            width: 36,
                            height: 36,
                            bgcolor: "grey.100",
                            "& img": { objectFit: "contain" },
                          }}
                        />
                        <Typography variant="body2" noWrap>
                          {name}
                        </Typography>
                      </Stack>
                    </TableCell>
                    <TableCell>{product.uuid || "—"}</TableCell>
                    <TableCell>{product.supplier_code || "—"}</TableCell>
                    <TableCell>{product.supplier_name || "—"}</TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Divider />
      <PaginationFooter
        page={page}
        pageSize={pageSize}
        totalRows={filtered.length}
        visibleRows={pageRows.length}
        pageCount={pageCount}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(0);
        }}
      />
    </Box>
  );
};

export default FavoriteProducts;
