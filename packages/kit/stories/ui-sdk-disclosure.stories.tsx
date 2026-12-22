import { useState } from 'react';
import type { Story } from '../gallery/story';
import { Accordion } from '../src/react-native/accordion';
import { Button } from '../src/react-native/button';
import { Collapsible } from '../src/react-native/collapsible';
import { Column } from '../src/react-native/column';
import { Meter } from '../src/react-native/meter';
import { Preferences } from '../src/react-native/preferences';
import { Progress } from '../src/react-native/progress';
import { Row } from '../src/react-native/row';
import { ScrollArea } from '../src/react-native/scroll-area';
import { Separator } from '../src/react-native/separator';
import { Stepper } from '../src/react-native/stepper';
import { Text } from '../src/react-native/text';
import { Timeline } from '../src/react-native/timeline';
import { ToastRegion, type ToastItem } from '../src/react-native/toast';
import { useDark } from './_controls';

export default { title: 'UI SDK Disclosure' };

function DisclosureSection({ dark }: { dark: boolean }) {
  const [scheme, setScheme] = useState<'system' | 'light' | 'dark'>('system');
  const [toasts, setToasts] = useState<ToastItem[]>([
    { id: 't1', title: 'Workspace synced', description: 'All changes saved locally.', tone: 'success' },
  ]);
  return (
    <Column gap={16}>
      <Accordion
        dark={dark}
        defaultValue={['faq-1']}
        items={[
          { value: 'faq-1', title: 'What is UI SDK?', content: 'Headless DOM behavior bound directly to Kit components.' },
          { value: 'faq-2', title: 'Does native stay clean?', content: 'Yes, native bundles never import @ui-sdk packages.' },
        ]}
      />
      <Collapsible dark={dark} title="Release details" defaultOpen>
        <Text text="All 56 UI SDK families are available from @stage-labs/kit." />
      </Collapsible>
      <Preferences dark={dark} value={scheme} onValueChange={setScheme} />
      <Row gap={8}>
        <Button
          dark={dark}
          label="Push toast"
          onPress={() => {
            setToasts((prev) => [
              ...prev,
              { id: `t-${String(prev.length + 1)}`, title: 'Saved draft', description: 'Ready for review.', tone: 'info' },
            ]);
          }}
        />
      </Row>
      <ToastRegion
        dark={dark}
        items={toasts}
        onDismiss={(id) => {
          setToasts((prev) => prev.filter((item) => item.id !== id));
        }}
      />
    </Column>
  );
}

function ProgressSection({ dark }: { dark: boolean }) {
  return (
    <Column gap={16}>
      <Meter dark={dark} value={72} min={0} max={100} optimum={80} label="Storage usage" />
      <Progress dark={dark} value={45} label="Index sync" />
      <Separator dark={dark} />
      <Stepper
        dark={dark}
        steps={[
          { value: 'account', title: 'Account', description: 'Verify identity', content: 'Enter your workspace handle.' },
          { value: 'review', title: 'Review', description: 'Confirm settings', content: 'Check your default preferences.' },
          { value: 'launch', title: 'Launch', description: 'Go live', content: 'Everything is ready to publish.' },
        ]}
      />
      <Timeline
        dark={dark}
        items={[
          { id: '1', title: 'Spec approved', description: 'All 56 families scoped', time: '09:00', status: 'completed' },
          { id: '2', title: 'Primitives wired', description: 'Web bridge connected', time: '11:30', status: 'current' },
          { id: '3', title: 'Browser verification', description: 'Playwright checks', time: '14:00', status: 'upcoming' },
        ]}
      />
      <ScrollArea dark={dark} maxHeight={96}>
        <Column gap={6}>
          <Text text="Scrollable row 1" />
          <Text text="Scrollable row 2" />
          <Text text="Scrollable row 3" />
          <Text text="Scrollable row 4" />
          <Text text="Scrollable row 5" />
        </Column>
      </ScrollArea>
    </Column>
  );
}

export const Controls: Story = () => {
  const dark = useDark();
  return (
    <Column gap={24} maxWidth={600}>
      <DisclosureSection dark={dark} />
      <ProgressSection dark={dark} />
    </Column>
  );
};
