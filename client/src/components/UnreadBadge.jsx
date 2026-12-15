import { useNotifications } from '../context/NotificationContext';

export default function UnreadBadge() {
  const { unreadCount } = useNotifications();
  if (unreadCount === 0) return null;
  return (
    <span className="absolute -right-2 -top-1 flex h-4 min-w-4">
      {/* pulses three times, then stops */}
      <span
        className="absolute inset-0 animate-ping rounded-full bg-red-400 opacity-60"
        style={{ animationIterationCount: 3 }}
      />
      {/* key makes the badge pop again whenever the number changes */}
      <span
        key={unreadCount}
        className="relative flex h-4 min-w-4 animate-pop items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white"
      >
        {unreadCount > 99 ? '99+' : unreadCount}
      </span>
    </span>
  );
}