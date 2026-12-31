import { useId } from 'react';

/** The FlexIQ mark: rainbow-bordered tile, progress ring with a check, and the name. The name is drawn as outlines so it needs no font. An empty label marks it as decoration. */
export function Logo({ size = 96, label = 'FlexIQ', mark = false }: { size?: number; label?: string; mark?: boolean }) {
  const id = useId();
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 96 96" {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff5e7e" /><stop offset=".3" stopColor="#ffb020" /><stop offset=".55" stopColor="#3ddc97" /><stop offset=".8" stopColor="#4cc9f0" /><stop offset="1" stopColor="#a78bfa" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="92" height="92" rx="22" fill="#0b0d10" stroke={`url(#${id})`} strokeWidth="3" />
      <g transform={mark ? 'translate(-24 -7.5) scale(1.5)' : undefined}>
        <circle cx="48" cy="37" r="20" fill="none" stroke="#e8ecf2" strokeOpacity=".25" strokeWidth="5.5" />
        <circle cx="48" cy="37" r="20" fill="none" stroke="#3ddc97" strokeWidth="5.5" strokeLinecap="round" strokeDasharray="94 126" transform="rotate(-90 48 37)" />
        <path d="M40 38L45.5 43.5L56.5 30.5" fill="none" stroke="#e8ecf2" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {!mark && <>
        <path d="M21.04 78.6V67.6H29.16V69.57H23.44V72.29H28.55V74.23H23.44V78.6ZM30.11 78.6V67.6H32.51V76.57H38.06V78.6ZM39.01 78.6V67.6H47.79V69.57H41.41V72.02H47.05V73.96H41.41V76.63H47.89V78.6ZM48.6 78.6 52.56 72.82 48.97 67.6H51.9L54.17 71.09H54.24L56.52 67.6H59.25L55.66 72.81L59.63 78.6H56.71L54.06 74.53H53.97L51.35 78.6Z" fill="#e8ecf2" />
        <path d="M60.34 78.6V67.6H62.74V78.6ZM71.5 80.69 69.7 78.77Q69.58 78.78 69.46 78.78Q69.33 78.79 69.21 78.79Q67.5 78.79 66.26 78.16Q65.02 77.53 64.35 76.26Q63.69 75 63.69 73.1Q63.69 71.17 64.36 69.91Q65.04 68.65 66.3 68.03Q67.57 67.41 69.32 67.41Q71.09 67.41 72.35 68.03Q73.61 68.65 74.28 69.91Q74.96 71.17 74.96 73.1Q74.96 75.1 74.22 76.39Q73.48 77.67 72.13 78.28L74.6 80.69ZM69.32 76.84Q70.1 76.84 70.69 76.61Q71.28 76.38 71.68 75.94Q72.09 75.5 72.29 74.85Q72.5 74.2 72.5 73.36V72.86Q72.5 72.01 72.29 71.36Q72.09 70.7 71.68 70.26Q71.28 69.82 70.69 69.59Q70.1 69.36 69.32 69.36Q68.54 69.36 67.95 69.59Q67.36 69.82 66.96 70.26Q66.56 70.7 66.36 71.36Q66.16 72.01 66.16 72.86V73.36Q66.16 74.2 66.36 74.85Q66.56 75.5 66.96 75.94Q67.36 76.38 67.95 76.61Q68.54 76.84 69.32 76.84Z" fill="#3ddc97" />
      </>}
    </svg>
  );
}
