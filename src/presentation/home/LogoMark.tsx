export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" aria-hidden="true">
      <circle cx="11" cy="15" r="9" className="fill-sage" />
      <circle cx="19" cy="15" r="9" className="fill-blush" fillOpacity="0.85" />
    </svg>
  );
}
