// project imports
import "./DefaultColors";
import { Components, Theme } from '@mui/material/styles';

const components = (theme: Theme, isCardShadow: boolean): Components | any => {




  const borderColor = theme.palette.divider;

  return {
    MuiCssBaseline: {
      styleOverrides: {
        "*": {
          boxSizing: "border-box",
        },
        "svg": {
          strokeWidth: '1.7px'
        },
        html: {
          height: "100%",
          width: "100%",
        },
        a: {
          textDecoration: "none",
        },
        body: {
          height: "100%",
          margin: 0,
          padding: 0,
        },
        "#root": {
          height: "100%",
        },
        '.ql-container.ql-snow, .ql-toolbar.ql-snow': {
          border: '0 !important', borderRadius: '7px'
        },
        '.ql-editor, .ql-snow *': {
          fontFamiy: 'inherit !important'
        },
        "*[dir='rtl'] .buyNowImg": {
          transform: "scaleX(-1)",
        },
        ".border-none": {
          border: "0px",
          td: {
            border: "0px",
          },
        },
        ".btn-xs": {
          minWidth: "30px !important",
          width: "30px",
          height: "30px",
          borderRadius: "6px !important",
          padding: "0px !important",
        },
        ".hover-text-primary:hover .text-hover": {
          color: theme.palette.primary.main,
        },
        ".hoverCard:hover": {
          scale: "1.01",
          transition: " 0.1s ease-in",
        },
        ".MuiBox-root": {
          borderRadius: theme.shape.borderRadius,
        },
        ".MuiCardHeader-action": {
          alignSelf: "center !important",
        },
        ".emoji-picker-react .emoji-scroll-wrapper": {
          overflowX: "hidden",
        },
        ".scrollbar-container": {
          borderRight: "0 !important",
        },
        ".theme-timeline .MuiTimelineOppositeContent-root": {
          minWidth: "90px",
        },
        ".MuiAlert-root .MuiAlert-icon": {
          color: "inherit!important",
        },
        ".MuiTimelineConnector-root": {
          width: "1px !important",
        },
        " .simplebar-scrollbar:before": {
          background: `${theme.palette.grey[300]} !important`,
        },
        ".rounded-bars .apexcharts-bar-series.apexcharts-plot-series .apexcharts-series path": {
          clipPath: "inset(0 0 0% 0 round 20px)",
        },
        ".unlimited-img": {
          margin: '-23px !important',
          maxHeight: '172px'
        },
        ".buynow-img": {
          position: 'absolute',
          right: 0,
          top: '-24px',
          transform: `${theme.direction === 'rtl' ? 'scaleX(-1)' : 'unset'}`
        },
        "@keyframes gradient": {
          "0%": {
            backgroundPosition: "0% 50%",
          },
          "50%": {
            backgroundPosition: " 100% 50%",
          },
          "100% ": {
            backgroundPosition: " 0% 50%",
          },
        },
        hr: {
          height: "1px",
          border: 0,
          borderTop: `1px solid ${theme.palette.divider}`,
        },
        '@keyframes marquee': {
          '0%': {
            transform: 'translateZ(0)',
          },
          '100%': {
            transform: 'translate3d(-2086px,0,0)'
          },
        },
        '@keyframes marquee2': {
          '0%': {
            transform: 'translate3d(-2086px,0,0)'
          },
          '100%': {
            transform: 'translateZ(0)',

          },

        },
        "@keyframes marqueeRtl": {
          '0%': {
            transform: 'translateZ(0)',
          },
          '100%': {
            transform: 'translate3d(2086px,0,0)'
          },
        },
        "@keyframes marquee2Rtl": {
          '0%': {
            transform: 'translate3d(2086px,0,0)',
          },
          '100%': {
            transform: 'translateZ(0)'
          },
        },
      },
    },
    MuiButtonGroup: {
      styleOverrides: {
        root: {
          boxShadow: "none",
        },
      },
    },
    MuiAccordion: {
      styleOverrides: {
        root: {
          ":before": {
            backgroundColor: theme.palette.grey[100],
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {

          backgroundImage: "none",
        },
      },
    },
    MuiStepConnector: {
      styleOverrides: {
        line: {
          borderColor: theme.palette.divider,
        },
      },
    },
    MuiFab: {
      styleOverrides: {
        root: {
          boxShadow: "none",
        },

        sizeSmall: {
          width: 30,
          height: 30,
          minHeight: 30,
        },
      },
    },

    MuiIconButton: {
      styleOverrides: {
        root: {
          width: 32,
          height: 32,
          minHeight: 32,
          '&:hover': {
            backgroundColor: theme.palette.primary.light,
            color: theme.palette.primary.main,
          },
        },
        sizeSmall: {
          width: 28,
          height: 28,
          minHeight: 28,
        },
        sizeLarge: {
          width: 40,
          height: 40,
          minHeight: 40,
        },
        colorPrimary: {
          '&:hover': {
            backgroundColor: theme.palette.mode === "dark" ? 'white !important' : theme.palette.primary.main,
            color: 'white',
          },
        },
        colorSecondary: {
          '&:hover': {
            backgroundColor: theme.palette.secondary.main,
            color: 'white',
          },
        },
        colorSuccess: {
          '&:hover': {
            backgroundColor: theme.palette.success.main,
            color: 'white',
          },
        },
        colorError: {
          '&:hover': {
            backgroundColor: theme.palette.error.main,
            color: 'white',
          },
        },
        colorWarning: {
          '&:hover': {
            backgroundColor: theme.palette.warning.main,
            color: 'white',
          },
        },
        colorInfo: {
          '&:hover': {
            backgroundColor: theme.palette.info.main,
            color: 'white',
          },
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: "none",
          boxShadow: "none",
          fontWeight: 500,
          fontSize: "0.75rem",
          lineHeight: 1.75,
          // Keep labels on one line: a toolbar that runs out of room wraps whole buttons, not their text.
          whiteSpace: "nowrap",
          "& .MuiButton-startIcon > *:nth-of-type(1), & .MuiButton-endIcon > *:nth-of-type(1)": {
            fontSize: 16,
          },
        },
        // Medium matches the 31px search box beside it in toolbars; small stays easy to click (29px).
        sizeMedium: {
          padding: "5px 14px",
          "&.MuiButton-outlined": { padding: "4px 13px" },
        },
        sizeSmall: {
          fontSize: "0.75rem",
          padding: "4px 10px",
          "&.MuiButton-outlined": { padding: "3px 9px" },
        },
        sizeLarge: {
          fontSize: "0.8125rem",
          padding: "7px 18px",
          "&.MuiButton-outlined": { padding: "6px 17px" },
        },
        text: {
          padding: "5px 14px",
          '&:hover': {
            backgroundColor: theme.palette.primary.light,

            color: theme.palette.primary.main,
          },
        },
        textPrimary: {
          backgroundColor: theme.palette.primary.light,
          "&:hover": {
            backgroundColor: theme.palette.primary.main,
            color: "white",
          },
        },
        textSecondary: {
          backgroundColor: theme.palette.secondary.light,
          "&:hover": {
            backgroundColor: theme.palette.secondary.main,
            color: "white",
          },
        },
        textSuccess: {
          backgroundColor: theme.palette.success.light,
          "&:hover": {
            backgroundColor: theme.palette.success.main,
            color: "white",
          },
        },
        textError: {
          backgroundColor: theme.palette.error.light,
          "&:hover": {
            backgroundColor: theme.palette.error.main,
            color: "white",
          },
        },
        textInfo: {
          backgroundColor: theme.palette.info.light,
          "&:hover": {
            backgroundColor: theme.palette.info.main,
            color: "white",
          },
        },
        textWarning: {
          backgroundColor: theme.palette.warning.light,
          "&:hover": {
            backgroundColor: theme.palette.warning.main,
            color: "white",
          },
        },
        outlinedPrimary: {
          "&:hover": {
            backgroundColor: theme.palette.primary.main,
            color: "white",
          },
        },
        outlinedSecondary: {
          "&:hover": {
            backgroundColor: theme.palette.secondary.main,
            color: "white",
          },
        },
        outlinedError: {
          "&:hover": {
            backgroundColor: theme.palette.error.main,
            color: "white",
          },
        },
        outlinedSuccess: {
          "&:hover": {
            backgroundColor: theme.palette.success.main,
            color: "white",
          },
        },
        outlinedInfo: {
          "&:hover": {
            backgroundColor: theme.palette.info.main,
            color: "white",
          },
        },
        outlinedWarning: {
          "&:hover": {
            backgroundColor: theme.palette.warning.main,
            color: "white",
          },
        },
      },
    },
    MuiCardHeader: {
      styleOverrides: {
        root: {
          padding: "16px 24px",
        },
        title: {
          fontSize: "1rem",
        },
      },
    },
    MuiPopover: {
      styleOverrides: {
        paper: {
          boxShadow: theme.palette.mode === 'dark' && isCardShadow // If dark theme and card shadow enabled
            ? "#919eab4d 0 0 2px, #919eab05 0 12px 24px -4px"
            : '0px 7px 30px 0px rgba(90, 114, 123, 0.11)',
        }
      }
    },
    MuiCard: {
      styleOverrides: {
        root: {
          width: "100%",
          borderRadius: "20px",
          padding: "0",
          boxShadow: !isCardShadow
            ? `1px solid ${borderColor}` // If shadow is disabled, use border color
            : theme.palette.mode === 'dark' && isCardShadow // If dark theme and card shadow enabled
              ? "#919eab4d 0 0 2px, #919eab05 0 12px 24px -4px"
              : '0px 7px 30px 0px rgba(90, 114, 123, 0.11)', // Default value if no conditions are met
        },
      },
    },
    // Toggle groups (Current / Archived, List / Map...) match the 31px toolbar buttons.
    MuiToggleButton: {
      styleOverrides: {
        root: {
          textTransform: "none",
          fontSize: "0.8125rem",
          lineHeight: 1.5,
          padding: "6px 12px",
        },
        sizeSmall: {
          fontSize: "0.75rem",
          padding: "5px 10px",
        },
      },
    },
    MuiCardContent: {
      styleOverrides: {
        // Compact like the listings; nested cards on phones keep room for their content.
        root: {
          padding: "24px",
          [theme.breakpoints.down("sm")]: { padding: "16px" },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderBottom: `1px solid ${theme.palette.divider}`,
        },
        sizeMedium: {
          padding: "6px 12px",
        },
        // Listing text is 12px everywhere; secondary lines (captions) 11px.
        // Covers plain text, Typography (even with its own size), the legacy .f-14 class and inline inputs.
        body: {
          fontSize: "0.75rem",
          lineHeight: 1.35,
          "& .MuiTypography-body1, & .MuiTypography-body2, & .MuiTypography-subtitle1, & .MuiTypography-subtitle2, & .MuiTypography-h6":
            {
              fontSize: "0.75rem",
              lineHeight: 1.35,
            },
          "& .MuiTypography-caption": {
            fontSize: "0.6875rem",
            lineHeight: 1.35,
          },
          "& .f-14": {
            fontSize: "0.75rem !important",
          },
          "& .MuiAvatar-root": {
            fontSize: "0.8125rem",
          },
          "& .MuiInputBase-root": {
            fontSize: "0.75rem",
          },
          // Phones zoom into text fields under 16px.
          [theme.breakpoints.down("sm")]: {
            "& .MuiInputBase-root input, & .MuiInputBase-root textarea": { fontSize: "1rem" },
          },
        },
        head: {
          fontSize: "0.75rem",
          fontWeight: 600,
          lineHeight: 1.4,
          // Listings put the header label in a Typography; keep every header the same size.
          "& .MuiTypography-root": {
            fontSize: "0.75rem",
            fontWeight: 600,
            lineHeight: 1.4,
          },
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          "&:last-child td": {
            borderBottom: 0,
          },
        },
      },
    },
    MuiGridItem: {
      styleOverrides: {
        root: {
          paddingTop: "30px",
          paddingLeft: "30px !important",
        },
      },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: {
          backgroundColor: theme.palette.grey[200],
          borderRadius: "6px",
        },
      },
    },
    MuiTimelineConnector: {
      styleOverrides: {
        root: {
          backgroundColor: theme.palette.divider,
        },
      },
    },
    MuiDivider: {
      styleOverrides: {
        root: {
          borderColor: theme.palette.divider,
        },
      },
    },

    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 500,
          fontSize: "0.75rem",
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        filledSuccess: {
          color: "white",
        },
        filledInfo: {
          color: "white",
        },
        filledError: {
          color: "white",
        },
        filledWarning: {
          color: "white",
        },
        standardSuccess: {
          backgroundColor: theme.palette.success.light,
          color: theme.palette.success.main,
        },
        standardError: {
          backgroundColor: theme.palette.error.light,
          color: theme.palette.error.main,
        },
        standardWarning: {
          backgroundColor: theme.palette.warning.light,
          color: theme.palette.warning.main,
        },
        standardInfo: {
          backgroundColor: theme.palette.info.light,
          color: theme.palette.info.main,
        },
        outlinedSuccess: {
          borderColor: theme.palette.success.main,
          color: theme.palette.success.main,
        },
        outlinedWarning: {
          borderColor: theme.palette.warning.main,
          color: theme.palette.warning.main,
        },
        outlinedError: {
          borderColor: theme.palette.error.main,
          color: theme.palette.error.main,
        },
        outlinedInfo: {
          borderColor: theme.palette.info.main,
          color: theme.palette.info.main,
        },
        successIcon: {
          color: theme.palette.info.main,
        },
      },
    },
    MuiInputBase: {
      styleOverrides: {
        // Form text 13px on desktop; 16px on phones so iOS does not zoom on focus.
        // Only real text fields need 16px on phones (dropdowns open no keyboard, so no zoom).
        root: {
          fontSize: "0.8125rem",
          [theme.breakpoints.down("sm")]: {
            "& input, & textarea": { fontSize: "1rem" },
          },
        },
      },
    },
    MuiInputLabel: {
      styleOverrides: {
        // Labels sit in the middle of the 35px (small: 31px) inputs.
        root: {
          fontSize: "0.8125rem",
        },
        outlined: {
          "&:not(.MuiInputLabel-shrink)": {
            transform: "translate(12px, 8px) scale(1)",
          },
          "&.MuiInputLabel-sizeSmall:not(.MuiInputLabel-shrink)": {
            transform: "translate(12px, 6px) scale(1)",
          },
        },
      },
    },
    MuiAutocomplete: {
      styleOverrides: {
        root: {
          "& .MuiOutlinedInput-root:not(.MuiInputBase-sizeSmall) .MuiAutocomplete-input": {
            padding: "3px 4px 3px 6px",
          },
          "& .MuiOutlinedInput-root.MuiInputBase-sizeSmall .MuiAutocomplete-input": {
            padding: "1px 4px 1px 6px",
          },
        },
        option: {
          fontSize: "0.8125rem",
          minHeight: "36px !important",
        },
      },
    },
    MuiPickersOutlinedInput: {
      styleOverrides: {
        root: {
          fontSize: "0.8125rem",
          "& .MuiPickersInputBase-sectionsContainer": { padding: "8px 0" },
          "&.MuiPickersInputBase-inputSizeSmall .MuiPickersInputBase-sectionsContainer": {
            padding: "6px 0",
          },
        },
      },
    },
    MuiCheckbox: {
      styleOverrides: {
        root: {
          padding: 6,
        },
      },
    },
    MuiRadio: {
      styleOverrides: {
        root: {
          padding: 6,
        },
      },
    },
    MuiFormControlLabel: {
      styleOverrides: {
        label: {
          fontSize: "0.8125rem",
        },
      },
    },
    MuiFormHelperText: {
      styleOverrides: {
        root: {
          fontSize: "0.75rem",
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          "& .MuiOutlinedInput-notchedOutline": {
            borderColor:
              theme.palette.mode === "dark"
                ? theme.palette.grey[200]
                : theme.palette.grey[300],
          },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline, &:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: theme.palette.primary.main,
          }
        },
        input: {
          padding: "8px 12px",
        },
        inputSizeSmall: {
          padding: "6px 12px",
        },
        // The textarea carries the padding; without this it was doubled.
        multiline: {
          padding: 0,
        },
      },
    },

    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          color: theme.palette.background.paper,
          background: theme.palette.text.primary,
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          borderColor: `${theme.palette.divider}`,
        },
      },
    },
    MuiDialogTitle: {
      styleOverrides: {
        root: {
          fontSize: "1.125rem",
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          fontSize: "0.8125rem",
        },
        // Icon-on-top page tabs: 56px tall everywhere (icon, 4px gap, label).
        labelIcon: ({ ownerState }: any) =>
          ownerState.iconPosition === "top"
            ? { paddingTop: 6, paddingBottom: 6, "& > .MuiTab-iconWrapper": { marginBottom: 4 } }
            : { minHeight: 48 }, // icon beside the label: a normal one-line tab
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          fontSize: "0.8125rem",
          [theme.breakpoints.down("sm")]: {
            fontSize: "0.875rem",
          },
        },
      },
    },
    MuiPaginationItem: {
      styleOverrides: {
        root: {
          fontSize: "0.75rem",
        },
      },
    },
  };
};
export default components;
