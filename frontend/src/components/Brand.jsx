import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import DynamicFeedRoundedIcon from '@mui/icons-material/DynamicFeedRounded'

/** The TapFeed logo: gradient icon tile + wordmark. */
export default function Brand({ inverted = false }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <Box
        aria-hidden="true"
        sx={{
          width: 36,
          height: 36,
          borderRadius: 2.5,
          display: 'grid',
          placeItems: 'center',
          color: '#fff',
          background: inverted
            ? 'rgba(255, 255, 255, 0.18)'
            : 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)',
        }}
      >
        <DynamicFeedRoundedIcon fontSize="small" />
      </Box>
      <Typography
        variant="h6"
        component="span"
        sx={{ fontWeight: 800, letterSpacing: '-0.02em', color: inverted ? '#fff' : 'text.primary' }}
      >
        TapFeed
      </Typography>
    </Box>
  )
}
