import { useEffect, useState } from "react";

/** The site's logo, or its first letter when there is none or it fails to load. */
export function DappIcon({ name, logo }: { name: string; logo?: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [logo]);
  return (
    <span className="dapp-mark" aria-hidden="true">
      {logo && !failed ? <img src={logo} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} /> : name[0]}
    </span>
  );
}
