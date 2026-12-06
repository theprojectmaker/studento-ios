/**
 * Typography: every theme gets a real type personality (title font, countdown
 * digits, small labels), not just a color swap. Fonts are bundled Google Fonts,
 * one weight each (imported per weight so only these files ship).
 */
import { AbrilFatface_400Regular } from '@expo-google-fonts/abril-fatface/400Regular';
import { Anton_400Regular } from '@expo-google-fonts/anton/400Regular';
import { BebasNeue_400Regular } from '@expo-google-fonts/bebas-neue/400Regular';
import { Bungee_400Regular } from '@expo-google-fonts/bungee/400Regular';
import { Caveat_700Bold } from '@expo-google-fonts/caveat/700Bold';
import { Cinzel_700Bold } from '@expo-google-fonts/cinzel/700Bold';
import { DMSerifDisplay_400Regular } from '@expo-google-fonts/dm-serif-display/400Regular';
import { Fraunces_300Light } from '@expo-google-fonts/fraunces/300Light';
import { Fraunces_800ExtraBold } from '@expo-google-fonts/fraunces/800ExtraBold';
import { Italiana_400Regular } from '@expo-google-fonts/italiana/400Regular';
import { Limelight_400Regular } from '@expo-google-fonts/limelight/400Regular';
import { Orbitron_800ExtraBold } from '@expo-google-fonts/orbitron/800ExtraBold';
import { PermanentMarker_400Regular } from '@expo-google-fonts/permanent-marker/400Regular';
import { PlayfairDisplay_900Black } from '@expo-google-fonts/playfair-display/900Black';
import { PoiretOne_400Regular } from '@expo-google-fonts/poiret-one/400Regular';
import { ShareTechMono_400Regular } from '@expo-google-fonts/share-tech-mono/400Regular';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk/700Bold';
import type { TextStyle } from 'react-native';

/** Passed to useFonts() in the root layout. */
export const FONT_FILES = {
  AbrilFatface_400Regular,
  Anton_400Regular,
  BebasNeue_400Regular,
  Bungee_400Regular,
  Caveat_700Bold,
  Cinzel_700Bold,
  DMSerifDisplay_400Regular,
  Fraunces_300Light,
  Fraunces_800ExtraBold,
  Italiana_400Regular,
  Limelight_400Regular,
  Orbitron_800ExtraBold,
  PermanentMarker_400Regular,
  PlayfairDisplay_900Black,
  PoiretOne_400Regular,
  ShareTechMono_400Regular,
  SpaceGrotesk_700Bold,
};
export type FontName = keyof typeof FONT_FILES;

export interface TypeSpec {
  /** Class name. */
  title: FontName | 'system';
  /** Big countdown digits. */
  digits: FontName | 'system';
  /** Eyebrow, small labels. */
  label: FontName | 'system';
  /** Title in capitals (signage, scoreboards). */
  titleCaps?: boolean;
  /** Multiplier on the title size (pixel fonts run wide, condensed ones run narrow). */
  titleScale?: number;
  /** Multiplier on digit size within a cell. */
  digitScale?: number;
  labelTracking?: number;
}

export const PRESETS = {
  signage: { title: 'BebasNeue_400Regular', digits: 'Anton_400Regular', label: 'SpaceGrotesk_700Bold', titleCaps: true, titleScale: 1.25, digitScale: 0.95, labelTracking: 3 },
  editorial: { title: 'PlayfairDisplay_900Black', digits: 'DMSerifDisplay_400Regular', label: 'Fraunces_300Light', titleScale: 1.05, labelTracking: 1.5 },
  luxe: { title: 'Cinzel_700Bold', digits: 'Fraunces_300Light', label: 'Cinzel_700Bold', titleScale: 0.9, labelTracking: 4 },
  scifi: { title: 'Orbitron_800ExtraBold', digits: 'Orbitron_800ExtraBold', label: 'ShareTechMono_400Regular', titleCaps: true, titleScale: 0.72, digitScale: 0.82, labelTracking: 3 },
  chalk: { title: 'Caveat_700Bold', digits: 'PermanentMarker_400Regular', label: 'Caveat_700Bold', titleScale: 1.3, digitScale: 0.95, labelTracking: 0.5 },
  swiss: { title: 'SpaceGrotesk_700Bold', digits: 'SpaceGrotesk_700Bold', label: 'SpaceGrotesk_700Bold', titleScale: 1, labelTracking: 2.5 },
  softserif: { title: 'Fraunces_800ExtraBold', digits: 'Fraunces_300Light', label: 'Fraunces_300Light', titleScale: 1, labelTracking: 1.5 },
  casino: { title: 'Limelight_400Regular', digits: 'AbrilFatface_400Regular', label: 'Bungee_400Regular', titleScale: 1, digitScale: 1, labelTracking: 2 },
  deco: { title: 'Limelight_400Regular', digits: 'Limelight_400Regular', label: 'PoiretOne_400Regular', titleScale: 1, labelTracking: 5 },
  ballroom: { title: 'Italiana_400Regular', digits: 'PlayfairDisplay_900Black', label: 'PoiretOne_400Regular', titleScale: 1.15, labelTracking: 5 },
  apple: { title: 'system', digits: 'system', label: 'system', labelTracking: 2.2 },
} satisfies Record<string, TypeSpec>;
export type PresetName = keyof typeof PRESETS;

/** Which type personality each Studento theme gets. */
export const THEME_TYPE: Record<string, PresetName> = {
  gatsby: 'deco',
  ivory: 'ballroom',
  rollers: 'casino',
  departure: 'signage',
  midnight: 'signage',
  chalkboard: 'chalk',
  watch: 'swiss',
  grandfather: 'luxe',
  editorial: 'editorial',
  mono: 'apple',
  sakura: 'softserif',
  space: 'scifi',
  'mat-kintsugi': 'luxe',
};

export function typeFor(themeId: string): TypeSpec {
  return PRESETS[THEME_TYPE[themeId] ?? 'apple'];
}

/** Style for a font slot; custom fonts carry their own weight, system uses `weight`. */
export function fontStyle(name: FontName | 'system', weight: TextStyle['fontWeight'] = '700'): TextStyle {
  return name === 'system' ? { fontWeight: weight } : { fontFamily: name, fontWeight: 'normal' };
}

/** How wide a digit is in each font, as a fraction of the font size (measured roughly). */
export const GLYPH_W: Record<FontName | 'system' | 'mono', number> = {
  system: 0.6,
  mono: 0.62,
  AbrilFatface_400Regular: 0.62,
  Anton_400Regular: 0.52,
  BebasNeue_400Regular: 0.42,
  Bungee_400Regular: 0.78,
  Caveat_700Bold: 0.48,
  Cinzel_700Bold: 0.72,
  DMSerifDisplay_400Regular: 0.6,
  Fraunces_300Light: 0.6,
  Fraunces_800ExtraBold: 0.66,
  Italiana_400Regular: 0.5,
  Limelight_400Regular: 0.62,
  PoiretOne_400Regular: 0.5,
  Orbitron_800ExtraBold: 0.82,
  PermanentMarker_400Regular: 0.62,
  PlayfairDisplay_900Black: 0.64,
  ShareTechMono_400Regular: 0.54,
  SpaceGrotesk_700Bold: 0.62,
};
