import { useState } from "react";
import { Link } from "react-router-dom";

export function Brand({ light = false }: { light?: boolean }) {
  const [missing, setMissing] = useState(false);
  return (
    <Link
      className={"brand" + (light ? " light" : "")}
      to="/"
      aria-label="IRM Ministries Cupang home"
    >
      {!missing && (
        <img
          src="/images/irm-logo.png"
          alt=""
          width={48}
          height={48}
          onError={() => setMissing(true)}
        />
      )}
      <span>IRM Ministries Cupang</span>
    </Link>
  );
}
