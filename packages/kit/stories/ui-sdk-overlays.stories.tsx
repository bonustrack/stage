import { useState } from 'react';
import type { Story } from '../gallery/story';
import { AlertDialog } from '../src/react-native/alert-dialog';
import { Button } from '../src/react-native/button';
import { Column } from '../src/react-native/column';
import { Dialog } from '../src/react-native/dialog';
import { Drawer } from '../src/react-native/drawer';
import { HoverCard } from '../src/react-native/hover-card';
import { Menubar } from '../src/react-native/menubar';
import { NavigationMenu } from '../src/react-native/navigation-menu';
import { Pagination } from '../src/react-native/pagination';
import { Popover } from '../src/react-native/popover';
import { Row } from '../src/react-native/row';
import { Text } from '../src/react-native/text';
import { Toolbar } from '../src/react-native/toolbar';
import { useDark } from './_controls';

export default { title: 'UI SDK Overlays' };

function OverlayDialogs({ dark }: { dark: boolean }) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  return (
    <Column gap={12}>
      <Row gap={10} wrap>
        <AlertDialog
          dark={dark}
          triggerLabel="Delete workspace"
          title="Delete workspace?"
          description="This permanently removes workspace history."
          confirmLabel="Delete"
          onConfirm={() => {
            setConfirmed(true);
          }}
        />
        <Button
          dark={dark}
          label="Open dialog"
          onPress={() => {
            setDialogOpen(true);
          }}
        />
        <Popover dark={dark} triggerLabel="Open popover" title="Quick info">
          <Text text="Popover panel details." />
        </Popover>
        <HoverCard dark={dark} trigger="@less">
          <Text text="Stage Labs founder." />
        </HoverCard>
        <Drawer dark={dark} triggerLabel="Open drawer" title="Filters">
          <Text text="Filter controls live inside this drawer." />
        </Drawer>
      </Row>
      {confirmed ? <Text text="Workspace deletion confirmed." size="xs" /> : null}
      <Dialog
        open={dialogOpen}
        onClose={() => {
          setDialogOpen(false);
        }}
        header={<Text text="Dialog header" fontWeight="semibold" />}
        footer={
          <Button
            dark={dark}
            label="Close dialog"
            onPress={() => {
              setDialogOpen(false);
            }}
          />
        }
        panelPadding={16}
      >
        <Text text="Direct Dialog export from @stage-labs/kit/react-native/dialog." />
      </Dialog>
    </Column>
  );
}

export const Controls: Story = () => {
  const dark = useDark();
  const [page, setPage] = useState(2);
  const [activeTool, setActiveTool] = useState('bold');
  return (
    <Column gap={20} maxWidth={640}>
      <OverlayDialogs dark={dark} />
      <Toolbar
        dark={dark}
        items={[
          {
            id: 'bold',
            label: 'Bold',
            active: activeTool === 'bold',
            onPress: () => {
              setActiveTool('bold');
            },
          },
          {
            id: 'italic',
            label: 'Italic',
            active: activeTool === 'italic',
            onPress: () => {
              setActiveTool('italic');
            },
          },
          {
            id: 'link',
            label: 'Link',
            active: activeTool === 'link',
            onPress: () => {
              setActiveTool('link');
            },
          },
        ]}
      />
      <Menubar
        dark={dark}
        menus={[
          {
            id: 'file',
            label: 'File',
            items: [
              { id: 'new', label: 'New document' },
              { id: 'export', label: 'Export PDF' },
            ],
          },
          {
            id: 'edit',
            label: 'Edit',
            items: [
              { id: 'undo', label: 'Undo' },
              { id: 'redo', label: 'Redo' },
            ],
          },
        ]}
      />
      <NavigationMenu
        dark={dark}
        defaultValue="docs"
        sections={[
          {
            value: 'docs',
            label: 'Docs',
            links: [
              { id: 'getting-started', label: 'Getting Started', description: 'Install @stage-labs/kit.' },
              { id: 'components', label: 'Components', description: 'Browse all 56 UI SDK families.' },
            ],
          },
          {
            value: 'guides',
            label: 'Guides',
            links: [{ id: 'webmcp', label: 'WebMCP Safety', description: 'Person-in-the-loop defaults.' }],
          },
        ]}
      />
      <Pagination dark={dark} count={8} page={page} onPageChange={setPage} />
    </Column>
  );
};
