import { useMemo, useState } from 'react';
import { Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { Icon } from './icon';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, cardBoxStyle, headingTextStyle, NO_OUTLINE, useUiColors } from './ui-styles';

export interface FileEntry {
  id: string;
  name: string;
  size: number;
  type?: string;
}

export interface FileInputProps extends A2uiCommonProps {
  files?: readonly FileEntry[];
  defaultFiles?: readonly FileEntry[];
  onFilesChange?: (files: FileEntry[]) => void;
  onPickRequest?: () => void;
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
  label?: string;
  hint?: string;
  dark?: boolean;
  style?: ViewStyle;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function FileInput(props: FileInputProps): React.ReactElement {
  const {
    files,
    defaultFiles = [],
    onFilesChange,
    onPickRequest,
    accept,
    multiple = false,
    disabled = false,
    label = 'Upload files',
    hint = 'Select files from your device',
    dark,
    style,
    weight,
    accessibility,
  } = props;
  const [internal, setInternal] = useState<FileEntry[]>([...defaultFiles]);
  const list = files ?? internal;
  const colors = useUiColors(dark);

  const commit = (next: FileEntry[]): void => {
    if (disabled) return;
    if (files === undefined) setInternal(next);
    onFilesChange?.(next);
  };

  const sdkOptions = useMemo(() => ({ accept, multiple, disabled }), [accept, multiple, disabled]);
  const sdk = useSdk('file-input', sdkOptions);

  return (
    <View ref={sdk.slot<View>('root')} {...accessibilityProps(accessibility)} style={[{ gap: 10 }, weightStyle(weight), style]}>
      <Pressable
        ref={sdk.slot<View>('dropzone')}
        disabled={disabled}
        onPress={onPickRequest}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        style={[
          cardBoxStyle(colors),
          {
            borderStyle: 'dashed',
            padding: 18,
            alignItems: 'center',
            gap: 6,
            backgroundColor: colors.raised,
            opacity: disabled ? 0.5 : 1,
            ...NO_OUTLINE,
          },
        ]}
      >
        <Icon name="cloudUpload" size={22} color={colors.sub} />
        <RNText ref={sdk.slot<RNText>('trigger')} style={headingTextStyle(colors)}>
          {label}
        </RNText>
        <RNText style={bodyTextStyle(colors, true)}>{hint}</RNText>
      </Pressable>
      {list.length > 0 ? (
        <View ref={sdk.slot<View>('list')} style={{ gap: 6 }}>
          {list.map((file) => (
            <View
              key={file.id}
              ref={sdk.slot<View>('item', { id: file.id })}
              style={[
                cardBoxStyle(colors),
                { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 8 },
              ]}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <RNText style={bodyTextStyle(colors)} numberOfLines={1}>
                  {file.name}
                </RNText>
                <RNText style={bodyTextStyle(colors, true)}>{formatBytes(file.size)}</RNText>
              </View>
              <Pressable
                ref={sdk.slot<View>('item-remove', { id: file.id })}
                disabled={disabled}
                onPress={() => {
                  commit(list.filter((entry) => entry.id !== file.id));
                }}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${file.name}`}
                style={{ padding: 4, ...NO_OUTLINE }}
              >
                <Icon name="close" size={14} color={colors.sub} />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
