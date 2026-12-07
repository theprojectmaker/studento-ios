/**
 * Lock Screen clock: the countdown drawn by SwiftUI itself, like the iOS 26 Lock Screen time.
 * - SF Pro (the system font) at a heavy weight, tabular digits, tight tracking
 * - glyphs filled with a translucent material so the wallpaper shows through (the "glass" numerals),
 *   with a soft rim light and drop shadow for depth
 * - digits change with Apple's numeric content transition (each digit rolls and blurs into the next,
 *   counting down), driven by a spring
 * On anything but iOS (web preview) it falls back to a plain heavy system-font countdown.
 */
import { Host, Text as SText, ZStack } from '@expo/ui/swift-ui';
import { animation, Animation, contentTransition, font, foregroundStyle, kerning, monospacedDigit, offset, opacity, shadow } from '@expo/ui/swift-ui/modifiers';
import { Platform, Text } from 'react-native';

import type { BoardProps } from './boards';

const DIGIT_W = 0.6;
const COLON_W = 0.3;

function fitSize(text: string, width: number, maxSize: number) {
  let u = 0;
  for (const ch of text) u += ch === ':' ? COLON_W : DIGIT_W;
  return Math.max(24, Math.min(maxSize * 1.45, width / Math.max(u, 1)));
}

/** A stable number that changes whenever the shown text changes, for the animation trigger. */
function key(text: string) {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return h;
}

export function GlassBoard({ text, theme, width, maxSize, motion }: BoardProps) {
  const size = fitSize(text, width, maxSize);
  const h = size * 1.12;
  if (Platform.OS !== 'ios') {
    return <Text style={{ fontSize: size, fontWeight: '800', color: theme.ink, fontVariant: ['tabular-nums'], letterSpacing: -size * 0.02 }}>{text}</Text>;
  }
  const anim = motion ? [animation(Animation.spring({ duration: 0.55, bounce: 0.18 }), key(text))] : [];
  const glyph = [font({ size, weight: 'heavy', design: 'default' }), monospacedDigit(), kerning(-size * 0.02), contentTransition('numericText', { countsDown: true }), ...anim];
  return (
    <Host matchContents style={{ width, height: h }}>
      <ZStack>
        {/* rim light: a faint bright copy nudged up-left, read as the glass edge catching light */}
        <SText modifiers={[...glyph, foregroundStyle('#ffffff'), opacity(theme.light ? 0.35 : 0.22), offset({ x: -size * 0.006, y: -size * 0.01 })]}>{text}</SText>
        {/* the glass body: frosted material in the letter shapes, lifted with a soft shadow */}
        <SText modifiers={[...glyph, foregroundStyle({ type: 'material', material: theme.light ? 'thin' : 'ultraThin' }), shadow({ radius: size * 0.06, x: 0, y: size * 0.025, color: theme.light ? '#00000033' : '#00000066' })]}>{text}</SText>
        {/* a light tint so the digits stay readable on any wallpaper */}
        <SText modifiers={[...glyph, foregroundStyle(theme.ink), opacity(0.28)]}>{text}</SText>
      </ZStack>
    </Host>
  );
}
