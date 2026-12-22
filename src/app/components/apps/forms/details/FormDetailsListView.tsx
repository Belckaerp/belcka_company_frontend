import { pageTabsSx } from "@/utils/theme/compactTokens";
import React from 'react';
import {
    Box,
    Button,
    CircularProgress,
    Divider,
    IconButton,
    Stack,
    Tab,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Tabs,
    Tooltip,
    Typography,
} from '@mui/material';
import { IconCalendar, IconDownload } from '@tabler/icons-react';
import dayjs from 'dayjs';
import SearchField from '@/app/components/apps/surveys/shared/SearchField';
import { modalOutlinedBtnSx } from '@/app/components/apps/surveys/shared/FormModal';
import { actionSx, pillSx, tableHeadSx } from '@/app/components/apps/surveys/shared/listStyle';
import FormUserIdentity from '../common/FormUserIdentity';
import FormDetailsDateRangeFilter, { DateRangeFilterValue } from './FormDetailsDateRangeFilter';
import ReadonlySubmissionPreview from './FormDetailsSubmissionPreview';
import { DetailsForm, FormEntry, SubmissionListItem, UserRow } from './formDetailsTypes';

// Submissions and Users of one form, in the client's look: a white card with text tabs; 36px search and date
// controls; the chosen submission light blue; the Users table with the client's grey heading, soft pills and
// 30px row buttons. Same data, filters and actions as before.

const LINE = '#e0e3e6';
const MUTED = '#777e89';
const TEXT = '#11142d';
const CONTROL_HEIGHT = 36;

const searchSx = {
    '& .MuiInputBase-root': { height: CONTROL_HEIGHT, pl: '13px', bgcolor: '#fff' },
    '&& .MuiInputBase-input': { fontSize: '14px', py: '6px', px: '2px' },
};
// "Did not submit": the client's red pill
const redPillSx = { ...pillSx('grey'), bgcolor: '#fbeff1', color: '#b74653' };
// Submitted / Did not submit counters: 36px toggles; on, they take the pill's colours
const counterSx = (on: boolean, tone: 'green' | 'red') => ({
    height: CONTROL_HEIGHT,
    px: '12px',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    border: `1px solid ${on ? (tone === 'green' ? '#9fd4bb' : '#dba0a7') : LINE}`,
    borderRadius: '9px',
    bgcolor: on ? (tone === 'green' ? '#e1f5ec' : '#fbeff1') : '#fff',
    color: tone === 'green' ? '#267854' : '#b74653',
    cursor: 'pointer',
    font: 'inherit',
    fontSize: '0.85rem',
    whiteSpace: 'nowrap',
    '&:hover': { bgcolor: tone === 'green' ? '#e1f5ec' : '#fbeff1' },
});
const rowButtonSx = [modalOutlinedBtnSx, { '&&&': { minHeight: 30, height: 30, px: '10px', py: 0, fontSize: '0.8rem' }, '&.Mui-disabled': { opacity: 0.45 } }];

