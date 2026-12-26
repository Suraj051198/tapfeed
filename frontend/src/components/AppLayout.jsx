import { Outlet } from 'react-router-dom'
import Box from '@mui/material/Box'
import Navbar from './Navbar'

/** Layout for logged-in pages: sticky navbar on top, page content below. */
export default function AppLayout() {
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <Navbar />
      <Box component="main">
        <Outlet />
      </Box>
    </Box>
  )
}
