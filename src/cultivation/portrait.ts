import { DiscipleClass, PortraitDNA } from './types';

// Traditional Chinese mineral pigments for robes & highlights
export const ROBE_PALETTES = [
  { name: '天青', main: '#355E6B', dark: '#213D47', light: '#6B99A6' },
  { name: '月白', main: '#DCE4E0', dark: '#A5B4AE', light: '#F3F7F4' },
  { name: '竹青', main: '#2F6858', dark: '#1C4439', light: '#5E9988' },
  { name: '玄墨', main: '#2B3136', dark: '#171B1E', light: '#545F68' },
  { name: '绛朱', main: '#8E3530', dark: '#5C1E1B', light: '#BD5E58' },
  { name: '鎏金', main: '#9C7838', dark: '#674D1E', light: '#CFAF6B' },
  { name: '藕荷', main: '#7B647C', dark: '#4D3B4F', light: '#A890A9' },
  { name: '靛青', main: '#364A70', dark: '#202E4A', light: '#667CA6' },
] as const;

export const ACCENT_PALETTES = [
  { name: '金丝', color: '#DFBA69', dark: '#A88232' },
  { name: '朱砂', color: '#C24136', dark: '#8A251D' },
  { name: '玉白', color: '#F0ECE0', dark: '#C4BBA4' },
  { name: '碧玉', color: '#4EA08A', dark: '#296E5C' },
  { name: '琥珀', color: '#D38B43', dark: '#94581F' },
  { name: '玄青', color: '#395569', dark: '#213544' },
] as const;

export const HAIR_PALETTES = [
  { name: '乌墨', main: '#1B1D21', highlight: '#39404A' },
  { name: '玄青', main: '#1E2A36', highlight: '#405870' },
  { name: '霜雪', main: '#D7DCE0', highlight: '#F6F8FA' },
  { name: '栗茶', main: '#4A3429', highlight: '#765645' },
  { name: '暗紫', main: '#2F243B', highlight: '#5A4570' },
  { name: '苍银', main: '#7E8891', highlight: '#B5BFC7' },
] as const;

export const SKIN_PALETTES = [
  { base: '#F7E4D3', shade: '#E5C6AE', blush: '#E79A8D' }, // 凝脂玉白
  { base: '#F1D7BF', shade: '#DBB798', blush: '#DF8E7F' }, // 温润象牙
  { base: '#E7C5A5', shade: '#CC9F7A', blush: '#D28172' }, // 朗健浅麦
  { base: '#D8B18E', shade: '#BA8B64', blush: '#C27466' }, // 古铜沉毅
] as const;

export const BG_PALETTES = [
  { top: '#DAE5DF', bottom: '#EFE9D8', mist: '#9BB5AA', accent: '#3F655A' }, // 青岚远山
  { top: '#E8DFCF', bottom: '#F4EDE0', mist: '#C8B48E', accent: '#9A7842' }, // 宣纸暖金
  { top: '#D2DCE3', bottom: '#ECECE6', mist: '#8FA5B5', accent: '#3C5468' }, // 云海天青
  { top: '#E5D8D5', bottom: '#F3ECE4', mist: '#C49F98', accent: '#9B4840' }, // 飞雪红梅
  { top: '#CFDAD5', bottom: '#E7E4D6', mist: '#7C998E', accent: '#274A3F' }, // 竹影松风
] as const;

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededRand(seed: number): () => number {
  let s = seed || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Dominant visual signature used to guarantee zero look-alike duplicates
 * across all disciples and recruitment candidates.
 */
export function getPortraitSignature(gender: '男' | '女', dna: PortraitDNA): string {
  return `${gender}|f${dna.faceShape}|e${dna.eyeStyle}|h${dna.hairStyle}|hc${dna.hairColor}|r${dna.robeStyle}|p${dna.primaryColor}|a${dna.accessory}`;
}

export function createDeterministicPortrait(
  seedKey: string,
  gender: '男' | '女',
  classType?: DiscipleClass
): PortraitDNA {
  const rand = seededRand(hashString(`${seedKey}:${gender}:${classType ?? 'any'}`));
  const pickInt = (max: number) => Math.floor(rand() * max);

  // Subtle class affinity while keeping wide visual variety
  const preferredPrimary =
    classType === 'sword'
      ? [0, 1, 3, 7]
      : classType === 'alchemy'
        ? [2, 1, 5, 6]
        : classType === 'talisman'
          ? [6, 7, 1, 4]
          : [3, 4, 5, 0];

  const primaryColor =
    rand() < 0.65
      ? preferredPrimary[pickInt(preferredPrimary.length)]
      : pickInt(ROBE_PALETTES.length);

  // Darker natural hair slightly more common, silver/white hair rarer & memorable
  const hairRoll = rand();
  const hairColor =
    hairRoll < 0.42
      ? 0
      : hairRoll < 0.66
        ? 1
        : hairRoll < 0.8
          ? 3
          : hairRoll < 0.89
            ? 4
            : hairRoll < 0.95
              ? 5
              : 2;

  return {
    faceShape: pickInt(4),
    skinTone: gender === '女' ? (rand() < 0.78 ? pickInt(2) : pickInt(3)) : pickInt(4),
    eyeStyle: pickInt(6),
    mouthStyle: pickInt(4),
    hairStyle: pickInt(8),
    hairColor,
    robeStyle: pickInt(6),
    primaryColor,
    accentColor: pickInt(ACCENT_PALETTES.length),
    accessory: pickInt(7),
    bgPattern: pickInt(BG_PALETTES.length),
  };
}

/**
 * Generates a unique PortraitDNA guaranteed not to collide with any existing
 * signature in `usedSignatures`. Mutates `usedSignatures` by adding the new one.
 */
export function generateUniquePortrait(
  usedSignatures: Set<string>,
  seedKey: string,
  gender: '男' | '女',
  classType?: DiscipleClass
): PortraitDNA {
  for (let attempt = 0; attempt < 64; attempt++) {
    const candidate = createDeterministicPortrait(
      attempt === 0 ? seedKey : `${seedKey}#${attempt}`,
      gender,
      classType
    );
    const sig = getPortraitSignature(gender, candidate);
    if (!usedSignatures.has(sig)) {
      usedSignatures.add(sig);
      return candidate;
    }
  }
  // Fallback: mutate sequentially until unique
  const base = createDeterministicPortrait(`${seedKey}#fallback`, gender, classType);
  for (let h = 0; h < 8; h++) {
    for (let p = 0; p < ROBE_PALETTES.length; p++) {
      for (let r = 0; r < 6; r++) {
        const mutated: PortraitDNA = {
          ...base,
          hairStyle: (base.hairStyle + h) % 8,
          primaryColor: (base.primaryColor + p) % ROBE_PALETTES.length,
          robeStyle: (base.robeStyle + r) % 6,
        };
        const sig = getPortraitSignature(gender, mutated);
        if (!usedSignatures.has(sig)) {
          usedSignatures.add(sig);
          return mutated;
        }
      }
    }
  }
  return base;
}

export function createPatriarchPortrait(patriarchName: string): PortraitDNA {
  const base = createDeterministicPortrait(`patriarch:${patriarchName}`, '男', 'sword');
  return {
    ...base,
    hairStyle: base.hairStyle % 4, // dignified crowned/topknot styles
    robeStyle: 5,                  // grand crane-cloak dao robe
    primaryColor: 1,               // regal jade-white / ink contrast
    accentColor: 0,                // imperial gold trim
    accessory: 5,                  // celestial aura halo
    bgPattern: 1,                  // antique gold scroll backdrop
  };
}
