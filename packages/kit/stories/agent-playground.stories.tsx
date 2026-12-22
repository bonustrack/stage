import { useEffect, useMemo, useState } from 'react';
import type { Story } from '../gallery/story';
import { createA2uiClient } from '../src/a2ui/client';
import { A2uiSurface } from '../src/react-native/a2ui-surface';
import { loadBindings, withBindings } from '../src/react-native/load-bindings.web';
import { Button } from '../src/react-native/button';
import { CheckBox } from '../src/react-native/check-box';
import { Column } from '../src/react-native/column';
import { Row } from '../src/react-native/row';
import { Text } from '../src/react-native/text';
import { TextField } from '../src/react-native/text-field';

export default { title: 'Agent Playground' };

const surfaceId = 'preferences';

function preferences() {
  const client = createA2uiClient({ send: () => undefined });
  client.receive({
    version: 'v1.0',
    createSurface: {
      surfaceId,
      catalogId: 'https://kit.stage.box/a2ui/v1_0/catalog.json',
      dataModel: { enabled: false, volume: 40, search: '' },
      components: [
        { id: 'root', component: 'Column', children: ['enabled', 'volume', 'search'] },
        { id: 'enabled', component: 'CheckBox', label: 'Notifications', displayStyle: 'switch', value: { '@path': '/enabled' } },
        { id: 'volume', component: 'Slider', label: 'Volume', min: 0, max: 100, steps: 10, value: { '@path': '/volume' } },
        { id: 'search', component: 'TextField', label: 'Search', value: { '@path': '/search' } },
      ],
    },
  });
  client.receive({
    version: 'v1.0',
    createSurface: {
      surfaceId: 'summary',
      catalogId: 'https://kit.stage.box/a2ui/v1_0/catalog.json',
      components: [{ id: 'root', component: 'Text', text: 'This screen has no actions. Inspect still finds the frame.' }],
    },
  });
  return client;
}

function Observation() {
  const [last, setLast] = useState('No changes yet');
  useEffect(
    () =>
      withBindings(({ observe }) =>
        observe(
          ({ component, key, source }) => {
            if (['checkbox', 'switch', 'slider', 'input', 'textarea'].includes(component)) setLast(`${component}.${key} (${source})`);
          },
          { within: () => document.getElementById('kit-sample') },
        ),
      ),
    [],
  );
  return <Text text={`Last SDK change: ${last}`} size="xs" selectable />;
}

export const Controls: Story = () => {
  const client = useMemo(preferences, []);
  const [output, setOutput] = useState('Inspect the frame to see the safe state.');
  const [mounted, setMounted] = useState(true);
  const [summary, setSummary] = useState(false);
  const request = async (write: boolean) => {
    const bindings = await loadBindings();
    if (!bindings) {
      setOutput('Web interactions are unavailable.');
      return;
    }
    const { kitAgent } = bindings;
    const frames = await kitAgent(document, 'query', { kind: 'frame' });
    const frame = frames.components?.[0];
    if (!frame || !('ref' in frame)) return;
    const result = await kitAgent(document, 'query', { within: frame.ref });
    const toggle = result.components?.find((item) => 'component' in item && item.component === 'switch');
    if (write && toggle && 'ref' in toggle) {
      const args = [!('checked' in toggle && toggle.checked)];
      const applied = await kitAgent(document, 'act', { steps: [{ ref: toggle.ref, action: 'setChecked', args }] });
      setOutput(JSON.stringify(applied, null, 2));
    } else setOutput(JSON.stringify({ frame, controls: result.components }, null, 2));
  };
  return (
    <Column nativeID="kit-sample" gap={16} maxWidth={540}>
      <Observation />
      <Text text="Edit a live A2UI frame, change its model or review an agent request. No extension or model is required." />
      {mounted ? <A2uiSurface client={client} surfaceId={summary ? 'summary' : surfaceId} /> : null}
      <Row gap={8}>
        <Button
          label="Inspect"
          disabled={!mounted}
          onPress={() => {
            void request(false);
          }}
        />
        <Button
          label="Ask to toggle"
          disabled={!mounted || summary}
          onPress={() => {
            void request(true);
          }}
        />
        <Button
          label="Model: 70"
          disabled={!mounted || summary}
          onPress={() => {
            client.receive({ version: 'v1.0', updateDataModel: { surfaceId, path: '/volume', value: 70 } });
          }}
        />
      </Row>
      <Row gap={8}>
        <Button
          label={summary ? 'Preferences' : 'Summary'}
          disabled={!mounted}
          onPress={() => {
            setSummary(!summary);
            setOutput('Inspect the new screen to get fresh refs.');
          }}
        />
        <Button
          label={mounted ? 'Unmount' : 'Mount'}
          onPress={() => {
            setMounted(!mounted);
          }}
        />
      </Row>
      <Text text={output} fontFamily="mono" size="xs" selectable />
      <Text text="Local controls: use Ctrl or Cmd + Z to undo a check, add Shift to redo. Text values are omitted from inspection." />
      <CheckBox label="Local preference" />
      <CheckBox label="Settings" value={false} />
      <Text text="The host keeps Settings off. A proposed change returns not-applied." size="xs" />
      <TextField label="Notes" variant="longText" />
      <TextField label="Password" variant="obscured" />
    </Column>
  );
};
