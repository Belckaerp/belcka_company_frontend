import React from 'react';
import { Box, Button, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { IconArchive, IconArrowLeft, IconClipboardList, IconEdit, IconEye, IconSettings } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { modalCloseIconSx, modalDangerBtnSx } from '@/app/components/apps/surveys/shared/FormModal';
import { toolbarButtonSx } from '@/app/components/apps/surveys/shared/listStyle';
import { DetailsForm } from './formDetailsTypes';
import { fullName, statusChip } from './formDetailsHelpers';

// Heading of a form's details page in the client's look: back, the form's icon, name with its status pill and
// "Created … by …", then the actions as direct buttons (Preview, Edit form, Publish settings, Archive): one click
// each, no ⋮ menu.
const FormDetailsHeader = ({
    form,
    onBack,
    onEdit,
    onPreview,
    onEditPublishSettings,
    onArchive,
    archiveLoading = false,
}: {
    form: DetailsForm;
    onBack: () => void;
    onEdit: () => void;
    onPreview: () => void;
    onEditPublishSettings: () => void;
    onArchive: () => void;
    archiveLoading?: boolean;
}) => (
    <Box sx={{ border: '1px solid #e0e3e6', borderRadius: '9px', bgcolor: '#fff', flexShrink: 0 }}>
        <Stack
            direction={{ xs: 'column', md: 'row' }}
            gap="12px"
            alignItems={{ xs: 'flex-start', md: 'center' }}
            justifyContent="space-between"
            sx={{ p: '12px 17px 12px 10px', minHeight: 66 }}
        >
            <Stack direction="row" gap="10px" alignItems="center" minWidth={0}>
                <Tooltip title="Back">
                    <IconButton aria-label="Back" onClick={onBack} sx={modalCloseIconSx}>
                        <IconArrowLeft size={20} />
                    </IconButton>
                </Tooltip>

                <Box sx={{ width: 40, height: 40, borderRadius: '9px', bgcolor: 'primary.light', color: 'primary.main', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <IconClipboardList size={21} />
                </Box>

                <Box minWidth={0}>
                    <Stack direction="row" gap="8px" alignItems="center" flexWrap="wrap">
                        <Typography component="h1" noWrap sx={{ fontSize: '1.15rem', fontWeight: 600, lineHeight: 1.4, color: '#11142d' }}>
                            {form.name || 'Untitled form'}
                        </Typography>
                        {statusChip(form.status)}
                    </Stack>
                    <Typography sx={{ fontSize: '0.8rem', lineHeight: 1.5, color: '#777e89' }}>
                        Created {form.created_at ? dayjs(form.created_at).format('DD/MM/YYYY') : '-'} by {fullName(form.created_by)}
                    </Typography>
                </Box>
            </Stack>

            <Stack direction="row" gap="7px" alignItems="center" flexWrap="wrap">
                <Button variant="outlined" startIcon={<IconEye size={16} />} onClick={onPreview} sx={toolbarButtonSx}>
                    Preview
                </Button>
                <Button variant="outlined" startIcon={<IconSettings size={16} />} onClick={onEditPublishSettings} sx={toolbarButtonSx}>
                    Publish settings
                </Button>
                <Button
                    variant="outlined"
                    startIcon={<IconArchive size={16} />}
                    disabled={archiveLoading}
                    onClick={onArchive}
                    sx={[modalDangerBtnSx, { '&&&': { height: 35, minHeight: 35, py: 0 } }]}
                >
                    {archiveLoading ? 'Archiving...' : 'Archive'}
                </Button>
                <Button variant="contained" startIcon={<IconEdit size={16} />} onClick={onEdit} sx={toolbarButtonSx}>
                    Edit form
                </Button>
            </Stack>
        </Stack>
    </Box>
);

export default FormDetailsHeader;
