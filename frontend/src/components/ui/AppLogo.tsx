import { HeartHandshake } from 'lucide-react';

interface AppLogoProps {
  size?: 'sm' | 'md' | 'lg';
}

export function AppLogo({ size = 'md' }: AppLogoProps) {
  const sizes = {
    sm: 'h-8 w-8 rounded-[10px]',
    md: 'h-10 w-10 rounded-[12px]',
    lg: 'h-11 w-11 rounded-[14px]',
  };
  const iconSizes = {
    sm: 'h-4 w-4',
    md: 'h-5 w-5',
    lg: 'h-6 w-6',
  };

  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center bg-brand text-white shadow-xs ${sizes[size]}`}
      aria-hidden="true"
    >
      <HeartHandshake className={iconSizes[size]} strokeWidth={2} />
    </div>
  );
}
