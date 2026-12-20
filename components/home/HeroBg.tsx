const PETALS = Array.from({ length: 12 }, (_, i) => i * 30);
const RAYS = Array.from({ length: 24 }, (_, i) => i * 15);
const EMBERS = [8, 18, 29, 41, 53, 64, 74, 86, 93];

function Mandala() {
    return (
        <svg className="hero-mandala" viewBox="-200 -200 400 400" aria-hidden="true" focusable="false">
            <g fill="none" stroke="currentColor" strokeWidth="1.2">
                <circle r="190" />
                <circle r="176" strokeDasharray="2 7" />
                <circle r="120" />
                <circle r="70" />
                {RAYS.map((a) => (
                    <line key={a} x1="0" y1="-120" x2="0" y2="-176" transform={`rotate(${a})`} />
                ))}
                {PETALS.map((a) => (
                    <ellipse key={a} cx="0" cy="-95" rx="22" ry="50" transform={`rotate(${a})`} />
                ))}
                {PETALS.map((a) => (
                    <ellipse key={`s${a}`} cx="0" cy="-45" rx="9" ry="22" transform={`rotate(${a + 15})`} />
                ))}
            </g>
        </svg>
    );
}

function Diya({ className }: { className: string }) {
    return (
        <svg className={`hero-diya ${className}`} viewBox="0 0 80 70" aria-hidden="true" focusable="false">
            <ellipse className="hero-diya-glow" cx="40" cy="26" rx="34" ry="30" fill="url(#diyaGlow)" />
            <path className="hero-diya-flame" d="M40 4 C47 14 52 22 40 34 C28 22 33 14 40 4 Z" fill="#FFC857" />
            <path className="hero-diya-flame" d="M40 16 C44 22 45 27 40 33 C35 27 36 22 40 16 Z" fill="#FF7A1A" />
            <path d="M8 38 Q40 70 72 38 Q40 44 8 38 Z" fill="#B5471B" />
            <path d="M8 38 Q40 44 72 38 Q40 34 8 38 Z" fill="#E0762B" />
        </svg>
    );
}

/** Lightweight graphic hero backdrop: pure SVG + CSS, transform/opacity animation only, no media download. */
export default function HeroBg() {
    return (
        <div className="video-bg-container hero-bg" aria-hidden="true">
            <svg width="0" height="0" style={{ position: "absolute" }} focusable="false">
                <defs>
                    <radialGradient id="diyaGlow">
                        <stop offset="0" stopColor="#FFB347" stopOpacity="0.55" />
                        <stop offset="1" stopColor="#FFB347" stopOpacity="0" />
                    </radialGradient>
                </defs>
            </svg>
            <div className="hero-aura" />
            <Mandala />
            <span className="hero-om">ॐ</span>
            {EMBERS.map((left, i) => (
                <i key={left} className="hero-ember" style={{ left: `${left}%`, animationDelay: `${i * -1.7}s` }} />
            ))}
            <Diya className="hero-diya-a" />
            <Diya className="hero-diya-b" />
            <div className="video-overlay" />
        </div>
    );
}
