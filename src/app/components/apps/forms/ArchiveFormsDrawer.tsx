"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Avatar, Box, Button, CircularProgress, Drawer, IconButton, Stack, Typography } from "@mui/material";
import { IconArrowBackUp, IconArrowLeft, IconTrash, IconX } from "@tabler/icons-react";
import toast from "react-hot-toast";
import api from "@/utils/axios";
import CustomCheckbox from "@/app/components/forms/theme-elements/CustomCheckbox";
import SearchField from "@/app/components/apps/surveys/shared/SearchField";
import {
    ConfirmModal,
    modalCloseIconSx,
    modalDangerBtnSx,
    modalOutlinedBtnSx,
} from "@/app/components/apps/surveys/shared/FormModal";
import { subLineSx } from "@/app/components/apps/surveys/shared/listStyle";
import { FormRecord } from "./types";
import { normalizeFormRecord } from "./common/formStatusUtils";
import { getFormUserImage, getFormUserName } from "./common/FormUserIdentity";

// Archived forms: the right drawer in the client's drawer look (as Archived clients: grey, 66px heading with back
// and ✕, a scrolling body, the buttons at the bottom). Same behaviour as before: search, select all, then
// Unarchive or Delete the selected forms (forms/archive-list, forms/unarchive, forms/delete).

type ArchiveFormsDrawerProps = {
    open: boolean;
    onClose: () => void;
    onUpdated?: () => void;
};

type ArchiveAction = "unarchive" | "delete" | null;

const LINE = "#e0e3e6";
const MUTED = "#777e89";
const TEXT = "#11142d";

// 34px buttons in the drawer footer; the same faded look as the client's disabled buttons
const footerBtnSx = { "&&&": { height: 34, minHeight: 34, py: 0 }, "&.Mui-disabled": { opacity: 0.45 } };
const checkboxSx = { p: "4px !important" };

const getApiErrorMessage = (err: unknown, fallback: string) => {
    if (err && typeof err === "object" && "response" in err) {
        const response = (err as any).response;
        return response?.data?.message || fallback;
    }

    return fallback;
};

