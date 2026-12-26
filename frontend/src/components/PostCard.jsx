import { useRef, useState } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Divider from '@mui/material/Divider'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded'
import FavoriteBorderRoundedIcon from '@mui/icons-material/FavoriteBorderRounded'
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded'
import CommentSection from './CommentSection'
import UserAvatar from './UserAvatar'
import api, { getErrorMessage } from '../api/api'
import useAuth from '../hooks/useAuth'
import { fullDate, timeAgo } from '../utils/time'

/** plural(1, 'like') -> "1 like", plural(3, 'like') -> "3 likes" */
function plural(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}

/** "Liked by Asha", "Liked by Asha and Ravi", "Liked by Asha, Ravi and 3 others". */
function LikedBy({ likes }) {
  const names = likes.map((like) => like.username)
  const shown = names.slice(0, 2)
  const others = names.length - shown.length

  // Hovering shows everyone who liked the post (first 20).
  const tooltip =
    names.length > 2
      ? names.slice(0, 20).join(', ') + (names.length > 20 ? ` and ${names.length - 20} more` : '')
      : ''

  return (
    <Tooltip title={tooltip}>
      <Typography variant="body2" color="text.secondary" sx={{ px: 2, pb: 1 }}>
        Liked by{' '}
        {others > 0 ? (
          <>
            <strong>{shown.join(', ')}</strong> and{' '}
            <strong>
              {others} {others === 1 ? 'other' : 'others'}
            </strong>
          </>
        ) : (
          <strong>{shown.join(' and ')}</strong>
        )}
      </Typography>
    </Tooltip>
  )
}

/**
 * One post in the feed: author, time, text, image, like button, comments.
 * The card doesn't keep its own copy of the post: after a like or comment,
 * the updated post from the API goes to onPostUpdated(post), and the feed
 * replaces it in its list. That updates the UI right away, without a reload.
 */
export default function PostCard({ post, onPostUpdated }) {
  const { user } = useAuth()
  const [liking, setLiking] = useState(false)
  const [error, setError] = useState('')
  const commentInputRef = useRef(null)

  const isLiked = Boolean(user) && post.likes.some((like) => like.user === user.id)

  const handleLike = async () => {
    if (liking) return // ignore double clicks while a request is in flight
    setLiking(true)
    setError('')
    try {
      const { data } = await api.post(`/posts/${post.id}/like`)
      onPostUpdated(data.post)
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update the like. Please try again.'))
    } finally {
      setLiking(false)
    }
  }

  return (
    <Card component="article" aria-label={`Post by ${post.username}`}>
      <CardHeader
        avatar={<UserAvatar name={post.username} />}
        title={
          <Typography variant="subtitle2" component="h2">
            {post.username}
          </Typography>
        }
        subheader={
          <Tooltip title={fullDate(post.createdAt)}>
            <Typography variant="caption" color="text.secondary" component="time" dateTime={post.createdAt}>
              {timeAgo(post.createdAt)}
            </Typography>
          </Tooltip>
        }
        sx={{ pb: post.text ? 0 : 1.5 }}
      />

      {post.text && (
        <CardContent sx={{ pt: 1.5, pb: post.imageUrl ? 1.5 : 1, '&:last-child': { pb: 1 } }}>
          <Typography sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{post.text}</Typography>
        </CardContent>
      )}

      {post.imageUrl && (
        <Box sx={{ bgcolor: 'grey.100', borderTop: 1, borderBottom: 1, borderColor: 'divider' }}>
          <Box
            component="img"
            src={post.imageUrl}
            alt={`Photo posted by ${post.username}`}
            loading="lazy"
            sx={{ display: 'block', width: '100%', maxHeight: 560, objectFit: 'contain' }}
          />
        </Box>
      )}

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, px: 1, py: 0.5 }}>
        <Button
          onClick={handleLike}
          aria-label={`${isLiked ? 'Unlike' : 'Like'} post (${plural(post.likesCount, 'like')})`}
          aria-pressed={isLiked}
          aria-busy={liking}
          startIcon={isLiked ? <FavoriteRoundedIcon /> : <FavoriteBorderRoundedIcon />}
          sx={{
            px: 1.5,
            color: isLiked ? 'error.main' : 'text.secondary',
            '& .MuiButton-startIcon': { transition: 'transform 0.15s' },
            '&:active .MuiButton-startIcon': { transform: 'scale(1.2)' },
          }}
        >
          {post.likesCount}
        </Button>

        <Button
          onClick={() => commentInputRef.current?.focus()}
          aria-label={`Comment on post (${plural(post.commentsCount, 'comment')})`}
          startIcon={<ChatBubbleOutlineRoundedIcon />}
          sx={{ px: 1.5, color: 'text.secondary' }}
        >
          {post.commentsCount}
        </Button>
      </Box>

      {post.likesCount > 0 && <LikedBy likes={post.likes} />}

      {error && (
        <Alert severity="error" onClose={() => setError('')} sx={{ mx: 2, mb: 1 }}>
          {error}
        </Alert>
      )}

      <Divider />

      <CommentSection post={post} onPostUpdated={onPostUpdated} inputRef={commentInputRef} />
    </Card>
  )
}
