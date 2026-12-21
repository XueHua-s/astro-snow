import { cn } from '@lib/utils';
import {
  motion,
  AnimatePresence,
  useReducedMotion,
  type Transition,
} from 'motion/react';
import React, { useId, useState } from 'react';

export type OptionType<T extends string | number = string | number> = {
  label?: string;
  value: T;
  icon?: React.ComponentType<{ className?: string }>;
} | null;

type SegmentedProps<T extends string | number = string | number> = {
  options: OptionType<T>[]; // 选项
  defaultValue?: T; // 默认值
  onChange?: (value: T) => void;
  className?: string;
  indicateClass?: string;
  itemClass?: string;
  id?: string;
  label?: string;
  value?: T; // 受控
};

const INSTANT: Transition = { duration: 0 };
const SPRING: Transition = { type: 'spring', stiffness: 400, damping: 30 };
const LABEL_TRANSITION: Transition = {
  width: { duration: 0.2, ease: 'easeInOut' },
  opacity: { duration: 0.15, ease: 'easeInOut' },
};
const LABEL_HIDDEN = { width: 0, opacity: 0 };
const LABEL_SHOWN = { width: 'auto', opacity: 1 };

export const Segmented = <T extends string | number = string | number>({
  options,
  defaultValue,
  onChange,
  className,
  id,
  label: groupLabel,
  indicateClass,
  itemClass,
  value,
}: SegmentedProps<T>) => {
  const [uncontrolledValue, setUncontrolledValue] = useState<T>(
    // FIXED: `null` placeholders are allowed, so fall back to the first real option.
    () => (value ?? defaultValue ?? options.find(Boolean)?.value ?? '') as T,
  );
  const shouldReduceMotion = useReducedMotion();
  // FIXED: Two id-less instances shared one layoutId, so their indicators
  // animated across the page. useId is stable between SSR and hydration.
  const instanceId = useId();
  const indicatorLayoutId = `segmented_selected_bg_${id ?? instanceId}`;
  const transition = shouldReduceMotion ? INSTANT : SPRING;

  const select = (nextValue: T) => {
    if (value === undefined) {
      setUncontrolledValue(nextValue);
    }
    onChange?.(nextValue);
  };
  const currentValue = value ?? uncontrolledValue;
  return (
    <div
      id={id}
      role="group"
      aria-label={groupLabel}
      className={cn(
        'glass glass-flat flex w-fit gap-0.5 rounded-full p-1 text-xs font-semibold select-none',
        className,
      )}>
      {options.map((option) => {
        if (!option) return null;
        const { label, value, icon: Icon } = option;
        const selected = currentValue === value;
        return (
          <motion.button
            type="button"
            aria-label={label ?? String(value)}
            aria-pressed={selected}
            data-segment-value={String(value)}
            className={cn(
              'material-segment flex-center relative isolate gap-1.5 rounded-full px-3 py-1',
              itemClass,
            )}
            onClick={() => select(value)}
            key={value}
            layout={!shouldReduceMotion}
            transition={transition}>
            {/* 图标 */}
            {Icon ? (
              <span className="flex-center shrink-0">
                <Icon className="w-4 h-4" />
              </span>
            ) : null}

            {/* 文字标签 - 只在选中时显示 */}
            <AnimatePresence initial={false} mode="wait">
              {selected && label ? (
                <motion.span
                  initial={shouldReduceMotion ? undefined : LABEL_HIDDEN}
                  animate={LABEL_SHOWN}
                  exit={shouldReduceMotion ? undefined : LABEL_HIDDEN}
                  transition={shouldReduceMotion ? INSTANT : LABEL_TRANSITION}
                  className="overflow-hidden whitespace-nowrap">
                  {label}
                </motion.span>
              ) : null}
            </AnimatePresence>

            {/* 选中背景 */}
            {selected ? (
              <motion.span
                layoutId={indicatorLayoutId}
                className={cn(
                  'material-segment-indicator absolute inset-0 -z-10 rounded-full',
                  indicateClass,
                )}
                aria-hidden="true"
                transition={transition}
              />
            ) : null}
          </motion.button>
        );
      })}
    </div>
  );
};

export default React.memo(Segmented);
