// Replace YOUTUBE_VIDEO_ID with your real YouTube video ID when ready
const YOUTUBE_VIDEO_ID = 'agRIt6wlyUM'

export default function HeroPreview() {
  return (
    <div className="lp-preview">
      <div style={{ position: 'relative', width: '100%', paddingBottom: '56.25%', background: '#000' }}>
        <iframe
          src={`https://www.youtube.com/embed/${YOUTUBE_VIDEO_ID}?rel=0&modestbranding=1`}
          title="DataToVideo demo"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 'none' }}
        />
      </div>
    </div>
  )
}
