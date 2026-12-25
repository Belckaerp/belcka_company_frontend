'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
    Box,
    Select,
    MenuItem,
    TextField,
    Typography,
    Divider,
    InputAdornment,
    ListSubheader,
    FormControl,
    Button,
    SelectChangeEvent,
    CircularProgress,
} from '@mui/material';
import { IconCheck } from '@tabler/icons-react';
import IOSSwitch from '@/app/components/common/IOSSwitch';
import { modalPrimaryBtnSx } from '@/app/components/apps/surveys/shared/FormModal';
import PolicyCard, { policyInputSx, policyLabelSx, policySelectMenuProps, policySelectSx } from '@/app/components/common/PolicyCard';
import SearchIcon from '@mui/icons-material/Search';
import api from '@/utils/axios';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs, { Dayjs } from 'dayjs';
import toast from 'react-hot-toast';
import { User } from 'next-auth';
import { useSession } from 'next-auth/react';
import { useTranslation } from 'react-i18next';

interface Timezone {
    id: string | number;
    value: string;
    name?: string;
}

interface CompanyUser {
    id: string;
    name: string;
    user_image?: string | null;
    user_thumb_image?: string | null;
}

interface CompanySettings {
    autoClockOut: number;
    timeZone: string;
    users: string[];
    isAutoClock: boolean;
    payRatePermission: boolean;
    leave_limit: number;
}

interface GeneralSettingProps {
    onSaveSuccess: () => void;
    /** Show one part only (System Administration › General pages); saving still sends all the settings. */
    part?: 'timezone' | 'working-hours';
}

interface SettingsState extends CompanySettings {
    isSaving: boolean;
}

// The values on the Working hours page (compared with the saved ones to turn Save changes on).
const WORKING_HOURS_KEYS = [
    'isAutoClock', 'autoClockOut',
] as const;
const LINE = '1px solid #e0e3e6';
// Unit at the end of a number box ("Hours"): small grey.
const unitSx = { '& .MuiTypography-root': { fontSize: '.8rem', color: '#777e89' } };

const getDefaultSettings = (): Omit<SettingsState, 'isSaving'> => ({
    autoClockOut: 1,
    timeZone: '',
    users: [],
    isAutoClock: false,
    payRatePermission: true,
    leave_limit: 0
});

const useSettingsState = (defaultSettings: Partial<CompanySettings> = {}): [SettingsState, (updates: Partial<SettingsState>) => void] => {
    const [state, setState] = useState<SettingsState>({
        ...getDefaultSettings(),
        ...defaultSettings,
        isSaving: false,
    });

    const updateState = useCallback((updates: Partial<SettingsState>) => {
        setState(prev => ({ ...prev, ...updates }));
    }, []);

    return [state, updateState];
};

const useApiData = (payRateUsers: CompanyUser[] = []) => {
    const [allTimezones, setAllTimezones] = useState<Timezone[]>([]);
    const [companyUsers, setCompanyUsers] = useState<CompanyUser[]>([]);
    const [loading, setLoading] = useState(false);

    const fetchResources = useCallback(async (): Promise<void> => {
        try {
            setLoading(true);
            const response = await api.get('/setting/resources');
            if (response.data?.IsSuccess) {
                const transformedTimezones: Timezone[] = response.data.timezones.map((tz: any) => ({
                    ...tz,
                    id: String(tz.id),
                }));
                const apiUsers: CompanyUser[] = (response.data.company_users || []).map((user: any) => ({
                    id: String(user.id),
                    name: user.name,
                    user_image: user.user_image || null
                }));
                const payRateUsersMapped: CompanyUser[] = payRateUsers.map((user: any) => ({
                    id: String(user.user_id),
                    name: user.user_name,
                    user_image: user.user_image || null
                }));
                const combinedUsers = [
                    ...apiUsers,
                    ...payRateUsersMapped.filter(
                        (payUser) => !apiUsers.some((apiUser) => apiUser.id === payUser.id)
                    ),
                ];
                setAllTimezones(transformedTimezones);
                setCompanyUsers(combinedUsers);
            }
        } catch (error) {
            console.error('Error fetching timesheet data:', error);
        } finally {
            setLoading(false);
        }
    }, [payRateUsers]);

    useEffect(() => {
        if (!loading && allTimezones.length === 0 && companyUsers.length === 0) {
            fetchResources();
        }
    }, [fetchResources, loading, allTimezones.length, companyUsers.length]);

    return { allTimezones, companyUsers, loading };
};

