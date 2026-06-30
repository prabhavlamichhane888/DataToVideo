const YOUTUBE_VIDEO_ID = 'agRIt6wlyUM'

export default function HeroPreview() {
  return (
    <div className="mt-8 border border-[#EBEBEB] rounded-xl overflow-hidden shadow-[0_8px_40px_rgba(0,0,0,0.08)]">
      <div className="relative w-full pb-[56.25%] bg-black">
        <iframe
          src={`https://www.youtube.com/embed/${YOUTUBE_VIDEO_ID}?rel=0&modestbranding=1`}
          title="DataToVideo demo"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 w-full h-full border-0"
        />
      </div>
    </div>
  )
}
