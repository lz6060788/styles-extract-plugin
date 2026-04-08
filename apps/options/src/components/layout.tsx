import * as React from 'react';
import { cn } from '../lib/cn';

export function SectionHeader(props: { eyebrow: string; title: string; description: string }) {
  return (
    <div className="space-y-2">
      <div className="text-xs uppercase tracking-[0.26em] text-primary/80">{props.eyebrow}</div>
      <h2 className="font-display text-3xl text-foreground">{props.title}</h2>
      <p className="max-w-2xl text-sm leading-7 text-muted-foreground">{props.description}</p>
    </div>
  );
}

export function FieldBlock(props: { label: string; description: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-2">
      <div className="text-sm font-medium text-foreground">{props.label}</div>
      <div className="text-xs leading-6 text-muted-foreground">{props.description}</div>
      <div>{props.children}</div>
    </label>
  );
}

export function MetricChip(props: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-full border border-white/10 bg-black/15 px-4 py-2 text-sm text-foreground">
      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/15 text-primary">{props.icon}</div>
      <div>
        <div className="text-[10px] uppercase tracking-[0.24em] text-muted-foreground">{props.label}</div>
        <div className="text-sm">{props.value}</div>
      </div>
    </div>
  );
}

export function InsightRow(props: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-black/15 px-3 py-3">
      <div className="mt-0.5 text-primary">{props.icon}</div>
      <p className="leading-6">{props.text}</p>
    </div>
  );
}

export function ToggleCard(props: {
  icon: React.ReactNode;
  title: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  rightSlot: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-[28px] border border-white/10 bg-black/15 p-4">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/12 text-primary">{props.icon}</div>
        <div className="space-y-1">
          <div className="text-sm font-medium text-foreground">{props.title}</div>
          <div className={cn('max-w-md text-sm leading-6 text-muted-foreground')}>{props.description}</div>
        </div>
      </div>
      {props.rightSlot}
    </div>
  );
}

