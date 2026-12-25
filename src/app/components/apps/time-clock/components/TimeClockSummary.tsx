import React, {useMemo} from 'react';
import {Box, Stack, Typography} from '@mui/material';
import {IconBox, IconCurrencyPound, IconReceipt, IconTool} from '@tabler/icons-react';
import {useTranslation} from 'react-i18next';
import {DailyBreakdown} from '@/app/components/apps/time-clock/types/timeClock';

interface TimeClockSummaryProps {
    dailyData: DailyBreakdown[];
    currency: string;
}

// Totals of the day rows currently shown in the details table (respects the active filter).
const TimeClockSummary: React.FC<TimeClockSummaryProps> = ({dailyData, currency}) => {
    const {t} = useTranslation();

    const totals = useMemo(() => {
        const result = {net: 0, expense: 0, pricework: 0, gross: 0};
        dailyData.forEach((row) => {
            if (row.rowType !== 'day' || !Array.isArray(row.rowsData)) return;
            result.net += row.dailyNetPayableAmount || 0;
            row.rowsData.forEach((log: any) => {
                result.expense += Number(log?.total_expense_amount) || 0;
                result.pricework += Number(log?.pricework_amount) || 0;
                result.gross += Number(log?.gross_amount) || 0;
            });
        });
        return result;
    }, [dailyData]);

    const money = (value: number) =>
        `${currency || '£'}${value.toLocaleString('en-GB', {minimumFractionDigits: 0, maximumFractionDigits: 2})}`;

    const cards = [
        {key: 'net' as const, label: 'Total Net', icon: IconCurrencyPound, bg: '#e6f7ee', color: '#13c16b'},
        {key: 'expense' as const, label: 'Total Expense', icon: IconReceipt, bg: '#e4f7fa', color: '#03c9d7'},
        {key: 'pricework' as const, label: 'Total Pricework', icon: IconTool, bg: '#e6edfb', color: '#1e4db7'},
        {key: 'gross' as const, label: 'Total Gross', icon: IconBox, bg: '#fdeded', color: '#fa5a7d'},
    ];

    return (
        <Box
            sx={{
                display: 'grid',
                gridTemplateColumns: {xs: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))'},
                gap: 2,
                px: 2,
                pt: 1.5,
                pb: 1,
            }}
        >
            {cards.map(({key, label, icon: Icon, bg, color}) => (
                <Stack
                    key={key}
                    direction="row"
                    alignItems="center"
                    spacing={1.75}
                    sx={{minWidth: 0, border: 1, borderColor: 'divider', borderRadius: '12px', bgcolor: 'background.paper', px: 2, py: 1.5}}
                >
                    <Box sx={{width: 44, height: 44, borderRadius: '50%', bgcolor: bg, color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
                        <Icon size={22} />
                    </Box>
                    <Box sx={{minWidth: 0}}>
                        <Typography noWrap sx={{fontSize: '1.05rem', fontWeight: 600, color: 'text.primary'}}>
                            {money(totals[key])}
                        </Typography>
                        <Typography noWrap sx={{fontSize: '0.85rem', color: 'text.secondary'}}>
                            {t(label)}
                        </Typography>
                    </Box>
                </Stack>
            ))}
        </Box>
    );
};

export default TimeClockSummary;
