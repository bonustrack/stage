import { useMemo, useState } from 'react';
import { Image as RNImage, Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { Icon } from './icon';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, cardBoxStyle, pillButtonStyle, useUiColors } from './ui-styles';

export interface CropState {
  zoom: number;
  rotation: number;
  flipX: boolean;
}

export interface ImageCropperProps extends A2uiCommonProps {
  src: string;
  aspectRatio?: number;
  value?: CropState;
  defaultValue?: CropState;
  onValueChange?: (state: CropState) => void;
  label?: string;
  dark?: boolean;
  style?: ViewStyle;
}

const DEFAULT_CROP: CropState = { zoom: 1, rotation: 0, flipX: false };

function CropControls({
  state,
  colors,
  slot,
  commit,
}: {
  state: CropState;
  colors: ReturnType<typeof useUiColors>;
  slot: ReturnType<typeof useSdk>['slot'];
  commit: (next: CropState) => void;
}): React.ReactElement {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
      <Pressable
        ref={slot<View>('zoom')}
        onPress={() => {
          commit({ ...state, zoom: state.zoom >= 2.5 ? 1 : state.zoom + 0.25 });
        }}
        accessibilityRole="button"
        accessibilityLabel="Zoom image"
        style={pillButtonStyle(colors, false)}
      >
        <RNText style={bodyTextStyle(colors)}>{`Zoom ${state.zoom.toFixed(2)}x`}</RNText>
      </Pressable>
      <Pressable
        ref={slot<View>('rotate')}
        onPress={() => {
          commit({ ...state, rotation: state.rotation + 90 });
        }}
        accessibilityRole="button"
        accessibilityLabel="Rotate image"
        style={[pillButtonStyle(colors, false), { flexDirection: 'row', gap: 4 }]}
      >
        <Icon name="arrowRotateClockwise" size={14} color={colors.text} />
        <RNText style={bodyTextStyle(colors)}>{`${state.rotation} deg`}</RNText>
      </Pressable>
      <Pressable
        ref={slot<View>('flip')}
        onPress={() => {
          commit({ ...state, flipX: !state.flipX });
        }}
        accessibilityRole="button"
        accessibilityLabel="Flip image"
        style={pillButtonStyle(colors, state.flipX)}
      >
        <RNText style={{ ...bodyTextStyle(colors), color: state.flipX ? colors.accentText : colors.text }}>Flip</RNText>
      </Pressable>
    </View>
  );
}

export function ImageCropper(props: ImageCropperProps): React.ReactElement {
  const [internal, setInternal] = useState<CropState>(props.defaultValue ?? DEFAULT_CROP);
  const state = props.value ?? internal;
  const aspectRatio = props.aspectRatio ?? 1;
  const colors = useUiColors(props.dark);

  const commit = (next: CropState): void => {
    const clean: CropState = {
      zoom: Math.round(Math.min(3, Math.max(1, next.zoom)) * 100) / 100,
      rotation: ((next.rotation % 360) + 360) % 360,
      flipX: next.flipX,
    };
    if (props.value === undefined) setInternal(clean);
    props.onValueChange?.(clean);
  };

  const sdkOptions = useMemo(
    () => ({ aspectRatio, zoom: state.zoom, rotation: state.rotation }),
    [aspectRatio, state.zoom, state.rotation],
  );
  const sdk = useSdk('image-cropper', sdkOptions);
  const action = useActions<View>('image-cropper', [
    {
      name: 'setZoom',
      read: () => state.zoom,
      value: { type: 'number', minimum: 1, maximum: 3 },
      run: (v) => {
        if (typeof v === 'number') commit({ ...state, zoom: v });
      },
    },
  ]);

  return (
    <View
      ref={sdk.slot<View>('root', undefined, action)}
      accessibilityLabel={props.label ?? 'Image cropper'}
      {...accessibilityProps(props.accessibility)}
      style={[cardBoxStyle(colors), { padding: 12, gap: 10 }, weightStyle(props.weight), props.style]}
    >
      <View
        ref={sdk.slot<View>('viewport')}
        style={{
          height: 200,
          borderRadius: 6,
          overflow: 'hidden',
          backgroundColor: colors.raised,
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
        }}
      >
        <RNImage
          ref={sdk.slot<RNImage>('image')}
          source={{ uri: props.src }}
          resizeMode="cover"
          style={{
            width: '100%',
            height: '100%',
            transform: [{ scaleX: state.flipX ? -state.zoom : state.zoom }, { scaleY: state.zoom }, { rotate: `${state.rotation}deg` }],
          }}
        />
        <View
          ref={sdk.slot<View>('selection')}
          style={{
            position: 'absolute',
            width: Math.min(180, Math.round(140 * aspectRatio)),
            height: 140,
            borderWidth: 2,
            borderColor: '#ffffff',
            borderRadius: 4,
            pointerEvents: 'none',
          }}
        />
      </View>
      <CropControls state={state} colors={colors} slot={sdk.slot} commit={commit} />
    </View>
  );
}
