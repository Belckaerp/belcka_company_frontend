'use client';
import React from 'react';
import {Badge, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, InputBase, Stack} from '@mui/material';
import {IconFilter, IconSearch, IconX} from '@tabler/icons-react';
import {PaginationFooter} from '@/app/components/common/TablePaginationFooter';

// List-screen pieces from the new design: search + filter on the left, actions on the right, a bordered table card and a "Showing x to y" footer.

export const listCardSx = {border: 1, borderColor: 'divider', borderRadius: 1.75, overflow: 'hidden', bgcolor: 'background.paper'} as const;

export const ListToolbar = ({search, onSearch, placeholder = 'Search...', onFilter, filterActive, actions}: {search: string; onSearch: (v: string) => void; placeholder?: string; onFilter?: () => void; filterActive?: boolean; actions?: React.ReactNode}) => (
    <Stack direction={{xs: 'column', sm: 'row'}} alignItems={{sm: 'center'}} gap={1} mb={2}>
        <Stack direction="row" alignItems="center" gap={1}>
            <Box sx={{width: {xs: '100%', sm: 260}, height: 36, display: 'flex', alignItems: 'center', gap: 0.75, px: 1.5, border: 1, borderColor: 'divider', borderRadius: '9px', '&:focus-within': {borderColor: 'primary.main'}}}>
                <IconSearch size={16} />
                <InputBase value={search} onChange={(e) => onSearch(e.target.value)} placeholder={placeholder} sx={{flex: 1, fontSize: '0.875rem'}} inputProps={{'aria-label': placeholder}} />
            </Box>
            {onFilter && (
                <Badge color="error" variant="dot" invisible={!filterActive}>
                    <Button variant="contained" onClick={onFilter} aria-label="Filter" sx={{minWidth: 40, width: 40, height: 36, p: 0, borderRadius: '9px'}}>
                        <IconFilter size={17} />
                    </Button>
                </Badge>
            )}
        </Stack>
        <Box sx={{flex: 1}} />
        {actions && (
            <Stack direction="row" gap={1} flexWrap="wrap">
                {actions}
            </Stack>
        )}
    </Stack>
);

export const FilterDialog = ({open, onClose, onClear, children}: {open: boolean; onClose: () => void; onClear: () => void; children: React.ReactNode}) => (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
        <DialogTitle sx={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
            Filter
            <IconButton size="small" onClick={onClose} aria-label="Close">
                <IconX size={18} />
            </IconButton>
        </DialogTitle>
        <DialogContent>
            <Stack gap={2} pt={1}>
                {children}
                <Button variant="outlined" onClick={onClear}>
                    Clear filters
                </Button>
            </Stack>
        </DialogContent>
        <DialogActions>
            <Button variant="contained" onClick={onClose}>
                Done
            </Button>
        </DialogActions>
    </Dialog>
);

// page is 0-based. Renders the system-wide footer (rows per page 50/100/250/500); `options` is kept for old callers and ignored.
export const ListFooter = ({total, page, limit, onPage, onLimit}: {total: number; page: number; limit: number; onPage: (p: number) => void; onLimit: (n: number) => void; options?: number[]}) => (
    <PaginationFooter page={page} pageSize={limit} totalRows={total} onPageChange={onPage} onPageSizeChange={onLimit} sx={{borderTop: 1, borderColor: 'divider'}} />
);
