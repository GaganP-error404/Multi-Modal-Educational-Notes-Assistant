import { Link, NavLink } from "react-router-dom";
import { BookOpen, GitFork, MessageSquareText, UploadCloud } from "lucide-react";

const navItems = [
  { to: "/upload", label: "Upload", icon: UploadCloud },
  { to: "/chat", label: "Q&A", icon: MessageSquareText },
  { to: "/graph", label: "Graph", icon: GitFork },
];

export default function Navbar() {
  return (
    <header className="border-b border-ink/10 bg-paper/90 backdrop-blur">
      <div className="page-shell flex flex-wrap items-center justify-between gap-4 py-4">
        <Link to="/" className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-ocean text-white">
            <BookOpen size={22} aria-hidden="true" />
          </span>
          <span>
            <span className="block text-base font-bold leading-5 text-ink">Notes Assistant</span>
            <span className="text-xs font-medium text-ink/60">Multi-modal Graph RAG</span>
          </span>
        </Link>
        <nav className="flex items-center gap-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `focus-ring flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold transition ${
                    isActive ? "bg-ink text-white" : "text-ink/70 hover:bg-white hover:text-ink"
                  }`
                }
              >
                <Icon size={17} aria-hidden="true" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
