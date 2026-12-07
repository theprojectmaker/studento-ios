/**
 * Home-screen widget + Live Activity layouts.
 *
 * Each function is marked 'widget': Expo's Babel plugin turns it into a string
 * that runs inside the widget extension, NOT in the app. So it may only use its
 * own props/environment and @expo/ui SwiftUI components + modifiers (no hooks,
 * no app imports, no helpers from outside the function).
 *
 * The countdown ticks by itself: SwiftUI `Text(timerInterval:)` and
 * `ProgressView(timerInterval:)` count down on the device with no push server
 * and no app running. Times arrive as epoch milliseconds.
 */
import { HStack, Image, ProgressView, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { activityBackgroundTint, background, containerBackground, font, foregroundStyle, frame, kerning, lineLimit, minimumScaleFactor, clipShape, clipped, labelsHidden, monospacedDigit, opacity, padding, progressViewStyle, shapes, tint, widgetURL } from '@expo/ui/swift-ui/modifiers';
import type { LiveActivityEnvironment, WidgetEnvironment } from 'expo-widgets';

/** What the app writes for each moment of the day (see src/widgets/index.ts). */
export interface BellProps {
  bg: string;
  ink: string;
  muted: string;
  accent: string;
  /** 'class' | 'passing' | 'before' | 'off' */
  mode: string;
  /** Class name, or "No school" / "Done for today". */
  title: string;
  /** "Period 3 · Room 204", "Passing · Period 4 next", ... */
  label: string;
  /** Countdown window (epoch ms). 0 when there is nothing to count down. */
  start: number;
  end: number;
  /** "Next: English 10:12 AM" or "". */
  next: string;
  /** "Mon · Regular". */
  day: string;
  /** Rest of today, e.g. ["10:12 English", "10:56 Lunch"]. */
  upcoming: string[];
  /**
   * After school: a timer that counts UP from this instant (epoch ms) shows the
   * time of day with seconds, ticking natively. 0 = not used.
   */
  clockFrom: number;
  /** "AM" / "PM" (or "" in 24-hour time). */
  ampm: string;
  /** Every period of today, "8:00 AM Math". */
  rows: string[];
  /** Index of the class happening now in rows, or -1. */
  cur: number;
  /** Index of the next class in rows, or -1. */
  nxt: number;
  /** "Mon, Oct 19". */
  date: string;
  /** Second background color: the theme background nudged toward its accent (gradient end). */
  bg2: string;
  /** Readable text color on top of the accent (label pill). */
  onAccent: string;
  /** Number style that matches the theme: 'rounded' | 'serif' | 'monospaced' | 'default'. */
  design: string;
  /** Short name for the compact Dynamic Island: "P3", "Adv", "Lunch". */
  short: string;
  /** "Ends 10:09 AM" (class) or "". */
  ends: string;
  /** Light-on-black colors for the Dynamic Island, which is always black. */
  islandInk: string;
  islandMuted: string;
}

export function BellWidget(props: BellProps, env: WidgetEnvironment) {
  'widget';
  const timing = props.end > 0 && props.end > env.date.getTime();
  const range = { lower: new Date(props.start || env.date.getTime()), upper: new Date(props.end || env.date.getTime()) };
  const clockOn = props.clockFrom > 0 && !timing;
  const clockRange = { lower: new Date(props.clockFrom || env.date.getTime()), upper: new Date((props.clockFrom || env.date.getTime()) + 86400000) };
  const big = env.widgetFamily === 'systemLarge' || env.widgetFamily === 'systemExtraLarge';
  const medium = env.widgetFamily === 'systemMedium';
  const design = (props.design || 'rounded') as 'default' | 'rounded' | 'serif' | 'monospaced';

  // Lock Screen: circle, inline, rectangle (iOS tints these itself, so they stay simple).
  if (env.widgetFamily === 'accessoryCircular') {
    return (
      <VStack spacing={0} modifiers={[widgetURL('studento://')]}>
        <Text modifiers={[font({ size: 11, weight: 'bold' }), lineLimit(1)]}>{timing ? props.short : props.ampm || 'NOW'}</Text>
        {timing ? (
          <Text timerInterval={range} countsDown modifiers={[font({ size: 17, weight: 'bold' }), monospacedDigit(), lineLimit(1), minimumScaleFactor(0.4)]} />
        ) : clockOn ? (
          <Text timerInterval={clockRange} modifiers={[font({ size: 13, weight: 'bold' }), monospacedDigit(), lineLimit(1), minimumScaleFactor(0.4)]} />
        ) : (
          <Text modifiers={[font({ size: 12, weight: 'bold' })]}>–</Text>
        )}
      </VStack>
    );
  }
  if (env.widgetFamily === 'accessoryInline') {
    if (timing) {
      return (
        <Text timerInterval={range} countsDown modifiers={[monospacedDigit()]}>
          {props.title}
        </Text>
      );
    }
    return clockOn ? <Text timerInterval={clockRange} modifiers={[monospacedDigit()]} /> : <Text>{props.title}</Text>;
  }
  if (env.widgetFamily === 'accessoryRectangular') {
    return (
      <VStack alignment="leading" spacing={1} modifiers={[widgetURL('studento://')]}>
        <Text modifiers={[font({ size: 13, weight: 'semibold' }), lineLimit(1)]}>{props.title}</Text>
        {timing ? (
          <Text timerInterval={range} countsDown modifiers={[font({ size: 20, weight: 'bold' }), monospacedDigit()]} />
        ) : clockOn ? (
          <Text timerInterval={clockRange} modifiers={[font({ size: 20, weight: 'bold' }), monospacedDigit()]} />
        ) : (
          <Text modifiers={[font({ size: 13 })]}>{props.label}</Text>
        )}
        {props.next ? <Text modifiers={[font({ size: 11 }), lineLimit(1)]}>{props.next}</Text> : null}
      </VStack>
    );
  }

  // Home Screen: a glowing gradient card, a symbol for what's happening, a big gradient number.
  const symbol = props.mode === 'class' ? 'book.fill' : props.mode === 'passing' ? 'figure.walk' : props.mode === 'before' ? 'sun.max.fill' : 'moon.stars.fill';
  const cheer = props.mode === 'class' ? 'You got this' : props.mode === 'passing' ? 'Speed walk!' : props.mode === 'before' ? 'Rise and shine' : 'Freedom!';
  const shell = [
    containerBackground({ type: 'linearGradient', colors: [props.bg, props.bg2, props.accent], startPoint: { x: 0, y: 0 }, endPoint: { x: 1.2, y: 1.4 } }, 'widget'),
    widgetURL('studento://'),
  ];
  const glow = { type: 'linearGradient' as const, colors: [props.ink, props.accent], startPoint: { x: 0, y: 0 }, endPoint: { x: 1, y: 1 } };
  const size = big ? 88 : medium ? 60 : 44;
  const digitMods = [font({ size, weight: 'black', design }), monospacedDigit(), foregroundStyle(props.ink), minimumScaleFactor(0.5), lineLimit(1)];
  const badge = (
    <Image systemName={symbol as never} size={big ? 22 : 16} color={props.onAccent} modifiers={[frame({ width: big ? 44 : 32, height: big ? 44 : 32 }), background(props.accent, shapes.circle())]} />
  );
  const bar = timing ? <ProgressView timerInterval={range} countsDown modifiers={[tint(props.accent), progressViewStyle('linear'), frame({ height: 6 }), clipShape('capsule')]} /> : null;
  const hero = timing ? (
    <Text timerInterval={range} countsDown modifiers={digitMods} />
  ) : clockOn ? (
    <Text timerInterval={clockRange} modifiers={digitMods} />
  ) : (
    <Text modifiers={[font({ size: 26, weight: 'heavy', design }), foregroundStyle(glow), lineLimit(2), minimumScaleFactor(0.6)]}>{props.title}</Text>
  );
  const sub = timing ? props.label : clockOn ? `${props.ampm ? props.ampm + ' · ' : ''}${props.day}` : props.day;
  const top = (
    <HStack spacing={8}>
      {badge}
      <VStack alignment="leading" spacing={1}>
        <Text modifiers={[font({ size: big ? 20 : 15, weight: 'heavy', design }), foregroundStyle(props.ink), lineLimit(1), minimumScaleFactor(0.6)]}>{props.title}</Text>
        <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle(props.muted), lineLimit(1)]}>{sub}</Text>
      </VStack>
    </HStack>
  );
  const cheerPill = (
    <Text modifiers={[font({ size: 11, weight: 'heavy', design }), foregroundStyle(props.onAccent), padding({ horizontal: 10, vertical: 5 }), background(props.accent, shapes.capsule()), lineLimit(1)]}>{cheer}</Text>
  );
  const nextCol = props.next ? (
    <VStack alignment="trailing" spacing={1}>
      <Text modifiers={[font({ size: 10, weight: 'heavy' }), kerning(0.8), foregroundStyle(props.muted)]}>UP NEXT</Text>
      <Text modifiers={[font({ size: 13, weight: 'bold', design }), foregroundStyle(props.ink), lineLimit(1)]}>{props.next.replace(/^Next: /, '')}</Text>
    </VStack>
  ) : null;

  if (medium) {
    return (
      <VStack alignment="leading" spacing={6} modifiers={shell}>
        <HStack spacing={8}>
          {top}
          <Spacer />
          {cheerPill}
        </HStack>
        <Spacer />
        <HStack spacing={8}>
          {hero}
          <Spacer />
          {nextCol}
        </HStack>
        {bar}
      </VStack>
    );
  }
  if (big) {
    const max = 5;
    const focus = props.cur >= 0 ? props.cur : props.nxt >= 0 ? props.nxt : 0;
    const start = Math.max(0, Math.min(focus - 2, props.rows.length - max));
    const doneBefore = props.cur >= 0 ? props.cur : props.nxt >= 0 ? props.nxt : props.rows.length;
    const shown = props.rows.slice(start, start + max).map((row, i) => ({ row, idx: start + i }));
    return (
      <VStack alignment="leading" spacing={8} modifiers={shell}>
        <HStack spacing={8}>
          {top}
          <Spacer />
          {cheerPill}
        </HStack>
        <Spacer />
        {hero}
        {bar}
        <Spacer />
        {shown.map((r) =>
          r.idx === props.cur ? (
            <Text key={r.idx} modifiers={[font({ size: 15, weight: 'heavy', design }), foregroundStyle(props.onAccent), padding({ horizontal: 10, vertical: 4 }), background(props.accent, shapes.capsule()), lineLimit(1)]}>
              {r.row}
            </Text>
          ) : (
            <Text key={r.idx} modifiers={[font({ size: 15, weight: 'semibold', design }), foregroundStyle(r.idx < doneBefore ? props.muted : props.ink), opacity(r.idx < doneBefore ? 0.6 : 1), padding({ horizontal: 10 }), lineLimit(1)]}>
              {r.row}
            </Text>
          )
        )}
      </VStack>
    );
  }
  return (
    <VStack alignment="leading" spacing={4} modifiers={shell}>
      <HStack spacing={6}>
        {badge}
        <Spacer />
        <Text modifiers={[font({ size: 10, weight: 'heavy' }), kerning(0.6), foregroundStyle(props.muted), lineLimit(1)]}>{timing ? (props.mode === 'class' ? 'NOW' : 'NEXT') : clockOn ? (props.mode === 'off' ? 'DONE' : 'SOON') : ''}</Text>
      </HStack>
      <Spacer />
      <Text modifiers={[font({ size: 13, weight: 'heavy', design }), foregroundStyle(props.ink), lineLimit(1), minimumScaleFactor(0.6)]}>{props.title}</Text>
      {hero}
      {bar}
    </VStack>
  );
}

