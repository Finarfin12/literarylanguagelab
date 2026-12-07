import { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Literary Lab',
    short_name: 'LiteraryLab',
    description: 'Teruskan perjalanan Anda menguasai bahasa Inggris lewat sastra.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#2fa16b',
    orientation: 'any',
    icons: [
      {
        src: '/brand/literary-book-quill-v1-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any'
      },
      {
        src: '/brand/literary-book-quill-v1-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any'
      },
      {
        src: '/brand/literary-book-quill-v1-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable'
      }
    ],
  }
}
