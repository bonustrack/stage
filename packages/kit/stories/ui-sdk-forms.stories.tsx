import { useState } from 'react';
import type { Story } from '../gallery/story';
import { Calendar } from '../src/react-native/calendar';
import { Checkbox, CheckboxGroup } from '../src/react-native/checkbox';
import { Column } from '../src/react-native/column';
import { DateInput } from '../src/react-native/date-input';
import { DatePicker } from '../src/react-native/date-picker';
import { Field, FieldGroup, FieldSet } from '../src/react-native/field';
import { FileInput } from '../src/react-native/file-input';
import { Input } from '../src/react-native/input';
import { Label } from '../src/react-native/label';
import { NumberInput } from '../src/react-native/number-input';
import { OTPInput } from '../src/react-native/otp-input';
import { PasswordInput } from '../src/react-native/password-input';
import { RadioGroup } from '../src/react-native/radio';
import { Rating } from '../src/react-native/rating';
import { SegmentedControl } from '../src/react-native/segmented-control';
import { Switch } from '../src/react-native/switch';
import { Textarea } from '../src/react-native/textarea';
import { TimeInput } from '../src/react-native/time-input';
import { Toggle, ToggleGroup } from '../src/react-native/toggle';
import { useDark } from './_controls';

export default { title: 'UI SDK Forms' };

function TextAndSecretSection({ dark }: { dark: boolean }) {
  const [name, setName] = useState('Fabien');
  const [notes, setNotes] = useState('Ship clean primitives');
  return (
    <FieldSet dark={dark} legend="Account fields">
      <FieldGroup>
        <Label dark={dark} htmlFor="display-name">
          Display name
        </Label>
        <Field dark={dark} label="Display name" description="Shown to collaborators.">
          <Input dark={dark} value={name} onValueChange={setName} placeholder="Your name" label="Display name" />
        </Field>
        <Field dark={dark} label="Notes">
          <Textarea dark={dark} value={notes} onValueChange={setNotes} label="Notes" />
        </Field>
        <PasswordInput dark={dark} label="Account password" defaultValue="" placeholder="Enter password" />
        <OTPInput dark={dark} label="Verification code" length={6} separatorAfter={3} />
        <FileInput dark={dark} label="Attachments" defaultFiles={[{ id: 'spec', name: 'spec.pdf', size: 16384 }]} />
      </FieldGroup>
    </FieldSet>
  );
}

function PickersSection({ dark }: { dark: boolean }) {
  const [qty, setQty] = useState<number | null>(4);
  const [score, setScore] = useState(4);
  const [date, setDate] = useState<string | null>('2026-12-22');
  return (
    <Column gap={16}>
      <NumberInput dark={dark} label="Seats" value={qty} min={1} max={20} onValueChange={setQty} />
      <Rating dark={dark} label="Quality rating" value={score} onValueChange={setScore} />
      <DateInput dark={dark} label="Release date" defaultValue={{ year: 2026, month: 12, day: 22 }} />
      <TimeInput dark={dark} label="Standup time" defaultValue={{ hour: 9, minute: 30 }} showSeconds />
      <DatePicker dark={dark} label="Target date" value={date} onValueChange={setDate} />
      <Calendar dark={dark} value={date} onValueChange={setDate} />
    </Column>
  );
}

function ChoicesSection({ dark }: { dark: boolean }) {
  const [agreed, setAgreed] = useState(true);
  const [enabled, setEnabled] = useState(false);
  return (
    <Column gap={16}>
      <Checkbox dark={dark} label="Enable keyboard hints" checked={agreed} onCheckedChange={setAgreed} />
      <CheckboxGroup
        dark={dark}
        defaultValue={['web']}
        options={[
          { value: 'web', label: 'Web' },
          { value: 'ios', label: 'iOS' },
          { value: 'android', label: 'Android' },
        ]}
      />
      <Switch dark={dark} label="Auto-save drafts" checked={enabled} onCheckedChange={setEnabled} />
      <RadioGroup
        dark={dark}
        label="Release track"
        defaultValue="beta"
        options={[
          { value: 'beta', label: 'Beta' },
          { value: 'stable', label: 'Stable' },
        ]}
      />
      <SegmentedControl
        dark={dark}
        defaultValue="day"
        options={[
          { value: 'day', label: 'Day' },
          { value: 'week', label: 'Week' },
          { value: 'month', label: 'Month' },
        ]}
      />
      <Toggle dark={dark} label="Pin toolbar" defaultPressed />
      <ToggleGroup
        dark={dark}
        defaultValue={['bold']}
        items={[
          { value: 'bold', label: 'Bold' },
          { value: 'italic', label: 'Italic' },
          { value: 'code', label: 'Code' },
        ]}
      />
    </Column>
  );
}

export const Controls: Story = () => {
  const dark = useDark();
  return (
    <Column gap={24} maxWidth={600}>
      <TextAndSecretSection dark={dark} />
      <PickersSection dark={dark} />
      <ChoicesSection dark={dark} />
    </Column>
  );
};