const useCompanySettings = (): { settings: CompanySettings | null; loading: boolean; error: string | null } => {
    const [settings, setSettings] = useState<CompanySettings | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchCompanySettings = useCallback(async (): Promise<void> => {
        try {
            setLoading(true);
            setError(null);
            const response = await api.get('/setting/get-company-settings');
            if (response.data?.IsSuccess) {
                const apiSettings: CompanySettings = {
                    autoClockOut: Number(response.data.autoClockOut) || getDefaultSettings().autoClockOut,
                    timeZone: response.data.timeZone || getDefaultSettings().timeZone,
                    users: response.data.pay_rate_users
                        ? response.data.pay_rate_users.map((user: any) => String(user.user_id))
                        : getDefaultSettings().users,
                    isAutoClock: response.data.isAutoClock ?? getDefaultSettings().isAutoClock,
                    payRatePermission: response.data.pay_rate_permission || 'view',
                    leave_limit: response.data?.data?.leave_limit ?? 0
                };
                setSettings(apiSettings);
            } else {
                setSettings(getDefaultSettings() as CompanySettings);
            }
        } catch (error) {
            console.error('Error fetching company settings:', error);
            setError('Failed to load company settings');
            setSettings(getDefaultSettings() as CompanySettings);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchCompanySettings();
    }, [fetchCompanySettings]);

    return { settings, loading, error };
};

const useSearchableDropdown = () => {
    const [searchText, setSearchText] = useState('');
    const [isOpen, setIsOpen] = useState(false);

    const handleSearchChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
        setSearchText(event.target.value);
    }, []);

    const handleOpen = useCallback(() => {
        setIsOpen(true);
        setSearchText('');
    }, []);

    const handleClose = useCallback(() => {
        setIsOpen(false);
        setSearchText('');
    }, []);

    return {
        searchText,
        isOpen,
        handleSearchChange,
        handleOpen,
        handleClose,
    };
};

