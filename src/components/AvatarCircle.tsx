import { AVATAR_COLORS } from '../constants/catalog';

interface AvatarCircleProps {
  name: string;
  color?: string;
  size?: number;
}

export function AvatarCircle({ name, color, size = 44 }: AvatarCircleProps) {
  const initial = (name.trim().charAt(0) || '?').toUpperCase();
  const paletteMatch = AVATAR_COLORS.find((c) => c.bg.toLowerCase() === (color || '').toLowerCase());
  const bg = color || AVATAR_COLORS[0].bg;
  const ink = paletteMatch ? paletteMatch.ink : '#4A2E7A';

  return (
    <span
      className="avatar-circle"
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        backgroundColor: bg,
        color: ink,
        fontSize: Math.round(size * 0.44),
      }}
    >
      {initial}
    </span>
  );
}