/** An always-on clock with seconds, big and glowing in the theme's colors. */
export function ClockWidget(props: BellProps, env: WidgetEnvironment) {
  'widget';
  const clockOn = props.clockFrom > 0;
  const clockRange = { lower: new Date(props.clockFrom || env.date.getTime()), upper: new Date((props.clockFrom || env.date.getTime()) + 86400000) };
  const big = env.widgetFamily === 'systemLarge' || env.widgetFamily === 'systemExtraLarge';
  const medium = env.widgetFamily === 'systemMedium';
  const design = (props.design || 'rounded') as 'default' | 'rounded' | 'serif' | 'monospaced';

  if (env.widgetFamily === 'accessoryCircular') {
    return (
      <VStack spacing={0} modifiers={[widgetURL('studento://')]}>
        <Text modifiers={[font({ size: 11, weight: 'bold' }), lineLimit(1)]}>{props.ampm || 'NOW'}</Text>
        {clockOn ? <Text timerInterval={clockRange} modifiers={[font({ size: 13, weight: 'bold' }), monospacedDigit(), lineLimit(1), minimumScaleFactor(0.4)]} /> : <Text modifiers={[font({ size: 12, weight: 'bold' })]}>–</Text>}
      </VStack>
    );
  }
  if (env.widgetFamily === 'accessoryInline') {
    return clockOn ? <Text timerInterval={clockRange} modifiers={[monospacedDigit()]} /> : <Text>{props.title}</Text>;
  }
  if (env.widgetFamily === 'accessoryRectangular') {
    return (
      <VStack alignment="leading" spacing={1} modifiers={[widgetURL('studento://')]}>
        <Text modifiers={[font({ size: 13, weight: 'semibold' }), lineLimit(1)]}>{props.date}</Text>
        {clockOn ? <Text timerInterval={clockRange} modifiers={[font({ size: 22, weight: 'bold' }), monospacedDigit()]} /> : <Text modifiers={[font({ size: 13 })]}>{props.title}</Text>}
      </VStack>
    );
  }

  const shell = [
    containerBackground({ type: 'radialGradient', colors: [props.bg2, props.bg], center: { x: 0.3, y: 0.2 }, startRadius: 0, endRadius: big ? 320 : 200 }, 'widget'),
    widgetURL('studento://'),
  ];
  const size = big ? 96 : medium ? 68 : 44;
  const glow = { type: 'linearGradient' as const, colors: [props.ink, props.accent], startPoint: { x: 0, y: 0 }, endPoint: { x: 1, y: 1 } };
  return (
    <VStack alignment="leading" spacing={4} modifiers={shell}>
      <HStack spacing={6}>
        <Image systemName={'clock.fill' as never} size={14} color={props.accent} />
        <Text modifiers={[font({ size: 12, weight: 'heavy', design }), foregroundStyle(props.muted), lineLimit(1)]}>{props.date}</Text>
      </HStack>
      <Spacer />
      {clockOn ? (
        <Text timerInterval={clockRange} modifiers={[font({ size, weight: 'black', design }), monospacedDigit(), foregroundStyle(props.accent), minimumScaleFactor(0.5), lineLimit(1)]} />
      ) : (
        <Text modifiers={[font({ size: 24, weight: 'heavy', design }), foregroundStyle(glow)]}>{props.title}</Text>
      )}
      {props.ampm ? <Text modifiers={[font({ size: big ? 18 : 13, weight: 'heavy', design }), foregroundStyle(props.accent)]}>{props.ampm}</Text> : null}
    </VStack>
  );
}

