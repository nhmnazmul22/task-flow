import { Link } from "react-router";
import BrandMark from "@/components/common/BrandMark";
import Button from "@/components/ui/Button";

const NotFound = () => {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-canvas px-6 text-center">
      <BrandMark tone="light" />
      <p className="mt-6 text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
        404
      </p>
      <h1 className="mt-3 font-display text-[42px] leading-none text-ink">
        Page not found
      </h1>
      <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
        The page you are looking for does not exist or has moved.
      </p>
      <Link to="/" className="mt-7">
        <Button variant="primary">Go home</Button>
      </Link>
    </div>
  );
};

export default NotFound;
