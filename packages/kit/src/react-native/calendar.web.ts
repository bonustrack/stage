import { useId, useLayoutEffect, useRef } from 'react';
import type { View } from 'react-native';
import type { PrimitiveInstance } from '@ui-sdk/core';
import { calendar } from '@ui-sdk/core/calendar';
import { datePicker } from '@ui-sdk/core/date-picker';
import { parseWallClock, toISODate } from './date-time-input.model';
import type { UseCalendar } from './parts';
import { mountPart } from './sdk-parts';

function limit(value?: string) {
  const day = parseWallClock(value)?.date;
  return day ? toISODate(day) : undefined;
}

function picker(id: string, props: Parameters<UseCalendar>[0], focus: { current: string | null }) {
  const { view, selDate, onPick, onShift, inRange } = props;
  const options = {
    id,
    value: selDate && toISODate(selDate),
    month: toISODate(view).slice(0, 7),
    weekStartsOn: 0,
    min: limit(props.min),
    max: limit(props.max),
    onValueChange(value: unknown, details: { event?: Event }) {
      const day = typeof value === 'string' && parseWallClock(value)?.date;
      if (details.event?.isTrusted && day && inRange(day)) onPick(day);
    },
    onFocusedChange(value: string | null, details: { event?: Event }) {
      if (details.event?.isTrusted) focus.current = value;
    },
    onMonthChange(month: string, details: { event?: Event }) {
      const next = parseWallClock(`${month}-01`)?.date;
      if (details.event?.isTrusted && next) onShift((next.getFullYear() - view.getFullYear()) * 12 + next.getMonth() - view.getMonth());
    },
  };
  return props.mode === 'date' ? datePicker({ ...options, open: true }) : calendar(options);
}

export const useCalendar: UseCalendar = (props) => {
  const id = useId();
  const ref = useRef<View>(null);
  const focus = useRef<string | null>(null);
  useLayoutEffect(() => {
    const grid = ref.current;
    if (!(grid instanceof HTMLElement)) return;
    const instance: PrimitiveInstance = picker(id, props, focus);
    const remove = [mountPart(grid, instance.part('grid', { offset: 0 }))];
    for (const cell of grid.querySelectorAll<HTMLElement>(':scope > [aria-label]')) {
      const value = cell.getAttribute('aria-label');
      if (!value || !limit(value)) continue;
      remove.push(mountPart(cell, instance.part('day', { value, offset: 0 })));
      if (focus.current === value) cell.focus();
    }
    focus.current = null;
    return () => {
      for (const detach of remove.reverse()) detach();
      instance.destroy();
    };
  }, [props, id]);
  return ref;
};