/** Today's classes: the one happening now in a bright pill, done classes faded, later ones solid. */
export function DayWidget(props: BellProps, env: WidgetEnvironment) {
  'widget';
  const big = env.widgetFamily === 'systemLarge' || env.widgetFamily === 'systemExtraLarge';
  const design = (props.design || 'rounded') as 'default' | 'rounded' | 'serif' | 'monospaced';
  const shell = [
    containerBackground({ type: 'linearGradient', colors: [props.bg, props.bg2], startPoint: { x: 0, y: 0 }, endPoint: { x: 1, y: 1 } }, 'widget'),
    widgetURL('studento://'),
  ];
  const max = big ? 8 : 4;
  const focus = props.cur >= 0 ? props.cur : props.nxt >= 0 ? props.nxt : 0;
  const start = Math.max(0, Math.min(focus - 1, props.rows.length - max));
  const doneBefore = props.cur >= 0 ? props.cur : props.nxt >= 0 ? props.nxt : props.rows.length;
  const shown = props.rows.slice(start, start + max).map((row, i) => ({ row, idx: start + i }));
  return (
    <VStack alignment="leading" spacing={big ? 7 : 4} modifiers={shell}>
      <HStack spacing={6}>
        <Image systemName={'calendar' as never} size={14} color={props.accent} />
        <Text modifiers={[font({ size: 13, weight: 'heavy', design }), foregroundStyle(props.ink)]}>{props.date}</Text>
      </HStack>
      {shown.length === 0 ? <Text modifiers={[font({ size: 18, weight: 'heavy', design }), foregroundStyle(props.ink)]}>No school today 🎉</Text> : null}
      {shown.map((r) =>
        r.idx === props.cur ? (
          <Text key={r.idx} modifiers={[font({ size: big ? 16 : 14, weight: 'heavy', design }), foregroundStyle(props.onAccent), padding({ horizontal: 10, vertical: 4 }), background(props.accent, shapes.capsule()), lineLimit(1)]}>
            {r.row}
          </Text>
        ) : (
          <Text key={r.idx} modifiers={[font({ size: big ? 16 : 14, weight: 'semibold', design }), foregroundStyle(r.idx < doneBefore ? props.muted : props.ink), opacity(r.idx < doneBefore ? 0.55 : 1), padding({ horizontal: 10 }), lineLimit(1)]}>
            {r.row}
          </Text>
        )
      )}
      <Spacer />
    </VStack>
  );
}

