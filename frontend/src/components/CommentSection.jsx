import { useState } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import SendRoundedIcon from '@mui/icons-material/SendRounded'
import UserAvatar from './UserAvatar'
import api, { getErrorMessage } from '../api/api'
import useAuth from '../hooks/useAuth'
import { fullDate, timeAgo } from '../utils/time'
import { COMMENT_TEXT_MAX } from '../utils/validation'

// Long threads start collapsed: only the latest comments are shown.
const PREVIEW_COUNT = 2

function Comment({ comment }) {
  return (
    <Box component="li" sx={{ display: 'flex', gap: 1 }}>
      <UserAvatar name={comment.username} size={32} />
      <Box sx={{ minWidth: 0 }}>
        <Box sx={{ bgcolor: 'grey.100', borderRadius: 3, px: 1.5, py: 0.75 }}>
          <Typography variant="subtitle2" component="p">
            {comment.username}
          </Typography>
          <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
            {comment.text}
          </Typography>
        </Box>
        <Tooltip title={fullDate(comment.createdAt)}>
          <Typography
            variant="caption"
            color="text.secondary"
            component="time"
            dateTime={comment.createdAt}
            sx={{ pl: 1.5 }}
          >
            {timeAgo(comment.createdAt)}
          </Typography>
        </Tooltip>
      </Box>
    </Box>
  )
}

/**
 * The comments of one post plus the "Write a comment" box.
 * After a comment is saved, the updated post from the API is passed to
 * onPostUpdated, so the list and the count change without a reload.
 */
export default function CommentSection({ post, onPostUpdated, inputRef }) {
  const { user } = useAuth()
  const [text, setText] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(false)

  const { comments } = post
  const hiddenCount = comments.length - PREVIEW_COUNT
  const visibleComments = expanded || hiddenCount <= 0 ? comments : comments.slice(-PREVIEW_COUNT)

  const handleSubmit = async (event) => {
    event.preventDefault()
    const trimmed = text.trim()
    if (!trimmed || submitting) return

    setSubmitting(true)
    setError('')
    try {
      const { data } = await api.post(`/posts/${post.id}/comment`, { text: trimmed })
      onPostUpdated(data.post)
      setText('')
    } catch (err) {
      setError(getErrorMessage(err, 'Could not post your comment. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Box sx={{ px: 2, pt: 1.5, pb: 2 }}>
      {hiddenCount > 0 && (
        <Button
          size="small"
          onClick={() => setExpanded((value) => !value)}
          sx={{ mb: 1, ml: -1, color: 'text.secondary' }}
        >
          {expanded ? 'Show fewer comments' : `View all ${comments.length} comments`}
        </Button>
      )}

      {visibleComments.length > 0 && (
        <Box
          component="ul"
          aria-label="Comments"
          sx={{ listStyle: 'none', m: 0, mb: 1.5, p: 0, display: 'grid', gap: 1.25 }}
        >
          {visibleComments.map((comment) => (
            <Comment key={comment.id} comment={comment} />
          ))}
        </Box>
      )}

      <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <UserAvatar name={user?.name} size={32} />
        <TextField
          inputRef={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write a comment…"
          size="small"
          fullWidth
          autoComplete="off"
          slotProps={{
            htmlInput: { maxLength: COMMENT_TEXT_MAX, 'aria-label': 'Write a comment' },
            input: {
              sx: { borderRadius: 999, bgcolor: 'grey.50' },
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    type="submit"
                    edge="end"
                    size="small"
                    color="primary"
                    disabled={!text.trim() || submitting}
                    aria-label="Send comment"
                  >
                    <SendRoundedIcon fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />
      </Box>

      {error && (
        <Typography role="alert" variant="caption" color="error" sx={{ display: 'block', mt: 1, pl: 5 }}>
          {error}
        </Typography>
      )}
    </Box>
  )
}
