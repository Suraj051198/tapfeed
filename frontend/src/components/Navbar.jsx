import { Link as RouterLink, useNavigate } from 'react-router-dom'
import AppBar from '@mui/material/AppBar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Container from '@mui/material/Container'
import IconButton from '@mui/material/IconButton'
import Toolbar from '@mui/material/Toolbar'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useTheme } from '@mui/material/styles'
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded'
import Brand from './Brand'
import UserAvatar from './UserAvatar'
import useAuth from '../hooks/useAuth'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const theme = useTheme()
  const isPhone = useMediaQuery(theme.breakpoints.down('sm'))

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <AppBar
      position="sticky"
      color="inherit"
      elevation={0}
      sx={{
        borderBottom: 1,
        borderColor: 'divider',
        bgcolor: 'rgba(255, 255, 255, 0.9)',
        backdropFilter: 'blur(8px)',
      }}
    >
      <Container maxWidth="md">
        <Toolbar disableGutters sx={{ gap: 1.5 }}>
          <Box
            component={RouterLink}
            to="/"
            aria-label="TapFeed home"
            sx={{ color: 'inherit', textDecoration: 'none' }}
          >
            <Brand />
          </Box>

          <Box sx={{ flexGrow: 1 }} />

          {user && (
            <>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
                <UserAvatar name={user.name} size={34} />
                {!isPhone && (
                  <Typography variant="subtitle2" noWrap sx={{ maxWidth: 180 }}>
                    {user.name}
                  </Typography>
                )}
              </Box>

              {/* Icon-only on phones to save space. */}
              {isPhone ? (
                <Tooltip title="Logout">
                  <IconButton onClick={handleLogout} aria-label="Logout">
                    <LogoutRoundedIcon />
                  </IconButton>
                </Tooltip>
              ) : (
                <Button
                  onClick={handleLogout}
                  variant="outlined"
                  size="small"
                  startIcon={<LogoutRoundedIcon />}
                >
                  Logout
                </Button>
              )}
            </>
          )}
        </Toolbar>
      </Container>
    </AppBar>
  )
}
