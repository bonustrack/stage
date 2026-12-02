import { useEffect } from 'react';
import { usePathname } from 'expo-router';
import { isRailRoute } from '../tabs/splitRoutes';
import { isOnboardingRoute } from '../onboarding/nextRoute.model';
import { usePalette } from '../../lib/theme';
import { desktopTitleBarInset, useWebTabRail, WEB_TAB_RAIL_WIDTH } from '../../lib/webLayout';
import { Column, pinnedEdges } from '../layout';

const DRAG_REGION = { dataSet: { stagedrag: '1' } };
const CHROME_LAYER = 50;
const PANEL_RADIUS = 8;

export function TopChrome({ decorated }: { decorated: boolean }): React.ReactElement | null {
  const inset = desktopTitleBarInset();
  const pathname = usePathname();
  const wide = useWebTabRail() && decorated && !isOnboardingRoute(pathname);
  const railed = wide && isRailRoute(pathname);
  const { border } = usePalette();
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.style.setProperty('--stage-top-inset', `${inset}px`);
  }, [inset]);
  if (inset === 0) return null;
  const edge = { width: 1, color: border };
  return (
    <>
      <Column
        height={inset}
        surface={wide ? 'toolbar' : 'none'}
        style={pinnedEdges({ top: 0, left: 0, right: 0 }, CHROME_LAYER)}
        {...DRAG_REGION}
      />
      {wide ? (
        <Column
          pointerEvents="none"
          border={railed ? { top: edge, left: edge } : { top: edge }}
          style={[
            pinnedEdges({ top: inset, bottom: 0, right: 0, left: railed ? WEB_TAB_RAIL_WIDTH - 1 : 0 }, CHROME_LAYER),
            { borderTopLeftRadius: railed ? PANEL_RADIUS : 0 },
          ]}
        />
      ) : null}
    </>
  );
}
