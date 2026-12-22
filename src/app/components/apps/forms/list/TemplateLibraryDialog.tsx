'use client';

import React, {useEffect, useMemo, useState} from 'react';
import {Box, Button, MenuItem, Stack, TextField, Typography} from '@mui/material';
import {IconChevronRight} from '@tabler/icons-react';
import {ModalShell, modalPrimaryBtnSx, modalTextBtnSx} from '@/app/components/apps/surveys/shared/FormModal';
import SearchField from '@/app/components/apps/surveys/shared/SearchField';
import api from '@/utils/axios';
import {FormTemplate} from '../types';
import MobilePreview from './MobilePreview';

type Props = {
    open: boolean;
    onClose: () => void;
    onScratch: () => void;
    onSelected: (template: FormTemplate) => void;
};

const TemplateLibraryDialog = ({open, onClose, onScratch, onSelected}: Props) => {
    const [grouped, setGrouped] = useState<Record<string, FormTemplate[]>>({});
    const [category, setCategory] = useState('All');
    const [search, setSearch] = useState('');
    const [selected, setSelected] = useState<FormTemplate | null>(null);

    useEffect(() => {
        if (!open) return;

        const fetchTemplates = async () => {
            try {
                const res = await api.get('forms/templates');
                const templates = res.data.info || {};
                setGrouped(templates);
                const first = Object.values(templates).flat()[0] as FormTemplate | undefined;
                setSelected(first || null);
            } catch (error) {
                console.error('Failed to fetch form templates', error);
            }
        };

        fetchTemplates();
    }, [open]);

    const categories = useMemo(() => ['All', ...Object.keys(grouped)], [grouped]);
    const templates = useMemo(() => {
        const source = category === 'All'
            ? Object.values(grouped).flat()
            : grouped[category] || [];

        return source.filter((template) => (
            `${template.name} ${template.description}`.toLowerCase().includes(search.toLowerCase())
        ));
    }, [category, grouped, search]);

    const groupedTemplates = useMemo(() => {
        if (category !== 'All') return {[category]: templates};

        return Object.entries(grouped).reduce((acc: Record<string, FormTemplate[]>, [groupName, groupTemplates]) => {
            const filteredTemplates = groupTemplates.filter((template) => (
                `${template.name} ${template.description}`.toLowerCase().includes(search.toLowerCase())
            ));
            if (filteredTemplates.length) acc[groupName] = filteredTemplates;
            return acc;
        }, {});
    }, [category, grouped, search, templates]);

    const selectTemplate = () => {
        if (!selected) return;
        onSelected(selected);
    };

    return (
        <ModalShell
            open={open}
            title="Template library"
            subtitle="Pick a template to start your form"
            onClose={onClose}
            width={1100}
            contentSx={{gap: 0}}
            footerStart={
                <Button onClick={onScratch} sx={modalTextBtnSx}>
                    Start from scratch
                </Button>
            }
            footer={
                <Button
                    variant="contained"
                    onClick={selectTemplate}
                    disabled={!selected}
                    sx={[modalPrimaryBtnSx, {'&.Mui-disabled': {bgcolor: 'primary.main', color: '#fff', opacity: 0.4}}]}
                >
                    Select this template
                </Button>
            }
        >
            <Stack direction={{xs: 'column', md: 'row'}} spacing={3} sx={{minHeight: 620}}>
                <Box sx={{width: {xs: '100%', md: 420}, flexShrink: 0}}>
                    <Stack direction={{xs: 'column', sm: 'row'}} spacing={1.25} mb={2}>
                        <TextField
                            select
                            value={category}
                            onChange={(event) => setCategory(event.target.value)}
                            sx={{minWidth: {xs: '100%', sm: 180}}}
                        >
                            {categories.map((item) => (
                                <MenuItem key={item} value={item}>
                                    {item}
                                </MenuItem>
                            ))}
                        </TextField>
                        <SearchField iconStart fullWidth placeholder="Search templates" value={search} onChange={setSearch}/>
                    </Stack>
                    {Object.entries(groupedTemplates).map(([groupName, groupTemplates]) => (
                        <Box key={groupName} sx={{mb: 2}}>
                            <Typography sx={{fontSize: '0.78rem', fontWeight: 600, color: '#777e89', textTransform: 'uppercase', letterSpacing: '.04em', mb: 1}}>
                                {groupName}
                            </Typography>
                            <Box sx={{border: '1px solid #e0e3e6', borderRadius: '9px', bgcolor: '#fff', overflow: 'hidden'}}>
                                {groupTemplates.map((template, index) => {
                                    const isSelected = selected?.id === template.id;
                                    return (
                                        <Box
                                            key={template.id}
                                            component="button"
                                            type="button"
                                            onClick={() => setSelected(template)}
                                            sx={{
                                                width: '100%',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 1,
                                                p: '10px 12px 10px 14px',
                                                border: 0,
                                                borderTop: index ? '1px solid #e0e3e6' : 0,
                                                // the chosen template: light blue with a blue bar on the left
                                                boxShadow: isSelected ? 'inset 3px 0 0 #1e4db7' : 'none',
                                                bgcolor: isSelected ? 'primary.light' : 'transparent',
                                                cursor: 'pointer',
                                                font: 'inherit',
                                                textAlign: 'left',
                                                '&:hover': {bgcolor: 'primary.light'},
                                            }}
                                        >
                                            <Box sx={{flex: 1, minWidth: 0}}>
                                                <Typography sx={{fontSize: '0.875rem', fontWeight: 500, color: isSelected ? 'primary.main' : '#11142d'}}>
                                                    {template.name}
                                                </Typography>
                                                {template.description && (
                                                    <Typography sx={{fontSize: '0.78rem', color: '#777e89', lineHeight: 1.45, mt: '2px'}}>
                                                        {template.description}
                                                    </Typography>
                                                )}
                                            </Box>
                                            <IconChevronRight size={17} color={isSelected ? '#1e4db7' : '#777e89'}/>
                                        </Box>
                                    );
                                })}
                            </Box>
                        </Box>
                    ))}
                </Box>
                <Box sx={{flex: 1, minWidth: 0}}>
                    <MobilePreview
                        title={selected?.name || 'Template preview'}
                        fields={selected?.fields || []}
                    />
                </Box>
            </Stack>
        </ModalShell>
    );
};

export default TemplateLibraryDialog;
