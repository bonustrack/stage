import { describe, expect, mock, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ReactNativeWeb from 'react-native-web';
import { createSdkInstance } from '../src/react-native/sdk-registry.web';
import type { SdkFamily } from '../src/react-native/sdk-bridge';

mock.module('react-native', () => ReactNativeWeb);
mock.module('react-native-svg', () => import('react-native-svg/lib/module/elements.web.js'));

const { Accordion } = await import('../src/react-native/accordion');
const { AlertDialog } = await import('../src/react-native/alert-dialog');
const { Autocomplete } = await import('../src/react-native/autocomplete');
const { Avatar } = await import('../src/react-native/avatar');
const { Calendar } = await import('../src/react-native/calendar');
const { Carousel } = await import('../src/react-native/carousel');
const { Checkbox, CheckboxGroup } = await import('../src/react-native/checkbox');
const { Collapsible } = await import('../src/react-native/collapsible');
const { Combobox } = await import('../src/react-native/combobox');
const { Command } = await import('../src/react-native/command');
const { DateInput } = await import('../src/react-native/date-input');
const { DatePicker } = await import('../src/react-native/date-picker');
const { Drawer } = await import('../src/react-native/drawer');
const { Field, FieldGroup, FieldSet } = await import('../src/react-native/field');
const { FileInput } = await import('../src/react-native/file-input');
const { HoverCard } = await import('../src/react-native/hover-card');
const { ImageCropper } = await import('../src/react-native/image-cropper');
const { Input } = await import('../src/react-native/input');
const { Label } = await import('../src/react-native/label');
const { Listbox } = await import('../src/react-native/listbox');
const { Menubar } = await import('../src/react-native/menubar');
const { Meter } = await import('../src/react-native/meter');
const { NavigationMenu } = await import('../src/react-native/navigation-menu');
const { NumberInput } = await import('../src/react-native/number-input');
const { OTPInput } = await import('../src/react-native/otp-input');
const { Pagination } = await import('../src/react-native/pagination');
const { PasswordInput } = await import('../src/react-native/password-input');
const { Popover } = await import('../src/react-native/popover');
const { Preferences } = await import('../src/react-native/preferences');
const { Progress } = await import('../src/react-native/progress');
const { RadioGroup } = await import('../src/react-native/radio');
const { Rating } = await import('../src/react-native/rating');
const { Resizable } = await import('../src/react-native/resizable');
const { ScrollArea } = await import('../src/react-native/scroll-area');
const { SegmentedControl } = await import('../src/react-native/segmented-control');
const { Select } = await import('../src/react-native/select');
const { Separator } = await import('../src/react-native/separator');
const { Stepper } = await import('../src/react-native/stepper');
const { Switch } = await import('../src/react-native/switch');
const { Textarea } = await import('../src/react-native/textarea');
const { TimeInput } = await import('../src/react-native/time-input');
const { Timeline } = await import('../src/react-native/timeline');
const { ToastRegion, createToastStore } = await import('../src/react-native/toast');
const { Toggle, ToggleGroup } = await import('../src/react-native/toggle');
const { TokenInput } = await import('../src/react-native/token-input');
const { Toolbar } = await import('../src/react-native/toolbar');
const { Tree } = await import('../src/react-native/tree');
const { TriggerMenu } = await import('../src/react-native/trigger-menu');
const { Waterfall } = await import('../src/react-native/waterfall');

const REGISTERED_FAMILIES: readonly SdkFamily[] = [
  'accordion',
  'alert-dialog',
  'autocomplete',
  'avatar',
  'calendar',
  'carousel',
  'checkbox',
  'checkbox-group',
  'collapsible',
  'combobox',
  'command',
  'date-input',
  'date-picker',
  'dialog',
  'drawer',
  'field',
  'field-group',
  'field-set',
  'file-input',
  'hover-card',
  'image-cropper',
  'input',
  'label',
  'listbox',
  'menubar',
  'meter',
  'navigation-menu',
  'number-input',
  'otp-input',
  'pagination',
  'password-input',
  'popover',
  'preferences',
  'progress',
  'radio',
  'rating',
  'resizable',
  'scroll-area',
  'segmented-control',
  'select',
  'separator',
  'stepper',
  'switch',
  'textarea',
  'time-input',
  'timeline',
  'toast',
  'toggle',
  'toggle-group',
  'token-input',
  'toolbar',
  'tree',
  'trigger-menu',
  'waterfall',
];

describe('UI SDK core registry', () => {
  test('every registered UI SDK family instantiates a real @ui-sdk/core primitive and cleans up', () => {
    for (const family of REGISTERED_FAMILIES) {
      const opts = family === 'meter' ? { value: 50, min: 0, max: 100 } : {};
      const mounted = createSdkInstance(family, `test-${family}`, opts);
      expect(mounted).toBeDefined();
      expect(typeof mounted?.mount).toBe('function');
      expect(typeof mounted?.destroy).toBe('function');
      mounted?.destroy();
    }
  });
});

describe('UI SDK React Native components', () => {
  test('disclosure, feedback and layout components render cleanly', () => {
    expect(renderToStaticMarkup(<Accordion items={[{ value: 'a', title: 'FAQ', content: 'Answer' }]} defaultValue={['a']} />)).toContain(
      'Answer',
    );
    expect(
      renderToStaticMarkup(
        <Collapsible title="Details" defaultOpen>
          Hidden body
        </Collapsible>,
      ),
    ).toContain('Hidden body');
    expect(renderToStaticMarkup(<Meter value={60} label="Storage" />)).toContain('60%');
    expect(renderToStaticMarkup(<Progress value={40} label="Sync" />)).toContain('40%');
    expect(renderToStaticMarkup(<Separator />)).toContain('div');
    expect(renderToStaticMarkup(<Stepper steps={[{ value: '1', title: 'Account', content: 'Enter details' }]} />)).toContain(
      'Enter details',
    );
    expect(renderToStaticMarkup(<Timeline items={[{ id: '1', title: 'Created', time: '09:00', status: 'completed' }]} />)).toContain(
      'Created',
    );
    expect(renderToStaticMarkup(<ToastRegion items={[{ id: 't1', title: 'Saved', tone: 'success' }]} />)).toContain('Saved');
    expect(
      renderToStaticMarkup(
        <ScrollArea maxHeight={120}>
          <ReactNativeWeb.Text>Scrollable</ReactNativeWeb.Text>
        </ScrollArea>,
      ),
    ).toContain('Scrollable');
    expect(renderToStaticMarkup(<Preferences defaultValue="dark" />)).toContain('Appearance');
  });

  test('form and picker components render cleanly', () => {
    expect(renderToStaticMarkup(<Label htmlFor="name">Name</Label>)).toContain('Name');
    expect(
      renderToStaticMarkup(
        <FieldSet legend="Profile">
          <FieldGroup>
            <Field label="Email" description="Work email">
              <Input defaultValue="a@b.co" />
            </Field>
          </FieldGroup>
        </FieldSet>,
      ),
    ).toContain('Work email');
    expect(renderToStaticMarkup(<Textarea defaultValue="Notes" />)).toContain('Notes');
    expect(renderToStaticMarkup(<PasswordInput defaultValue="secret" />)).toContain('Password');
    expect(renderToStaticMarkup(<NumberInput defaultValue={5} min={0} max={10} />)).toContain('5');
    expect(renderToStaticMarkup(<OTPInput defaultValue="123456" separatorAfter={3} />)).toContain('-');
    expect(renderToStaticMarkup(<DateInput defaultValue={{ year: 2026, month: 12, day: 22 }} />)).toContain('2026');
    expect(renderToStaticMarkup(<TimeInput defaultValue={{ hour: 14, minute: 30 }} showSeconds />)).toContain('14');
    expect(renderToStaticMarkup(<Calendar defaultValue="2026-12-22" />)).toContain('December 2026');
    expect(renderToStaticMarkup(<DatePicker defaultValue="2026-12-22" />)).toContain('2026-12-22');
    expect(renderToStaticMarkup(<FileInput defaultFiles={[{ id: '1', name: 'doc.pdf', size: 2048 }]} />)).toContain('doc.pdf');
    expect(renderToStaticMarkup(<Rating defaultValue={4} />)).toContain('4/5');
    expect(renderToStaticMarkup(<Checkbox label="Agree" defaultChecked />)).toContain('Agree');
    expect(renderToStaticMarkup(<CheckboxGroup options={[{ value: 'a', label: 'Alpha' }]} defaultValue={['a']} />)).toContain('Alpha');
    expect(renderToStaticMarkup(<Switch label="Live" defaultChecked />)).toContain('Live');
    expect(renderToStaticMarkup(<RadioGroup options={[{ value: 'a', label: 'Option A' }]} defaultValue="a" />)).toContain('Option A');
    expect(
      renderToStaticMarkup(
        <SegmentedControl
          options={[
            { value: 'day', label: 'Day' },
            { value: 'week', label: 'Week' },
          ]}
        />,
      ),
    ).toContain('Day');
    expect(renderToStaticMarkup(<Toggle label="Bold" defaultPressed />)).toContain('Bold');
    expect(renderToStaticMarkup(<ToggleGroup items={[{ value: 'b', label: 'B' }]} defaultValue={['b']} />)).toContain('B');
  });

  test('selection, overlay, navigation and data components render cleanly', () => {
    expect(renderToStaticMarkup(<Select options={[{ value: 'us', label: 'United States' }]} defaultValue="us" />)).toContain(
      'United States',
    );
    expect(renderToStaticMarkup(<Listbox options={[{ value: 'a', label: 'First' }]} defaultValue={['a']} />)).toContain('First');
    expect(renderToStaticMarkup(<Combobox options={[{ value: 'ts', label: 'TypeScript' }]} defaultValue="ts" />)).toContain('TypeScript');
    expect(renderToStaticMarkup(<Autocomplete suggestions={['React', 'Rust']} defaultValue="Re" />)).toContain('Re');
    expect(renderToStaticMarkup(<Command items={[{ value: 'new', label: 'New File', shortcut: 'Cmd+N' }]} />)).toContain('New File');
    expect(renderToStaticMarkup(<TokenInput defaultTokens={['kit', 'sdk']} />)).toContain('kit');
    expect(renderToStaticMarkup(<TriggerMenu suggestions={[{ value: 'emma', label: 'Emma' }]} defaultValue="Hi @em" />)).toContain('@Emma');
    expect(renderToStaticMarkup(<Avatar name="Fabien Less" />)).toContain('FL');
    expect(renderToStaticMarkup(<AlertDialog triggerLabel="Delete" title="Confirm delete" description="Cannot be undone." />)).toContain(
      'Delete',
    );
    expect(
      renderToStaticMarkup(
        <Popover triggerLabel="Info" title="Details" defaultOpen>
          <ReactNativeWeb.Text>Body</ReactNativeWeb.Text>
        </Popover>,
      ),
    ).toContain('Details');
    expect(
      renderToStaticMarkup(
        <HoverCard trigger="@less" defaultOpen>
          <ReactNativeWeb.Text>Operator</ReactNativeWeb.Text>
        </HoverCard>,
      ),
    ).toContain('Operator');
    expect(
      renderToStaticMarkup(
        <Drawer triggerLabel="Open Drawer" title="Filters">
          <ReactNativeWeb.Text>Content</ReactNativeWeb.Text>
        </Drawer>,
      ),
    ).toContain('Open Drawer');
    expect(renderToStaticMarkup(<Toolbar items={[{ id: 'b', label: 'Bold', active: true }]} />)).toContain('Bold');
    expect(renderToStaticMarkup(<Menubar menus={[{ id: 'file', label: 'File', items: [{ id: 'new', label: 'New' }] }]} />)).toContain(
      'File',
    );
    expect(
      renderToStaticMarkup(
        <NavigationMenu sections={[{ value: 'docs', label: 'Docs', links: [{ id: '1', label: 'Intro' }] }]} defaultValue="docs" />,
      ),
    ).toContain('Intro');
    expect(renderToStaticMarkup(<Pagination count={10} defaultPage={5} />)).toContain('10');
    expect(renderToStaticMarkup(<Carousel slides={[{ id: '1', content: 'Slide One' }]} />)).toContain('Slide One');
    expect(
      renderToStaticMarkup(
        <Resizable
          panels={[
            { id: 'a', content: <ReactNativeWeb.Text>Left</ReactNativeWeb.Text> },
            { id: 'b', content: <ReactNativeWeb.Text>Right</ReactNativeWeb.Text> },
          ]}
        />,
      ),
    ).toContain('Left');
    expect(
      renderToStaticMarkup(
        <Tree nodes={[{ id: 'src', label: 'src', children: [{ id: 'index', label: 'index.ts' }] }]} defaultExpanded={['src']} />,
      ),
    ).toContain('index.ts');
    expect(renderToStaticMarkup(<Waterfall spans={[{ id: 's1', label: 'GET /api', start: 0, duration: 42 }]} />)).toContain('42ms');
    expect(renderToStaticMarkup(<ImageCropper src="https://example.com/a.png" />)).toContain('Zoom 1.00x');
  });

  test('createToastStore manages push, subscribe, dismiss and clear', () => {
    const store = createToastStore();
    let notifications = 0;
    const unsub = store.subscribe(() => {
      notifications += 1;
    });
    const id = store.push({ title: 'Saved', tone: 'success' });
    expect(store.getItems()).toHaveLength(1);
    expect(store.getItems()[0]?.id).toBe(id);
    expect(notifications).toBe(1);
    store.dismiss(id);
    expect(store.getItems()).toHaveLength(0);
    store.push({ title: 'One' });
    store.push({ title: 'Two' });
    store.clear();
    expect(store.getItems()).toHaveLength(0);
    unsub();
  });
});
