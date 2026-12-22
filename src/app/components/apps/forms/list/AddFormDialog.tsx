'use client';

import React from 'react';
import {Box, Stack, Typography} from '@mui/material';
import {ModalShell} from '@/app/components/apps/surveys/shared/FormModal';

type Props = {
    open: boolean;
    onClose: () => void;
    onScratch: () => void;
    onTemplate: () => void;
};

const ScratchIllustration = () => (
    <svg width="76" height="76" viewBox="0 0 76 76" fill="none">
        <rect x="11" y="8" width="42" height="54" rx="5" fill="currentColor" opacity="0.12" stroke="currentColor" strokeWidth="1.5" />
        <rect x="19" y="21" width="26" height="3" rx="1.5" fill="currentColor" opacity="0.5" />
        <rect x="19" y="29" width="20" height="3" rx="1.5" fill="currentColor" opacity="0.3" />
        <rect x="19" y="37" width="23" height="3" rx="1.5" fill="currentColor" opacity="0.3" />
        <rect x="19" y="45" width="14" height="3" rx="1.5" fill="currentColor" opacity="0.2" />
        <rect
            x="44" y="42" width="7" height="20" rx="2"
            transform="rotate(-45 44 42)"
            fill="currentColor"
        />
        <path d="M56 30l6 6-2.5 1L55 32l1-2z" fill="currentColor" opacity="0.8" />
        <path d="M49 54l3 3-4 1 1-4z" fill="currentColor" opacity="0.12" stroke="currentColor" strokeWidth="0.8" />
        <circle cx="62" cy="16" r="2.5" fill="currentColor" opacity="0.35" />
        <path d="M66 26v4M64 28h4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" opacity="0.45" />
        <circle cx="12" cy="66" r="2" fill="currentColor" opacity="0.25" />
    </svg>
);

const TemplateIllustration = () => (
    <svg width="76" height="76" viewBox="0 0 76 76" fill="none">
        <rect x="7" y="14" width="38" height="50" rx="5" fill="currentColor" stroke="currentColor" strokeWidth="1.2" opacity="0.18" />
        <rect x="13" y="26" width="22" height="3" rx="1.5" fill="currentColor" opacity="0.35" />
        <rect x="13" y="33" width="16" height="3" rx="1.5" fill="currentColor" opacity="0.2" />
        <rect x="19" y="8" width="40" height="52" rx="5" fill="currentColor" opacity="0.08" stroke="currentColor" strokeWidth="1.5" />
        <rect x="19" y="8" width="40" height="14" rx="5" fill="currentColor" opacity="0.12" />
        <rect x="19" y="16" width="40" height="6" fill="currentColor" opacity="0.12" />
        <rect x="26" y="28" width="26" height="3" rx="1.5" fill="currentColor" opacity="0.5" />
        <rect x="26" y="35" width="18" height="3" rx="1.5" fill="currentColor" opacity="0.3" />
        <rect x="26" y="42" width="22" height="3" rx="1.5" fill="currentColor" opacity="0.3" />
        <rect x="26" y="49" width="14" height="3" rx="1.5" fill="currentColor" opacity="0.2" />
        <circle cx="60" cy="20" r="10" fill="currentColor" opacity="0.12" />
        <path d="M60 13l1.8 3.6 4 .58-2.9 2.83.68 3.98L60 22.04l-3.58 1.95.68-3.98-2.9-2.83 4-.58L60 13z" fill="currentColor" />
    </svg>
);

type OptionProps = {
    illustration: React.ReactNode;
    title: string;
    hint: string;
    tone?: 'primary' | 'secondary';
    onClick?: () => void;
};

// One choice: a white card with the picture and a title (client's card look: 1px line, 9px corners,
// light blue with a blue border on hover).
const AddOption = ({illustration, title, hint, tone = 'primary', onClick}: OptionProps) => (
    <Box
        component="button"
        type="button"
        onClick={onClick}
        sx={{
            p: '22px 16px 18px',
            border: '1px solid #e0e3e6',
            borderRadius: '9px',
            bgcolor: '#fff',
            cursor: 'pointer',
            font: 'inherit',
            textAlign: 'center',
            transition: 'background-color .15s ease, border-color .15s ease',
            '&:hover, &:focus-visible': {bgcolor: 'primary.light', borderColor: 'primary.main', outline: 'none'},
        }}
    >
        <Stack alignItems="center" spacing={1.5}>
            <Box
                sx={{
                    width: 92,
                    height: 92,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '9px',
                    bgcolor: '#f3f5f6',
                    color: `${tone}.main`,
                }}
            >
                {illustration}
            </Box>
            <Box>
                <Typography sx={{fontSize: '0.95rem', fontWeight: 600, color: '#11142d'}}>{title}</Typography>
                <Typography sx={{fontSize: '0.8rem', color: '#777e89', mt: '2px'}}>{hint}</Typography>
            </Box>
        </Stack>
    </Box>
);

// "Add new" in Forms: the client's centred modal with the two ways to start a form.
const AddFormDialog = ({open, onClose, onScratch, onTemplate}: Props) => (
    <ModalShell open={open} title="Add new form" subtitle="Start with a blank form or pick a ready-made one" onClose={onClose} width={560}>
        <Box
            sx={{
                display: 'grid',
                gridTemplateColumns: {xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))'},
                gap: '14px',
            }}
        >
            <AddOption illustration={<ScratchIllustration/>} title="Start from scratch" hint="Build your own fields" onClick={onScratch}/>
            <AddOption illustration={<TemplateIllustration/>} title="Use a template" hint="Begin from a saved layout" tone="secondary" onClick={onTemplate}/>
        </Box>
    </ModalShell>
);

export default AddFormDialog;
