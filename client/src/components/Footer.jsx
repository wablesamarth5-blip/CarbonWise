import { Link } from 'react-router-dom';
import { LeafIcon } from './Icons.jsx';

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-emerald-100 bg-emerald-50/40">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-sm text-slate-600 sm:flex-row sm:items-center sm:px-6">
        <div className="flex items-center gap-2 text-emerald-800">
          <LeafIcon className="h-4 w-4 text-emerald-600" />
          <span className="font-semibold">CarbonWise Electronics</span>
          <span className="text-slate-400">·</span>
          <span className="text-slate-500">Student-to-student circular hardware reuse</span>
        </div>

        <div className="flex flex-wrap gap-5">
          <Link to="/marketplace" className="hover:text-emerald-700">
            Marketplace
          </Link>
          <Link to="/add-product" className="hover:text-emerald-700">
            Sell Product
          </Link>
          <Link to="/transactions" className="hover:text-emerald-700">
            Requests
          </Link>
          <Link to="/dashboard" className="hover:text-emerald-700">
            Dashboard
          </Link>
          <Link to="/ai-assistant" className="hover:text-emerald-700">
            AI Assistant
          </Link>
        </div>
      </div>
    </footer>
  );
}
