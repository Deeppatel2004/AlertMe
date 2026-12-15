export default function Logo({ size = 40, className = '' }) {
  return (
    <img
      src="/icon-192.png"
      alt="AlertMe"
      width={size}
      height={size}
      className={`rounded-xl transition-transform duration-300 hover:rotate-6 hover:scale-105 ${className}`}
    />
  );
}