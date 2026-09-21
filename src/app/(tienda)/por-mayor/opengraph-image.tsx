import { ImageResponse } from 'next/og'

export const alt = 'Andy Garcia — catálogo por mayor'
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
          background: 'linear-gradient(160deg, #f7f5f2 0%, #ebe6df 55%, #ddd6cc 100%)',
          color: '#171717',
          fontFamily: 'Georgia, Times New Roman, serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '48px 72px',
            border: '1px solid rgba(23, 23, 23, 0.12)',
            borderRadius: 24,
            background: 'rgba(255,255,255,0.72)',
          }}
        >
          <div
            style={{
              fontSize: 68,
              fontWeight: 700,
              letterSpacing: '0.06em',
              lineHeight: 1.1,
            }}
          >
            Andy Garcia
          </div>
          <div
            style={{
              marginTop: 18,
              fontSize: 26,
              color: '#525252',
              letterSpacing: '0.22em',
              textTransform: 'uppercase',
            }}
          >
            Por mayor · joyería y accesorios
          </div>
        </div>
      </div>
    ),
    { ...size },
  )
}
