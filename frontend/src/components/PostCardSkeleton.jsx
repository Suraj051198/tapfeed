import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import Skeleton from '@mui/material/Skeleton'

/** Grey placeholder shaped like a PostCard, shown while the feed loads. */
export default function PostCardSkeleton() {
  return (
    <Card aria-hidden="true" sx={{ p: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
        <Skeleton variant="circular" width={40} height={40} />
        <Box sx={{ flexGrow: 1 }}>
          <Skeleton width="40%" />
          <Skeleton width="20%" />
        </Box>
      </Box>
      <Skeleton />
      <Skeleton width="80%" />
      <Skeleton variant="rounded" height={180} sx={{ mt: 1.5 }} />
    </Card>
  )
}
