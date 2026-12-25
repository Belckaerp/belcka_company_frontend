'use client';
import React, {useEffect, useRef, useState} from 'react';
import {CircularProgress, Stack, TextField, Tooltip, Typography} from '@mui/material';

interface InlineTextProps {
    value: string;
    maxLength: number;
    // shown when empty
    empty?: string;
    disabled?: boolean;
    width?: number;
    // throws on failure (the API's message is already shown); the old value stays
    onSave: (next: string) => Promise<void>;
}

// Click the text to edit it in the table, as on Products › Display name: Enter or clicking away saves, Esc cancels.
// Clicks stay in the cell, so a row that opens on click does not open.
const InlineText: React.FC<InlineTextProps> = ({value, maxLength, empty = '-', disabled, width = 180, onSave}) => {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState('');
    const [saving, setSaving] = useState(false);
    // the saved value until the list is read again
    const [saved, setSaved] = useState<string | null>(null);
    // Enter, then the blur of the closing field, would save twice
    const done = useRef(false);

    useEffect(() => setSaved(null), [value]);

    const shown = saved ?? value;

    const start = () => {
        if (disabled || saving) return;
        done.current = false;
        setDraft(shown);
        setEditing(true);
    };

    const finish = async (save: boolean) => {
        if (done.current) return;
        done.current = true;
        setEditing(false);
        const next = draft.trim();
        if (!save || next === shown.trim()) return;
        setSaving(true);
        try {
            await onSave(next);
            setSaved(next);
        } catch {
            // the API's message is already shown
        } finally {
            setSaving(false);
        }
    };

    return (
        <Stack direction="row" alignItems="center" onClick={(e) => e.stopPropagation()}>
            {saving ? (
                <CircularProgress size={16} sx={{ml: 1}} />
            ) : editing ? (
                <TextField
                    size="small"
                    variant="standard"
                    autoFocus
                    value={draft}
                    sx={{width}}
                    slotProps={{htmlInput: {maxLength, className: 'f-14'}}}
                    onChange={(e) => setDraft(e.target.value)}
                    onBlur={() => finish(true)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            e.preventDefault();
                            finish(true);
                        }
                        if (e.key === 'Escape') {
                            e.preventDefault();
                            finish(false);
                        }
                    }}
                />
            ) : (
                <Tooltip title={disabled ? '' : 'Click to edit'}>
                    <Typography
                        className="f-14"
                        component="div"
                        noWrap
                        onClick={start}
                        sx={{
                            maxWidth: width,
                            minWidth: 60,
                            px: 1,
                            py: 0.5,
                            borderRadius: 1,
                            cursor: disabled ? 'default' : 'pointer',
                            border: '1px solid transparent',
                            transition: 'all 0.2s ease',
                            '&:hover': disabled ? undefined : {border: '1px solid #1976d2'},
                        }}
                    >
                        {shown || empty}
                    </Typography>
                </Tooltip>
            )}
        </Stack>
    );
};

export default InlineText;
