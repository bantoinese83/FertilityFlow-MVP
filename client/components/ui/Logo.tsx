import React from 'react';
import { cn } from '@/lib/utils';

interface LogoProps {
  className?: string;
  width?: number;
  height?: number;
  showText?: boolean;
  variant?: 'default' | 'minimal' | 'light' | 'icon-only';
}

export function Logo({
  className,
  width = 100,
  height = 100,
  showText = true,
  variant = 'default'
}: LogoProps) {
  const logoUrl = '/fertility-flow-logo.png';

  if (variant === 'minimal') {
    return (
      <div className={cn("inline-flex items-center gap-2 font-extrabold text-xl tracking-tight", className)}>
        <img
          src={logoUrl}
          alt="FertilityFlow"
          width={24}
          height={24}
          className="rounded-sm"
        />
        {showText && (
          <>
            <span className="text-foreground">Fertility</span>
            <span className="text-primary">Flow</span>
          </>
        )}
      </div>
    );
  }

  if (variant === 'light') {
    return (
      <div className={cn("inline-flex items-center gap-2 font-extrabold text-xl tracking-tight", className)}>
        <img
          src={logoUrl}
          alt="FertilityFlow"
          width={width}
          height={height}
          className="brightness-0 invert"
        />
        {showText && (
          <>
            <span className="text-white">Fertility</span>
            <span className="text-blue-300">Flow</span>
          </>
        )}
      </div>
    );
  }

  if (variant === 'icon-only') {
    return (
      <img
        src={logoUrl}
        alt="FertilityFlow"
        width={width}
        height={height}
        className={cn("object-contain", className)}
      />
    );
  }

  // Default variant - full logo with text
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <img
        src={logoUrl}
        alt="FertilityFlow"
        width={width}
        height={height}
        className="object-contain"
      />
      {showText && (
        <div className="flex flex-col">
          <span className="text-2xl font-bold text-gray-900">Fertility</span>
          <span className="text-2xl font-bold text-blue-600">Flow</span>
        </div>
      )}
    </div>
  );
}

export default Logo;
