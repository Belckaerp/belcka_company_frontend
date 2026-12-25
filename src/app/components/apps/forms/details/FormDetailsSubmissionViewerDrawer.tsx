import React from 'react';
import { Box, Button, CircularProgress, Drawer, IconButton, Stack, Typography } from '@mui/material';
import { IconChevronLeft, IconChevronRight, IconDownload, IconX } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { modalOutlinedBtnSx, modalTextBtnSx } from '@/app/components/apps/surveys/shared/FormModal';
import { actionSx } from '@/app/components/apps/surveys/shared/listStyle';
import FormUserIdentity from '../common/FormUserIdentity';
import ReadonlySubmissionPreview from './FormDetailsSubmissionPreview';
import { DetailsForm, SubmissionListItem, UserRow } from './formDetailsTypes';

// Previous / next submission: 35px white buttons with the outlined border (client's look).
const navSx = { ...actionSx, width: 35, height: 35, bgcolor: '#fff', border: '1px solid #a0a8ce', borderRadius: '9px', '&.Mui-disabled': { opacity: 0.45, bgcolor: '#fff' } };

type FormDetailsSubmissionViewerDrawerProps = {
    form: DetailsForm;
    open: boolean;
    onClose: () => void;
    submissionViewerUser?: UserRow;
    submissionViewerName: string;
    submissionViewerItem: SubmissionListItem | null;
    submissionViewerItems: SubmissionListItem[];
    submissionViewerIndex: number;
    pdfGeneratingEntryId: number | null;
    onDownloadSubmissionPdf: (item: SubmissionListItem | null) => void;
    onMoveSubmissionViewer: (direction: -1 | 1) => void;
};

const FormDetailsSubmissionViewerDrawer = ({
    form,
    open,
    onClose,
    submissionViewerUser,
    submissionViewerName,
    submissionViewerItem,
    submissionViewerItems,
    submissionViewerIndex,
    pdfGeneratingEntryId,
    onDownloadSubmissionPdf,
    onMoveSubmissionViewer,
}: FormDetailsSubmissionViewerDrawerProps) => {
    const submittedAt = submissionViewerItem?.entry.created_at 
        ? dayjs(submissionViewerItem.entry.created_at).format('DD/MM/YYYY [at] HH:mm') : '--';
    const submissionIdLabel = submissionViewerItem ? `, Submission ID: ${submissionViewerItem.entry.id}` : '';
    const isDownloading = pdfGeneratingEntryId === submissionViewerItem?.entry.id;

    return (
        <Drawer
            anchor="bottom"
            open={open}
            onClose={onClose}
            ModalProps={{
                keepMounted: true,
                BackdropProps: {
                    sx: { bgcolor: 'rgba(0,0,0,.5)' },
                },
            }}
            sx={{
                '& .MuiDrawer-paper': {
                    width: '100%',
                    maxWidth: '100%',
                    height: '100%',
                    bgcolor: 'transparent',
                    boxShadow: 'none',
                    overflow: 'hidden',
                },
            }}
        >
            <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                <Box
                    sx={{
                        height: 68,
                        flexShrink: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                >
                    <Button
                        onClick={onClose}
                        startIcon={<IconX size={16} />}
                        sx={[modalTextBtnSx, { bgcolor: '#fff', '&:hover': { bgcolor: 'primary.light' } }]}
                    >
                        Close
                    </Button>
                </Box>

                <Box
                    sx={{
                        flex: 1,
                        minHeight: 0,
                        bgcolor: '#f8f8f8',
                        borderTopLeftRadius: '9px',
                        borderTopRightRadius: '9px',
                        overflow: 'hidden',
                        display: 'flex',
                        flexDirection: 'column',
                    }}
                >
                    <Stack
                        direction={{ xs: 'column', md: 'row' }}
                        gap="12px"
                        alignItems={{ xs: 'stretch', md: 'center' }}
                        justifyContent="space-between"
                        sx={{
                            px: '17px',
                            py: '10px',
                            minHeight: 66,
                            bgcolor: '#fff',
                            borderBottom: '1px solid #e0e3e6',
                            flexShrink: 0,
                        }}
                    >
                        <Stack direction="row" spacing={1.25} alignItems="center" minWidth={0}>
                            <Box minWidth={0}>
                                <FormUserIdentity
                                    user={{
                                        name: submissionViewerName,
                                        user_image: submissionViewerUser?.user_thumb_image || submissionViewerUser?.user_image || null,
                                        trade_name: submissionViewerItem?.trade_name || submissionViewerUser?.trade_name,
                                    }}
                                />
                                
                                <Typography noWrap sx={{ fontSize: '0.75rem', color: '#777e89', mt: '2px' }}>
                                    {submittedAt}{submissionIdLabel}
                                </Typography>
                            </Box>
                        </Stack>

                        <Stack direction="row" spacing={1.25} alignItems="center" justifyContent={{ xs: 'space-between', md: 'flex-end' }}>
                            <Button
                                variant="outlined"
                                startIcon={isDownloading ? <CircularProgress size={17} thickness={5} /> : <IconDownload size={17} />}
                                disabled={!submissionViewerItem || Boolean(pdfGeneratingEntryId)}
                                onClick={() => onDownloadSubmissionPdf(submissionViewerItem)}
                                sx={[modalOutlinedBtnSx, { whiteSpace: 'nowrap', bgcolor: '#fff' }]}
                            >
                                {isDownloading ? 'Downloading...' : 'Download'}
                            </Button>
                        </Stack>
                    </Stack>

                    <Box sx={{ flex: 1, minHeight: 0, position: 'relative', display: 'flex' }}>
                        <IconButton
                            aria-label="Previous submission"
                            disabled={submissionViewerIndex <= 0}
                            onClick={() => onMoveSubmissionViewer(-1)}
                            sx={{
                                position: 'absolute',
                                left: { xs: 6, md: 14 },
                                top: 12,
                                zIndex: 2,
                                ...navSx,
                            }}
                        >
                            <IconChevronLeft size={20} />
                        </IconButton>
                        
                        <IconButton
                            aria-label="Next submission"
                            disabled={submissionViewerIndex < 0 || submissionViewerIndex >= submissionViewerItems.length - 1}
                            onClick={() => onMoveSubmissionViewer(1)}
                            sx={{
                                position: 'absolute',
                                right: { xs: 6, md: 14 },
                                top: 12,
                                zIndex: 2,
                                ...navSx,
                            }}
                        >
                            <IconChevronRight size={20} />
                        </IconButton>
                        <ReadonlySubmissionPreview form={form} entry={submissionViewerItem?.entry || null} />
                    </Box>
                </Box>
            </Box>
        </Drawer>
    );
};

export default FormDetailsSubmissionViewerDrawer;
