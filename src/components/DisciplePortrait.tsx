import { useId } from 'react';
import {
  ACCENT_PALETTES,
  BG_PALETTES,
  HAIR_PALETTES,
  ROBE_PALETTES,
  SKIN_PALETTES,
  createDeterministicPortrait,
} from '../cultivation/portrait';
import { DiscipleClass, PortraitDNA, RealmIndex } from '../cultivation/types';

interface DisciplePortraitProps {
  name: string;
  gender: '男' | '女';
  classType?: DiscipleClass;
  portrait?: PortraitDNA;
  realm?: RealmIndex;
  isPatriarch?: boolean;
  className?: string;
}

const FACE_PATHS = [
  // 0: 瓜子脸 (slender tapered oval)
  'M39,46 C39,30 81,30 81,46 C81,64 75,78 60,84 C45,78 39,64 39,46 Z',
  // 1: 鹅蛋脸 (classic soft oval)
  'M38,48 C38,29 82,29 82,48 C82,66 74,81 60,83 C46,81 38,66 38,48 Z',
  // 2: 剑眉方颐 (defined noble jaw)
  'M38,46 C38,30 82,30 82,46 L80,68 C78,77 70,82 60,84 C50,82 42,77 40,68 Z',
  // 3: 清瘦俊逸 (graceful elongated)
  'M40,45 C40,28 80,28 80,45 C80,65 73,80 60,85 C47,80 40,65 40,45 Z',
];

