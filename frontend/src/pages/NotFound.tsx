import { Link } from "react-router";

const NotFound = () => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-6 text-center">
      <p className="text-sm font-semibold uppercase tracking-wide text-emerald-600">
        404
      </p>
      <h1 className="mt-2 text-3xl font-bold text-slate-900">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-slate-500">
        The page you are looking for does not exist or has moved.
      </p>
      <Link
        to="/"
        className="mt-6 rounded-lg bg-gradient-to-r from-emerald-400 to-emerald-600 px-4 py-2 font-medium text-white transition-all duration-200 hover:from-emerald-500 hover:to-emerald-700"
      >
        Go home
      </Link>
    </div>
  );
};

export default NotFound;
