import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { Icon } from './icon';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, cardBoxStyle, NO_OUTLINE, useUiColors, type UiSurfaceColors } from './ui-styles';

export interface CarouselSlide {
  id: string;
  label?: string;
  content: ReactNode;
}

export interface CarouselProps extends A2uiCommonProps {
  slides: readonly CarouselSlide[];
  page?: number;
  defaultPage?: number;
  onPageChange?: (page: number) => void;
  loop?: boolean;
  autoplay?: boolean;
  autoplayInterval?: number;
  label?: string;
  dark?: boolean;
  style?: ViewStyle;
}

function CarouselControls({
  count,
  current,
  loop,
  playing,
  showPlay,
  colors,
  slot,
  go,
  togglePlay,
}: {
  count: number;
  current: number;
  loop: boolean;
  playing: boolean;
  showPlay: boolean;
  colors: UiSurfaceColors;
  slot: ReturnType<typeof useSdk>['slot'];
  go: (next: number) => void;
  togglePlay: () => void;
}): React.ReactElement {
  const canPrev = loop || current > 0;
  const canNext = loop || current < count - 1;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
      <Pressable
        ref={slot<View>('previous')}
        disabled={!canPrev}
        onPress={() => {
          go(current - 1);
        }}
        accessibilityRole="button"
        accessibilityLabel="Previous slide"
        style={{ padding: 6, opacity: canPrev ? 1 : 0.35, ...NO_OUTLINE }}
      >
        <Icon name="chevronLeft" size={16} color={colors.text} />
      </Pressable>
      <View ref={slot<View>('indicator-group')} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {Array.from({ length: count }, (_, idx) => (
          <Pressable
            key={idx}
            ref={slot<View>('indicator', { index: idx })}
            onPress={() => {
              go(idx);
            }}
            accessibilityRole="button"
            accessibilityLabel={`Slide ${idx + 1}`}
            accessibilityState={{ selected: idx === current }}
            style={{
              width: idx === current ? 18 : 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: idx === current ? colors.accent : colors.border,
              ...NO_OUTLINE,
            }}
          />
        ))}
        {showPlay ? (
          <Pressable
            ref={slot<View>('play-toggle')}
            onPress={togglePlay}
            accessibilityRole="button"
            accessibilityLabel={playing ? 'Pause autoplay' : 'Play autoplay'}
            style={{ padding: 4, marginLeft: 4, ...NO_OUTLINE }}
          >
            <Icon name={playing ? 'pause' : 'play'} size={13} color={colors.sub} />
          </Pressable>
        ) : null}
      </View>
      <Pressable
        ref={slot<View>('next')}
        disabled={!canNext}
        onPress={() => {
          go(current + 1);
        }}
        accessibilityRole="button"
        accessibilityLabel="Next slide"
        style={{ padding: 6, opacity: canNext ? 1 : 0.35, ...NO_OUTLINE }}
      >
        <Icon name="chevronRight" size={16} color={colors.text} />
      </Pressable>
    </View>
  );
}

export function Carousel(props: CarouselProps): React.ReactElement {
  const count = props.slides.length;
  const loop = props.loop === true;
  const [internal, setInternal] = useState(props.defaultPage ?? 0);
  const [playing, setPlaying] = useState(props.autoplay === true);
  const current = count === 0 ? 0 : Math.min(count - 1, Math.max(0, props.page ?? internal));
  const colors = useUiColors(props.dark);

  const go = (raw: number): void => {
    if (count === 0) return;
    const next = loop ? ((raw % count) + count) % count : Math.min(count - 1, Math.max(0, raw));
    if (props.page === undefined) setInternal(next);
    props.onPageChange?.(next);
  };

  useEffect(() => {
    if (!playing || count <= 1) return undefined;
    const timer = setInterval(() => {
      go(current + 1);
    }, props.autoplayInterval ?? 4000);
    return () => {
      clearInterval(timer);
    };
  }, [playing, current, count, props.autoplayInterval]);

  const sdkOptions = useMemo(
    () => ({
      page: current,
      count,
      loop,
      playing,
      onPageChange(next: number, details: { event?: Event }) {
        if (details.event?.isTrusted) go(next);
      },
    }),
    [current, count, loop, playing],
  );
  const sdk = useSdk('carousel', sdkOptions);
  const action = useActions<View>(
    'carousel',
    count > 0
      ? [
          {
            name: 'setPage',
            read: () => current,
            value: { type: 'number', minimum: 0, maximum: Math.max(0, count - 1) },
            run: (v) => {
              if (typeof v === 'number') go(Math.round(v));
            },
          },
        ]
      : [],
  );
  const slide = props.slides[current];

  return (
    <View
      ref={sdk.slot<View>('root', undefined, action)}
      accessibilityLabel={props.label ?? 'Carousel'}
      {...accessibilityProps(props.accessibility)}
      style={[{ gap: 10 }, weightStyle(props.weight), props.style]}
    >
      <View ref={sdk.slot<View>('viewport')} style={[cardBoxStyle(colors), { padding: 16, minHeight: 110, justifyContent: 'center' }]}>
        <View ref={sdk.slot<View>('content')}>
          {slide ? (
            <View ref={sdk.slot<View>('item', { index: current })} accessibilityLabel={slide.label}>
              {typeof slide.content === 'string' ? <RNText style={bodyTextStyle(colors)}>{slide.content}</RNText> : slide.content}
            </View>
          ) : null}
        </View>
      </View>
      <CarouselControls
        count={count}
        current={current}
        loop={loop}
        playing={playing}
        showPlay={props.autoplay === true}
        colors={colors}
        slot={sdk.slot}
        go={go}
        togglePlay={() => {
          setPlaying((prev) => !prev);
        }}
      />
    </View>
  );
}
