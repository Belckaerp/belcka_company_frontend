'use client';
import React from 'react';
import {Box, Stack, Typography} from '@mui/material';
import PaypilotNav, {PAYPILOT_PAGE_SX} from './nav';

// Tabs on top, then a page title row with optional actions on the right.
// List tabs pass no title: the new design starts them straight at the toolbar.
const PageShell = ({title, subtitle, actions, children}: {title?: string; subtitle?: string; actions?: React.ReactNode; children: React.ReactNode}) => (
    <Box sx={PAYPILOT_PAGE_SX}>
        <PaypilotNav />
        <Box sx={{p: {xs: 2, md: 3}}}>
            {(title || actions) && (
                <Stack direction={{xs: 'column', sm: 'row'}} justifyContent="space-between" alignItems={{xs: 'flex-start', sm: 'center'}} gap={2} mb={2.5}>
                    <Box>
                        <Typography sx={{fontSize: '1.25rem', fontWeight: 500}}>{title}</Typography>
                        {subtitle && (
                            <Typography variant="body2" color="text.secondary" mt={0.5}>
                                {subtitle}
                            </Typography>
                        )}
                    </Box>
                    {actions && (
                        <Stack direction="row" gap={1} flexWrap="wrap">
                            {actions}
                        </Stack>
                    )}
                </Stack>
            )}
            {children}
        </Box>
    </Box>
);

export default PageShell;

export const StatCard = ({label, value, hint, tone = 'primary', onClick}: {label: string; value: string; hint?: string; tone?: 'primary' | 'error' | 'success' | 'warning' | 'info' | 'secondary'; onClick?: () => void}) => (
    // Metric card from the new design; an error tone (e.g. overdue) shows the value in red.
    <Box
        onClick={onClick}
        sx={{
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
            py: 1.5,
            px: 2,
            borderRadius: 1.5,
            border: 1,
            borderColor: 'divider',
            bgcolor: 'background.paper',
            cursor: onClick ? 'pointer' : 'default',
            '&:hover': onClick ? {bgcolor: 'primary.light'} : undefined,
        }}
    >
        <Typography color="text.secondary" noWrap sx={{fontSize: '0.83rem'}}>
            {label}
        </Typography>
        <Typography noWrap color={tone === 'error' ? 'error.main' : 'text.primary'} sx={{fontSize: '1.5rem', fontWeight: 500, lineHeight: 1.2}}>
            {value}
        </Typography>
        {hint && (
            <Typography variant="caption" color="text.secondary">
                {hint}
            </Typography>
        )}
    </Box>
);
