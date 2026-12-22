'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Box, ButtonBase, Typography } from '@mui/material';
import { usePermissions } from '@/hooks/usePermissions';
import { canAccessMenuItem } from '@/lib/permissions';

const HazardList = dynamic(() => import('./menus/hazards'), { ssr: false });
const IncidentTypeList = dynamic(() => import('./menus/incident-types'), { ssr: false });
const ThreatLevelList = dynamic(() => import('./menus/threat-levels'), { ssr: false });

// Health and Safety › Settings (client's design): "Health & Safety settings" heading with the Add button,
// tabs Hazards | Incident types | Threat levels, then the list. Each tab needs its own permission;
// the open one is kept in the address (?section=), so a refresh stays on it.
const SECTIONS = [
    { key: 'hazards', label: 'Hazards', slug: 'hs_settings_hazards', List: HazardList },
    { key: 'incident-types', label: 'Incident types', slug: 'hs_settings_incident_types', List: IncidentTypeList },
    { key: 'threat-levels', label: 'Threat levels', slug: 'hs_settings_threat_levels', List: ThreatLevelList },
];

const SafetySettings: React.FC<{ companyId: number; isAdmin: boolean }> = ({ companyId, isAdmin }) => {
    const router = useRouter();
    const pathname = usePathname();
    const params = useSearchParams();
    const { permissions, loading } = usePermissions();
    if (loading) return null;

    const sections = SECTIONS.filter((s) => canAccessMenuItem({ slug: s.slug }, permissions, isAdmin));
    if (!sections.length) {
        return (
            <Typography sx={{ p: 4 }} color="text.secondary">
                You don&apos;t have permission to view this page.
            </Typography>
        );
    }
    const active = sections.find((s) => s.key === params?.get('section')) ?? sections[0];
    const go = (key: string) => router.replace(`${pathname}?section=${key}`, { scroll: false });

    // Tabs (client's .hs-settings-tabs): 0 16px, each 11px 15px, .84rem 500 grey; the open one blue on light blue.
    const tabs = (
        <Box
            role="tablist"
            aria-label="H&S settings"
            sx={{ display: 'flex', gap: '3px', px: '16px', borderBottom: '1px solid #e0e3e6', flexShrink: 0, overflowX: 'auto', scrollbarWidth: 'none' }}
        >
            {sections.map((s) => {
                const selected = s.key === active.key;
                return (
                    <ButtonBase
                        key={s.key}
                        role="tab"
                        aria-selected={selected}
                        onClick={() => go(s.key)}
                        sx={{
                            p: '11px 15px',
                            fontSize: '0.84rem',
                            lineHeight: 1.5,
                            fontWeight: 500,
                            whiteSpace: 'nowrap',
                            color: selected ? 'primary.main' : '#777e89',
                            bgcolor: selected ? 'primary.light' : 'transparent',
                            borderBottom: '2px solid',
                            borderColor: selected ? 'primary.main' : 'transparent',
                            mb: '-1px',
                        }}
                    >
                        {s.label}
                    </ButtonBase>
                );
            })}
        </Box>
    );

    return (
        <active.List
            key={active.key}
            companyId={companyId}
            title="Health & Safety settings"
            subtitle="Reporting categories and threat levels"
            tabs={tabs}
        />
    );
};

export default SafetySettings;
