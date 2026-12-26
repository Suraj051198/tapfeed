import { useCallback, useEffect, useState } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import Container from '@mui/material/Container'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import ForumOutlinedIcon from '@mui/icons-material/ForumOutlined'
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded'
import CreatePost from '../components/CreatePost'
import PostCard from '../components/PostCard'
import PostCardSkeleton from '../components/PostCardSkeleton'
import api, { getErrorMessage } from '../api/api'

const PAGE_SIZE = 10

function fetchFeedPage(page) {
  return api.get('/posts', { params: { page, limit: PAGE_SIZE } }).then((res) => res.data)
}

/**
 * Adds a new page of posts to the end of the list, skipping posts we already have.
 * Pages are offset-based, so when someone posts while you scroll, older posts
 * shift down one place and the next page would repeat one: this drops the repeat.
 */
function appendUnique(current, incoming) {
  const seen = new Set(current.map((post) => post.id))
  return [...current, ...incoming.filter((post) => !seen.has(post.id))]
}

function EmptyState() {
  return (
    <Card sx={{ p: 5, textAlign: 'center' }}>
      <Box
        sx={{
          width: 64,
          height: 64,
          mx: 'auto',
          mb: 2,
          borderRadius: '50%',
          display: 'grid',
          placeItems: 'center',
          bgcolor: 'primary.light',
          color: 'primary.main',
        }}
      >
        <ForumOutlinedIcon fontSize="large" />
      </Box>
      <Typography variant="h6" component="p" gutterBottom>
        No posts yet
      </Typography>
      <Typography color="text.secondary">Be the first to share something with everyone.</Typography>
    </Card>
  )
}

export default function Feed() {
  const [posts, setPosts] = useState([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [status, setStatus] = useState('loading') // 'loading' | 'ready' | 'error'
  const [error, setError] = useState('')
  const [loadingMore, setLoadingMore] = useState(false)
  const [loadMoreError, setLoadMoreError] = useState('')

  // Loads page 1. isCancelled lets the effect below ignore a response that
  // arrives after the page was left.
  const loadFirstPage = useCallback(async (isCancelled = () => false) => {
    setStatus('loading')
    setError('')
    try {
      const data = await fetchFeedPage(1)
      if (isCancelled()) return
      setPosts(data.posts)
      setPage(data.page)
      setHasMore(data.hasMore)
      setStatus('ready')
    } catch (err) {
      if (isCancelled()) return
      setError(getErrorMessage(err, 'Could not load the feed.'))
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    loadFirstPage(() => cancelled)
    return () => {
      cancelled = true
    }
  }, [loadFirstPage])

  const loadMore = async () => {
    setLoadingMore(true)
    setLoadMoreError('')
    try {
      const data = await fetchFeedPage(page + 1)
      setPosts((current) => appendUnique(current, data.posts))
      setPage(data.page)
      setHasMore(data.hasMore)
    } catch (err) {
      setLoadMoreError(getErrorMessage(err, 'Could not load more posts.'))
    } finally {
      setLoadingMore(false)
    }
  }

  // A new post goes straight to the top of the feed.
  const handleCreated = useCallback((post) => {
    setPosts((current) => [post, ...current])
  }, [])

  // After a like or comment, swap in the updated post returned by the API.
  const handlePostUpdated = useCallback((updated) => {
    setPosts((current) => current.map((post) => (post.id === updated.id ? updated : post)))
  }, [])

  return (
    <Container maxWidth="sm" sx={{ py: { xs: 2, sm: 3 }, px: { xs: 1.5, sm: 2 } }}>
      <Stack spacing={2}>
        <Box sx={{ px: 0.5 }}>
          <Typography variant="h5" component="h1">
            Social feed
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Posts from everyone, newest first
          </Typography>
        </Box>

        <CreatePost onCreated={handleCreated} />

        {status === 'loading' && (
          <Box role="status" aria-label="Loading posts">
            <Stack spacing={2}>
              <PostCardSkeleton />
              <PostCardSkeleton />
            </Stack>
          </Box>
        )}

        {status === 'error' && (
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" startIcon={<RefreshRoundedIcon />} onClick={() => loadFirstPage()}>
                Retry
              </Button>
            }
          >
            {error}
          </Alert>
        )}

        {status === 'ready' && posts.length === 0 && <EmptyState />}

        {status === 'ready' &&
          posts.map((post) => <PostCard key={post.id} post={post} onPostUpdated={handlePostUpdated} />)}

        {status === 'ready' && hasMore && (
          <Stack spacing={1.5}>
            {loadMoreError && <Alert severity="error">{loadMoreError}</Alert>}
            <Button variant="outlined" size="large" onClick={loadMore} loading={loadingMore} fullWidth>
              Load more
            </Button>
          </Stack>
        )}

        {status === 'ready' && !hasMore && posts.length > 0 && (
          <Typography variant="body2" color="text.secondary" align="center" sx={{ py: 2 }}>
            You&apos;re all caught up
          </Typography>
        )}
      </Stack>
    </Container>
  )
}
