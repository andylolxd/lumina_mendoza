import { ImageResponse } from 'next/og'

export const alt = 'Lumina Mendoza — joyería y accesorios'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(145deg, #1a0a10 0%, #4a1528 45%, #2a1018 100%)',
          color: '#fff7f9',
          fontFamily: 'Georgia, Times New Roman, serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '48px 64px',
            border: '1px solid rgba(251, 207, 232, 0.35)',
            borderRadius: 24,
            background: 'rgba(0,0,0,0.28)',
          }}
        >
          <div
            style={{
              fontSize: 72,
              fontWeight: 700,
              letterSpacing: '0.04em',
              lineHeight: 1.1,
            }}
          >
            Lumina Mendoza
          </div>
          <div
            style={{
              marginTop: 20,
              fontSize: 28,
              color: 'rgba(255, 228, 236, 0.88)',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
            }}
          >
            Catálogo y pedidos
          </div>
        </div>
      </div>
    ),
    { ...size },
  )
}
