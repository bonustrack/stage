import { useMemo, useState } from 'react';
import { Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { Icon } from './icon';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, cardBoxStyle, NO_OUTLINE, useUiColors, type UiSurfaceColors } from './ui-styles';

export interface TreeNodeData {
  id: string;
  label: string;
  children?: readonly TreeNodeData[];
  disabled?: boolean;
}

export interface TreeProps extends A2uiCommonProps {
  nodes: readonly TreeNodeData[];
  selected?: string | null;
  defaultSelected?: string | null;
  onSelectChange?: (id: string) => void;
  expanded?: readonly string[];
  defaultExpanded?: readonly string[];
  onExpandedChange?: (ids: string[]) => void;
  label?: string;
  dark?: boolean;
  style?: ViewStyle;
}

function TreeIndicator({
  hasChildren,
  isExpanded,
  color,
}: {
  hasChildren: boolean;
  isExpanded: boolean;
  color: string;
}): React.ReactElement | null {
  if (!hasChildren) return null;
  return <Icon name={isExpanded ? 'chevronDown' : 'chevronRight'} size={13} color={color} />;
}

function TreeBranch({
  node,
  depth,
  selected,
  expanded,
  colors,
  slot,
  onToggleExpand,
  onSelect,
}: {
  node: TreeNodeData;
  depth: number;
  selected: string | null;
  expanded: readonly string[];
  colors: UiSurfaceColors;
  slot: ReturnType<typeof useSdk>['slot'];
  onToggleExpand: (id: string) => void;
  onSelect: (id: string) => void;
}): React.ReactElement {
  const hasChildren = Boolean(node.children?.length);
  const isExpanded = expanded.includes(node.id);
  const isSelected = selected === node.id;
  const blocked = node.disabled === true;

  return (
    <View ref={slot<View>('item', { value: node.id, disabled: blocked })}>
      <Pressable
        disabled={blocked}
        onPress={() => {
          onSelect(node.id);
          if (hasChildren) onToggleExpand(node.id);
        }}
        accessibilityRole="button"
        accessibilityLabel={node.label}
        accessibilityState={{ selected: isSelected, expanded: hasChildren ? isExpanded : undefined, disabled: blocked }}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          paddingLeft: 10 + depth * 18,
          paddingRight: 12,
          paddingVertical: 8,
          backgroundColor: isSelected ? colors.raised : 'transparent',
          opacity: blocked ? 0.45 : 1,
          ...NO_OUTLINE,
        }}
      >
        <View ref={slot<View>('indicator', { value: node.id })} style={{ width: 16, alignItems: 'center' }}>
          <TreeIndicator hasChildren={hasChildren} isExpanded={isExpanded} color={colors.sub} />
        </View>
        <Icon name={hasChildren ? 'folder1' : 'fileText'} size={15} color={colors.sub} />
        <RNText ref={slot<RNText>('label', { value: node.id })} style={bodyTextStyle(colors)}>
          {node.label}
        </RNText>
      </Pressable>
      {hasChildren && isExpanded ? (
        <View ref={slot<View>('group', { value: node.id })}>
          {node.children?.map((child) => (
            <TreeBranch
              key={child.id}
              node={child}
              depth={depth + 1}
              selected={selected}
              expanded={expanded}
              colors={colors}
              slot={slot}
              onToggleExpand={onToggleExpand}
              onSelect={onSelect}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function Tree(props: TreeProps): React.ReactElement {
  const [internalSelected, setInternalSelected] = useState<string | null>(props.defaultSelected ?? null);
  const [internalExpanded, setInternalExpanded] = useState<string[]>([...(props.defaultExpanded ?? [])]);
  const selected = props.selected !== undefined ? props.selected : internalSelected;
  const expanded = props.expanded ?? internalExpanded;
  const colors = useUiColors(props.dark);

  const select = (id: string): void => {
    if (props.selected === undefined) setInternalSelected(id);
    props.onSelectChange?.(id);
  };

  const toggleExpand = (id: string): void => {
    const next = expanded.includes(id) ? expanded.filter((v) => v !== id) : [...expanded, id];
    if (props.expanded === undefined) setInternalExpanded(next);
    props.onExpandedChange?.(next);
  };

  const sdkOptions = useMemo(() => ({ value: selected, expanded: [...expanded] }), [selected, expanded]);
  const sdk = useSdk('tree', sdkOptions);
  const treeAction = useActions<View>('tree', [
    {
      name: 'setValue',
      read: () => selected ?? '',
      value: { type: 'string' },
      run: (v) => {
        if (typeof v === 'string') select(v);
      },
    },
  ]);

  return (
    <View
      ref={sdk.slot<View>('root', undefined, treeAction)}
      accessibilityLabel={props.label ?? 'Tree'}
      {...accessibilityProps(props.accessibility)}
      style={[cardBoxStyle(colors), { paddingVertical: 4 }, weightStyle(props.weight), props.style]}
    >
      {props.nodes.map((node) => (
        <TreeBranch
          key={node.id}
          node={node}
          depth={0}
          selected={selected}
          expanded={expanded}
          colors={colors}
          slot={sdk.slot}
          onToggleExpand={toggleExpand}
          onSelect={select}
        />
      ))}
    </View>
  );
}
