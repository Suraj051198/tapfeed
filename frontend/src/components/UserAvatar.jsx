import Avatar from '@mui/material/Avatar'

// Users have no profile photos, so each name gets initials on a colour
// that is always the same for that name.
const COLORS = ['#2563EB', '#7C3AED', '#DB2777', '#EA580C', '#16A34A', '#0891B2', '#CA8A04', '#4F46E5']

function colorFor(name) {
  let hash = 0
  for (const char of name) {
    hash = (hash * 31 + char.codePointAt(0)) >>> 0
  }
  return COLORS[hash % COLORS.length]
}

function initialsOf(name) {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  // Array.from keeps emoji and other multi-byte characters whole.
  const first = Array.from(words[0])[0]
  const last = words.length > 1 ? Array.from(words[words.length - 1])[0] : ''
  return (first + last).toUpperCase()
}

export default function UserAvatar({ name = '', size = 40, sx }) {
  return (
    <Avatar
      aria-hidden="true"
      sx={{
        width: size,
        height: size,
        fontSize: size * 0.4,
        fontWeight: 600,
        bgcolor: colorFor(name),
        ...sx,
      }}
    >
      {initialsOf(name)}
    </Avatar>
  )
}
