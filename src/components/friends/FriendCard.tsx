import { microDampingPreset } from '@constants/anim/spring';
import type { FriendLink } from '@config/friends-config';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import { useRef, type MouseEvent } from 'react';
import { DEFAULT_AVATAR, DEFAULT_COLOR } from './friend-card-defaults';

interface FriendCardProps {
  friend: FriendLink;
}

/** CSS 自定义属性类型扩展 */
interface CSSCustomProperties extends React.CSSProperties {
  '--card-color'?: string;
}

export default function FriendCard({ friend }: FriendCardProps) {
  const cardRef = useRef<HTMLAnchorElement>(null);
  const shouldReduceMotion = useReducedMotion();

  // Motion values for magnetic hover
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  // Spring animation for smooth magnetic effect
  const rotateX = useSpring(
    useTransform(y, [-0.5, 0.5], [15, -15]),
    microDampingPreset,
  );
  const rotateY = useSpring(
    useTransform(x, [-0.5, 0.5], [-15, 15]),
    microDampingPreset,
  );

  // Spotlight effect
  const sheenX = useTransform(x, [-0.5, 0.5], ['0%', '100%']);
  const sheenY = useTransform(y, [-0.5, 0.5], ['0%', '100%']);

  const spotlight = useMotionTemplate`radial-gradient(
    600px circle at ${sheenX} ${sheenY},
    rgba(255,255,255,0.15),
    transparent 40%
  )`;

  const handleMouseMove = (e: MouseEvent<HTMLAnchorElement>) => {
    // FIXED: The 15deg 3D tilt is vestibular motion; honour reduced motion.
    if (!cardRef.current || shouldReduceMotion) return;

    const rect = cardRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const offsetX = (e.clientX - centerX) / rect.width;
    const offsetY = (e.clientY - centerY) / rect.height;

    x.set(offsetX);
    y.set(offsetY);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  const cardColor = friend.color || DEFAULT_COLOR;
  const avatarImage = friend.image || DEFAULT_AVATAR;

  return (
    <a
      href={friend.url}
      target="_blank"
      rel="noopener noreferrer"
      ref={cardRef}
      className="friend-card ease-easeOut group relative block h-[200px] w-full cursor-pointer transition-transform duration-300 select-none"
      style={{ perspective: '1000px' }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}>
      <motion.div
        className="glass glass-card relative h-full w-full p-3"
        style={{
          transformStyle: 'preserve-3d',
          rotateX,
          rotateY,
        }}>
        {/* Inner Card Container */}
        <div className="glass-tint relative h-full w-full overflow-hidden rounded-xl">
          {/* Background Image / Color */}
          <div
            className="absolute inset-0 h-16 w-full"
            style={{
              background: `linear-gradient(to bottom right, ${cardColor}, ${cardColor}80)`,
            }}
          />

          {/* Avatar */}
          <div className="absolute top-8 left-1/2 -translate-x-1/2">
            <div className="relative h-14 w-14 overflow-hidden rounded-full border-4 border-[var(--glass-border)] bg-[hsl(var(--glass-tint-hsl)/0.5)]">
              <img
                src={avatarImage}
                alt={friend.owner}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                loading="lazy"
              />
            </div>
          </div>

          {/* Content */}
          <div className="mt-24 flex h-full flex-col px-2 pb-3 text-center">
            <h3
              className="truncate text-sm font-bold text-gray-900 transition-colors group-hover:text-(--card-color) dark:text-white"
              style={{ '--card-color': cardColor } as CSSCustomProperties}>
              {friend.owner}
            </h3>
            <p className="mb-1 truncate text-[10px] font-medium tracking-wider text-gray-400 uppercase">
              {friend.site}
            </p>
            <p className="line-clamp-2 text-[10px] text-gray-600 dark:text-gray-300">
              {friend.desc}
            </p>
          </div>
        </div>

        {/* Spotlight Overlay */}
        <motion.div
          className="pointer-events-none absolute inset-0 z-10 rounded-2xl opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          style={{
            background: spotlight,
          }}
        />

        {/* Border Glow */}
        <div
          className="absolute inset-0 -z-10 rounded-2xl opacity-0 blur-xl transition-opacity duration-500 group-hover:opacity-60"
          style={{ background: cardColor }}
        />
      </motion.div>
    </a>
  );
}
