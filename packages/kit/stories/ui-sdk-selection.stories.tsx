import { useState } from 'react';
import type { Story } from '../gallery/story';
import { Autocomplete } from '../src/react-native/autocomplete';
import { Avatar } from '../src/react-native/avatar';
import { Column } from '../src/react-native/column';
import { Combobox } from '../src/react-native/combobox';
import { Command } from '../src/react-native/command';
import { Listbox } from '../src/react-native/listbox';
import { Row } from '../src/react-native/row';
import { Select } from '../src/react-native/select';
import { Text } from '../src/react-native/text';
import { TokenInput } from '../src/react-native/token-input';
import { TriggerMenu } from '../src/react-native/trigger-menu';
import { useDark } from './_controls';

export default { title: 'UI SDK Selection' };

export const Controls: Story = () => {
  const dark = useDark();
  const [country, setCountry] = useState<string | null>('ch');
  const [framework, setFramework] = useState<string | null>('react');
  const [lastCommand, setLastCommand] = useState('None');
  return (
    <Column gap={20} maxWidth={600}>
      <Row gap={12} align="center">
        <Avatar dark={dark} name="Fabien Less" size={40} />
        <Avatar dark={dark} name="Emma Agent" size={40} />
      </Row>
      <Select
        dark={dark}
        label="Region"
        value={country}
        onValueChange={setCountry}
        options={[
          { value: 'ch', label: 'Switzerland' },
          { value: 'th', label: 'Thailand' },
          { value: 'fr', label: 'France' },
        ]}
      />
      <Listbox
        dark={dark}
        label="Environments"
        defaultValue={['staging']}
        options={[
          { value: 'dev', label: 'Development' },
          { value: 'staging', label: 'Staging' },
          { value: 'prod', label: 'Production' },
        ]}
      />
      <Combobox
        dark={dark}
        label="Framework"
        value={framework}
        onValueChange={setFramework}
        options={[
          { value: 'react', label: 'React' },
          { value: 'expo', label: 'Expo' },
          { value: 'vite', label: 'Vite' },
        ]}
      />
      <Autocomplete
        dark={dark}
        label="Package search"
        defaultValue="kit"
        suggestions={['@stage-labs/kit', '@ui-sdk/core', 'react-native-web', 'expo']}
      />
      <Command
        dark={dark}
        placeholder="Filter actions..."
        onSelect={setLastCommand}
        items={[
          { value: 'new-issue', label: 'New issue', group: 'Workspace', shortcut: 'Cmd+N' },
          { value: 'toggle-theme', label: 'Toggle theme', group: 'View', shortcut: 'Cmd+T' },
          { value: 'open-settings', label: 'Open settings', group: 'Workspace', shortcut: 'Cmd+,' },
        ]}
      />
      <Text text={`Last command: ${lastCommand}`} size="xs" />
      <TokenInput dark={dark} label="Tags" defaultTokens={['ui-sdk', 'webmcp']} />
      <TriggerMenu
        dark={dark}
        label="Mention composer"
        defaultValue="Ping @em"
        suggestions={[
          { value: 'emma', label: 'Emma' },
          { value: 'less', label: 'Less' },
          { value: 'tony', label: 'Tony' },
        ]}
      />
    </Column>
  );
};
