export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" aria-hidden="true">
      <circle cx="11" cy="15" r="9" fill="#B7C29A" />
      <circle cx="19" cy="15" r="9" fill="#EBC9BE" fillOpacity="0.85" />
    </svg>
  );
}