export function DisciplePortrait({
  name,
  gender,
  classType,
  portrait,
  realm = 0,
  isPatriarch = false,
  className = 'w-full h-full',
}: DisciplePortraitProps) {
  const uid = useId().replace(/:/g, '');
  const dna = portrait ?? createDeterministicPortrait(name, gender, classType);

  const skin = SKIN_PALETTES[dna.skinTone % SKIN_PALETTES.length];
  const hair = HAIR_PALETTES[dna.hairColor % HAIR_PALETTES.length];
  const robe = ROBE_PALETTES[dna.primaryColor % ROBE_PALETTES.length];
  const accent = ACCENT_PALETTES[dna.accentColor % ACCENT_PALETTES.length];
  const bg = BG_PALETTES[dna.bgPattern % BG_PALETTES.length];

  const isFemale = gender === '女';
  const showHalo = isPatriarch || realm >= 3 || dna.accessory === 5;
  const showSwordBack = !isPatriarch && (dna.accessory === 3 || (classType === 'sword' && dna.accessory === 0));
  const facePath = FACE_PATHS[dna.faceShape % FACE_PATHS.length];

  return (
    <svg
      viewBox="0 0 120 156"
      role="img"
      aria-label={`${name} 立绘`}
      className={`block select-none ${className}`}
      preserveAspectRatio="xMidYMin slice"
    >
      <defs>
        <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={bg.top} />
          <stop offset="100%" stopColor={bg.bottom} />
        </linearGradient>
        <linearGradient id={`robe-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={robe.light} />
          <stop offset="48%" stopColor={robe.main} />
          <stop offset="100%" stopColor={robe.dark} />
        </linearGradient>
        <radialGradient id={`halo-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F5DC9B" stopOpacity="0.45" />
          <stop offset="70%" stopColor="#DFBA69" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#DFBA69" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* LAYER 1: Ink-Wash Scenic Backdrop */}
      <rect width="120" height="156" fill={`url(#bg-${uid})`} />

      {dna.bgPattern % 5 === 0 && (
        <g opacity="0.34">
          <path d="M-4,112 Q24,78 52,98 T124,88 L124,156 L-4,156 Z" fill={bg.mist} />
          <path d="M-4,126 Q38,96 74,112 T124,106 L124,156 L-4,156 Z" fill={bg.accent} opacity="0.45" />
        </g>
      )}
      {dna.bgPattern % 5 === 1 && (
        <g opacity="0.35">
          <circle cx="94" cy="30" r="15" fill="#F8F1DD" />
          <path d="M-4,108 Q36,88 76,102 T124,94 L124,156 L-4,156 Z" fill={bg.mist} />
        </g>
      )}
      {dna.bgPattern % 5 === 2 && (
        <g opacity="0.36">
          <path d="M8,36 Q22,28 36,34 Q48,26 62,34" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
          <path d="M68,26 Q84,18 98,26 Q108,22 118,28" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M-4,116 Q42,92 84,108 T124,98 L124,156 L-4,156 Z" fill={bg.mist} />
        </g>
      )}
      {dna.bgPattern % 5 === 3 && (
        <g opacity="0.42">
          <path d="M120,16 Q96,30 80,26 Q68,24 58,34" fill="none" stroke="#57403B" strokeWidth="1.6" />
          <circle cx="98" cy="24" r="2.8" fill="#C44C42" />
          <circle cx="84" cy="27" r="2.3" fill="#D4665C" />
          <circle cx="71" cy="29" r="2.2" fill="#C44C42" />
          <circle cx="24" cy="40" r="1.4" fill="#FFFFFF" />
          <circle cx="18" cy="64" r="1.1" fill="#FFFFFF" />
        </g>
      )}
      {dna.bgPattern % 5 === 4 && (
        <g opacity="0.32" stroke={bg.accent} fill={bg.accent}>
          <line x1="16" y1="0" x2="14" y2="120" strokeWidth="2.4" />
          <line x1="106" y1="0" x2="108" y2="112" strokeWidth="2" />
          <ellipse cx="22" cy="24" rx="7" ry="2" transform="rotate(-24 22 24)" />
          <ellipse cx="21" cy="44" rx="6" ry="1.8" transform="rotate(18 21 44)" />
          <ellipse cx="99" cy="34" rx="7" ry="2" transform="rotate(24 99 34)" />
        </g>
      )}

      {/* Immortal / Patriarch Halo */}
      {showHalo && (
        <g>
          <circle cx="60" cy="58" r="40" fill={`url(#halo-${uid})`} />
          <circle
            cx="60"
            cy="58"
            r="34"
            fill="none"
            stroke={isPatriarch ? '#DFBA69' : accent.color}
            strokeWidth={isPatriarch ? '1.6' : '1.1'}
            strokeDasharray={isPatriarch ? 'none' : '4 3'}
            opacity="0.72"
          />
        </g>
      )}

      {/* Optional Back Sword Hilt */}
      {showSwordBack && (
        <g transform="rotate(26 86 72)">
          <rect x="85" y="18" width="5" height="62" rx="1.5" fill="#2A3439" />
          <rect x="83" y="34" width="9" height="4" rx="1" fill="#DFBA69" />
          <rect x="86" y="21" width="3" height="13" fill="#B5332A" />
          <circle cx="87.5" cy="18" r="3" fill="#DFBA69" />
        </g>
      )}

      {/* LAYER 2: Back Hair Silhouette */}
      {isFemale ? (
        <g fill={hair.main}>
          {/* Female hairStyle 0: 长发飘逸 */}
          {dna.hairStyle % 8 === 0 && (
            <path d="M31,48 C27,76 24,116 20,148 L100,148 C96,116 93,76 89,48 C86,20 34,20 31,48 Z" />
          )}
          {/* Female hairStyle 1: 双环仙髻 */}
          {dna.hairStyle % 8 === 1 && (
            <>
              <circle cx="31" cy="36" r="12" />
              <circle cx="89" cy="36" r="12" />
              <circle cx="31" cy="36" r="6" fill="none" stroke={accent.color} strokeWidth="1.6" />
              <circle cx="89" cy="36" r="6" fill="none" stroke={accent.color} strokeWidth="1.6" />
              <path d="M34,54 C30,84 28,118 26,144 L94,144 C92,118 90,84 86,54 Z" />
            </>
          )}
          {/* Female hairStyle 2: 高盘飞仙髻 + 飘带 */}
          {dna.hairStyle % 8 === 2 && (
            <>
              <ellipse cx="60" cy="19" rx="15" ry="11" />
              <path d="M48,22 Q24,42 18,76" fill="none" stroke={accent.color} strokeWidth="2.4" />
              <path d="M72,22 Q96,42 102,76" fill="none" stroke={accent.color} strokeWidth="2.4" />
              <path d="M35,54 C33,82 32,110 34,132 L86,132 C88,110 87,82 85,54 Z" />
            </>
          )}
          {/* Female hairStyle 3: 垂肩双辫 */}
          {dna.hairStyle % 8 === 3 && (
            <>
              <path d="M33,48 C30,68 30,88 33,104 L87,104 C90,88 90,68 87,48 Z" />
              <path d="M36,78 C31,94 34,116 30,136" fill="none" stroke={hair.main} strokeWidth="9" strokeLinecap="round" />
              <path d="M84,78 C89,94 86,116 90,136" fill="none" stroke={hair.main} strokeWidth="9" strokeLinecap="round" />
              <circle cx="31" cy="134" r="3" fill={accent.color} />
              <circle cx="89" cy="134" r="3" fill={accent.color} />
            </>
          )}
          {/* Female hairStyle 4: 偏髻挽发 */}
          {dna.hairStyle % 8 === 4 && (
            <>
              <circle cx="84" cy="30" r="13" />
              <line x1="72" y1="22" x2="98" y2="38" stroke={accent.color} strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="99" cy="38.5" r="2.6" fill="#C24136" />
              <path d="M34,50 C31,78 30,112 28,144 L90,144 C88,112 88,78 86,50 Z" />
            </>
          )}
          {/* Female hairStyle 5: 飒爽高马尾 */}
          {dna.hairStyle % 8 === 5 && (
            <>
              <path d="M60,16 C82,14 98,38 96,86 C94,106 86,120 78,128 C82,96 80,60 60,36 Z" />
              <rect x="52" y="18" width="16" height="5" rx="2" fill={accent.color} />
            </>
          )}
          {/* Female hairStyle 6: 温婉半束发 */}
          {dna.hairStyle % 8 === 6 && (
            <>
              <ellipse cx="60" cy="24" rx="13" ry="8" />
              <path d="M30,46 C26,78 24,116 22,148 L98,148 C96,116 94,78 90,46 Z" />
            </>
          )}
          {/* Female hairStyle 7: 仙宫流云髻 */}
          {dna.hairStyle % 8 === 7 && (
            <>
              <path d="M40,26 C40,12 80,12 80,26 C88,30 88,46 80,50 L40,50 C32,46 32,30 40,26 Z" />
              <path d="M44,18 L60,11 L76,18" fill="none" stroke={accent.color} strokeWidth="2.2" />
              <circle cx="60" cy="11" r="2.6" fill={accent.color} />
              <path d="M35,52 C33,82 32,118 30,146 L90,146 C88,118 87,82 85,52 Z" />
            </>
          )}
        </g>
      ) : (
        <g fill={hair.main}>
          {/* Male hairStyle 0: 束发玉冠 */}
          {dna.hairStyle % 8 === 0 && (
            <>
              <ellipse cx="60" cy="21" rx="10" ry="9" />
              <rect x="52" y="17" width="16" height="8" rx="2" fill={accent.color} />
              <line x1="45" y1="21" x2="75" y2="21" stroke="#F4EFE4" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M35,52 C33,78 33,108 32,134 L88,134 C87,108 87,78 85,52 Z" />
            </>
          )}
          {/* Male hairStyle 1: 剑客高马尾 */}
          {dna.hairStyle % 8 === 1 && (
            <>
              <path d="M60,16 C84,18 96,46 92,98 C86,78 82,52 60,34 Z" />
              <path d="M66,22 Q86,32 95,54" fill="none" stroke={accent.color} strokeWidth="2.4" strokeLinecap="round" />
              <ellipse cx="60" cy="21" rx="9" ry="7" />
            </>
          )}
          {/* Male hairStyle 2: 散墨长发 */}
          {dna.hairStyle % 8 === 2 && (
            <path d="M31,46 C26,78 24,116 24,146 L96,146 C96,116 94,78 89,46 C86,20 34,20 31,46 Z" />
          )}
          {/* Male hairStyle 3: 古风道髻木簪 */}
          {dna.hairStyle % 8 === 3 && (
            <>
              <circle cx="60" cy="19" r="9.5" />
              <line x1="44" y1="19" x2="76" y2="19" stroke="#8C6239" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M36,54 C35,74 35,94 36,114 L84,114 C85,94 85,74 84,54 Z" />
            </>
          )}
          {/* Male hairStyle 4: 利落束冠短披 */}
          {dna.hairStyle % 8 === 4 && (
            <>
              <path d="M51,24 L55,12 L60,16 L65,12 L69,24 Z" fill={accent.color} />
              <path d="M35,52 C34,70 35,88 37,104 L83,104 C85,88 86,70 85,52 Z" />
            </>
          )}
          {/* Male hairStyle 5: 狂放凌乱墨发 */}
          {dna.hairStyle % 8 === 5 && (
            <path d="M30,48 L22,74 L30,86 L24,118 L38,116 L36,138 L84,138 L82,116 L96,118 L90,86 L98,74 L90,48 C88,20 32,20 30,48 Z" />
          )}
          {/* Male hairStyle 6: 儒雅半披发 */}
          {dna.hairStyle % 8 === 6 && (
            <>
              <ellipse cx="60" cy="22" rx="10" ry="7" />
              <path d="M33,48 C30,78 30,112 28,142 L92,142 C90,112 90,78 87,48 Z" />
            </>
          )}
          {/* Male hairStyle 7: 仙门金冠束发 */}
          {dna.hairStyle % 8 === 7 && (
            <>
              <path d="M49,25 L52,11 L60,15 L68,11 L71,25 Z" fill="#DFBA69" stroke="#8F6920" strokeWidth="1" />
              <circle cx="60" cy="18" r="2.2" fill="#B5332A" />
              <path d="M34,52 C32,82 32,114 31,142 L89,142 C88,114 88,82 86,52 Z" />
            </>
          )}
        </g>
      )}

      {/* LAYER 3: Neck, Shoulders & Xianxia Robes (6 distinct silhouettes) */}
      <g>
        {/* Neck */}
        <rect x="51" y="76" width="18" height="24" rx="7" fill={skin.base} />
        <path d="M51,78 Q60,88 69,78 L69,85 Q60,92 51,85 Z" fill={skin.shade} opacity="0.7" />

        {/* Robe Base Body */}
        <path
          d="M12,156 C14,122 26,102 46,96 L60,104 L74,96 C94,102 106,122 108,156 Z"
          fill={`url(#robe-${uid})`}
          stroke={robe.dark}
          strokeWidth="1.2"
        />

        {/* Style 0: 交领广袖道袍 */}
        {dna.robeStyle % 6 === 0 && (
          <g>
            <path d="M45,96 L64,130 L42,156 L53,156 L72,124 L75,96" fill="none" stroke={accent.color} strokeWidth="5" strokeLinejoin="round" />
            <path d="M48,96 L60,114 L72,96 Z" fill="#F4EFE4" />
            <path d="M42,138 Q60,144 78,138" fill="none" stroke={accent.color} strokeWidth="4" />
          </g>
        )}

        {/* Style 1: 束腰劲装剑服 */}
        {dna.robeStyle % 6 === 1 && (
          <g>
            <path d="M42,97 L60,124 L78,97" fill="none" stroke={accent.color} strokeWidth="4.2" />
            <path d="M47,96 L60,115 L73,96 Z" fill={robe.dark} />
            <path d="M26,107 L44,100 L42,112 L22,118 Z" fill={robe.dark} stroke={accent.color} strokeWidth="1.2" />
            <path d="M94,107 L76,100 L78,112 L98,118 Z" fill={robe.dark} stroke={accent.color} strokeWidth="1.2" />
            <rect x="40" y="136" width="40" height="7" rx="2" fill={accent.dark} />
            <rect x="55" y="134" width="10" height="11" rx="2" fill={accent.color} />
          </g>
        )}

        {/* Style 2: 华纹披帛仙裙 */}
        {dna.robeStyle % 6 === 2 && (
          <g>
            <path d="M46,96 Q60,114 74,96 L68,120 L52,120 Z" fill="#FAF6EC" opacity="0.9" />
            <path d="M43,97 L60,126 L77,97" fill="none" stroke={accent.color} strokeWidth="3.2" />
            {/* Flowing celestial silk scarf (披帛) */}
            <path
              d="M16,136 C26,104 42,118 60,122 C78,118 94,104 104,136"
              fill="none"
              stroke={accent.color}
              strokeWidth="5.5"
              strokeLinecap="round"
              opacity="0.88"
            />
            <path
              d="M16,136 C26,104 42,118 60,122 C78,118 94,104 104,136"
              fill="none"
              stroke="#FFFBF0"
              strokeWidth="1.4"
              strokeLinecap="round"
              opacity="0.65"
            />
          </g>
        )}

        {/* Style 3: 护肩玄甲战袍 */}
        {dna.robeStyle % 6 === 3 && (
          <g>
            <rect x="48" y="92" width="24" height="10" rx="3" fill={robe.dark} stroke={accent.color} strokeWidth="1.4" />
            <path d="M18,116 Q32,96 47,99 L44,116 Q30,118 18,116 Z" fill={robe.dark} stroke={accent.color} strokeWidth="1.6" />
            <path d="M102,116 Q88,96 73,99 L76,116 Q90,118 102,116 Z" fill={robe.dark} stroke={accent.color} strokeWidth="1.6" />
            <circle cx="60" cy="116" r="7" fill={accent.dark} stroke={accent.color} strokeWidth="1.6" />
            <circle cx="60" cy="116" r="3" fill={accent.color} />
          </g>
        )}

        {/* Style 4: 药师青襟长衫 */}
        {dna.robeStyle % 6 === 4 && (
          <g>
            <path d="M46,96 L72,126 L70,156" fill="none" stroke={accent.color} strokeWidth="4.2" />
            <path d="M48,96 L60,112 L72,96 Z" fill="#F2ECE0" />
            <circle cx="69" cy="124" r="2.2" fill="#F2ECE0" />
            <circle cx="71" cy="134" r="2.2" fill="#F2ECE0" />
            <circle cx="71" cy="144" r="2.2" fill="#F2ECE0" />
          </g>
        )}

        {/* Style 5: 鹤氅大袖法袍 */}
        {dna.robeStyle % 6 === 5 && (
          <g>
            <path d="M42,88 L47,104 L60,118 L73,104 L78,88 L71,95 L60,104 L49,95 Z" fill={robe.dark} stroke={accent.color} strokeWidth="1.6" />
            <path d="M46,98 L60,126 L74,98" fill="none" stroke={accent.color} strokeWidth="4.5" />
            <path d="M51,128 L60,156 L69,128" fill="none" stroke={accent.color} strokeWidth="2.5" opacity="0.85" />
            <circle cx="60" cy="124" r="4" fill={accent.color} />
          </g>
        )}

        {/* Optional Jade Tassel Pendant (accessory === 2) */}
        {dna.accessory === 2 && (
          <g>
            <circle cx="60" cy="114" r="3.4" fill="#4EA08A" stroke="#DFBA69" strokeWidth="1" />
            <line x1="60" y1="118" x2="60" y2="128" stroke="#C24136" strokeWidth="1.6" />
          </g>
        )}
      </g>

      {/* LAYER 4: Ears & Face */}
      <g>
        <ellipse cx="38" cy="58" rx="4.2" ry="6.5" fill={skin.base} stroke={skin.shade} strokeWidth="1" />
        <ellipse cx="82" cy="58" rx="4.2" ry="6.5" fill={skin.base} stroke={skin.shade} strokeWidth="1" />

        {/* Earrings for female or accessory 6 */}
        {(dna.accessory === 6 || (isFemale && dna.accessory === 2)) && (
          <g fill={accent.color}>
            <circle cx="37.5" cy="65.5" r="2.1" />
            <circle cx="82.5" cy="65.5" r="2.1" />
            <line x1="37.5" y1="67" x2="37.5" y2="73" stroke={accent.color} strokeWidth="1.2" />
            <line x1="82.5" y1="67" x2="82.5" y2="73" stroke={accent.color} strokeWidth="1.2" />
          </g>
        )}

        {/* Head shape */}
        <path d={facePath} fill={skin.base} stroke="#3B2E26" strokeWidth="1" strokeOpacity="0.28" />

        {/* Soft blush */}
        <ellipse
          cx="47"
          cy="64"
          rx="4.8"
          ry="2.3"
          fill={skin.blush}
          opacity={isFemale ? '0.32' : '0.14'}
        />
        <ellipse
          cx="73"
          cy="64"
          rx="4.8"
          ry="2.3"
          fill={skin.blush}
          opacity={isFemale ? '0.32' : '0.14'}
        />
      </g>

      {/* LAYER 5: Eyes, Eyebrows, Nose, Mouth */}
      <g>
        {/* Eyebrows & Eyes (6 styles) */}
        {dna.eyeStyle % 6 === 0 && (
          /* 0: 丹凤眼 */
          <g>
            <path d="M44,50 Q50,47 55,49" fill="none" stroke={hair.main} strokeWidth={isFemale ? '1.3' : '1.9'} strokeLinecap="round" />
            <path d="M65,49 Q70,47 76,50" fill="none" stroke={hair.main} strokeWidth={isFemale ? '1.3' : '1.9'} strokeLinecap="round" />
            <path d="M44,56 Q49.5,53 54.5,56.5 Q49.5,58.5 44,56 Z" fill="#FFFFFF" />
            <path d="M65.5,56.5 Q70.5,53 76,56 Q70.5,58.5 65.5,56.5 Z" fill="#FFFFFF" />
            <circle cx="49.5" cy="56" r="2.2" fill="#231F1D" />
            <circle cx="70.5" cy="56" r="2.2" fill="#231F1D" />
            <circle cx="48.8" cy="55.2" r="0.7" fill="#FFFFFF" />
            <circle cx="69.8" cy="55.2" r="0.7" fill="#FFFFFF" />
            <path d="M43,55.2 Q49.5,52.2 55,56.5" fill="none" stroke="#1F1B18" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M65,56.5 Q70.5,52.2 77,55.2" fill="none" stroke="#1F1B18" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        )}

        {dna.eyeStyle % 6 === 1 && (
          /* 1: 剑眉星目 */
          <g>
            <path d="M43,50 L55,47.5" fill="none" stroke={hair.main} strokeWidth="2.1" strokeLinecap="round" />
            <path d="M65,47.5 L77,50" fill="none" stroke={hair.main} strokeWidth="2.1" strokeLinecap="round" />
            <ellipse cx="49.5" cy="56" rx="4.5" ry="2.7" fill="#FFFFFF" />
            <ellipse cx="70.5" cy="56" rx="4.5" ry="2.7" fill="#FFFFFF" />
            <circle cx="49.5" cy="56" r="2.5" fill="#1D2228" />
            <circle cx="70.5" cy="56" r="2.5" fill="#1D2228" />
            <circle cx="48.6" cy="55" r="0.9" fill="#FFFFFF" />
            <circle cx="69.6" cy="55" r="0.9" fill="#FFFFFF" />
            <path d="M44.5,54.8 Q49.5,52.6 54.5,55" fill="none" stroke="#1C1917" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M65.5,55 Q70.5,52.6 75.5,54.8" fill="none" stroke="#1C1917" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        )}

        {dna.eyeStyle % 6 === 2 && (
          /* 2: 杏眸含春 */
          <g>
            <path d="M44,49.5 Q49.5,47 55,49.5" fill="none" stroke={hair.main} strokeWidth="1.4" strokeLinecap="round" />
            <path d="M65,49.5 Q70.5,47 76,49.5" fill="none" stroke={hair.main} strokeWidth="1.4" strokeLinecap="round" />
            <ellipse cx="49.5" cy="56.2" rx="4.4" ry="3.2" fill="#FFFFFF" />
            <ellipse cx="70.5" cy="56.2" rx="4.4" ry="3.2" fill="#FFFFFF" />
            <circle cx="49.5" cy="56.4" r="2.7" fill="#2A2320" />
            <circle cx="70.5" cy="56.4" r="2.7" fill="#2A2320" />
            <circle cx="48.4" cy="55.2" r="1" fill="#FFFFFF" />
            <circle cx="69.4" cy="55.2" r="1" fill="#FFFFFF" />
            <path d="M44.5,55 Q49.5,52.2 54.5,55.2" fill="none" stroke="#1C1917" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M65.5,55.2 Q70.5,52.2 75.5,55" fill="none" stroke="#1C1917" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        )}

        {dna.eyeStyle % 6 === 3 && (
          /* 3: 狭长冷眸 */
          <g>
            <path d="M44,50 L55,49.2" fill="none" stroke={hair.main} strokeWidth="1.6" strokeLinecap="round" />
            <path d="M65,49.2 L76,50" fill="none" stroke={hair.main} strokeWidth="1.6" strokeLinecap="round" />
            <path d="M44,56 Q49.5,54.2 55,56 Q49.5,57.8 44,56 Z" fill="#FFFFFF" />
            <path d="M65,56 Q70.5,54.2 76,56 Q70.5,57.8 65,56 Z" fill="#FFFFFF" />
            <circle cx="49.8" cy="56" r="1.9" fill="#1F2830" />
            <circle cx="70.2" cy="56" r="1.9" fill="#1F2830" />
            <path d="M43.5,55.8 Q49.5,53.6 55.2,56" fill="none" stroke="#1B1917" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M64.8,56 Q70.5,53.6 76.5,55.8" fill="none" stroke="#1B1917" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        )}

        {dna.eyeStyle % 6 === 4 && (
          /* 4: 温和圆眸 */
          <g>
            <path d="M44,49.5 Q49.5,47.5 54.5,50" fill="none" stroke={hair.main} strokeWidth="1.5" strokeLinecap="round" />
            <path d="M65.5,50 Q70.5,47.5 76,49.5" fill="none" stroke={hair.main} strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="49.5" cy="56.2" r="3" fill="#25201D" />
            <circle cx="70.5" cy="56.2" r="3" fill="#25201D" />
            <circle cx="48.5" cy="55.1" r="1" fill="#FFFFFF" />
            <circle cx="69.5" cy="55.1" r="1" fill="#FFFFFF" />
          </g>
        )}

        {dna.eyeStyle % 6 === 5 && (
          /* 5: 凌厉鹰目 */
          <g>
            <path d="M43,48.5 L55.5,50.5" fill="none" stroke={hair.main} strokeWidth="2.2" strokeLinecap="round" />
            <path d="M64.5,50.5 L77,48.5" fill="none" stroke={hair.main} strokeWidth="2.2" strokeLinecap="round" />
            <path d="M44,55.4 L55,56.6 Q49.5,59 44,55.4 Z" fill="#FFFFFF" />
            <path d="M65,56.6 L76,55.4 Q70.5,59 65,56.6 Z" fill="#FFFFFF" />
            <circle cx="49.8" cy="56.3" r="2.1" fill="#231D1A" />
            <circle cx="70.2" cy="56.3" r="2.1" fill="#231D1A" />
            <circle cx="49.2" cy="55.5" r="0.7" fill="#FFFFFF" />
            <circle cx="69.6" cy="55.5" r="0.7" fill="#FFFFFF" />
            <path d="M43.5,55.2 L55.2,56.4" fill="none" stroke="#181512" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M64.8,56.4 L76.5,55.2" fill="none" stroke="#181512" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        )}

        {/* Minimalist ink nose */}
        <path d="M59.6,58 L58.6,64.2 Q60,65.2 61.4,64.4" fill="none" stroke={skin.shade} strokeWidth="1.3" strokeLinecap="round" />

        {/* Mouth (4 styles) */}
        {dna.mouthStyle % 4 === 0 && (
          <path d="M55.5,71.2 Q60,74.2 64.5,71.2" fill="none" stroke={isFemale ? '#B8524C' : '#8A4F46'} strokeWidth="1.5" strokeLinecap="round" />
        )}
        {dna.mouthStyle % 4 === 1 && (
          <path d="M56,72 Q60,72.4 64,72" fill="none" stroke={isFemale ? '#AD4B47' : '#7D4A42'} strokeWidth="1.5" strokeLinecap="round" />
        )}
        {dna.mouthStyle % 4 === 2 && (
          <path d="M55.5,72.5 Q60,71 64.5,72.5" fill="none" stroke={isFemale ? '#B04E49' : '#7A463E'} strokeWidth="1.5" strokeLinecap="round" />
        )}
        {dna.mouthStyle % 4 === 3 && (
          <path d="M56.5,71.6 Q60,73.8 63.5,71.6 Q60,70.5 56.5,71.6 Z" fill={isFemale ? '#C95D56' : '#96584E'} opacity="0.88" />
        )}
      </g>

      {/* LAYER 6: Forehead Marks & Headband Accessories */}
      {dna.accessory === 1 && (
        /* 眉心朱砂花钿 */
        <path d="M60,42.5 C61.5,45 62,46.8 60,48.5 C58,46.8 58.5,45 60,42.5 Z" fill="#B5332A" />
      )}
      {dna.accessory === 4 && (
        /* 宗门抹额 */
        <g>
          <path d="M38,42 Q60,38.5 82,42 L82,45.5 Q60,42 38,45.5 Z" fill={accent.color} opacity="0.92" />
          <circle cx="60" cy="42.2" r="2.3" fill="#FAF6EC" stroke={accent.dark} strokeWidth="0.8" />
        </g>
      )}

      {/* LAYER 7: Front Hair, Bangs & Side Locks */}
      <g fill={hair.main}>
        {/* Hair Crown Base */}
        <path d="M36,49 C35,25 85,25 84,49 C80,35 72,33 60,33 C48,33 40,35 36,49 Z" />

        {/* Hair highlights */}
        <path d="M44,34 Q60,29 76,34" fill="none" stroke={hair.highlight} strokeWidth="2.2" strokeLinecap="round" opacity="0.65" />

        {/* Bangs variations by hairStyle % 4 */}
        {dna.hairStyle % 4 === 0 && (
          /* 中分龙须刘海 */
          <>
            <path d="M60,31 C53,36 44,44 37,52 C38,40 46,31 60,31 Z" />
            <path d="M60,31 C67,36 76,44 83,52 C82,40 74,31 60,31 Z" />
            <path d="M37,48 C35,64 36,80 39,92 C40,78 40,62 40,48 Z" />
            <path d="M83,48 C85,64 84,80 81,92 C80,78 80,62 80,48 Z" />
          </>
        )}
        {dna.hairStyle % 4 === 1 && (
          /* 斜分剑意刘海 */
          <>
            <path d="M40,34 C54,32 68,36 82,48 C70,42 54,43 40,49 Z" />
            <path d="M37,46 C35,62 36,76 38,88 L41,82 C40,68 40,56 41,46 Z" />
            <path d="M83,46 C85,60 84,74 82,84 L79,78 C80,66 80,55 79,46 Z" />
          </>
        )}
        {dna.hairStyle % 4 === 2 && (
          /* 轻盈碎刘海 */
          <>
            <path d="M39,44 L45,35 L49,45 L55,34 L60,46 L65,34 L71,45 L75,35 L81,44 C78,30 42,30 39,44 Z" />
            <path d="M36,46 C34,66 36,84 40,96 C40,80 39,64 40,47 Z" />
            <path d="M84,46 C86,66 84,84 80,96 C80,80 81,64 80,47 Z" />
          </>
        )}
        {dna.hairStyle % 4 === 3 && (
          /* 束发露额（干练清贵） */
          <>
            <path d="M37,48 C38,34 48,32 60,34 C72,32 82,34 83,48 C81,38 71,36 60,37 C49,36 39,38 37,48 Z" />
            <path d="M37,48 C36,60 36,72 38,82 L40,74 C39,64 39,55 40,48 Z" />
            <path d="M83,48 C84,60 84,72 82,82 L80,74 C81,64 81,55 80,48 Z" />
          </>
        )}
      </g>

      {/* Subtle inner ink scroll border */}
      <rect
        x="1"
        y="1"
        width="118"
        height="154"
        fill="none"
        stroke="#221F1A"
        strokeOpacity="0.16"
        strokeWidth="1.5"
      />
    </svg>
  );
}
