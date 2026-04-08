import * as React from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '../../lib/cn';

export function Select({
  value,
  onValueChange,
  placeholder,
  children
}: {
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  children: React.ReactNode;
}) {
  return (
    <SelectPrimitive.Root value={value} onValueChange={onValueChange}>
      <SelectPrimitive.Trigger className="flex h-12 w-full items-center justify-between rounded-2xl border border-border bg-black/15 px-4 text-sm text-foreground outline-none transition focus:border-primary/60 focus:ring-2 focus:ring-primary/20">
        <SelectPrimitive.Value placeholder={placeholder} />
        <SelectPrimitive.Icon className="text-muted-foreground">
          <ChevronDown className="h-4 w-4" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={8}
          className="z-50 w-[var(--radix-select-trigger-width)] overflow-hidden rounded-2xl border border-white/10 bg-[#120e0d] p-2 text-foreground shadow-panel"
        >
          <SelectPrimitive.Viewport className="space-y-1">{children}</SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}

export const SelectItem = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item> & { rightSlot?: React.ReactNode }
>(({ children, className, rightSlot, ...props }, ref) => (
  <SelectPrimitive.Item
    ref={ref}
    className={cn(
      'relative flex cursor-default select-none items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm text-foreground outline-none data-[disabled]:pointer-events-none data-[highlighted]:bg-primary/15 data-[highlighted]:text-foreground',
      className
    )}
    {...props}
  >
    <span className="absolute left-3 flex h-4 w-4 items-center justify-center">
      <SelectPrimitive.ItemIndicator>
        <Check className="h-4 w-4 text-primary" />
      </SelectPrimitive.ItemIndicator>
    </span>
    <SelectPrimitive.ItemText>
      <span className="pl-6">{children}</span>
    </SelectPrimitive.ItemText>
    {rightSlot ? <span className="shrink-0">{rightSlot}</span> : null}
  </SelectPrimitive.Item>
));
SelectItem.displayName = 'SelectItem';

