// Same geometry as public/brand/zuvi-logo.svg, without the white plate. It turns light on dark.
export function Logo() {
  return (
    <svg className="logo" viewBox="85 10 310 120" role="img" aria-label="Zuvi" fill="none" strokeWidth="22" strokeLinecap="round" strokeLinejoin="round">
      <path d="M140 56L104 83L140 110" stroke="var(--text)" />
      <path d="M184 56H224L184 110H224M246 56V89a21 21 0 0 0 42 0V56M310 56L333 110L356 56M378 58V110" stroke="var(--text)" />
      <circle cx="378" cy="27" r="12" fill="var(--text)" />
    </svg>
  );
}
