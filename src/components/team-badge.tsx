import React, { useState, useEffect } from 'react';
import { getTeamLogo, getTeamInitialsBadge } from '../lib/team-logos';

/**
 * Displays the club's official local SVG crest, an optional remote fallback logo,
 * or a gradient circular badge with the team initials.
 * Supports interactive touch/click to view full club information.
 */
export function TeamBadge({
  teamName,
  size = 'md',
  fallbackLogoUrl,
  onClick,
  className = '',
  title,
}: {
  teamName: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  fallbackLogoUrl?: string;
  onClick?: (e: React.MouseEvent) => void;
  className?: string;
  title?: string;
}) {
  const [localError, setLocalError] = useState(false);
  const [remoteError, setRemoteError] = useState(false);

  useEffect(() => {
    setLocalError(false);
    setRemoteError(false);
  }, [teamName, fallbackLogoUrl]);

  const localLogo = getTeamLogo(teamName);
  const initialsInfo = getTeamInitialsBadge(teamName);

  const sizeClasses = {
    xs: 'h-4 w-4 text-[8px]',
    sm: 'h-5 w-5 text-[9px]',
    md: 'h-7 w-7 text-[11px]',
    lg: 'h-16 w-16 sm:h-20 sm:w-20 text-xl',
    xl: 'h-20 w-20 sm:h-24 sm:w-24 text-2xl',
  }[size];

  const interactiveClasses = onClick
    ? 'cursor-pointer hover:scale-110 active:scale-95 transition-all duration-200'
    : '';

  const tooltip = title || (onClick ? `Ver informações de ${teamName}` : teamName);

  const handleClick = (e: React.MouseEvent) => {
    if (onClick) {
      e.stopPropagation();
      onClick(e);
    }
  };

  if (localLogo && !localError) {
    return (
      <img
        src={localLogo}
        alt={teamName}
        title={tooltip}
        onClick={handleClick}
        onError={() => setLocalError(true)}
        className={`${sizeClasses} shrink-0 object-contain drop-shadow-sm ${interactiveClasses} ${className}`}
        loading="lazy"
      />
    );
  }

  if (fallbackLogoUrl && !remoteError) {
    return (
      <img
        src={fallbackLogoUrl}
        alt={teamName}
        title={tooltip}
        onClick={handleClick}
        onError={() => setRemoteError(true)}
        className={`${sizeClasses} shrink-0 object-contain drop-shadow-sm ${interactiveClasses} ${className}`}
        loading="lazy"
      />
    );
  }

  return (
    <div
      onClick={handleClick}
      title={tooltip}
      className={`flex ${sizeClasses} shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${initialsInfo.gradient} font-black text-white shadow-md ring-1 ring-white/20 select-none ${interactiveClasses} ${className}`}
    >
      {initialsInfo.initials}
    </div>
  );
}


