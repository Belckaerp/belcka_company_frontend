import React, { useEffect, useState } from "react";
import { Box, IconButton, MenuItem, TextField } from '@mui/material';
import { IconPlus } from "@tabler/icons-react";
import api from "@/utils/axios";
import CreateTradeCategory from "@/app/components/apps/trade-categories/create";
import TradeFormModal, { TradeField } from "../trade-form-modal";

interface FormData {
    name: string;
    trade_category_id: string | number | null;
    company_id: string | number;
    max_members: number;
}

interface CategoryFormData {
    name: string;
    trade_category_id: string | number | null;
    company_id: string | number;
}

interface CreateTradeProps {
    open: boolean;
    onClose: () => void;
    formData: FormData;
    setFormData: React.Dispatch<React.SetStateAction<FormData>>;
    handleSubmit: (e: React.FormEvent) => void;
    companyId: number | null;
    isSaving: boolean;
}

const CreateTrade: React.FC<CreateTradeProps> = ({
                                                     open,
                                                     onClose,
                                                     formData,
                                                     setFormData,
                                                     handleSubmit,
                                                     companyId,
                                                     isSaving,
                                                 }) => {
    const [data, setData] = useState<any[]>([]);

    const [categoryDrawerOpen, setCategoryDrawerOpen] = useState(false);
    const [categoryFormData, setCategoryFormData] = useState<CategoryFormData>({
        name: "",
        trade_category_id: null,
        company_id: companyId ?? "",
    });
    const [isSavingCategory, setIsSavingCategory] = useState(false);

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
        const { name, value } = e.target;
        setFormData((prevData) => ({ ...prevData, [name]: value }));
    };

    const fetchCategories = async () => {
        try {
            const res = await api.get(`trade/trade-categories?company_id=${companyId}`);
            if (res.data) setData(res.data.info);
        } catch (err) {
            console.error("Failed to fetch trades", err);
        }
    };

    useEffect(() => {
        if (open) fetchCategories();
    }, [open]);

    const handleCategorySubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSavingCategory(true);
        try {
            await api.post(`trade/create-trade-category`, {
                ...categoryFormData,
                company_id: companyId,
            });
            setCategoryDrawerOpen(false);
            setCategoryFormData({ name: "", trade_category_id: null, company_id: companyId ?? "" });
            await fetchCategories();
        } catch (err) {
            console.error("Failed to save category", err);
        } finally {
            setIsSavingCategory(false);
        }
    };

    return (
        <>
            <TradeFormModal
                open={open}
                title="Add trade"
                onClose={onClose}
                onSubmit={handleSubmit}
                isSaving={isSaving}
                canSave={!!formData.name?.trim() && !!formData.trade_category_id}
            >
                <TradeField id="trade-name" label="Trade name">
                    <TextField
                        id="trade-name"
                        name="name"
                        autoFocus
                        placeholder="e.g. Carpenter"
                        value={formData.name}
                        onChange={handleChange}
                        inputProps={{ maxLength: 50 }}
                        fullWidth
                    />
                </TradeField>
                <TradeField
                    id="trade-category"
                    label="Category"
                    action={
                        <IconButton
                            size="small"
                            color="primary"
                            onClick={() => setCategoryDrawerOpen(true)}
                            title="Add new category"
                            sx={{ p: 0.25, my: -0.5 }}
                        >
                            <IconPlus size={16} />
                        </IconButton>
                    }
                >
                    <TextField
                        id="trade-category"
                        select
                        fullWidth
                        value={data.some((c) => c.id === formData.trade_category_id) ? formData.trade_category_id : ""}
                        onChange={(e) => setFormData({ ...formData, trade_category_id: Number(e.target.value) })}
                        slotProps={{
                            select: {
                                displayEmpty: true,
                                renderValue: (value) =>
                                    value === "" ? (
                                        <Box component="span" sx={{ color: "#757575" }}>Select category</Box>
                                    ) : (
                                        data.find((c) => c.id === value)?.name
                                    ),
                            },
                        }}
                    >
                        {data.map((category) => (
                            <MenuItem key={category.id} value={category.id}>
                                {category.name}
                            </MenuItem>
                        ))}
                    </TextField>
                </TradeField>
            </TradeFormModal>

            <CreateTradeCategory
                open={categoryDrawerOpen}
                onClose={() => setCategoryDrawerOpen(false)}
                formData={categoryFormData}
                setFormData={setCategoryFormData}
                handleSubmit={handleCategorySubmit}
                companyId={companyId}
                isSaving={isSavingCategory}
            />
        </>
    );
};

export default CreateTrade;
