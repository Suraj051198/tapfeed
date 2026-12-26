import '@testing-library/jest-dom/vitest'

// jsdom has no object URLs; CreatePost uses them for the image preview.
if (!URL.createObjectURL) {
  URL.createObjectURL = () => 'blob:preview'
  URL.revokeObjectURL = () => {}
}