const GeneralSetting: React.FC<GeneralSettingProps> = ({ onSaveSuccess, part }) => {
    const { t } = useTranslation();
    const { settings: companySettings, loading: settingsLoading, error: settingsError } = useCompanySettings();
    const { allTimezones, companyUsers, loading: resourcesLoading } = useApiData(companySettings?.users.map(id => ({
        id,
        name: companySettings?.users.includes(id) ? (companySettings as any).pay_rate_users?.find((u: any) => String(u.user_id) === id)?.user_name || '' : '',
    })) || []);
    const [settings, updateSettings] = useSettingsState(companySettings || undefined);
    const session = useSession();
    const user = session.data?.user as User & { user_role_id?: number | null } & {id: number } & { company_id: number};

    const timezoneDropdown = useSearchableDropdown();
    const userDropdown = useSearchableDropdown();
    // Time zone page: Save stays off until the zone differs from the saved one; "Saved" shows after a save.
    const [savedTimeZone, setSavedTimeZone] = useState<string | null>(null);
    const [justSaved, setJustSaved] = useState(false);
    // Working hours as saved: Save changes stays off until one of them differs.
    const [savedWorkingHours, setSavedWorkingHours] = useState<Partial<SettingsState> | null>(null);

    useEffect(() => {
        const fetchCompanySettings = async () => {
            try {
                const response = await api.get('/setting/get-company-settings');
                if (response.data?.IsSuccess) {
                    const fetchedSettings = response.data.data || {};
                    const payRateUsers = response.data.pay_rate_users || [];
                    const defaults = getDefaultSettings();
                    setSavedTimeZone(fetchedSettings.timezone_id ? String(fetchedSettings.timezone_id) : '');

                    updateSettings({
                        autoClockOut: Number(fetchedSettings.auto_clock_out) || defaults.autoClockOut,
                        timeZone: fetchedSettings.timezone_id ? String(fetchedSettings.timezone_id) : defaults.timeZone,
                        users: payRateUsers.map((user: any) => String(user.user_id)),
                        isAutoClock: fetchedSettings.is_auto_clock ?? defaults.isAutoClock,
                        payRatePermission: true,
                        isSaving: false,
                        leave_limit: fetchedSettings.leave_limit ?? 0
                    });
                    setSavedWorkingHours({
                        isAutoClock: fetchedSettings.is_auto_clock ?? defaults.isAutoClock,
                        autoClockOut: Number(fetchedSettings.auto_clock_out) || defaults.autoClockOut,
                    });
                } else {
                    updateSettings(getDefaultSettings());
                }
            } catch (error) {
                console.error('Error fetching company general settings:', error);
                updateSettings(getDefaultSettings());
            }
        };

        fetchCompanySettings();
    }, [updateSettings]);

    const isLoading = settingsLoading || resourcesLoading;


    const filteredTimezones = useMemo(() => {
        if (!timezoneDropdown.searchText) return allTimezones;
        return allTimezones.filter(tz =>
            tz.value.toLowerCase().includes(timezoneDropdown.searchText.toLowerCase())
        );
    }, [allTimezones, timezoneDropdown.searchText]);

    const styles = useMemo(() => ({
        sharedSelectStyles: {
            minWidth: 100,
            height: 32,
            fontSize: '0.875rem',
        },
        dropdownMenuProps: {
            PaperProps: {
                style: {
                    maxHeight: 300,
                    minWidth: 120,
                },
            },
            anchorOrigin: {
                vertical: 'bottom' as const,
                horizontal: 'left' as const,
            },
            transformOrigin: {
                vertical: 'top' as const,
                horizontal: 'left' as const,
            },
        },
        selectMenuProps: {
            PaperProps: {
                sx: {
                    maxHeight: 300,
                    minWidth: 250,
                    mt: -0.5,
                    boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                    borderRadius: '8px',
                },
            },
            anchorOrigin: {
                vertical: 'top' as const,
                horizontal: 'left' as const,
            },
            transformOrigin: {
                vertical: 'bottom' as const,
                horizontal: 'left' as const,
            },
            autoFocus: false,
        },
    }), []);

    const handleAutoClockOutChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
        const inputValue = event.target.value;

        if (inputValue === '') {
            updateSettings({ autoClockOut: 0 as any });
            return;
        }

        const numValue = parseInt(inputValue);

        if (isNaN(numValue)) {
            return;
        }

        let clampedValue = numValue;
        if (numValue < 1) {
            clampedValue = Number(settings.autoClockOut) || 1;
        } else if (numValue > 24) {
            clampedValue = 24;
        }

        updateSettings({ autoClockOut: clampedValue });
    }, [updateSettings, settings.autoClockOut]);

    const handleAutoClockOutBlur = useCallback(() => {
        const currentValue = Number(settings.autoClockOut);
        if (!currentValue || currentValue < 1) {
            updateSettings({ autoClockOut: 1 });
        } else if (currentValue > 24) {
            updateSettings({ autoClockOut: 24 });
        }
    }, [settings.autoClockOut, updateSettings]);

    const handleLeaveLimitChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
        const inputValue = event.target.value;

        if (inputValue === "") {
        updateSettings({ leave_limit: 0 as any });
        return;
        }

        const numValue = parseInt(inputValue, 10);

        if (isNaN(numValue)) return;

        let clampedValue = numValue;

        if (numValue < 0) {
        clampedValue = 0;
        } else if (numValue > 365) {
        clampedValue = 365;
        }

        updateSettings({ leave_limit: clampedValue });
    },
    [updateSettings]
    );

    const handleLeaveLimitBlur = useCallback(() => {
        const currentValue = Number(settings.leave_limit);
    
        if (isNaN(currentValue) || currentValue < 0) {
            updateSettings({ leave_limit: 0 });
        } else if (currentValue > 365) {
            updateSettings({ leave_limit: 365 });
        }
    }, [settings.leave_limit, updateSettings]);


    const createSelectHandler = useCallback((field: keyof SettingsState) =>
        (event: SelectChangeEvent<any>) => {
            updateSettings({ [field]: event.target.value });
        }, [updateSettings]);

    const handleSave = useCallback(async () => {
        try {
            updateSettings({ isSaving: true });

            const payload = {
                isAutoClock: settings.isAutoClock,
                autoClockOut: settings.autoClockOut,
                timeZone: settings.timeZone,
                users: settings.users,
                pay_rate_permission: true,
                leave_limit: settings.leave_limit
            };

            const response = await api.post('/setting/save-general-setting', payload);

            if (response.data?.IsSuccess) {
                toast.success(response.data.message);
                setSavedTimeZone(String(settings.timeZone));
                setSavedWorkingHours(Object.fromEntries(WORKING_HOURS_KEYS.map((k) => [k, settings[k]])) as Partial<SettingsState>);
                setJustSaved(true);
                onSaveSuccess();
            }
        } catch (error) {
            console.error('Error saving settings:', error);
        } finally {
            updateSettings({ isSaving: false });
        }
    }, [settings, onSaveSuccess, updateSettings]);

    useEffect(() => {
        if (allTimezones.length > 0 && !allTimezones.some(tz => String(tz.id) === String(settings.timeZone))) {
            updateSettings({ timeZone: String(allTimezones[0].id) });
        }
    }, [allTimezones, settings.timeZone, updateSettings]);

    if (isLoading) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" height="100%">
                <CircularProgress />
            </Box>
        );
    }

    if (settingsError) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" height="100%">
                <Typography color="error">{settingsError}</Typography>
            </Box>
        );
    }

    // Every value on the right has the same width, so the column lines up.
    const CONTROL_WIDTH = 200;
    const timezoneSelect = (sx: object, menuProps: object = styles.selectMenuProps) => (
        <Select
            value={settings.timeZone}
            onChange={createSelectHandler('timeZone')}
            open={timezoneDropdown.isOpen}
            onOpen={timezoneDropdown.handleOpen}
            onClose={timezoneDropdown.handleClose}
            size="small"
            displayEmpty
            sx={sx}
            MenuProps={menuProps}
        >
            <MenuItem value="" disabled sx={{ display: 'none' }}>
                Select Timezone
            </MenuItem>

            <ListSubheader
                sx={{
                    bgcolor: 'background.paper',
                    position: 'sticky',
                    top: 0,
                    zIndex: 1,
                    padding: '8px 16px',
                    borderBottom: '1px solid #e0e0e0',
                }}
            >
                <TextField
                    size="small"
                    placeholder={t('Search timezone...')}
                    fullWidth
                    value={timezoneDropdown.searchText}
                    onChange={timezoneDropdown.handleSearchChange}
                    variant="outlined"
                    InputProps={{
                        startAdornment: (
                            <InputAdornment position="start">
                                <SearchIcon sx={{ color: 'action.active', fontSize: 20 }} />
                            </InputAdornment>
                        ),
                    }}
                    sx={{
                        '& .MuiOutlinedInput-root': {
                            height: 36,
                            fontSize: '0.875rem',
                            '& fieldset': {
                                borderColor: '#e0e0e0',
                            },
                            '&:hover fieldset': {
                                borderColor: '#bdbdbd',
                            },
                            '&.Mui-focused fieldset': {
                                borderColor: '#1976d2',
                                borderWidth: 1,
                            },
                        },
                        '& .MuiOutlinedInput-input': {
                            padding: '8px 12px',
                        },
                    }}
                    onKeyDown={(e) => e.stopPropagation()}
                />
            </ListSubheader>

            {filteredTimezones.length > 0 ? (
                filteredTimezones.map((tz) => (
                    <MenuItem
                        key={tz.id}
                        value={tz.id}
                        sx={{
                            fontSize: '0.875rem',
                            padding: '10px 16px',
                            '&:hover': {
                                backgroundColor: 'rgba(25, 118, 210, 0.08)',
                            },
                            '&.Mui-selected': {
                                backgroundColor: 'rgba(25, 118, 210, 0.12)',
                                '&:hover': {
                                    backgroundColor: 'rgba(25, 118, 210, 0.16)',
                                },
                            },
                        }}
                    >
                        {tz.value}
                    </MenuItem>
                ))
            ) : (
                <MenuItem disabled sx={{ fontSize: '0.875rem', padding: '10px 16px' }}>
                    No timezones found
                </MenuItem>
            )}
        </Select>
    );

    if (part === 'timezone') {
        const dirty = savedTimeZone !== null && String(settings.timeZone) !== savedTimeZone;
        return (
            <PolicyCard
                title={t('Time zone')}
                description={t('Set the time zone used for company dates, shifts and reports.')}
                dirty={dirty}
                saving={settings.isSaving}
                justSaved={justSaved}
                onSave={handleSave}
                saveLabel={t('Save changes')}
                savingLabel={t('Saving...')}
                savedLabel={t('Saved')}
            >
                <Box component="label" sx={policyLabelSx}>
                    {t('Company time zone')}
                    {timezoneSelect({
                        width: '100%',
                        height: 40,
                        fontSize: '.85rem',
                        bgcolor: '#fafbfb',
                        '&&': { borderRadius: '7px' },
                        '& .MuiSelect-select': { py: '7px', pl: '14px' },
                        '&& .MuiOutlinedInput-notchedOutline': { borderColor: '#dce0e4', borderRadius: '7px' },
                        '&&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#a0a8ce' },
                        '&&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: 'primary.main', borderWidth: 1 },
                    }, {
                        // under the field, as wide as it
                        ...styles.selectMenuProps,
                        PaperProps: { sx: { ...styles.selectMenuProps.PaperProps.sx, mt: 0.5 } },
                        anchorOrigin: { vertical: 'bottom', horizontal: 'left' },
                        transformOrigin: { vertical: 'top', horizontal: 'left' },
                    })}
                </Box>
            </PolicyCard>
        );
    }

    // Working hours (and the Time Clock drawer's General): full width as the other new-UI pages. One row per setting
    // (switch, name and help on the left, its value on the right), extra options under their row while on, and
    // "✓ Saved" + Save changes at the bottom (on only once something changed).
    const whDirty = !!savedWorkingHours && WORKING_HOURS_KEYS.some((k) => String(settings[k]) !== String(savedWorkingHours[k]))
        || (!part && savedTimeZone !== null && String(settings.timeZone) !== savedTimeZone);

    const row = (opts: {
        title: React.ReactNode;
        description?: React.ReactNode;
        toggle?: keyof SettingsState;
        control?: React.ReactNode;
        children?: React.ReactNode;
    }) => (
        <Box sx={{ borderBottom: LINE, px: '17px', py: '14px' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: { xs: 'wrap', md: 'nowrap' } }}>
                {opts.toggle && (
                    <IOSSwitch
                        checked={!!settings[opts.toggle]}
                        onChange={(e) => {
                            updateSettings({ [opts.toggle as string]: e.target.checked } as any);
                            setJustSaved(false);
                        }}
                        inputProps={{ 'aria-label': typeof opts.title === 'string' ? opts.title : undefined }}
                    />
                )}
                <Box sx={{ flex: 1, minWidth: 220 }}>
                    <Typography sx={{ fontSize: '.9rem', fontWeight: 500, lineHeight: 1.5, color: '#11142d' }}>{opts.title}</Typography>
                    {opts.description && <Typography sx={{ fontSize: '.84rem', lineHeight: 1.5, color: '#777e89' }}>{opts.description}</Typography>}
                </Box>
                {opts.control && <Box sx={{ flexShrink: 0, width: { xs: '100%', md: 'auto' } }}>{opts.control}</Box>}
            </Box>
            {opts.children && <Box sx={{ mt: '12px', ml: { md: opts.toggle ? '51px' : 0 } }}>{opts.children}</Box>}
        </Box>
    );

    const touch = (updates: Partial<SettingsState>) => {
        updateSettings(updates);
        setJustSaved(false);
    };

    return (
        <LocalizationProvider dateAdapter={AdapterDayjs}>
            <Box sx={{ height: part ? 'calc(100vh - var(--page-offset, 100px))' : '100%', minHeight: 0, display: 'flex', flexDirection: 'column' }}>
                <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
                    {row({
                        title: t('Auto clock out'),
                        description: t('Employees will be automatically clocked out once they exceed their daily working limit.'),
                        toggle: 'isAutoClock',
                        control: (
                            <TextField
                                value={settings.autoClockOut}
                                onChange={(e) => {
                                    handleAutoClockOutChange(e as React.ChangeEvent<HTMLInputElement>);
                                    setJustSaved(false);
                                }}
                                onBlur={handleAutoClockOutBlur}
                                disabled={!settings.isAutoClock}
                                sx={[policyInputSx, { width: { xs: '100%', md: CONTROL_WIDTH } }]}
                                slotProps={{
                                    htmlInput: { min: 1, max: 24, inputMode: 'numeric' },
                                    input: { endAdornment: <InputAdornment position="end" sx={unitSx}>{t('Hours')}</InputAdornment> },
                                }}
                            />
                        ),
                    })}
                    {!part &&
                        row({
                            title: t('Time zone'),
                            description: t('Used for clock in and out times and reports.'),
                            control: timezoneSelect(
                                { ...policySelectSx, width: CONTROL_WIDTH },
                                { ...styles.selectMenuProps, PaperProps: { sx: { ...styles.selectMenuProps.PaperProps.sx, mt: 0.5 } }, anchorOrigin: { vertical: 'bottom', horizontal: 'left' }, transformOrigin: { vertical: 'top', horizontal: 'left' } },
                            ),
                        })}
                </Box>

                {/* Footer: "✓ Saved" on the left, Save changes on the right */}
                <Box sx={{ borderTop: LINE, p: '12px 17px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexShrink: 0 }}>
                    <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: '7px', color: '#777e89', fontSize: '.8rem' }}>
                        {justSaved && !whDirty && (
                            <>
                                <IconCheck size={16} stroke={2} />
                                {t('Saved')}
                            </>
                        )}
                    </Box>
                    <Button
                        variant="contained"
                        disableElevation
                        onClick={handleSave}
                        disabled={!whDirty || settings.isSaving}
                        sx={[modalPrimaryBtnSx, { '&.Mui-disabled': { bgcolor: 'primary.main', color: '#fff', opacity: 0.4 } }]}
                    >
                        {settings.isSaving ? t('Saving...') : t('Save changes')}
                    </Button>
                </Box>
            </Box>
        </LocalizationProvider>
    );
};

export default GeneralSetting;
