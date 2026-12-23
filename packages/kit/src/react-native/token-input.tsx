import { useMemo, useState } from 'react';
import { Pressable, Text as RNText, TextInput, View, type ViewStyle } from 'react-native';
import { RADIUS_SCALE } from '../tokens';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { Icon } from './icon';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, inputBoxStyle, NO_OUTLINE, useUiColors } from './ui-styles';

export interface TokenInputProps extends A2uiCommonProps {
  tokens?: readonly string[];
  defaultTokens?: readonly string[];
  onTokensChange?: (tokens: string[]) => void;
  placeholder?: string;
  label?: string;
  disabled?: boolean;
  dark?: boolean;
  style?: ViewStyle;
}

export function TokenInput(props: TokenInputProps): React.ReactElement {
  const [internal, setInternal] = useState<string[]>([...(props.defaultTokens ?? [])]);
  const [draft, setDraft] = useState('');
  const list = props.tokens ?? internal;
  const disabled = props.disabled === true;
  const colors = useUiColors(props.dark);

  const commit = (next: string[]): void => {
    if (disabled) return;
    if (props.tokens === undefined) setInternal(next);
    props.onTokensChange?.(next);
  };

  const addToken = (raw: string): void => {
    const clean = raw.trim();
    if (!clean || list.includes(clean)) return;
    commit([...list, clean]);
    setDraft('');
  };

  const sdkOptions = useMemo(() => ({ disabled }), [disabled]);
  const sdk = useSdk('token-input', sdkOptions);
  const tokenAction = useActions<TextInput>(
    'token-input',
    disabled
      ? []
      : [
          {
            name: 'insert',
            read: () => list.join(','),
            value: { type: 'string', maxLength: 64 },
            run: (v) => {
              if (typeof v === 'string') addToken(v);
            },
          },
        ],
  );

  return (
    <View
      ref={sdk.slot<View>('root')}
      {...accessibilityProps(props.accessibility)}
      style={[
        inputBoxStyle(colors, disabled),
        { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, paddingVertical: 6 },
        weightStyle(props.weight),
        props.style,
      ]}
    >
      {list.map((token) => (
        <View
          key={token}
          ref={sdk.slot<View>('token', { value: token })}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            paddingHorizontal: 8,
            paddingVertical: 3,
            borderRadius: RADIUS_SCALE.pill,
            backgroundColor: colors.bg,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <RNText style={bodyTextStyle(colors)}>{token}</RNText>
          {disabled ? null : (
            <Pressable
              ref={sdk.slot<View>('token-remove', { value: token })}
              onPress={() => {
                commit(list.filter((entry) => entry !== token));
              }}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${token}`}
              style={{ padding: 2, ...NO_OUTLINE }}
            >
              <Icon name="close" size={12} color={colors.sub} />
            </Pressable>
          )}
        </View>
      ))}
      <TextInput
        ref={sdk.slot<TextInput>('editor', undefined, tokenAction)}
        value={draft}
        editable={!disabled}
        onChangeText={(text) => {
          if (text.endsWith(',')) {
            addToken(text.slice(0, -1));
            return;
          }
          setDraft(text);
        }}
        onSubmitEditing={() => {
          addToken(draft);
        }}
        placeholder={props.placeholder ?? 'Add token...'}
        placeholderTextColor={colors.sub}
        accessibilityLabel={props.label ?? 'Token input'}
        style={[{ minWidth: 90, flex: 1, padding: 0, margin: 0, ...NO_OUTLINE }, bodyTextStyle(colors)]}
      />
    </View>
  );
}
