// Scroll motion for the CMUN 3.0 pages.
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';

const VARIANTS = {
  rise: ['translate-y-10 opacity-0', 'translate-y-0 opacity-100'],
  slide: ['-translate-x-10 opacity-0', 'translate-x-0 opacity-100'],
  wipe: ['[clip-path:inset(0_0_100%_0)]', '[clip-path:inset(0_0_0%_0)]'],
  draw: ['scale-x-0', 'scale-x-100'],
};

// Reveals content as it scrolls into view. The server HTML is fully visible: content is hidden
// only after mount, only if it is still below the screen, and never with reduced motion.
export function Reveal({ as: Tag = 'div', variant = 'rise', delay = 0, className = '', innerClassName = '', children }) {
  const ref = useRef(null);
  const [state, setState] = useState('static');

  useEffect(() => {
    const el = ref.current;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    if (el.getBoundingClientRect().top < window.innerHeight) return undefined;
    setState('hidden');
    // The unclipped outer element is observed; a clipped element may never report as visible.
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
      setState('shown');
      observer.disconnect();
    }, { rootMargin: '0px 0px -8% 0px' });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const [hidden, shown] = VARIANTS[variant];
  const stateClass = {
    static: '',
    hidden,
    shown: `${shown} transition-[opacity,transform,clip-path] duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)]`,
  }[state];

  return (
    <Tag ref={ref} className={className}>
      <div data-reveal={state} className={`origin-left ${innerClassName} ${stateClass}`} style={{ transitionDelay: `${delay}ms` }}>
        {children}
      </div>
    </Tag>
  );
}

// A photograph that travels more slowly than the page.
export function ParallaxImage({ photo, sizes, className = '' }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], reduce ? ['0%', '0%'] : ['-9%', '9%']);

  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      <motion.div style={{ y }} className="absolute inset-x-0 -inset-y-[12%]">
        <Image src={photo.src} alt={photo.alt} fill sizes={sizes} className="object-cover" style={{ objectPosition: photo.position }} />
      </motion.div>
    </div>
  );
}
