import React from 'react';
import { Box, Button } from '@mui/material';
import Drawer, { PopupHeader } from '@/app/components/common/CenterDrawer';
import { IconEdit } from '@tabler/icons-react';
import { modalOutlinedBtnSx } from '@/app/components/apps/surveys/shared/FormModal';
import MobilePreview from '../list/MobilePreview';
import { DetailsForm } from './formDetailsTypes';

// Preview of a form on a phone, in a centred popup (popup heading with the title, Edit and ✕).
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
                    bgcolor: '#fff',
                    display: 'flex',
                    flexDirection: 'column',
                },
            },
        }}
    >
        <PopupHeader
            title="Mobile preview"
            onClose={onClose}
            actions={
                <Button
                    variant="outlined"
                    startIcon={<IconEdit size={16} />}
                    onClick={onEdit}
                    sx={[modalOutlinedBtnSx, { bgcolor: '#fff', flexShrink: 0 }]}
                >
                    Edit
                </Button>
            }
        />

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
