import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import CreatePost from './CreatePost'
import api from '../api/api'
import { makePost, renderWithProviders } from '../test/utils'

vi.mock('../api/api', async (importOriginal) => {
  const actual = await importOriginal()
  return { ...actual, default: { get: vi.fn(), post: vi.fn() } }
})

beforeEach(() => {
  vi.clearAllMocks()
})

const postButton = () => screen.getByRole('button', { name: 'Post' })
const textBox = () => screen.getByRole('textbox', { name: 'Post text' })
const fileInput = () => screen.getByLabelText('Photo')

describe('CreatePost', () => {
  it('greets the user and keeps Post disabled until there is text or an image', () => {
    renderWithProviders(<CreatePost onCreated={vi.fn()} />)

    expect(textBox()).toHaveAttribute('placeholder', "What's on your mind, Asha?")
    expect(postButton()).toBeDisabled()

    fireEvent.change(textBox(), { target: { value: '   ' } })
    expect(postButton()).toBeDisabled()

    fireEvent.change(textBox(), { target: { value: 'Hello!' } })
    expect(postButton()).toBeEnabled()
  })

  it('sends the text as form data and hands the new post to the feed', async () => {
    const created = makePost({ text: 'Hello!' })
    api.post.mockResolvedValueOnce({ data: { post: created } })
    const onCreated = vi.fn()
    renderWithProviders(<CreatePost onCreated={onCreated} />)

    fireEvent.change(textBox(), { target: { value: '  Hello!  ' } })
    fireEvent.click(postButton())

    await waitFor(() => expect(onCreated).toHaveBeenCalledWith(created))
    const [url, body] = api.post.mock.calls[0]
    expect(url).toBe('/posts')
    expect(body).toBeInstanceOf(FormData)
    expect(body.get('text')).toBe('Hello!')
    expect(body.get('image')).toBeNull()
    expect(textBox()).toHaveValue('')
  })

  it('previews a chosen image, can remove it, and sends it with the post', async () => {
    api.post.mockResolvedValueOnce({ data: { post: makePost() } })
    renderWithProviders(<CreatePost onCreated={vi.fn()} />)
    const image = new File(['png-bytes'], 'photo.png', { type: 'image/png' })

    fireEvent.change(fileInput(), { target: { files: [image] } })
    expect(screen.getByRole('img', { name: 'Preview of the selected image' })).toBeInTheDocument()
    expect(postButton()).toBeEnabled() // an image alone is enough

    fireEvent.click(screen.getByRole('button', { name: 'Remove image' }))
    expect(screen.queryByRole('img', { name: 'Preview of the selected image' })).not.toBeInTheDocument()
    expect(postButton()).toBeDisabled()

    fireEvent.change(fileInput(), { target: { files: [image] } })
    fireEvent.click(postButton())

    await waitFor(() => expect(api.post).toHaveBeenCalled())
    expect(api.post.mock.calls[0][1].get('image')).toBe(image)
  })

  it('rejects files that are not images', () => {
    renderWithProviders(<CreatePost onCreated={vi.fn()} />)

    fireEvent.change(fileInput(), {
      target: { files: [new File(['hi'], 'notes.txt', { type: 'text/plain' })] },
    })

    expect(screen.getByRole('alert')).toHaveTextContent('Please choose a JPEG, PNG, WEBP or GIF image')
    expect(postButton()).toBeDisabled()
  })

  it('shows the server error and keeps the text when posting fails', async () => {
    api.post.mockRejectedValueOnce({
      response: { data: { message: 'Image uploads are not set up on the server yet' } },
    })
    const onCreated = vi.fn()
    renderWithProviders(<CreatePost onCreated={onCreated} />)

    fireEvent.change(textBox(), { target: { value: 'Keep me' } })
    fireEvent.click(postButton())

    expect(await screen.findByRole('alert')).toHaveTextContent('Image uploads are not set up on the server yet')
    expect(textBox()).toHaveValue('Keep me')
    expect(onCreated).not.toHaveBeenCalled()
  })
})
