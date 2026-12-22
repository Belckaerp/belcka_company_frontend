import React from 'react';
import { Box, Button, Drawer, IconButton, Typography } from '@mui/material';
import { IconEdit, IconX } from '@tabler/icons-react';
import { modalCloseIconSx, modalOutlinedBtnSx } from '@/app/components/apps/surveys/shared/FormModal';
import MobilePreview from '../list/MobilePreview';
import { DetailsForm } from './formDetailsTypes';

// Preview of a form on a phone, in the client's drawer look (grey, 66px heading with the title, Edit and ✕).
const FormDetailsMobilePreviewDrawer = ({
    form,
    open,
    onClose,
    onEdit,
}: {
    form: DetailsForm;
    open: boolean;
    onClose: () => void;
    onEdit: () => void;
}) => (
    <Drawer
        anchor="right"
        open={open}
        onClose={onClose}
        slotProps={{
            paper: {
                sx: {
                    width: { xs: '100%', sm: 440, md: 500 },
                    maxWidth: '100%',
                    bgcolor: '#f8f8f8',
                    boxShadow: '-6px 0 18px rgba(0,0,0,.06)',
                    display: 'flex',
                    flexDirection: 'column',
                },
            },
        }}
    >
        {/* .drawer-header: 66px, title, Edit, ✕ */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', height: 66, flex: '0 0 66px', p: '0 5px 0 17px', borderBottom: '1px solid #e0e3e6' }}>
            <Typography component="h2" sx={{ flex: 1, fontSize: '1rem', fontWeight: 600, lineHeight: 1.5, color: '#11142d' }}>
                Mobile preview
            </Typography>
            <Button
                variant="outlined"
                startIcon={<IconEdit size={16} />}
                onClick={onEdit}
                sx={[modalOutlinedBtnSx, { bgcolor: '#fff' }]}
            >
                Edit
            </Button>
            <IconButton aria-label="Close preview" onClick={onClose} sx={modalCloseIconSx}>
                <IconX size={20} />
            </IconButton>
        </Box>

        <Box
            sx={{
                flex: 1,
                minHeight: 0,
                overflow: 'auto',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'flex-start',
                px: { xs: 2, sm: 3 },
                py: { xs: 3, md: 5 },
            }}
        >
            <MobilePreview title={form.name || ''} fields={form.fields || []} />
        </Box>
    </Drawer>
);

export default FormDetailsMobilePreviewDrawer;
