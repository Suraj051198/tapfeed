import { fireEvent, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import Feed from './Feed'
import api from '../api/api'
import { makePost, renderWithProviders } from '../test/utils'

vi.mock('../api/api', async (importOriginal) => {
  const actual = await importOriginal()
  return { ...actual, default: { get: vi.fn(), post: vi.fn() } }
})

const page = (posts, { page: number = 1, hasMore = false } = {}) => ({
  data: { posts, page: number, limit: 10, total: posts.length, totalPages: 1, hasMore },
})

beforeEach(() => {
  vi.clearAllMocks()
})

describe('Feed', () => {
  it('shows a loading state, then the posts', async () => {
    api.get.mockResolvedValueOnce(page([makePost({ id: 'a', text: 'First post' })]))
    renderWithProviders(<Feed />)

    expect(screen.getByRole('status', { name: 'Loading posts' })).toBeInTheDocument()
    expect(await screen.findByText('First post')).toBeInTheDocument()
    expect(screen.queryByRole('status', { name: 'Loading posts' })).not.toBeInTheDocument()
    expect(api.get).toHaveBeenCalledWith('/posts', { params: { page: 1, limit: 10 } })
    expect(screen.getByText("You're all caught up")).toBeInTheDocument()
  })

  it('loads the next page with "Load more" and skips repeated posts', async () => {
    api.get
      .mockResolvedValueOnce(page([makePost({ id: 'a', text: 'Post A' }), makePost({ id: 'b', text: 'Post B' })], { hasMore: true }))
      .mockResolvedValueOnce(page([makePost({ id: 'b', text: 'Post B' }), makePost({ id: 'c', text: 'Post C' })], { page: 2 }))
    renderWithProviders(<Feed />)

    fireEvent.click(await screen.findByRole('button', { name: 'Load more' }))

    expect(await screen.findByText('Post C')).toBeInTheDocument()
    expect(api.get).toHaveBeenLastCalledWith('/posts', { params: { page: 2, limit: 10 } })
    expect(screen.getAllByText('Post B')).toHaveLength(1)
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument()
  })

  it('shows an empty state when there are no posts', async () => {
    api.get.mockResolvedValueOnce(page([]))
    renderWithProviders(<Feed />)

    expect(await screen.findByText('No posts yet')).toBeInTheDocument()
  })

  it('shows an error with a Retry button', async () => {
    api.get
      .mockRejectedValueOnce({ request: {} }) // no response: server unreachable
      .mockResolvedValueOnce(page([makePost({ text: 'Back online' })]))
    renderWithProviders(<Feed />)

    expect(await screen.findByText(/Cannot reach the server/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('Back online')).toBeInTheDocument()
  })

  it('puts a newly created post at the top of the feed', async () => {
    api.get.mockResolvedValueOnce(page([makePost({ id: 'old', text: 'Older post' })]))
    api.post.mockResolvedValueOnce({ data: { post: makePost({ id: 'new', text: 'Brand new post' }) } })
    renderWithProviders(<Feed />)
    await screen.findByText('Older post')

    fireEvent.change(screen.getByRole('textbox', { name: 'Post text' }), { target: { value: 'Brand new post' } })
    fireEvent.click(screen.getByRole('button', { name: 'Post' }))

    await screen.findByText('Brand new post')
    const articles = screen.getAllByRole('article')
    expect(articles[0]).toHaveTextContent('Brand new post')
    expect(articles[1]).toHaveTextContent('Older post')
  })
})
