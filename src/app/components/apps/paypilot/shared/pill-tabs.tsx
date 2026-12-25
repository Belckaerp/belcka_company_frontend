'use client';
import React from 'react';
import {Box, Button, SxProps, Theme} from '@mui/material';

// Pill-style tabs from the new design: the active one gets a light primary background.
const PillTabs = <T extends string>({value, onChange, items, sx}: {value: T | false; onChange: (value: T) => void; items: {value: T; label: React.ReactNode}[]; sx?: SxProps<Theme>}) => (
    <Box role="tablist" sx={[{display: 'flex', alignItems: 'center', gap: 0.5, overflowX: 'auto', scrollbarWidth: 'none'}, ...(Array.isArray(sx) ? sx : [sx])]}>
        {items.map((item) => {
            const active = item.value === value;
            return (
                <Button
                    key={item.value}
                    role="tab"
                    aria-selected={active}
                    onClick={() => onChange(item.value)}
                    disableRipple
                    sx={{
                        flexShrink: 0,
                        minWidth: 0,
                        px: 1.75,
                        py: 1,
                        borderRadius: '7px',
                        textTransform: 'none',
                        whiteSpace: 'nowrap',
                        fontSize: '0.875rem',
                        fontWeight: active ? 500 : 400,
                        color: active ? 'primary.main' : 'text.secondary',
                        bgcolor: active ? 'primary.light' : 'transparent',
                        '&:hover': {bgcolor: 'primary.light', color: 'primary.main'},
                    }}
                >
                    {item.label}
                </Button>
            );
        })}
    </Box>
);

export default PillTabs;
