import { useState } from 'react';
import { Image as RNImage, Text as RNText, View, type ViewStyle } from 'react-native';
import { fontName } from '../tokens';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { useSdk } from './sdk-bridge';
import { useUiColors } from './ui-styles';

export interface AvatarProps extends A2uiCommonProps {
  src?: string;
  name?: string;
  fallback?: string;
  size?: number;
  dark?: boolean;
  style?: ViewStyle;
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return (parts[0] ?? '?').slice(0, 2).toUpperCase();
  return `${(parts[0] ?? '')[0] ?? ''}${(parts[parts.length - 1] ?? '')[0] ?? ''}`.toUpperCase();
}

export function Avatar(props: AvatarProps): React.ReactElement {
  const size = props.size ?? 40;
  const [failed, setFailed] = useState(false);
  const colors = useUiColors(props.dark);
  const sdk = useSdk('avatar');
  const label = props.fallback ?? initialsOf(props.name ?? '?');
  const showImage = Boolean(props.src) && !failed;

  return (
    <View
      ref={sdk.slot<View>('root')}
      accessibilityRole="image"
      accessibilityLabel={props.name ?? label}
      {...accessibilityProps(props.accessibility)}
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.raised,
          borderWidth: 1,
          borderColor: colors.border,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
        },
        weightStyle(props.weight),
        props.style,
      ]}
    >
      {showImage ? (
        <RNImage
          ref={sdk.slot<RNImage>('image')}
          source={{ uri: props.src }}
          onError={() => {
            setFailed(true);
          }}
          style={{ width: size, height: size }}
        />
      ) : (
        <RNText
          ref={sdk.slot<RNText>('fallback')}
          style={{ color: colors.text, fontSize: Math.max(11, Math.round(size * 0.36)), fontFamily: fontName.head }}
        >
          {label}
        </RNText>
      )}
    </View>
  );
}
