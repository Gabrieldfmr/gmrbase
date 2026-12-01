// Logo de exemplo da MR Materiais — trocar pelo logo real depois.
export function LogoMR({ className = "h-14 w-14" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="Logo MR Materiais">
      <rect width="64" height="64" rx="12" fill="#ea580c" />
      <path d="M10 30 32 12l22 18" fill="none" stroke="#fff" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
      <text x="32" y="52" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="22" fill="#fff">MR</text>
    </svg>
  );
}
