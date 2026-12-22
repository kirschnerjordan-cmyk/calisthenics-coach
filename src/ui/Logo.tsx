import { useId } from 'react';

/** The Goalrep mark: rainbow-bordered tile, progress ring with a check, and the name. The name is drawn as outlines so it needs no font. */
export function Logo({ size = 96, label = 'Goalrep', mark = false }: { size?: number; label?: string; mark?: boolean }) {
  const id = useId();
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 96 96" role="img" aria-label={label}>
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
        <path d="M19.78 78.2Q18.78 78.2 17.96 77.74Q17.14 77.29 16.66 76.41Q16.17 75.54 16.17 74.28V71.92Q16.17 70.03 17.24 69.02Q18.3 68 20.12 68Q21.93 68 22.91 68.96Q23.9 69.92 23.9 71.56V71.62H22.08V71.5Q22.08 70.99 21.86 70.57Q21.65 70.15 21.21 69.9Q20.78 69.66 20.12 69.66Q19.14 69.66 18.58 70.26Q18.02 70.86 18.02 71.9V74.3Q18.02 75.33 18.58 75.95Q19.14 76.57 20.15 76.57Q21.16 76.57 21.62 76.04Q22.08 75.51 22.08 74.7V74.56H19.76V72.99H23.9V78H22.19V77.06H21.94Q21.84 77.3 21.62 77.57Q21.41 77.83 20.97 78.01Q20.54 78.2 19.78 78.2ZM30.27 78.2Q28.42 78.2 27.33 77.18Q26.24 76.17 26.24 74.28V71.92Q26.24 70.03 27.33 69.02Q28.42 68 30.27 68Q32.12 68 33.21 69.02Q34.3 70.03 34.3 71.92V74.28Q34.3 76.17 33.21 77.18Q32.12 78.2 30.27 78.2ZM30.27 76.54Q31.31 76.54 31.88 75.94Q32.46 75.34 32.46 74.33V71.87Q32.46 70.86 31.88 70.26Q31.31 69.66 30.27 69.66Q29.25 69.66 28.67 70.26Q28.09 70.86 28.09 71.87V74.33Q28.09 75.34 28.67 75.94Q29.25 76.54 30.27 76.54ZM36.06 78 38.63 68.2H41.85L44.43 78H42.52L41.99 75.84H38.49L37.96 78ZM38.93 74.14H41.56L40.37 69.36H40.12ZM46.4 78V68.2H48.25V76.32H52.73V78Z" fill="#e8ecf2" />
        <path d="M54.79 78V68.2H59.05Q59.97 68.2 60.66 68.52Q61.34 68.84 61.72 69.43Q62.1 70.02 62.1 70.82V70.99Q62.1 71.87 61.68 72.41Q61.26 72.96 60.64 73.21V73.46Q61.2 73.49 61.51 73.85Q61.82 74.21 61.82 74.79V78H59.97V75.06Q59.97 74.72 59.8 74.51Q59.62 74.3 59.22 74.3H56.64V78ZM56.64 72.62H58.85Q59.51 72.62 59.88 72.27Q60.25 71.91 60.25 71.32V71.18Q60.25 70.59 59.89 70.24Q59.52 69.88 58.85 69.88H56.64ZM64.44 78V68.2H70.74V69.88H66.29V72.22H70.35V73.9H66.29V76.32H70.82V78ZM73 78V68.2H77.03Q77.95 68.2 78.66 68.57Q79.37 68.94 79.77 69.61Q80.16 70.29 80.16 71.21V71.41Q80.16 72.32 79.75 73Q79.34 73.67 78.63 74.05Q77.92 74.42 77.03 74.42H74.84V78ZM74.84 72.74H76.85Q77.5 72.74 77.91 72.37Q78.32 72.01 78.32 71.38V71.24Q78.32 70.61 77.91 70.24Q77.5 69.88 76.85 69.88H74.84Z" fill="#3ddc97" />
      </>}
    </svg>
  );
}
