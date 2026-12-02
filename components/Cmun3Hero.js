// The top of every CMUN 3.0 page, in the style of the home page (components/Welcome.js): a
// photograph under a flat ink wash, a small capitals label, the title in the house serif and a
// double rule. Whatever follows (a line of text, buttons) is passed as children.
import Image from 'next/image';

const rise = 'motion-safe:animate-[cmun-rise_0.9s_cubic-bezier(0.16,1,0.3,1)_both]';
const at = (seconds) => ({ animationDelay: `${seconds}s` });

export default function Cmun3Hero({ photo, eyebrow, title, titleClass = 'text-5xl sm:text-7xl', children }) {
  return (
    <section className="relative overflow-hidden bg-ink text-white">
      <Image
        src={photo.src}
        alt=""
        fill
        priority
        sizes="100vw"
        quality={62}
        className="object-cover"
        style={{ objectPosition: photo.position }}
      />
      <div className="absolute inset-0 bg-ink/80" />
      <div className="relative mx-auto max-w-4xl px-6 py-14 text-center sm:py-28">
        <p style={at(0)} className={`eyebrow text-[11px] text-white/70 sm:text-xs ${rise}`}>{eyebrow}</p>
        <h1 style={at(0.08)} className={`mt-5 font-serif-display font-semibold leading-tight tracking-tight ${titleClass} ${rise}`}>{title}</h1>
        <div style={at(0.16)} className={`my-7 flex justify-center ${rise}`}>
          <span className="double-rule" style={{ borderColor: '#ffffff' }} />
        </div>
        <div style={at(0.24)} className={rise}>{children}</div>
      </div>
    </section>
  );
}
