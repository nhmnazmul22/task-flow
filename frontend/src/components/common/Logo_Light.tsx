import { Link } from "react-router";
import BrandMark from "@/components/common/BrandMark";

type LogoLightProps = {
  showTagline?: boolean;
};

/** Wordmark for light surfaces: public navigation and the app rail. */
const Logo_Light = ({ showTagline = true }: LogoLightProps) => {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5">
      <BrandMark tone="light" />
      <span className="flex flex-col leading-none">
        <span className="font-display text-[22px] text-ink">TaskFlow</span>
        {showTagline && (
          <span className="mt-1 text-[11px] text-muted">Work, in flow</span>
        )}
      </span>
    </Link>
  );
};

export default Logo_Light;
