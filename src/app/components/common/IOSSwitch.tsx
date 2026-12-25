import { Switch, SwitchProps } from '@mui/material';
import { styled } from '@mui/material/styles';

// On/off toggle in the client's design: 35 x 21 grey track with a 15px white knob, primary when on.
// "&&" keeps these sizes above the theme's MuiSwitch sizes.
const IOSSwitch = styled((props: SwitchProps) => (
    <Switch focusVisibleClassName=".Mui-focusVisible" disableRipple {...props} />
))(({ theme }) => ({
    '&&': {
        width: 35,
        height: 21,
        padding: 0,
        flexShrink: 0,
        '& .MuiSwitch-switchBase': {
            padding: 0,
            margin: 3,
            transitionDuration: '150ms',
            '&.Mui-checked': {
                transform: 'translateX(14px)',
                color: '#fff',
                '& + .MuiSwitch-track': {
                    backgroundColor: theme.palette.primary.main,
                    opacity: 1,
                    border: 0,
                },
                '&.Mui-disabled + .MuiSwitch-track': {
                    opacity: 0.5,
                },
            },
            '&.Mui-focusVisible .MuiSwitch-thumb': {
                outline: `2px solid ${theme.palette.primary.main}`,
                outlineOffset: 2,
            },
            '&.Mui-disabled .MuiSwitch-thumb': {
                color: '#fff',
            },
            '&.Mui-disabled + .MuiSwitch-track': {
                opacity: 0.35,
            },
        },
        '& .MuiSwitch-thumb': {
            boxSizing: 'border-box',
            width: 15,
            height: 15,
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.13)',
        },
        '& .MuiSwitch-track': {
            borderRadius: 99,
            backgroundColor: '#b5b9bd',
            opacity: 1,
            border: 0,
            transition: theme.transitions.create(['background-color'], {
                duration: 150,
            }),
        },
    },
}));

export default IOSSwitch;
