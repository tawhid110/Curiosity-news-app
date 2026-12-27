import React from 'react';
import { CategoryId, DiagramKind } from '../types/domain';

interface ScientificDiagramProps {
  kind?: DiagramKind;
  categoryId: CategoryId;
  title: string;
  className?: string;
}

export const ScientificDiagram: React.FC<ScientificDiagramProps> = ({
  kind,
  categoryId,
  title,
  className = '',
}) => {
  const renderArtwork = () => {
    switch (kind) {
      case 'eratosthenes':
        return (
          <g stroke="currentColor" fill="none">
            <circle cx="170" cy="115" r="76" strokeWidth="1.5" strokeOpacity="0.85" />
            <circle cx="170" cy="115" r="76" strokeWidth="0.6" strokeDasharray="3 4" strokeOpacity="0.35" />
            <line x1="170" y1="115" x2="246" y2="115" strokeWidth="1.2" strokeOpacity="0.5" />
            <line x1="170" y1="115" x2="241" y2="86" stroke="#3B82F6" strokeWidth="1.6" />
            <line x1="241" y1="86" x2="262" y2="77" stroke="#3B82F6" strokeWidth="1.8" />
            <line x1="252" y1="115" x2="365" y2="115" stroke="#E4DED2" strokeWidth="1.1" strokeOpacity="0.7" />
            <line x1="252" y1="86" x2="365" y2="86" stroke="#E4DED2" strokeWidth="1.1" strokeOpacity="0.7" />
            <line x1="252" y1="57" x2="365" y2="57" stroke="#E4DED2" strokeWidth="1.1" strokeOpacity="0.4" />
            <path d="M 204 115 A 34 34 0 0 0 201 102" stroke="#3B82F6" strokeWidth="1.6" />
            <circle cx="170" cy="115" r="3" fill="#3B82F6" stroke="none" />
            <text x="208" y="109" fill="#93C5FD" fontSize="10" fontFamily="monospace" stroke="none">7.2°</text>
            <text x="275" y="108" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.75">Parallel solar rays</text>
            <text x="98" y="198" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.55">Syene — Alexandria · 1/50th arc</text>
          </g>
        );
      case 'photo-51':
        return (
          <g stroke="currentColor" fill="none">
            <circle cx="200" cy="112" r="82" strokeOpacity="0.25" strokeWidth="1" />
            <circle cx="200" cy="112" r="62" strokeOpacity="0.18" strokeDasharray="2 4" strokeWidth="1" />
            {[-48, -36, -24, -12, 12, 24, 36, 48].map((dy, i) => {
              const dx = Math.abs(dy) * 0.92;
              return (
                <g key={i} opacity={Math.abs(dy) === 48 ? 0.2 : 0.85}>
                  <line x1={200 - dx - 10} y1={112 + dy} x2={200 - dx + 10} y2={112 + dy} stroke="#93C5FD" strokeWidth="2.8" strokeLinecap="round" />
                  <line x1={200 + dx - 10} y1={112 + dy} x2={200 + dx + 10} y2={112 + dy} stroke="#93C5FD" strokeWidth="2.8" strokeLinecap="round" />
                </g>
              );
            })}
            <path d="M 178 44 Q 200 32 222 44" stroke="#E4DED2" strokeWidth="3.5" strokeLinecap="round" strokeOpacity="0.9" />
            <path d="M 178 180 Q 200 192 222 180" stroke="#E4DED2" strokeWidth="3.5" strokeLinecap="round" strokeOpacity="0.9" />
            <circle cx="200" cy="112" r="7" fill="#0D1117" stroke="#E4DED2" strokeWidth="1.2" />
            <text x="128" y="206" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.6">B-Form DNA · 3.4 nm Helical Pitch</text>
          </g>
        );
      case 'gps-relativity':
        return (
          <g stroke="currentColor" fill="none">
            <circle cx="145" cy="115" r="46" stroke="#E4DED2" strokeWidth="1.4" strokeOpacity="0.8" />
            <ellipse cx="145" cy="115" rx="46" ry="18" stroke="#E4DED2" strokeWidth="0.8" strokeOpacity="0.35" />
            <ellipse cx="145" cy="115" rx="115" ry="68" transform="rotate(-14 145 115)" stroke="#3B82F6" strokeWidth="1.3" strokeDasharray="4 4" />
            <circle cx="255" cy="86" r="5" fill="#93C5FD" stroke="none" />
            <line x1="250" y1="88" x2="180" y2="104" stroke="#93C5FD" strokeWidth="1.1" strokeDasharray="2 3" />
            <rect x="268" y="64" width="106" height="44" rx="4" stroke="#E4DED2" strokeOpacity="0.3" strokeWidth="1" />
            <text x="278" y="81" fill="#93C5FD" fontSize="9.5" fontFamily="monospace" stroke="none">GR: +45 µs/d</text>
            <text x="278" y="96" fill="#E4DED2" fontSize="9.5" fontFamily="monospace" stroke="none" opacity="0.75">SR:  -7 µs/d</text>
            <text x="90" y="204" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.58">20,200 km Altitude · Net +38 µs/day</text>
          </g>
        );
      case 'fiber-optics':
        return (
          <g stroke="currentColor" fill="none">
            <rect x="36" y="72" width="328" height="80" rx="6" stroke="#E4DED2" strokeOpacity="0.28" strokeWidth="1" />
            <rect x="36" y="90" width="328" height="44" stroke="#3B82F6" strokeOpacity="0.55" strokeWidth="1.2" />
            <polyline
              points="44,112 96,91 154,133 212,91 270,133 328,91 360,112"
              stroke="#60A5FA"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {[96, 212, 328].map((x) => (
              <circle key={x} cx={x} cy="91" r="2.8" fill="#F8F6F1" stroke="none" />
            ))}
            {[154, 270].map((x) => (
              <circle key={x} cx={x} cy="133" r="2.8" fill="#F8F6F1" stroke="none" />
            ))}
            <text x="46" y="63" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.65">Cladding (n₂ &lt; n₁)</text>
            <text x="46" y="172" fill="#93C5FD" fontSize="9" fontFamily="monospace" stroke="none">Total Internal Reflection · Silica Core</text>
          </g>
        );
      case 'quantum-tunneling':
        return (
          <g stroke="currentColor" fill="none">
            <line x1="36" y1="145" x2="364" y2="145" stroke="#E4DED2" strokeOpacity="0.3" strokeWidth="1" />
            <rect x="172" y="54" width="60" height="91" fill="#1D4ED8" fillOpacity="0.16" stroke="#3B82F6" strokeWidth="1.3" />
            <path
              d="M 42 112 Q 62 72 82 112 T 122 112 T 162 112 L 172 112 C 192 126 212 134 232 137 Q 252 129 272 137 T 312 137 T 352 137"
              stroke="#93C5FD"
              strokeWidth="2.2"
            />
            <text x="176" y="45" fill="#93C5FD" fontSize="9" fontFamily="monospace" stroke="none">Coulomb Barrier</text>
            <text x="46" y="166" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.65">Incident ψ(x)</text>
            <text x="255" y="166" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.65">Tunneled ψ(x)</text>
          </g>
        );
      case 'spacing-curve':
        return (
          <g stroke="currentColor" fill="none">
            <line x1="54" y1="168" x2="358" y2="168" stroke="#E4DED2" strokeOpacity="0.35" strokeWidth="1.1" />
            <line x1="54" y1="48" x2="54" y2="168" stroke="#E4DED2" strokeOpacity="0.35" strokeWidth="1.1" />
            <path d="M 54 58 Q 100 132 180 156 T 346 164" stroke="#E4DED2" strokeOpacity="0.4" strokeWidth="1.5" strokeDasharray="4 4" />
            <path d="M 54 58 Q 84 96 112 104 L 112 58 Q 158 84 202 88 L 202 58 Q 268 72 346 76" stroke="#60A5FA" strokeWidth="2.2" />
            <circle cx="112" cy="58" r="3.2" fill="#F8F6F1" stroke="none" />
            <circle cx="202" cy="58" r="3.2" fill="#F8F6F1" stroke="none" />
            <text x="64" y="186" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.6">Day 1</text>
            <text x="188" y="186" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.6">Day 7</text>
            <text x="306" y="186" fill="#93C5FD" fontSize="9" fontFamily="monospace" stroke="none">Day 30</text>
          </g>
        );
      case 'color-cones':
        return (
          <g stroke="currentColor" fill="none">
            <line x1="48" y1="166" x2="356" y2="166" stroke="#E4DED2" strokeOpacity="0.35" strokeWidth="1.1" />
            <path d="M 74 166 C 95 166 105 64 126 64 C 147 64 157 166 178 166" stroke="#60A5FA" strokeWidth="2" />
            <path d="M 134 166 C 165 166 184 56 212 56 C 240 56 258 166 290 166" stroke="#86EFAC" strokeWidth="2" />
            <path d="M 164 166 C 198 166 222 52 252 52 C 282 52 308 166 340 166" stroke="#FCA5A5" strokeWidth="2" />
            <text x="112" y="184" fill="#93C5FD" fontSize="9" fontFamily="monospace" stroke="none">S (420nm)</text>
            <text x="192" y="184" fill="#86EFAC" fontSize="9" fontFamily="monospace" stroke="none">M (534nm)</text>
            <text x="272" y="184" fill="#FCA5A5" fontSize="9" fontFamily="monospace" stroke="none">L (564nm)</text>
          </g>
        );
      case 'mycorrhiza':
        return (
          <g stroke="currentColor" fill="none">
            <line x1="36" y1="98" x2="364" y2="98" stroke="#E4DED2" strokeOpacity="0.3" strokeWidth="1" strokeDasharray="3 3" />
            <line x1="120" y1="42" x2="120" y2="98" stroke="#E4DED2" strokeWidth="3.5" strokeOpacity="0.85" />
            <line x1="280" y1="42" x2="280" y2="98" stroke="#E4DED2" strokeWidth="3.5" strokeOpacity="0.85" />
            <path d="M 120 98 C 120 130 92 142 74 168 M 120 98 C 138 134 168 148 200 144 C 232 140 262 128 280 98 M 280 98 C 288 132 318 146 334 170" stroke="#60A5FA" strokeWidth="1.6" />
            <path d="M 145 130 C 175 162 225 168 256 130 M 162 142 C 192 124 214 124 242 140" stroke="#93C5FD" strokeWidth="1" strokeOpacity="0.7" />
            {[120, 200, 280, 162, 242].map((x, idx) => (
              <circle key={idx} cx={x} cy={idx === 1 ? 144 : idx === 0 || idx === 2 ? 98 : 138} r="3" fill="#F8F6F1" stroke="none" />
            ))}
            <text x="92" y="196" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.62">Common Mycorrhizal Exchange Network</text>
          </g>
        );
      case 'transistor-gate':
        return (
          <g stroke="currentColor" fill="none">
            <rect x="64" y="114" width="272" height="54" rx="4" stroke="#E4DED2" strokeOpacity="0.45" strokeWidth="1.2" />
            <rect x="86" y="114" width="60" height="28" fill="#1D4ED8" fillOpacity="0.22" stroke="#60A5FA" strokeWidth="1.3" />
            <rect x="254" y="114" width="60" height="28" fill="#1D4ED8" fillOpacity="0.22" stroke="#60A5FA" strokeWidth="1.3" />
            <rect x="150" y="96" width="100" height="12" stroke="#E4DED2" strokeOpacity="0.7" strokeWidth="1.1" />
            <rect x="164" y="74" width="72" height="22" fill="#3B82F6" fillOpacity="0.3" stroke="#93C5FD" strokeWidth="1.4" />
            <line x1="200" y1="42" x2="200" y2="74" stroke="#93C5FD" strokeWidth="1.5" />
            <line x1="116" y1="114" x2="116" y2="76" stroke="#E4DED2" strokeWidth="1.2" strokeOpacity="0.75" />
            <line x1="284" y1="114" x2="284" y2="76" stroke="#E4DED2" strokeWidth="1.2" strokeOpacity="0.75" />
            <line x1="146" y1="126" x2="254" y2="126" stroke="#60A5FA" strokeWidth="1.8" strokeDasharray="4 3" />
            <text x="184" y="36" fill="#93C5FD" fontSize="9.5" fontFamily="monospace" stroke="none">Gate</text>
            <text x="98" y="69" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.75">Source</text>
            <text x="268" y="69" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.75">Drain</text>
            <text x="108" y="192" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.6">MOSFET Silicon Channel · Oxide Gate</text>
          </g>
        );
      case 'enteric-nerve':
        return (
          <g stroke="currentColor" fill="none">
            <path d="M 48 80 Q 124 58 200 80 T 352 80" stroke="#E4DED2" strokeOpacity="0.45" strokeWidth="1.5" />
            <path d="M 48 144 Q 124 122 200 144 T 352 144" stroke="#E4DED2" strokeOpacity="0.45" strokeWidth="1.5" />
            <path d="M 64 112 Q 112 94 160 112 T 256 112 T 340 112" stroke="#60A5FA" strokeWidth="1.8" />
            {[96, 160, 224, 288].map((x) => (
              <g key={x}>
                <circle cx={x} cy="108" r="5" fill="#1D4ED8" stroke="#93C5FD" strokeWidth="1.2" />
                <line x1={x} y1="103" x2={x - 14} y2="82" stroke="#93C5FD" strokeOpacity="0.6" strokeWidth="1" />
                <line x1={x} y1="113" x2={x + 14} y2="136" stroke="#93C5FD" strokeOpacity="0.6" strokeWidth="1" />
              </g>
            ))}
            <text x="98" y="186" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.62">Enteric Neural Plexus · Peristaltic Wave</text>
          </g>
        );
      case 'capillary-rbc':
        return (
          <g stroke="currentColor" fill="none">
            <path d="M 36 68 L 150 68 C 190 68 204 88 238 88 L 364 88" stroke="#E4DED2" strokeOpacity="0.65" strokeWidth="1.5" />
            <path d="M 36 156 L 150 156 C 190 156 204 136 238 136 L 364 136" stroke="#E4DED2" strokeOpacity="0.65" strokeWidth="1.5" />
            <ellipse cx="102" cy="112" rx="28" ry="18" stroke="#93C5FD" strokeWidth="2" />
            <ellipse cx="102" cy="112" rx="12" ry="6" stroke="#93C5FD" strokeOpacity="0.55" strokeWidth="1.2" />
            <path d="M 244 96 C 282 96 294 104 294 112 C 294 120 282 128 244 128 C 258 120 258 104 244 96 Z" fill="#1D4ED8" fillOpacity="0.25" stroke="#60A5FA" strokeWidth="2" />
            <text x="72" y="184" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.65">7.5 µm Disc  →  4 µm Capillary Fold</text>
          </g>
        );
      case 'plate-subduction':
        return (
          <g stroke="currentColor" fill="none">
            <line x1="36" y1="84" x2="364" y2="84" stroke="#60A5FA" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="3 3" />
            <path d="M 36 104 L 182 104 Q 218 106 244 148 L 272 192" stroke="#93C5FD" strokeWidth="2.4" />
            <path d="M 36 118 L 176 118 Q 204 120 228 156 L 252 192" stroke="#93C5FD" strokeOpacity="0.45" strokeWidth="1.3" />
            <path d="M 214 102 L 266 78 L 364 82 L 364 132 L 246 132 Z" fill="#1D4ED8" fillOpacity="0.14" stroke="#E4DED2" strokeOpacity="0.7" strokeWidth="1.4" />
            <text x="58" y="96" fill="#93C5FD" fontSize="9" fontFamily="monospace" stroke="none">Oceanic Plate</text>
            <text x="266" y="106" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.8">Continental Crust</text>
          </g>
        );
      case 'penicillin-dish':
        return (
          <g stroke="currentColor" fill="none">
            <circle cx="200" cy="112" r="78" stroke="#E4DED2" strokeOpacity="0.55" strokeWidth="1.5" />
            <circle cx="176" cy="96" r="14" fill="#3B82F6" fillOpacity="0.35" stroke="#93C5FD" strokeWidth="1.6" />
            <circle cx="176" cy="96" r="42" stroke="#60A5FA" strokeDasharray="4 4" strokeWidth="1.3" />
            {[
              [236, 86], [248, 114], [228, 144], [202, 162], [164, 160], [134, 138], [218, 66],
            ].map(([cx, cy], idx) => (
              <circle key={idx} cx={cx} cy={cy} r="3.5" fill="#E4DED2" fillOpacity="0.7" stroke="none" />
            ))}
            <text x="106" y="206" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.62">Penicillium Colony · Zone of Inhibition</text>
          </g>
        );
      case 'cmb-radiation':
        return (
          <g stroke="currentColor" fill="none">
            <ellipse cx="200" cy="112" rx="140" ry="72" stroke="#E4DED2" strokeOpacity="0.6" strokeWidth="1.4" />
            <ellipse cx="200" cy="112" rx="95" ry="72" stroke="#60A5FA" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="3 4" />
            <ellipse cx="200" cy="112" rx="46" ry="72" stroke="#60A5FA" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="3 4" />
            <line x1="60" y1="112" x2="340" y2="112" stroke="#E4DED2" strokeOpacity="0.35" strokeWidth="1" />
            <circle cx="152" cy="96" r="16" fill="#3B82F6" fillOpacity="0.22" stroke="#93C5FD" strokeWidth="1" />
            <circle cx="242" cy="126" r="20" fill="#60A5FA" fillOpacity="0.18" stroke="#E4DED2" strokeOpacity="0.55" strokeWidth="1" />
            <circle cx="212" cy="84" r="11" fill="#93C5FD" fillOpacity="0.25" stroke="none" />
            <text x="108" y="204" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.72">2.725 K Full-Sky Microwave Anisotropy</text>
          </g>
        );
      case 'venus-orbit':
        return (
          <g stroke="currentColor" fill="none">
            <circle cx="110" cy="112" r="20" fill="#E4DED2" fillOpacity="0.2" stroke="#E4DED2" strokeWidth="1.5" />
            <ellipse cx="200" cy="112" rx="126" ry="56" stroke="#60A5FA" strokeOpacity="0.55" strokeDasharray="4 4" strokeWidth="1.3" />
            <circle cx="288" cy="112" r="24" fill="#1D4ED8" fillOpacity="0.24" stroke="#93C5FD" strokeWidth="1.6" />
            <path d="M 274 96 A 20 20 0 1 0 302 96" stroke="#F8F6F1" strokeWidth="1.6" />
            <polyline points="274,102 274,95 281,96" stroke="#F8F6F1" strokeWidth="1.4" />
            <text x="86" y="196" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.72">Retrograde Spin (243d) · Orbit (225d)</text>
          </g>
        );
      case 'tardigrade':
        return (
          <g stroke="currentColor" fill="none">
            <rect x="66" y="76" width="116" height="68" rx="34" fill="#1D4ED8" fillOpacity="0.18" stroke="#93C5FD" strokeWidth="1.6" />
            {[86, 114, 142, 166].map((x) => (
              <line key={x} x1={x} y1="144" x2={x - 4} y2="158" stroke="#E4DED2" strokeWidth="2" strokeLinecap="round" />
            ))}
            <path d="M 196 110 L 236 110" stroke="#60A5FA" strokeWidth="1.5" strokeDasharray="3 3" />
            <rect x="252" y="84" width="76" height="52" rx="22" fill="#3B82F6" fillOpacity="0.26" stroke="#E4DED2" strokeWidth="1.6" />
            <text x="86" y="188" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.72">Active Aquatic  →  Vitrified Tun State</text>
          </g>
        );
      case 'bird-magnet':
        return (
          <g stroke="currentColor" fill="none">
            <path d="M 60 164 Q 140 54 200 112 T 340 60" stroke="#60A5FA" strokeWidth="1.5" strokeDasharray="4 3" />
            <path d="M 60 182 Q 140 82 200 132 T 340 86" stroke="#93C5FD" strokeOpacity="0.55" strokeWidth="1.2" />
            <line x1="60" y1="158" x2="340" y2="158" stroke="#E4DED2" strokeOpacity="0.45" strokeWidth="1" />
            <circle cx="200" cy="112" r="22" stroke="#E4DED2" strokeWidth="1.5" />
            <circle cx="200" cy="112" r="7" fill="#3B82F6" stroke="#F8F6F1" strokeWidth="1.2" />
            <text x="92" y="202" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.72">Geomagnetic Inclination · Cryptochrome 4</text>
          </g>
        );
      case 'glass-network':
        return (
          <g stroke="currentColor" fill="none">
            {/* Left ordered crystal */}
            {[72, 114, 156].map((x) =>
              [72, 114, 156].map((y) => (
                <circle key={`${x}-${y}`} cx={x} cy={y} r="4.5" fill="#93C5FD" stroke="none" />
              )),
            )}
            <path d="M 72 72 H 156 M 72 114 H 156 M 72 156 H 156 M 72 72 V 156 M 114 72 V 156 M 156 72 V 156" stroke="#60A5FA" strokeOpacity="0.6" strokeWidth="1.2" />
            {/* Right amorphous glass */}
            <polyline points="236,78 278,66 322,88 308,134 260,152 228,122 236,78" stroke="#E4DED2" strokeOpacity="0.7" strokeWidth="1.2" />
            <line x1="278" y1="66" x2="268" y2="112" stroke="#E4DED2" strokeOpacity="0.5" strokeWidth="1.2" />
            <line x1="268" y1="112" x2="308" y2="134" stroke="#E4DED2" strokeOpacity="0.5" strokeWidth="1.2" />
            {[
              [236, 78], [278, 66], [322, 88], [308, 134], [260, 152], [228, 122], [268, 112],
            ].map(([cx, cy], idx) => (
              <circle key={idx} cx={cx} cy={cy} r="4.5" fill="#F8F6F1" stroke="none" />
            ))}
            <text x="72" y="192" fill="#93C5FD" fontSize="9" fontFamily="monospace" stroke="none">Crystalline Quartz</text>
            <text x="230" y="192" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.75">Amorphous Glass</text>
          </g>
        );
      case 'olfactory-bulb':
        return (
          <g stroke="currentColor" fill="none">
            <path d="M 64 148 Q 130 148 168 112 Q 214 68 292 78" stroke="#93C5FD" strokeWidth="2.2" />
            <path d="M 168 112 Q 222 118 286 144" stroke="#60A5FA" strokeWidth="1.8" />
            <circle cx="168" cy="112" r="14" fill="#1D4ED8" fillOpacity="0.3" stroke="#93C5FD" strokeWidth="1.5" />
            <circle cx="292" cy="78" r="16" fill="#3B82F6" fillOpacity="0.2" stroke="#E4DED2" strokeWidth="1.4" />
            <circle cx="286" cy="144" r="16" fill="#3B82F6" fillOpacity="0.2" stroke="#E4DED2" strokeWidth="1.4" />
            <text x="266" y="54" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.8">Amygdala</text>
            <text x="256" y="176" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.8">Hippocampus</text>
            <text x="64" y="174" fill="#93C5FD" fontSize="9" fontFamily="monospace" stroke="none">Olfactory Bulb</text>
          </g>
        );
      default: {
        // Distinct category-matched editorial schematics so no fallback is ever generic
        if (categoryId === 'human-body') {
          return (
            <g stroke="currentColor" fill="none">
              <path d="M 48 118 H 120 L 138 78 L 158 148 L 176 96 L 194 118 H 264 L 282 86 L 302 142 L 320 118 H 356" stroke="#60A5FA" strokeWidth="2.2" strokeLinejoin="round" />
              <circle cx="200" cy="112" r="76" stroke="#E4DED2" strokeOpacity="0.2" strokeDasharray="3 4" />
              <text x="200" y="198" textAnchor="middle" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.72">Human Physiology · Bio-Signal Monograph</text>
            </g>
          );
        }
        if (categoryId === 'animals-wildlife') {
          return (
            <g stroke="currentColor" fill="none">
              <path d="M 96 156 Q 140 58 200 112 T 304 68" stroke="#93C5FD" strokeWidth="2" />
              <path d="M 96 68 Q 140 166 200 112 T 304 156" stroke="#E4DED2" strokeOpacity="0.55" strokeWidth="1.6" />
              {[124, 162, 200, 238, 276].map((x) => (
                <line key={x} x1={x} y1="86" x2={x} y2="138" stroke="#60A5FA" strokeOpacity="0.5" strokeWidth="1.2" />
              ))}
              <text x="200" y="198" textAnchor="middle" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.72">Evolutionary Biology · Adaptation Plate</text>
            </g>
          );
        }
        if (categoryId === 'nature-earth') {
          return (
            <g stroke="currentColor" fill="none">
              <path d="M 44 156 Q 124 88 200 124 T 356 96" stroke="#93C5FD" strokeWidth="2" />
              <path d="M 44 134 Q 134 62 214 102 T 356 76" stroke="#E4DED2" strokeOpacity="0.55" strokeWidth="1.3" />
              <path d="M 44 176 Q 144 118 228 148 T 356 122" stroke="#60A5FA" strokeOpacity="0.5" strokeWidth="1.3" />
              <text x="200" y="202" textAnchor="middle" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.72">Earth Systems · Topographic Contours</text>
            </g>
          );
        }
        if (categoryId === 'physics-chemistry') {
          return (
            <g stroke="currentColor" fill="none">
              <polygon points="200,52 252,82 252,142 200,172 148,142 148,82" stroke="#93C5FD" strokeWidth="1.8" />
              <polygon points="200,76 232,94 232,130 200,148 168,130 168,94" stroke="#E4DED2" strokeOpacity="0.55" strokeDasharray="3 3" strokeWidth="1.2" />
              <circle cx="200" cy="112" r="8" fill="#3B82F6" stroke="none" />
              <text x="200" y="200" textAnchor="middle" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.72">Molecular & Physical Symmetry</text>
            </g>
          );
        }
        if (categoryId === 'tech-inventions') {
          return (
            <g stroke="currentColor" fill="none">
              <rect x="136" y="64" width="128" height="96" rx="6" stroke="#93C5FD" strokeWidth="1.6" />
              <rect x="166" y="88" width="68" height="48" rx="3" fill="#1D4ED8" fillOpacity="0.22" stroke="#E4DED2" strokeOpacity="0.7" strokeWidth="1.2" />
              {[84, 112, 140].map((y) => (
                <g key={y}>
                  <line x1="96" y1={y} x2="136" y2={y} stroke="#60A5FA" strokeWidth="1.5" />
                  <line x1="264" y1={y} x2="304" y2={y} stroke="#60A5FA" strokeWidth="1.5" />
                </g>
              ))}
              <text x="200" y="198" textAnchor="middle" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.72">Applied Engineering Schematic</text>
            </g>
          );
        }
        if (categoryId === 'psychology-brain') {
          return (
            <g stroke="currentColor" fill="none">
              <circle cx="136" cy="112" r="24" stroke="#93C5FD" strokeWidth="1.6" />
              <circle cx="264" cy="84" r="20" stroke="#E4DED2" strokeOpacity="0.7" strokeWidth="1.5" />
              <circle cx="264" cy="144" r="20" stroke="#E4DED2" strokeOpacity="0.7" strokeWidth="1.5" />
              <line x1="158" y1="104" x2="244" y2="86" stroke="#60A5FA" strokeWidth="1.6" />
              <line x1="158" y1="120" x2="244" y2="140" stroke="#60A5FA" strokeWidth="1.6" />
              <line x1="264" y1="104" x2="264" y2="124" stroke="#93C5FD" strokeDasharray="3 3" strokeWidth="1.3" />
              <text x="200" y="198" textAnchor="middle" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.72">Cognitive & Neural Pathways</text>
            </g>
          );
        }
        if (categoryId === 'history-science') {
          return (
            <g stroke="currentColor" fill="none">
              <circle cx="200" cy="112" r="68" stroke="#E4DED2" strokeOpacity="0.65" strokeWidth="1.5" />
              <line x1="120" y1="112" x2="280" y2="112" stroke="#60A5FA" strokeOpacity="0.55" strokeWidth="1.2" />
              <line x1="200" y1="36" x2="200" y2="188" stroke="#60A5FA" strokeOpacity="0.55" strokeWidth="1.2" />
              <line x1="146" y1="162" x2="254" y2="62" stroke="#93C5FD" strokeWidth="1.8" />
              <circle cx="200" cy="112" r="5" fill="#F8F6F1" stroke="none" />
              <text x="200" y="204" textAnchor="middle" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.72">Archival Instrument Plate</text>
            </g>
          );
        }
        return (
          <g stroke="currentColor" fill="none">
            <circle cx="200" cy="112" r="72" stroke="#E4DED2" strokeOpacity="0.3" strokeWidth="1.1" />
            <circle cx="200" cy="112" r="48" stroke="#3B82F6" strokeOpacity="0.75" strokeWidth="1.4" strokeDasharray="4 4" />
            <ellipse cx="200" cy="112" rx="92" ry="30" transform="rotate(-22 200 112)" stroke="#93C5FD" strokeWidth="1.5" />
            <ellipse cx="200" cy="112" rx="92" ry="30" transform="rotate(22 200 112)" stroke="#E4DED2" strokeOpacity="0.55" strokeWidth="1.1" />
            <circle cx="200" cy="112" r="7" fill="#3B82F6" stroke="none" />
            <circle cx="272" cy="84" r="3.5" fill="#F8F6F1" stroke="none" />
            <circle cx="132" cy="142" r="3.5" fill="#93C5FD" stroke="none" />
            <text x="200" y="202" textAnchor="middle" fill="#E4DED2" fontSize="9" fontFamily="monospace" stroke="none" opacity="0.72">
              Astrophysics · Orbital Diagram
            </text>
          </g>
        );
      }
    }
  };

  return (
    <div
      role="img"
      aria-label={title}
      className={`relative overflow-hidden bg-[#141E2E] text-[#E4DED2] flex items-center justify-center ${className}`}
    >
      <div
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(228,222,210,0.4) 1px, transparent 0)',
          backgroundSize: '20px 20px',
        }}
      />
      <svg viewBox="0 0 400 225" className="relative z-10 w-full h-full">
        {renderArtwork()}
      </svg>
    </div>
  );
};