/**
 * Lock Screen banner + Dynamic Island, Apple style: the theme color as a solid tint, a small
 * symbol and the class, one big countdown, what's next, and the progress bar along the bottom.
 * The little message follows how much of the period is left (worked out each time iOS draws
 * the banner). Ticking numbers use solid colors: iOS freezes timers drawn with a gradient.
 */
export function BellActivity(props: BellProps, env: LiveActivityEnvironment) {
  'widget';
  // Premium banner, Dec 2026: one calm card. Small caps label on top, the class on the left and
  // a big rounded countdown on the right, a hairline progress bar, then what's next in small type.
  // Ticking numbers use solid colors: iOS freezes timers drawn with a gradient.
  const range = { lower: new Date(props.start), upper: new Date(props.end) };
  const stale = env.isStale === true;
  const symbol = props.mode === 'class' ? 'book.closed.fill' : props.mode === 'passing' ? 'figure.walk' : props.mode === 'before' ? 'sunrise.fill' : 'moon.stars.fill';
  const kind = stale ? 'BELL RANG' : props.mode === 'class' ? (props.short || 'CLASS').toUpperCase() : props.mode === 'passing' ? 'PASSING' : props.mode === 'before' ? 'BEFORE SCHOOL' : 'TODAY';
  const midnight = new Date(props.start || props.end || 0);
  midnight.setHours(0, 0, 0, 0);
  const dayRange = { lower: midnight, upper: new Date(midnight.getTime() + 86400000) };
  const timer = (size: number, color: string, weight: 'semibold' | 'medium' = 'semibold') =>
    stale ? (
      <Text timerInterval={dayRange} modifiers={[font({ size, weight, design: 'rounded' }), monospacedDigit(), foregroundStyle(color), lineLimit(1), minimumScaleFactor(0.5)]} />
    ) : (
      <Text timerInterval={range} countsDown modifiers={[font({ size, weight, design: 'rounded' }), monospacedDigit(), foregroundStyle(color), lineLimit(1), minimumScaleFactor(0.5)]} />
    );
  const bar = stale ? null : <ProgressView timerInterval={range} countsDown modifiers={[tint(props.accent), progressViewStyle('linear'), labelsHidden(), frame({ height: 4, alignment: 'top' }), clipShape('capsule'), clipped()]} />;
  const nextText = (props.next || props.day).replace(/^Next: /, '');
  const chip = (ink: string) => (
    <HStack spacing={5}>
      <Image systemName={symbol as never} size={11} color={props.accent} />
      <Text modifiers={[font({ size: 11, weight: 'semibold' }), kerning(1.2), foregroundStyle(ink), lineLimit(1)]}>{kind}</Text>
    </HStack>
  );

  return {
    banner: (
      <VStack alignment="leading" spacing={12} modifiers={[padding({ horizontal: 20, vertical: 18 }), activityBackgroundTint(props.bg)]}>
        <HStack>
          {chip(props.muted)}
          <Spacer />
          <Text modifiers={[font({ size: 12, weight: 'medium' }), foregroundStyle(props.muted), lineLimit(1)]}>{props.ends || props.day}</Text>
        </HStack>
        <HStack alignment="lastTextBaseline" spacing={12}>
          <Text modifiers={[font({ size: 20, weight: 'semibold' }), foregroundStyle(props.ink), lineLimit(1), minimumScaleFactor(0.6)]}>{props.title}</Text>
          <Spacer />
          {timer(40, props.ink)}
        </HStack>
        {bar}
        {nextText ? (
          <HStack spacing={6}>
            <Text modifiers={[font({ size: 12, weight: 'medium' }), foregroundStyle(props.muted)]}>{stale ? 'Up next' : 'Next'}</Text>
            <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(props.ink), lineLimit(1), minimumScaleFactor(0.7)]}>{nextText}</Text>
          </HStack>
        ) : null}
      </VStack>
    ),
    compactLeading: <Image systemName={symbol as never} size={13} color={props.accent} modifiers={[padding({ leading: 2 })]} />,
    compactTrailing: stale ? (
      <Image systemName={'bell.fill' as never} size={13} color={props.accent} />
    ) : (
      <Text timerInterval={range} countsDown modifiers={[font({ size: 15, weight: 'semibold', design: 'rounded' }), monospacedDigit(), foregroundStyle(props.accent), lineLimit(1), minimumScaleFactor(0.6), frame({ maxWidth: 56 })]} />
    ),
    minimal: stale ? (
      <Image systemName={'bell.fill' as never} size={12} color={props.accent} />
    ) : (
      <Text timerInterval={range} countsDown modifiers={[font({ size: 11, weight: 'semibold', design: 'rounded' }), monospacedDigit(), foregroundStyle(props.accent), lineLimit(1), minimumScaleFactor(0.5)]} />
    ),
    expandedLeading: <VStack alignment="leading" spacing={4} modifiers={[padding({ leading: 6, top: 4 })]}>{chip(props.islandMuted)}<Text modifiers={[font({ size: 17, weight: 'semibold' }), foregroundStyle(props.islandInk), lineLimit(1), minimumScaleFactor(0.6)]}>{props.title}</Text></VStack>,
    expandedTrailing: <VStack alignment="trailing" modifiers={[padding({ trailing: 6, top: 4 })]}>{timer(32, props.islandInk)}</VStack>,
    expandedBottom: (
      <VStack alignment="leading" spacing={8} modifiers={[padding({ horizontal: 6, bottom: 4 })]}>
        {bar}
        <HStack>
          <Text modifiers={[font({ size: 12, weight: 'medium' }), foregroundStyle(props.islandMuted), lineLimit(1)]}>{nextText ? `Next  ${nextText}` : ''}</Text>
          <Spacer />
          <Text modifiers={[font({ size: 12, weight: 'medium' }), foregroundStyle(props.islandMuted), lineLimit(1)]}>{props.ends}</Text>
        </HStack>
      </VStack>
    ),
  };
}
