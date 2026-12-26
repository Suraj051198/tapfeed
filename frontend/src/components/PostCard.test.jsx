import { useState } from 'react'
import { fireEvent, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import PostCard from './PostCard'
import api from '../api/api'
import { makePost, renderWithProviders, testUser } from '../test/utils'

// Replace the axios instance with mocks, keep getErrorMessage real.
vi.mock('../api/api', async (importOriginal) => {
  const actual = await importOriginal()
  return { ...actual, default: { get: vi.fn(), post: vi.fn() } }
})

// PostCard is controlled by its parent (the feed). This mini parent keeps
// the post in state the same way Feed does.
function FeedItem({ initialPost }) {
  const [post, setPost] = useState(initialPost)
  return <PostCard post={post} onPostUpdated={setPost} />
}

const comment = (id, username, text) => ({
  id,
  user: `user-${id}`,
  username,
  text,
  createdAt: new Date().toISOString(),
})

beforeEach(() => {
  vi.clearAllMocks()
})

describe('PostCard', () => {
  it('shows the author, time, text, image and counts', () => {
    renderWithProviders(
      <PostCard
        post={makePost({ imageUrl: 'https://img.example/photo.jpg', likesCount: 3, commentsCount: 0 })}
        onPostUpdated={vi.fn()}
      />,
    )

    expect(screen.getByRole('heading', { name: 'Ravi Kumar' })).toBeInTheDocument()
    expect(screen.getByText('just now')).toBeInTheDocument()
    expect(screen.getByText('Hello TapFeed')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Photo posted by Ravi Kumar' })).toHaveAttribute(
      'src',
      'https://img.example/photo.jpg',
    )
    expect(screen.getByRole('button', { name: 'Like post (3 likes)' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Comment on post (0 comments)' })).toBeInTheDocument()
  })

  it('likes a post and updates the count from the API response, without a reload', async () => {
    api.post.mockResolvedValueOnce({
      data: {
        liked: true,
        post: makePost({ likesCount: 1, likes: [{ user: testUser.id, username: testUser.name }] }),
      },
    })
    renderWithProviders(<FeedItem initialPost={makePost()} />)

    fireEvent.click(screen.getByRole('button', { name: 'Like post (0 likes)' }))

    const unlike = await screen.findByRole('button', { name: 'Unlike post (1 like)' })
    expect(api.post).toHaveBeenCalledWith('/posts/p1/like')
    expect(unlike).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText(/Liked by/)).toHaveTextContent('Liked by Asha Patel')
  })

  it('shows the liked state for posts the user already liked', () => {
    renderWithProviders(
      <PostCard
        post={makePost({
          likesCount: 4,
          likes: [
            { user: 'u3', username: 'Meera' },
            { user: testUser.id, username: testUser.name },
            { user: 'u4', username: 'John' },
            { user: 'u5', username: 'Sara' },
          ],
        })}
        onPostUpdated={vi.fn()}
      />,
    )

    expect(screen.getByRole('button', { name: 'Unlike post (4 likes)' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText(/Liked by/)).toHaveTextContent('Liked by Meera, Asha Patel and 2 others')
  })

  it('shows an error if the like request fails', async () => {
    api.post.mockRejectedValueOnce({ response: { data: { message: 'Post not found' } } })
    renderWithProviders(<FeedItem initialPost={makePost()} />)

    fireEvent.click(screen.getByRole('button', { name: 'Like post (0 likes)' }))

    expect(await screen.findByText('Post not found')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Like post (0 likes)' })).toBeInTheDocument()
  })

  it('adds a comment and shows it with the username, without a reload', async () => {
    api.post.mockResolvedValueOnce({
      data: {
        post: makePost({
          commentsCount: 1,
          comments: [comment('c1', testUser.name, 'Great shot!')],
        }),
      },
    })
    renderWithProviders(<FeedItem initialPost={makePost()} />)

    const input = screen.getByRole('textbox', { name: 'Write a comment' })
    fireEvent.change(input, { target: { value: '  Great shot!  ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send comment' }))

    const list = await screen.findByRole('list', { name: 'Comments' })
    expect(api.post).toHaveBeenCalledWith('/posts/p1/comment', { text: 'Great shot!' })
    expect(within(list).getByText('Asha Patel')).toBeInTheDocument()
    expect(within(list).getByText('Great shot!')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Comment on post (1 comment)' })).toBeInTheDocument()
    expect(input).toHaveValue('')
  })

  it('does not send an empty comment', () => {
    renderWithProviders(<FeedItem initialPost={makePost()} />)

    fireEvent.change(screen.getByRole('textbox', { name: 'Write a comment' }), { target: { value: '   ' } })

    expect(screen.getByRole('button', { name: 'Send comment' })).toBeDisabled()
  })

  it('shows the latest 2 comments until "View all" is clicked', () => {
    const comments = [
      comment('c1', 'Meera', 'first'),
      comment('c2', 'John', 'second'),
      comment('c3', 'Sara', 'third'),
    ]
    renderWithProviders(
      <PostCard post={makePost({ comments, commentsCount: 3 })} onPostUpdated={vi.fn()} />,
    )

    const list = screen.getByRole('list', { name: 'Comments' })
    expect(within(list).queryByText('first')).not.toBeInTheDocument()
    expect(within(list).getByText('second')).toBeInTheDocument()
    expect(within(list).getByText('third')).toBeInTheDocument()
    // each comment shows who wrote it
    expect(within(list).getByText('John')).toBeInTheDocument()
    expect(within(list).getByText('Sara')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'View all 3 comments' }))

    expect(within(list).getByText('first')).toBeInTheDocument()
    expect(within(list).getByText('Meera')).toBeInTheDocument()
  })
})
