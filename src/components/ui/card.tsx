import type { HTMLAttributes } from 'react';

type CardProps = HTMLAttributes<HTMLDivElement>;
type CardContentPadding = 'none' | 'compact' | 'default' | 'comfortable';
type CardContentProps = CardProps & {
  padding?: CardContentPadding;
};

const cardContentPaddingClasses: Record<CardContentPadding, string> = {
  none: 'p-0',
  compact: 'p-4',
  default: 'p-5 sm:p-6',
  comfortable: 'p-6 sm:p-8',
};

export function Card({ className = '', ...props }: CardProps) {
  return (
    <div
      {...props}
      className={`rounded-md border border-border bg-card text-card-foreground shadow-card ${className}`}
    />
  );
}

export function CardHeader({ className = '', ...props }: CardProps) {
  return <div {...props} className={`flex flex-col gap-1.5 p-6 ${className}`} />;
}

export function CardTitle({ className = '', ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h2 {...props} className={`text-lg font-semibold leading-none ${className}`} />;
}

export function CardDescription({
  className = '',
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return <p {...props} className={`text-sm text-muted-foreground ${className}`} />;
}

export function CardContent({ className = '', padding = 'default', ...props }: CardContentProps) {
  return <div {...props} className={`${cardContentPaddingClasses[padding]} ${className}`} />;
}

export function CardFooter({ className = '', ...props }: CardProps) {
  return <div {...props} className={`flex items-center p-6 pt-0 ${className}`} />;
}
