/**
 * Web version of the Lock Screen glass clock. The iOS file loads SwiftUI views from @expo/ui at
 * import time, which throws in the browser, so the web preview gets the same plain heavy
 * system-font countdown the iOS file falls back to.
 */
import { Text } from 'react-native';

import type { BoardProps } from './boards';

const DIGIT_W = 0.6;
const COLON_W = 0.3;

function fitSize(text: string, width: number, maxSize: number) {
  let u = 0;
  for (const ch of text) u += ch === ':' ? COLON_W : DIGIT_W;
  return Math.max(24, Math.min(maxSize * 1.45, width / Math.max(u, 1)));
}

export function GlassBoard({ text, theme, width, maxSize }: BoardProps) {
  const size = fitSize(text, width, maxSize);
  return <Text style={{ fontSize: size, fontWeight: '800', color: theme.ink, fontVariant: ['tabular-nums'], letterSpacing: -size * 0.02 }}>{text}</Text>;
}
