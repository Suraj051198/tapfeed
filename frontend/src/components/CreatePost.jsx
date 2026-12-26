import { useEffect, useState } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import AddPhotoAlternateOutlinedIcon from '@mui/icons-material/AddPhotoAlternateOutlined'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import SendRoundedIcon from '@mui/icons-material/SendRounded'
import UserAvatar from './UserAvatar'
import api, { getErrorMessage } from '../api/api'
import useAuth from '../hooks/useAuth'
import { IMAGE_TYPES, POST_TEXT_MAX, validateImageFile } from '../utils/validation'

/**
 * The "What's on your mind?" box at the top of the feed.
 * A post can have text, an image, or both. On success the new post is
 * handed to onCreated(post) so the feed can show it at the top right away.
 */
export default function CreatePost({ onCreated }) {
  const { user } = useAuth()
  const [text, setText] = useState('')
  const [image, setImage] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // The preview is a temporary blob: URL; free it when it changes or on unmount.
  useEffect(() => {
    if (!previewUrl) return undefined
    return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  const trimmedText = text.trim()
  const canPost = (trimmedText.length > 0 || image !== null) && !submitting
  const firstName = user?.name?.split(' ')[0] ?? ''

  const handleImageChange = (event) => {
    const file = event.target.files?.[0]
    // Reset the input so choosing the same file again still fires onChange.
    event.target.value = ''
    if (!file) return

    const problem = validateImageFile(file)
    if (problem) {
      setError(problem)
      return
    }
    setError('')
    setImage(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const removeImage = () => {
    setImage(null)
    setPreviewUrl('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!trimmedText && !image) {
      setError('Write something or add a photo before posting')
      return
    }

    // multipart/form-data, because the post may include a file.
    const formData = new FormData()
    if (trimmedText) formData.append('text', trimmedText)
    if (image) formData.append('image', image)

    setSubmitting(true)
    setError('')
    try {
      const { data } = await api.post('/posts', formData)
      onCreated(data.post)
      setText('')
      removeImage()
    } catch (err) {
      setError(getErrorMessage(err, 'Could not publish your post. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card component="form" onSubmit={handleSubmit} aria-label="Create a post">
      <Box sx={{ display: 'flex', gap: 1.5, p: 2 }}>
        <UserAvatar name={user?.name} />
        <TextField
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={firstName ? `What's on your mind, ${firstName}?` : "What's on your mind?"}
          multiline
          minRows={2}
          maxRows={10}
          fullWidth
          variant="standard"
          disabled={submitting}
          slotProps={{
            input: { disableUnderline: true, sx: { fontSize: 16, pt: 1 } },
            htmlInput: { maxLength: POST_TEXT_MAX, 'aria-label': 'Post text' },
          }}
        />
      </Box>

      {previewUrl && (
        <Box sx={{ px: 2, pb: 2 }}>
          <Box
            sx={{
              position: 'relative',
              borderRadius: 3,
              overflow: 'hidden',
              border: 1,
              borderColor: 'divider',
              bgcolor: 'grey.100',
            }}
          >
            <Box
              component="img"
              src={previewUrl}
              alt="Preview of the selected image"
              sx={{ display: 'block', width: '100%', maxHeight: 360, objectFit: 'contain' }}
            />
            <IconButton
              onClick={removeImage}
              disabled={submitting}
              aria-label="Remove image"
              size="small"
              sx={{
                position: 'absolute',
                top: 8,
                right: 8,
                color: '#fff',
                bgcolor: 'rgba(16, 24, 40, 0.6)',
                '&:hover': { bgcolor: 'rgba(16, 24, 40, 0.8)' },
              }}
            >
              <CloseRoundedIcon fontSize="small" />
            </IconButton>
          </Box>
        </Box>
      )}

      {error && (
        <Alert severity="error" onClose={() => setError('')} sx={{ mx: 2, mb: 2 }}>
          {error}
        </Alert>
      )}

      <Divider />

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 1.5, py: 1 }}>
        {/* The label wraps a hidden file input, so clicking the button opens the file picker. */}
        <Button
          component="label"
          size="small"
          startIcon={<AddPhotoAlternateOutlinedIcon />}
          disabled={submitting}
          sx={{ color: 'text.secondary' }}
        >
          Photo
          <input hidden type="file" accept={IMAGE_TYPES.join(',')} onChange={handleImageChange} />
        </Button>

        <Box sx={{ flexGrow: 1 }} />

        {text.length > POST_TEXT_MAX - 100 && (
          <Typography
            variant="caption"
            color={text.length >= POST_TEXT_MAX ? 'error' : 'text.secondary'}
          >
            {text.length}/{POST_TEXT_MAX}
          </Typography>
        )}

        <Button
          type="submit"
          variant="contained"
          disabled={!canPost}
          loading={submitting}
          endIcon={<SendRoundedIcon />}
          sx={{ px: 2.5 }}
        >
          Post
        </Button>
      </Box>
    </Card>
  )
}