const FormDetailsListView = ({
                                 form,
                                 tab,
                                 onTabChange,
                                 submissionSearch,
                                 onSubmissionSearchChange,
                                 submissionDateFilter,
                                 onSubmissionDateFilterChange,
                                 filteredSubmissionItems,
                                 selectedEntry,
                                 selectedEntryId,
                                 onSelectEntry,
                                 selectedSubmissionItem,
                                 pdfGeneratingEntryId,
                                 onDownloadSubmissionPdf,
                                 userSearch,
                                 onUserSearchChange,
                                 userDateFilter,
                                 onUserDateFilterChange,
                                 userStatusFilter,
                                 onUserStatusFilterChange,
                                 filteredUsers,
                                 submittedCount,
                                 pendingCount,
                                 userRowsLength,
                                 onOpenSubmissionViewer,
                             }: {
    form: DetailsForm;
    tab: number;
    onTabChange: (value: number) => void;
    submissionSearch: string;
    onSubmissionSearchChange: (value: string) => void;
    submissionDateFilter: DateRangeFilterValue;
    onSubmissionDateFilterChange: (value: DateRangeFilterValue) => void;
    filteredSubmissionItems: SubmissionListItem[];
    selectedEntry: FormEntry | null;
    selectedEntryId: number | null;
    onSelectEntry: (entryId: number) => void;
    selectedSubmissionItem: SubmissionListItem | null;
    pdfGeneratingEntryId: number | null;
    onDownloadSubmissionPdf: (item: SubmissionListItem | null) => void;
    userSearch: string;
    onUserSearchChange: (value: string) => void;
    userDateFilter: DateRangeFilterValue;
    onUserDateFilterChange: (value: DateRangeFilterValue) => void;
    userStatusFilter: string;
    onUserStatusFilterChange: (value: string) => void;
    filteredUsers: UserRow[];
    submittedCount: number;
    pendingCount: number;
    progress: number;
    userRowsLength: number;
    onOpenSubmissionViewer: (user: UserRow) => void;
}) => (
    <Box
        sx={{
            border: `1px solid ${LINE}`,
            borderRadius: '9px',
            bgcolor: '#fff',
            flex: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
        }}
    >
        <Tabs
            value={tab}
            onChange={(_, value) => onTabChange(value)}
            sx={[pageTabsSx, {
                px: '17px',
                borderBottom: `1px solid ${LINE}`,
                flexShrink: 0,
            }]}
        >
            <Tab label="Submissions" />
            <Tab label="Users" />
        </Tabs>

        {tab === 0 && (
            <Box sx={{
                flex: 1,
                minHeight: 0,
                display: 'grid',
                gridTemplateColumns: {xs: '1fr', lg: '340px 1fr'},
            }}>
                <Box
                    sx={{
                        minHeight: 0,
                        overflow: 'hidden',
                        borderRight: {lg: `1px solid ${LINE}`},
                        display: 'flex',
                        flexDirection: 'column',
                    }}
                >
                    <Stack gap="8px" sx={{p: '12px', borderBottom: `1px solid ${LINE}`}}>
                        <SearchField
                            iconStart
                            fullWidth
                            placeholder="Search submissions"
                            value={submissionSearch}
                            onChange={onSubmissionSearchChange}
                            sx={searchSx}
                        />
                        <Box sx={{'& > button': {width: '100%'}}}>
                            <FormDetailsDateRangeFilter
                                value={submissionDateFilter}
                                onChange={onSubmissionDateFilterChange}
                            />
                        </Box>
                    </Stack>

                    <Box sx={{overflow: 'auto', p: '12px', flex: 1, minHeight: 0}}>
                        <Typography sx={{fontSize: '0.78rem', fontWeight: 600, color: MUTED, textTransform: 'uppercase', letterSpacing: '.04em', mb: '8px', px: '4px'}}>
                            Submissions ({filteredSubmissionItems.length})
                        </Typography>

                        <Stack gap="4px">
                        {filteredSubmissionItems.length === 0 ? (
                            <Typography sx={{ p: 3, textAlign: 'center', color: MUTED, fontSize: '0.875rem' }}>
                                No submitted users found.
                            </Typography>
                        ) : filteredSubmissionItems.map((item) => {
                            const selected = selectedEntry?.id === item.entry.id;

                            return (
                                <Box
                                    key={item.entry.id}
                                    onClick={() => onSelectEntry(item.entry.id)}
                                    sx={{
                                        p: '9px 10px',
                                        borderRadius: '9px',
                                        cursor: 'pointer',
                                        bgcolor: selected ? 'primary.light' : 'transparent',
                                        boxShadow: selected ? 'inset 3px 0 0 #1e4db7' : 'none',
                                        '&:hover': { bgcolor: selected ? 'primary.light' : '#f5f7fc' },
                                    }}
                                >
                                    <Stack direction="row" alignItems="center" gap="10px">
                                        <Box minWidth={0} flex={1}>
                                            <FormUserIdentity
                                                user={{
                                                    name: item.name,
                                                    user_image: item.avatar,
                                                    trade_name: item.trade_name,
                                                }}
                                            />
                                        </Box>
                                        <Box textAlign="right" flexShrink={0}>
                                            <Typography sx={{ fontSize: '0.8rem', fontWeight: 500, color: TEXT, lineHeight: 1.45 }}>
                                                {item.submitted_at ? dayjs(item.submitted_at).format('HH:mm') : '--'}
                                            </Typography>
                                            <Typography sx={{ fontSize: '0.75rem', color: MUTED, lineHeight: 1.5 }}>
                                                {item.submitted_at ? dayjs(item.submitted_at).format('DD/MM/YYYY') : ''}
                                            </Typography>
                                        </Box>
                                    </Stack>
                                </Box>
                            );
                        })}
                        </Stack>
                    </Box>
                </Box>

                <Box sx={{ minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                    <Stack
                        direction={{ xs: 'column', sm: 'row' }}
                        gap="12px"
                        alignItems={{ xs: 'flex-start', sm: 'center' }}
                        justifyContent="space-between"
                        sx={{ px: '17px', minHeight: 61, py: '10px', borderBottom: `1px solid ${LINE}` }}
                    >
                        <Box sx={{minWidth: 0}}>
                            <FormUserIdentity
                                user={{
                                    name: filteredSubmissionItems.find((item) => item.entry.id === selectedEntryId)?.name || 'Submission',
                                    user_image: filteredSubmissionItems.find((item) => item.entry.id === selectedEntryId)?.avatar,
                                    trade_name: filteredSubmissionItems.find((item) => item.entry.id === selectedEntryId)?.trade_name,
                                }}
                            />
                        </Box>

                        <Stack direction="row" gap="16px" alignItems="center" flexShrink={0}>
                            <Stack direction="row" gap="8px" alignItems="center">
                                <IconCalendar size={17} color={MUTED}/>
                                <Box>
                                    <Typography sx={{ fontSize: '0.75rem', color: MUTED, lineHeight: 1.4 }}>
                                        Submitted on
                                    </Typography>
                                    <Typography sx={{ fontSize: '0.85rem', color: TEXT, lineHeight: 1.45 }}>
                                        {selectedEntry?.created_at ? dayjs(selectedEntry.created_at).format('DD/MM/YYYY, hh:mm A') : '--'}
                                    </Typography>
                                </Box>
                            </Stack>

                            <Tooltip title="Download PDF">
                                <span>
                                    <IconButton
                                        aria-label="Download PDF"
                                        disabled={!selectedSubmissionItem || Boolean(pdfGeneratingEntryId)}
                                        onClick={() => onDownloadSubmissionPdf(selectedSubmissionItem)}
                                        sx={{ ...actionSx, width: 35, height: 35, border: '1px solid #a0a8ce', borderRadius: '9px' }}
                                    >
                                        {pdfGeneratingEntryId === selectedSubmissionItem?.entry.id ? (
                                            <CircularProgress size={16} thickness={5}/>
                                        ) : (
                                            <IconDownload size={17}/>
                                        )}
                                    </IconButton>
                                </span>
                            </Tooltip>
                        </Stack>
                    </Stack>
                    <ReadonlySubmissionPreview form={form} entry={selectedEntry} />
                </Box>
            </Box>
        )}

        {tab === 1 && (
            <>
                <Stack
                    direction={{ xs: 'column', md: 'row' }}
                    gap="7px"
                    alignItems={{ xs: 'stretch', md: 'center' }}
                    sx={{ px: '17px', py: '10px', minHeight: 56, flexWrap: { md: 'wrap' } }}
                >
                    <SearchField
                        iconStart
                        placeholder="Search..."
                        value={userSearch}
                        onChange={onUserSearchChange}
                        sx={[searchSx, { width: { xs: '100%', md: 240 } }]}
                    />

                    <Box sx={{ width: { xs: '100%', md: 250 }, '& > button': { width: '100%' } }}>
                        <FormDetailsDateRangeFilter
                            value={userDateFilter}
                            onChange={onUserDateFilterChange}
                        />
                    </Box>

                    <Box
                        component="button"
                        type="button"
                        aria-pressed={userStatusFilter === 'submitted'}
                        onClick={() => onUserStatusFilterChange(userStatusFilter === 'submitted' ? 'all' : 'submitted')}
                        sx={counterSx(userStatusFilter === 'submitted', 'green')}
                    >
                        <Box component="span" sx={{ fontWeight: 700 }}>{submittedCount}/{userRowsLength}</Box>
                        Submitted
                    </Box>

                    <Box
                        component="button"
                        type="button"
                        aria-pressed={userStatusFilter === 'pending'}
                        onClick={() => onUserStatusFilterChange(userStatusFilter === 'pending' ? 'all' : 'pending')}
                        sx={counterSx(userStatusFilter === 'pending', 'red')}
                    >
                        <Box component="span" sx={{ fontWeight: 700 }}>{pendingCount}/{userRowsLength}</Box>
                        Did not submit
                    </Box>
                </Stack>

                <Divider />

                <TableContainer sx={{ flex: 1, minHeight: 0, '& .MuiTableCell-root': { px: '12px' }, ...tableHeadSx }}>
                    <Table stickyHeader>
                        <TableHead>
                            <TableRow>
                                <TableCell sx={{ pl: '17px !important' }}>User</TableCell>
                                <TableCell>Assigned Team</TableCell>
                                <TableCell>Status</TableCell>
                                <TableCell>Submissions</TableCell>
                                <TableCell>Last submitted</TableCell>
                                <TableCell align="right"></TableCell>
                            </TableRow>
                        </TableHead>

                        <TableBody>
                            {filteredUsers.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6}>
                                        <Typography sx={{ p: 4, textAlign: 'center', color: MUTED, fontSize: '0.875rem' }}>No users found.</Typography>
                                    </TableCell>
                                </TableRow>
                            ) : filteredUsers.map((user) => (
                                <TableRow key={`${user.source}-${user.id}`} hover>
                                    <TableCell sx={{ pl: '17px !important' }}>
                                        <FormUserIdentity
                                            user={{
                                                name: [user.first_name, user.last_name].filter(Boolean).join(' '),
                                                user_image: user.user_image || user.user_thumb_image,
                                                trade_name: user.trade_name,
                                            }}
                                        />
                                    </TableCell>

                                    <TableCell>
                                        {user.assigned_teams.length ? (
                                            <Stack direction="row" flexWrap="wrap" gap="4px">
                                                {user.assigned_teams.map((teamName) => (
                                                    <Box component="span" key={teamName} sx={pillSx('blue')}>{teamName}</Box>
                                                ))}
                                            </Stack>
                                        ) : '-'}
                                    </TableCell>

                                    <TableCell>
                                        {user.submitted
                                            ? <Box component="span" sx={pillSx('green')}>Submitted</Box>
                                            : <Box component="span" sx={redPillSx}>Did not submit</Box>
                                        }
                                    </TableCell>

                                    <TableCell>{user.submissions}</TableCell>

                                    <TableCell>{user.last_submitted ? dayjs(user.last_submitted).format('DD/MM/YYYY HH:mm') : '--'}</TableCell>

                                    <TableCell align="right" sx={{ pr: '17px !important' }}>
                                        <Button
                                            variant="outlined"
                                            disabled={!user.submitted}
                                            onClick={() => onOpenSubmissionViewer(user)}
                                            sx={rowButtonSx}
                                        >
                                            View submissions
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            </>
        )}
    </Box>
);

export default FormDetailsListView;
