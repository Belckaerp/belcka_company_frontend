// project imports
import "./DefaultColors";
import { Components, Theme } from '@mui/material/styles';
import { userFilterOptions } from "../userSearch";

const components = (theme: Theme, isCardShadow: boolean): Components | any => {




  const borderColor = theme.palette.divider;

  // Compact control sizes for the whole app (buttons, inputs, icon buttons). Text in controls is
  // 0.875rem (the html base is 14px, so 12.25px): the same size as list table values.
  // Sizes follow the client's design (Belcka Design Playground): 9px corners, 36px toolbar fields,
  // 40px form fields, 34px buttons.
  const control = {
    fontSize: "0.875rem",
    radius: 9,
    height: { small: 36, medium: 40 }, // inputs, selects, autocomplete, date fields
    button: { small: 28, medium: 34, large: 36 },
    iconButton: { small: 28, medium: 32, large: 40 },
    icon: { small: 14, medium: 16 }, // icons inside buttons
  };

  // Every button on every screen looks like the "Types" toolbar button (client's design): 36px high,
  // 9px corners, soft blue border, blue text, light blue on hover. Whatever variant, colour, size or
  // sx a button has. Only these keep their own look:
  //  - the icon-only filter button, and a contained button with the "filled-button" class (e.g. a
  //    toolbar's Add): same size, but stay filled blue;
  //  - error (delete / reject) buttons: same shape, red;
  //  - grey Cancel / Clear buttons (color="inherit" text, or outlined inherit in a drawer / pop-up)
  //    and the header profile button;
  //  - the date range field (.date-field-button), which looks like an input;
  //  - pill tabs (a Button with role="tab"): no border, sized like the design's sub tabs below.
  // "&&" doubles the class so this wins over a button's own sx.
  const filledFilterButton = ":is(:has(> svg.tabler-icon-filter), .filled-button)";
  const anyButton =
    "&&:not(.MuiButton-textInherit):not(:is(.MuiDrawer-paper, .MuiDialog-paper) .MuiButton-outlinedInherit):not(.date-field-button):not([role='tab'])";
  const borderedButtons: Record<string, any> = {
    // Pill sub tabs (client's design, e.g. Payslips / Payments / Invoices): 8px 14px, 7px corners, no
    // border. Colours come from the screen's own sx (light blue fill and primary text on the open tab).
    "&&[role='tab']": {
      minHeight: 0,
      height: "auto",
      padding: "8px 14px",
      border: 0,
      borderRadius: 7,
      fontSize: "0.875rem",
      lineHeight: 1.5,
      boxShadow: "none",
    },
    [anyButton]: {
      height: 36,
      minHeight: 36,
      paddingTop: 0,
      paddingBottom: 0,
      borderRadius: control.radius,
      fontSize: "0.8125rem",
      fontWeight: 600,
      lineHeight: "20px",
      boxShadow: "none",
    },
    [`${anyButton}:not(${filledFilterButton})`]: {
      backgroundColor: "transparent",
      border: "1px solid #a0a8ce",
      color: theme.palette.primary.main,
      "&:hover": {
        borderColor: theme.palette.primary.main,
        backgroundColor: theme.palette.primary.light,
        color: theme.palette.primary.main,
      },
      "&:is(.MuiButton-containedError, .MuiButton-outlinedError, .MuiButton-textError)": {
        borderColor: theme.palette.error.main,
        color: theme.palette.error.main,
        "&:hover": { backgroundColor: theme.palette.error.main, color: "white" },
      },
      "&.Mui-disabled": {
        backgroundColor: "transparent",
        borderColor: theme.palette.action.disabledBackground,
        color: theme.palette.action.disabled,
      },
    },
  };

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
          // Base size for every rem size (MUI text, headings, tables): 14px instead of the browser's 16px,
          // so the app reads at the smaller sizes of the Belcka CRM theme.
          fontSize: "14px",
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

        // Small round "+" / "−" next to a form field (quick add category, supplier, receive qty): outlined
        // like the toolbar buttons, whatever colour it has. Larger Fabs (dashboard tiles) keep their fill.
        sizeSmall: {
          width: 30,
          height: 30,
          minHeight: 30,
          backgroundColor: "transparent",
          border: "1px solid #a0a8ce",
          color: theme.palette.primary.main,
          "&:hover": {
            backgroundColor: theme.palette.primary.light,
            borderColor: theme.palette.primary.main,
          },
        },
      },
    },

    MuiIconButton: {
      styleOverrides: {
        root: {
          // Autocomplete's open / clear arrows keep MUI's own size and position.
          "&.MuiAutocomplete-popupIndicator, &.MuiAutocomplete-clearIndicator": {
            width: "auto",
            height: "auto",
            minHeight: 0,
          },
          '&:hover': {
            backgroundColor: theme.palette.primary.light,
            color: theme.palette.primary.main,
          },
        },
        // Square hit areas: 32px (small 28, large 40). An icon without its own size is capped so it fits.
        sizeMedium: {
          width: control.iconButton.medium,
          height: control.iconButton.medium,
          minHeight: control.iconButton.medium,
          "& > svg": { maxWidth: 20, maxHeight: 20 },
        },
        sizeSmall: {
          width: control.iconButton.small,
          height: control.iconButton.small,
          minHeight: control.iconButton.small,
          "& > svg": { maxWidth: 18, maxHeight: 18 },
        },
        sizeLarge: {
          width: control.iconButton.large,
          height: control.iconButton.large,
          minHeight: control.iconButton.large,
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
          fontWeight: 600,
          letterSpacing: "-0.012em",
          fontSize: control.fontSize,
          lineHeight: "20px",
          borderRadius: control.radius,
          whiteSpace: "nowrap",
          // Heights: medium 34px, small 28px, large 36px (outlined loses 1px of padding to its border).
          "&.MuiButton-sizeMedium": { padding: "7px 16px", minHeight: control.button.medium },
          "&.MuiButton-sizeMedium.MuiButton-outlined": { padding: "6px 15px" },
          "&.MuiButton-sizeSmall": { padding: "4px 10px", minHeight: control.button.small, fontSize: "0.8125rem" },
          "&.MuiButton-sizeSmall.MuiButton-outlined": { padding: "3px 9px" },
          // "large" buttons (form Save / Cancel) are the standard 34px too, so every button on a page matches.
          "&.MuiButton-sizeLarge": { padding: "7px 16px", minHeight: control.button.medium },
          "&.MuiButton-sizeLarge.MuiButton-outlined": { padding: "6px 15px" },
          // Outlined buttons: soft blue border, light blue on hover (client's design).
          "&.MuiButton-outlinedPrimary": { borderColor: "#a0a8ce" },
          "&.MuiButton-outlinedPrimary:hover": {
            borderColor: theme.palette.primary.main,
            backgroundColor: theme.palette.primary.light,
          },
          // Icons: 16px (small buttons 14px), 6px from the text. A smaller icon keeps its own size.
          // The gap also spaces an icon written inline before the label (<Icon /> Export) like startIcon.
          gap: 6,
          "& .MuiButton-startIcon": { marginLeft: -2, marginRight: 0 },
          "& .MuiButton-endIcon": { marginLeft: 0, marginRight: -2 },
          "& .MuiButton-startIcon > *:nth-of-type(1), & .MuiButton-endIcon > *:nth-of-type(1)": {
            fontSize: control.icon.medium,
          },
          "& > svg, & .MuiButton-startIcon > svg, & .MuiButton-endIcon > svg": {
            maxWidth: control.icon.medium,
            maxHeight: control.icon.medium,
            flexShrink: 0,
          },
          "&.MuiButton-sizeSmall > svg, &.MuiButton-sizeSmall .MuiButton-startIcon > svg, &.MuiButton-sizeSmall .MuiButton-endIcon > svg": {
            maxWidth: control.icon.small,
            maxHeight: control.icon.small,
          },
          ...borderedButtons,
        },
        text: {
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
        // Hover look (light blue fill, blue border) is set in root above; the label stays blue so it stays readable.
        outlinedPrimary: {
          "&:hover": {
            color: theme.palette.primary.main,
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
          fontSize: "1.125rem",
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
    MuiCardContent: {
      styleOverrides: {
        root: {
          padding: "30px",
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderBottom: `1px solid ${theme.palette.divider}`,
          padding: "8px 12px",
        },
        sizeSmall: {
          padding: "6px 10px",
        },
        // Column headers (client's design): light grey row, dark 600 text a little smaller than the values.
        head: {
          fontSize: "0.83rem",
          fontWeight: 600,
          lineHeight: 1.4,
          color: theme.palette.text.primary,
          backgroundColor: "#f3f5f6",
          // List table column widths and header text: see "List tables" in app/global.css.
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          "&:last-child td": {
            borderBottom: 0,
          },
          "&.MuiTableRow-hover:hover": { backgroundColor: "#f0f5fa" },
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
        // Status chips / badges: compact like the rest of the controls
        // (MUI default is 32px / 24px high).
        root: {
          fontWeight: 600,
          fontSize: "0.77rem",
          height: 28,
          borderRadius: 6,
        },
        sizeSmall: {
          height: 22,
          fontSize: "0.72rem",
        },
        // Status badges (client's design): soft tinted background with coloured text, not a solid fill.
        filledSuccess: { backgroundColor: "#e3f2e9", color: "#30775b" },
        filledWarning: { backgroundColor: "#fff0d4", color: "#956208" },
        filledError: { backgroundColor: "#fae6e9", color: "#b74653" },
        filledInfo: { backgroundColor: "#e5edfb", color: "#315a9b" },
        label: {
          paddingLeft: 10,
          paddingRight: 10,
        },
        labelSmall: {
          paddingLeft: 8,
          paddingRight: 8,
        },
        icon: {
          fontSize: 16,
        },
        iconSmall: {
          fontSize: 14,
        },
        deleteIcon: {
          fontSize: 16,
        },
        deleteIconSmall: {
          fontSize: 14,
        },
        avatar: {
          width: 20,
          height: 20,
          fontSize: "0.625rem",
        },
        avatarSmall: {
          width: 16,
          height: 16,
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        // Compact notes: 0.8125rem text, 18px icon, less padding.
        root: {
          fontSize: "0.8125rem",
          padding: "4px 12px",
          borderRadius: control.radius,
          alignItems: "center",
        },
        icon: { fontSize: 18, padding: "6px 0", marginRight: 10 },
        message: { padding: "6px 0" },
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
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          "& .MuiOutlinedInput-notchedOutline": {
            borderColor:
              theme.palette.mode === "dark"
                ? theme.palette.grey[200]
                : "#e0e3e6",
          },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline, &:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: theme.palette.primary.main,
          }
        },
        // 40px high (small 36px) with 12.25px text.
        input: {
          padding: "11px 14px",
        },
        inputSizeSmall: {
          padding: "9px 13px",
        },
        multiline: {
          padding: "11px 14px",
          "&.MuiInputBase-sizeSmall": { padding: "9px 13px" },
        },
      },
    },
    MuiInputBase: {
      styleOverrides: {
        root: {
          fontSize: control.fontSize,
          "&.MuiOutlinedInput-root": { borderRadius: control.radius },
        },
        input: {
          "&::placeholder": { color: theme.palette.text.secondary, opacity: 0.7 },
        },
      },
    },
    // Labels sit in the middle of the 40px / 36px fields until they float up.
    MuiInputLabel: {
      styleOverrides: {
        root: {
          fontSize: control.fontSize,
          "&.MuiInputLabel-outlined:not(.MuiInputLabel-shrink)": {
            transform: "translate(14px, 11px) scale(1)",
          },
          "&.MuiInputLabel-outlined.MuiInputLabel-sizeSmall:not(.MuiInputLabel-shrink)": {
            transform: "translate(13px, 9px) scale(1)",
          },
        },
      },
    },
    // Search and other icons inside inputs: at most 16px, muted.
    MuiInputAdornment: {
      styleOverrides: {
        root: {
          "& > svg": { maxWidth: 16, maxHeight: 16 },
          "&.MuiInputAdornment-positionStart > svg": { color: theme.palette.text.secondary },
        },
      },
    },
    // MUI X date / time pickers draw their own input: same 40px / 36px heights and text size.
    MuiPickersInputBase: {
      styleOverrides: {
        root: { fontSize: control.fontSize },
      },
    },
    MuiPickersOutlinedInput: {
      styleOverrides: {
        root: { borderRadius: control.radius },
        sectionsContainer: ({ ownerState }: { ownerState: { inputSize?: string } }) => ({
          padding: ownerState?.inputSize === "small" ? "9px 0" : "11px 0",
        }),
      },
    },
    MuiFormLabel: {
      styleOverrides: {
        root: { fontSize: control.fontSize },
      },
    },
    MuiFormHelperText: {
      styleOverrides: {
        root: { fontSize: "0.75rem", marginTop: 4, marginLeft: 2 },
      },
    },
    // Autocomplete: same 40px / 36px heights as the other inputs (chips can still make it taller).
    MuiAutocomplete: {
      // Search on the label plus trade name / user code, so users can be found by trade everywhere.
      defaultProps: { filterOptions: userFilterOptions },
      styleOverrides: {
        root: {
          "& .MuiOutlinedInput-root": { paddingTop: 2, paddingBottom: 2, paddingLeft: 8 },
          "& .MuiOutlinedInput-root .MuiAutocomplete-input": { paddingTop: 9, paddingBottom: 9 },
          "& .MuiOutlinedInput-root.MuiInputBase-sizeSmall": { paddingTop: 1, paddingBottom: 1, paddingLeft: 6 },
          "& .MuiOutlinedInput-root.MuiInputBase-sizeSmall .MuiAutocomplete-input": { paddingTop: 8, paddingBottom: 8 },
        },
        option: { fontSize: control.fontSize },
        noOptions: { fontSize: control.fontSize },
        loading: { fontSize: control.fontSize },
      },
    },
    // Select lists open below the field (not over it) and scroll after ~8 rows, so long lists don't cover the screen.
    MuiSelect: {
      defaultProps: {
        MenuProps: {
          anchorOrigin: { vertical: "bottom", horizontal: "left" },
          transformOrigin: { vertical: "top", horizontal: "left" },
          PaperProps: { sx: { maxHeight: 320, mt: 0.5 } },
        },
      },
    },
    // Dropdown / three-dot menus: small card, 32px rows, 16px icons.
    MuiMenu: {
      styleOverrides: {
        paper: {
          borderRadius: control.radius,
          border: `1px solid ${theme.palette.divider}`,
          boxShadow: "0 4px 16px rgba(0, 0, 0, 0.08)",
          minWidth: 160,
        },
        list: { padding: 4 },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          fontSize: control.fontSize,
          minHeight: 32,
          padding: "6px 10px",
          borderRadius: 6,
          "& .MuiListItemIcon-root": {
            minWidth: 26,
            color: theme.palette.text.secondary,
          },
          "& .MuiListItemIcon-root svg": { width: 16, height: 16 },
          "& a": { fontSize: "inherit", lineHeight: 1.5 },
        },
      },
    },
    MuiFormControlLabel: {
      styleOverrides: {
        label: { fontSize: control.fontSize },
      },
    },
    MuiCheckbox: {
      styleOverrides: {
        root: { padding: 6 },
      },
    },
    MuiRadio: {
      styleOverrides: {
        root: { padding: 6 },
      },
    },
    // Switch: 44 x 28 instead of MUI's 58 x 38 (the small size stays MUI's).
    MuiSwitch: {
      styleOverrides: {
        root: {
          "&.MuiSwitch-sizeMedium": {
            width: 44,
            height: 28,
            padding: 8,
            "& .MuiSwitch-switchBase": {
              padding: 6,
              "&.Mui-checked": { transform: "translateX(16px)" },
            },
            "& .MuiSwitch-thumb": { width: 16, height: 16 },
            "& .MuiSwitch-track": { borderRadius: 6 },
          },
        },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          fontSize: control.fontSize,
          textTransform: "none",
          "&.MuiToggleButton-sizeMedium": { padding: "5px 12px" },
          "&.MuiToggleButton-sizeSmall": { padding: "4px 10px" },
          // Same look as every other button (the "Types" button); the chosen one is light blue.
          "&&": {
            height: 36,
            paddingTop: 0,
            paddingBottom: 0,
            fontSize: "0.8125rem",
            fontWeight: 600,
            borderColor: "#a0a8ce",
            color: theme.palette.primary.main,
          },
          "&&:hover, &&.Mui-selected": { backgroundColor: theme.palette.primary.light },
          "&&.Mui-disabled": { color: theme.palette.action.disabled, borderColor: theme.palette.action.disabledBackground },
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
    // Pop-ups (client's design): 9px corners, 17.5px semibold title, compact button row.
    MuiDialog: {
      styleOverrides: {
        paper: { borderRadius: 9 },
      },
    },
    MuiDialogTitle: {
      styleOverrides: {
        root: {
          fontSize: "1.25rem",
          fontWeight: 600,
          letterSpacing: "-0.025em",
          lineHeight: 1.4,
          padding: "18px 18px 12px 24px",
        },
      },
    },
    MuiDialogActions: {
      styleOverrides: {
        root: { padding: "8px 16px 16px", gap: 6, "& > :not(style) ~ :not(style)": { marginLeft: 0 } },
      },
    },
  };
};
export default components;
