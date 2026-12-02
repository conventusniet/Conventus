// A row of CMUN 2025 photographs moving from right to left without end. The list is drawn twice
// and the row slides by half its width, so the loop has no seam. Hovering pauses it; with reduced
// motion it stands still and scrolls sideways instead.
import Image from 'next/image';
import { MOMENTS } from './cmun3Theme';

export default function PhotoMarquee({ photos = MOMENTS, seconds = 70, height = 'h-48 sm:h-64', className = '' }) {
  return (
    <div className={`group overflow-hidden motion-reduce:overflow-x-auto ${className}`}>
      {/* pr-3 matches gap-3, so half the row's width is exactly one copy of the list. */}
      <ul
        style={{ '--marquee-time': `${seconds}s` }}
        className="flex w-max gap-3 pr-3 motion-safe:animate-[cmun-marquee_var(--marquee-time)_linear_infinite] group-hover:[animation-play-state:paused]"
      >
        {[...photos, ...photos].map((photo, i) => {
          const copy = i >= photos.length;
          return (
            <li
              key={`${photo.src}-${i}`}
              aria-hidden={copy || undefined}
              className={`relative flex-shrink-0 overflow-hidden bg-ink/10 ${height} ${photo.tall ? 'aspect-[3/4]' : 'aspect-[4/3]'} ${copy ? 'motion-reduce:hidden' : ''}`}
            >
              <Image src={photo.src} alt={copy ? '' : photo.alt} fill sizes="(max-width: 640px) 260px, 360px" className="object-cover" />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
