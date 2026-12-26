import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import AddPhotoAlternateOutlinedIcon from '@mui/icons-material/AddPhotoAlternateOutlined'
import BoltRoundedIcon from '@mui/icons-material/BoltRounded'
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined'
import Brand from './Brand'

const HIGHLIGHTS = [
  { icon: <AddPhotoAlternateOutlinedIcon fontSize="small" />, text: 'Share thoughts and photos in seconds' },
  { icon: <PeopleAltOutlinedIcon fontSize="small" />, text: 'See what everyone is posting' },
  { icon: <BoltRoundedIcon fontSize="small" />, text: 'Like and comment instantly' },
]

/**
 * Shared layout for the login and signup pages: a brand panel on the left
 * (desktop only) and the form card on the right.
 */
export default function AuthLayout({ title, subtitle, children }) {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
        bgcolor: 'background.default',
      }}
    >
      <Box
        sx={{
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          justifyContent: 'space-between',
          p: 6,
          color: '#fff',
          background: 'linear-gradient(145deg, #1D4ED8 0%, #2563EB 45%, #7C3AED 100%)',
        }}
      >
        <Brand inverted />
        <Box>
          <Typography variant="h4" component="p" sx={{ mb: 2, maxWidth: 420 }}>
            Tap, post, connect.
          </Typography>
          <Stack spacing={2}>
            {HIGHLIGHTS.map(({ icon, text }) => (
              <Box key={text} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Box
                  sx={{
                    width: 36,
                    height: 36,
                    borderRadius: 2,
                    display: 'grid',
                    placeItems: 'center',
                    bgcolor: 'rgba(255, 255, 255, 0.15)',
                  }}
                >
                  {icon}
                </Box>
                <Typography>{text}</Typography>
              </Box>
            ))}
          </Stack>
        </Box>
        <Typography variant="body2" sx={{ opacity: 0.75 }}>
          © {new Date().getFullYear()} TapFeed
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: { xs: 2, sm: 4 } }}>
        <Box sx={{ width: '100%', maxWidth: 420 }}>
          {/* On phones the brand panel is hidden, so show the logo above the card. */}
          <Box sx={{ display: { xs: 'flex', md: 'none' }, justifyContent: 'center', mb: 3 }}>
            <Brand />
          </Box>
          <Card sx={{ p: { xs: 3, sm: 4 } }}>
            <Typography variant="h5" component="h1" gutterBottom>
              {title}
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 3 }}>
              {subtitle}
            </Typography>
            {children}
          </Card>
        </Box>
      </Box>
    </Box>
  )
}