const ArchiveFormsDrawer = ({ open, onClose, onUpdated }: ArchiveFormsDrawerProps) => {
    const [forms, setForms] = useState<FormRecord[]>([]);
    const [search, setSearch] = useState("");
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
    const [confirmAction, setConfirmAction] = useState<ArchiveAction>(null);
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(false);

    const fetchArchivedForms = useCallback(async () => {
        setFetching(true);
        try {
            const res = await api.get("forms/archive-list");
            const archivedForms = Array.isArray(res.data?.info) ? res.data.info : [];
            setForms(archivedForms.map(normalizeFormRecord));
        } catch (err) {
            toast.error(getApiErrorMessage(err, "Failed to fetch archived forms"));
        } finally {
            setFetching(false);
        }
    }, []);

    useEffect(() => {
        if (!open) return;

        setSelectedIds(new Set());
        setSearch("");
        fetchArchivedForms();
    }, [open, fetchArchivedForms]);

    const filteredForms = useMemo(() => {
        const query = search.trim().toLowerCase();
        if (!query) return forms;

        return forms.filter((form) =>
            [form.name, form.status, form.created_by?.first_name, form.created_by?.last_name]
                .some((value) => String(value || "").toLowerCase().includes(query))
        );
    }, [forms, search]);

    const selectedFormIds = useMemo(() => Array.from(selectedIds), [selectedIds]);
    const allSelected = filteredForms.length > 0 && filteredForms.every((form) => selectedIds.has(form.id));
    const someSelected = filteredForms.some((form) => selectedIds.has(form.id)) && !allSelected;

    const toggleSelectAll = () => {
        if (allSelected) {
            setSelectedIds(new Set());
            return;
        }

        setSelectedIds(new Set(filteredForms.map((form) => form.id)));
    };

    const toggleSelect = (formId: number) => {
        setSelectedIds((current) => {
            const next = new Set(current);
            if (next.has(formId)) {
                next.delete(formId);
            } else {
                next.add(formId);
            }
            return next;
        });
    };

    const runAction = async () => {
        if (!confirmAction || !selectedFormIds.length) return;

        setLoading(true);
        try {
            if (confirmAction === "unarchive") {
                const response = await api.post("forms/unarchive", {
                    form_ids: selectedFormIds.join(","),
                }, {
                    skipToast: true,
                } as any);
                toast.success(response.data?.message || "Forms unarchived successfully");
            } else {
                const response = await api.delete("forms/delete", {
                    data: {
                        form_ids: selectedFormIds.join(","),
                    },
                    skipToast: true,
                } as any);
                toast.success(response.data?.message || "Forms deleted successfully");
            }

            setSelectedIds(new Set());
            await fetchArchivedForms();
            onUpdated?.();
            onClose();
        } catch (err) {
            toast.error(
                getApiErrorMessage(
                    err,
                    confirmAction === "unarchive" ? "Failed to unarchive forms" : "Failed to delete forms",
                ),
            );
        } finally {
            setLoading(false);
            setConfirmAction(null);
        }
    };

    const count = selectedIds.size;

    return (
        <>
            <Drawer
                anchor="right"
                open={open}
                onClose={onClose}
                slotProps={{
                    paper: {
                        sx: {
                            width: { xs: "100%", sm: 500 },
                            maxWidth: "100%",
                            bgcolor: "#f8f8f8",
                            boxShadow: "-6px 0 18px rgba(0,0,0,.06)",
                            display: "flex",
                            flexDirection: "column",
                        },
                    },
                }}
            >
                {/* .drawer-header: 66px, back, title, ✕ */}
                <Box sx={{ display: "flex", alignItems: "center", gap: "4px", height: 66, flex: "0 0 66px", p: "0 5px 0 8px", borderBottom: `1px solid ${LINE}` }}>
                    <IconButton aria-label="Back" onClick={onClose} sx={modalCloseIconSx}>
                        <IconArrowLeft size={20} />
                    </IconButton>
                    <Typography component="h2" sx={{ flex: 1, fontSize: "1rem", fontWeight: 600, lineHeight: 1.5, color: TEXT }}>
                        Archived forms
                    </Typography>
                    <IconButton aria-label="Close" onClick={onClose} sx={modalCloseIconSx}>
                        <IconX size={20} />
                    </IconButton>
                </Box>

                {/* .drawer-body: search, select all, then the forms */}
                <Box sx={{ p: "14px 16px", flex: 1, minHeight: 0, overflow: "auto", display: "flex", flexDirection: "column", gap: "12px" }}>
                    <SearchField
                        iconStart
                        fullWidth
                        placeholder="Search archived forms"
                        value={search}
                        onChange={setSearch}
                        sx={{ "& .MuiInputBase-root": { height: 36, pl: "13px", bgcolor: "#fff" }, "&& .MuiInputBase-input": { fontSize: "14px", py: "6px", px: "2px" } }}
                    />

                    {fetching && !forms.length ? (
                        <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
                            <CircularProgress size={26} />
                        </Box>
                    ) : filteredForms.length === 0 ? (
                        <Typography sx={{ textAlign: "center", color: MUTED, fontSize: "0.875rem", py: 5 }}>No archived forms.</Typography>
                    ) : (
                        <Box sx={{ border: `1px solid ${LINE}`, borderRadius: "9px", bgcolor: "#fff", overflow: "hidden" }}>
                            {/* Select all */}
                            <Stack
                                component="label"
                                direction="row"
                                alignItems="center"
                                gap="8px"
                                sx={{ minHeight: 44, p: "4px 14px 4px 10px", bgcolor: "#f3f5f6", borderBottom: `1px solid ${LINE}`, cursor: "pointer" }}
                            >
                                <CustomCheckbox checked={allSelected} indeterminate={someSelected} onChange={toggleSelectAll} sx={checkboxSx} />
                                <Box component="span" sx={{ flex: 1, fontSize: "0.85rem", fontWeight: 500, color: TEXT }}>
                                    Select all
                                </Box>
                                {count > 0 && (
                                    <Box component="span" sx={{ fontSize: "0.8rem", color: MUTED }}>
                                        {count} selected
                                    </Box>
                                )}
                            </Stack>
                            {filteredForms.map((form, index) => {
                                const name = getFormUserName(form.created_by);
                                return (
                                    <Stack
                                        key={form.id}
                                        component="label"
                                        direction="row"
                                        alignItems="center"
                                        gap="8px"
                                        sx={{
                                            minHeight: 56,
                                            p: "8px 14px 8px 10px",
                                            borderTop: index ? `1px solid ${LINE}` : 0,
                                            cursor: "pointer",
                                            bgcolor: selectedIds.has(form.id) ? "#f5f7fc" : "transparent",
                                            "&:hover": { bgcolor: "#f5f7fc" },
                                        }}
                                    >
                                        <CustomCheckbox checked={selectedIds.has(form.id)} onChange={() => toggleSelect(form.id)} sx={checkboxSx} />
                                        <Box sx={{ flex: 1, minWidth: 0 }}>
                                            <Box component="span" title={form.name} sx={{ display: "block", fontSize: "0.875rem", fontWeight: 500, color: TEXT, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                                {form.name || "-"}
                                            </Box>
                                            <Stack direction="row" alignItems="center" gap="6px" sx={{ mt: "2px", minWidth: 0 }}>
                                                <Avatar src={getFormUserImage(form.created_by)} alt={name} sx={{ width: 18, height: 18, m: "0 !important" }} />
                                                <Box component="span" sx={{ ...subLineSx, ml: "0 !important", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                                    {name}
                                                </Box>
                                            </Stack>
                                        </Box>
                                    </Stack>
                                );
                            })}
                        </Box>
                    )}
                </Box>

                {/* .drawer-footer: Close, then Unarchive and Delete for the selected forms */}
                <Box sx={{ display: "flex", alignItems: "center", gap: "8px", p: "15px 16px", flexShrink: 0, borderTop: `1px solid ${LINE}` }}>
                    <Button onClick={onClose} sx={{ height: 34, minWidth: 80, color: MUTED, bgcolor: "transparent", fontWeight: 600, borderRadius: "9px", "&:hover": { bgcolor: "primary.light", color: TEXT } }}>
                        Close
                    </Button>
                    <Box sx={{ flex: 1 }} />
                    <Button
                        variant="outlined"
                        startIcon={<IconArrowBackUp size={16} />}
                        disabled={!count || loading}
                        onClick={() => setConfirmAction("unarchive")}
                        sx={[modalOutlinedBtnSx, footerBtnSx]}
                    >
                        Unarchive
                    </Button>
                    <Button
                        variant="outlined"
                        startIcon={<IconTrash size={16} />}
                        disabled={!count || loading}
                        onClick={() => setConfirmAction("delete")}
                        sx={[modalDangerBtnSx, footerBtnSx]}
                    >
                        Delete
                    </Button>
                </Box>
            </Drawer>

            <ConfirmModal
                open={Boolean(confirmAction)}
                title={confirmAction === "unarchive" ? (count > 1 ? "Unarchive forms" : "Unarchive form") : (count > 1 ? "Delete forms" : "Delete form")}
                confirmLabel={confirmAction === "unarchive" ? "Unarchive" : "Delete"}
                confirmColor={confirmAction === "unarchive" ? "primary" : "error"}
                busy={loading}
                onClose={() => setConfirmAction(null)}
                onConfirm={runAction}
                message={confirmAction === "unarchive"
                    ? `Are you sure you want to unarchive ${count} form${count > 1 ? "s" : ""}?`
                    : `Are you sure you want to permanently delete ${count} form${count > 1 ? "s" : ""}? This action cannot be undone.`}
            />
        </>
    );
};

export default ArchiveFormsDrawer;
