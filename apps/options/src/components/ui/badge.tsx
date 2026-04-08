import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/cn';

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-medium tracking-wide',
  {
    variants: {
      variant: {
        vision: 'border-accent/35 bg-accent/10 text-accent',
        text: 'border-white/10 bg-black/10 text-muted-foreground',
        neutral: 'border-white/10 bg-black/15 text-foreground'
      }
    },
    defaultVariants: {
      variant: 'neutral'
    }
  }
);

export function Badge({ className, variant, ...props }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
