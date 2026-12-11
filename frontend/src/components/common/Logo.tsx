import { Link } from "react-router";
import BrandMark from "@/components/common/BrandMark";

/** Wordmark for deep backgrounds: the pine auth panel and the footer. */
const Logo = () => {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5">
      <BrandMark tone="dark" />
      <span className="flex flex-col leading-none">
        <span className="font-display text-[22px] text-white">TaskFlow</span>
        <span className="mt-1 text-[11px] text-white/50">Work, in flow</span>
      </span>
    </Link>
  );
};

export default Logo;
