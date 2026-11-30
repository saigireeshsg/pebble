/** A coin, drawn so it reads on any phone. */
export const Coin = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#f5b301" /><circle cx="10" cy="10" r="6.2" fill="#ffd43b" stroke="#e09b00" strokeWidth="1.2" /><path d="M10 6.5v7M8 8.2h3.2a1.3 1.3 0 0 1 0 2.6H8.8a1.3 1.3 0 0 0 0 2.6H12" stroke="#b37400" strokeWidth="1.3" fill="none" strokeLinecap="round" /></svg>
);
