import type { Story } from '../gallery/story';
import { Carousel } from '../src/react-native/carousel';
import { Column } from '../src/react-native/column';
import { ImageCropper } from '../src/react-native/image-cropper';
import { Resizable } from '../src/react-native/resizable';
import { Text } from '../src/react-native/text';
import { Tree } from '../src/react-native/tree';
import { Waterfall } from '../src/react-native/waterfall';
import { useDark } from './_controls';

export default { title: 'UI SDK Data' };

const SAMPLE_IMAGE =
  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200"><rect width="320" height="200" fill="%233b82f6"/><circle cx="160" cy="100" r="60" fill="%23ffffff"/></svg>';

export const Controls: Story = () => {
  const dark = useDark();
  return (
    <Column gap={24} maxWidth={640}>
      <Carousel
        dark={dark}
        slides={[
          { id: 'slide-1', content: 'Slide 1: Interactive carousel powered by @ui-sdk/core/carousel.' },
          { id: 'slide-2', content: 'Slide 2: Supports next, previous and direct dot navigation.' },
          { id: 'slide-3', content: 'Slide 3: Works identically on native and web.' },
        ]}
      />
      <Resizable
        dark={dark}
        defaultLayout={[40, 60]}
        panels={[
          { id: 'left', content: <Text text="Sidebar pane" /> },
          { id: 'right', content: <Text text="Editor pane" /> },
        ]}
      />
      <Tree
        dark={dark}
        defaultExpanded={['packages']}
        nodes={[
          {
            id: 'packages',
            label: 'packages',
            children: [
              { id: 'kit', label: 'kit' },
              { id: 'ui-sdk', label: 'ui-sdk-bridge.web.ts' },
            ],
          },
          { id: 'readme', label: 'README.md' },
        ]}
      />
      <Waterfall
        dark={dark}
        spans={[
          { id: 'dns', label: 'DNS lookup', start: 0, duration: 18 },
          { id: 'tls', label: 'TLS handshake', start: 18, duration: 34 },
          { id: 'api', label: 'GET /kit/status', start: 52, duration: 76 },
        ]}
      />
      <ImageCropper dark={dark} src={SAMPLE_IMAGE} />
    </Column>
  );
};
