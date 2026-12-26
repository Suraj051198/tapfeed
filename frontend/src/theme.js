import { createTheme } from '@mui/material/styles'

// Clean, light social-app look: soft grey page, white rounded cards,
// a strong blue accent and pill-shaped buttons.
const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#2563EB', light: '#DBEAFE', dark: '#1D4ED8', contrastText: '#FFFFFF' },
    secondary: { main: '#7C3AED' },
    error: { main: '#E11D48' }, // also the colour of a "liked" heart
    background: { default: '#F2F4F8', paper: '#FFFFFF' },
    text: { primary: '#101828', secondary: '#667085' },
    divider: '#E4E7EC',
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: '"Inter", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    h4: { fontWeight: 800, letterSpacing: '-0.02em' },
    h5: { fontWeight: 700, letterSpacing: '-0.01em' },
    h6: { fontWeight: 700 },
    subtitle2: { fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: 999 } },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: ({ theme: t }) => ({
          borderRadius: 16,
          border: `1px solid ${t.palette.divider}`,
          boxShadow: '0 1px 3px rgba(16, 24, 40, 0.06)',
        }),
      },
    },
    MuiOutlinedInput: {
      styleOverrides: { root: { borderRadius: 12 } },
    },
    MuiAlert: {
      styleOverrides: { root: { borderRadius: 12 } },
    },
  },
})

export default theme
