import React from 'react';
import {
    Box,
    Typography,
    Button,
    FormControl,
    Select,
    MenuItem,
    SelectChangeEvent,
    Divider,
} from '@mui/material';
import Drawer, { PopupFooter, PopupHeader, popupBodySx } from '@/app/components/common/CenterDrawer';
import CustomTextField from '@/app/components/forms/theme-elements/CustomTextField';
import { Stack } from '@mui/system';

const typeMap: Record<string, string> = {
    paid: 'Paid',
    unpaid: 'Unpaid',
};

interface FormData {
    name: string;
    company_id: string | number;
    type: string;
}

interface CreateLeaveProps {
    open: boolean;
    onClose: () => void;
    formData: FormData;
    setFormData: React.Dispatch<React.SetStateAction<FormData>>;
    handleSubmit: (e: React.FormEvent) => void;
    isSaving: boolean;
}

const CreateLeave: React.FC<CreateLeaveProps> = ({
                                                     open,
                                                     onClose,
                                                     formData,
                                                     setFormData,
                                                     handleSubmit,
                                                     isSaving,
                                                 }) => {
    const handleTextChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
        const { name, value } = e.target;
        setFormData((prevData) => ({
            ...prevData,
            [name]: value,
        }));
    };

    const handleSelectChange = (e: SelectChangeEvent<string>) => {
        const { name, value } = e.target;
        setFormData((prevData) => ({
            ...prevData,
            [name]: value,
        }));
    };

    return (
        <Drawer
            anchor="right"
            open={open}
            onClose={onClose}
            sx={{
                width: 450,
                flexShrink: 0,
                '& .MuiDrawer-paper': {
                    width: 450,
                    backgroundColor: '#fff',
                },
            }}
        >
            <Box
                component="form"
                onSubmit={handleSubmit}
                className="address-form"
                sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}
            >
                <PopupHeader title="Add Leave" onClose={onClose} />

                <Box sx={popupBodySx}>
                    <Box className="form_inputs">
                        <Typography variant='body2'>
                            Name
                        </Typography>
                        <CustomTextField
                            id="name"
                            name="name"
                            className="custom_font"
                            placeholder="Enter name..."
                            value={formData.name}
                            onChange={handleTextChange}
                            variant="outlined"
                            fullWidth
                            required
                            inputProps={{ maxLength: 40 }}
                        />

                        <Stack mt={2}>
                            <Typography
                                color="#1a1a1a"
                                component="label"
                                htmlFor="type"
                                variant='body2'
                            >
                                Leave Type
                            </Typography>
                            <FormControl fullWidth>
                                <Select
                                    id="type"
                                    name="type"
                                    value={formData.type || ''}
                                    onChange={handleSelectChange}
                                    displayEmpty
                                    sx={{
                                        '& .MuiOutlinedInput-notchedOutline': { borderColor: '#e0e0e0' },
                                        '&:hover .MuiOutlinedInput-notchedOutline': {
                                            borderColor: '#bdbdbd',
                                        },
                                        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                                            borderColor: '#50ABFF',
                                        },
                                    }}
                                    renderValue={(value) =>
                                        value ? (
                                            <Typography sx={{ fontSize: "0.875rem" }} component="span">
                                                {typeMap[value] || 'Select leave type'}
                                            </Typography>
                                        ) : (
                                            <Typography color="#999" component="span">
                                                Select leave type
                                            </Typography>
                                        )
                                    }
                                >
                                    {Object.entries(typeMap).map(([key, label]) => (
                                        <MenuItem key={key} value={key}>
                                            {label}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Stack>
                    </Box>
                </Box>

                <PopupFooter>
                    <Button color="inherit" variant="outlined" onClick={onClose}>
                        Close
                    </Button>
                    <Button
                        color="primary"
                        variant="contained"
                        type="submit"
                        disabled={isSaving}
                        className="drawer_buttons"
                    >
                        {isSaving ? 'Saving...' : 'Save'}
                    </Button>
                </PopupFooter>
            </Box>
        </Drawer>
    );
};

export default CreateLeave;
