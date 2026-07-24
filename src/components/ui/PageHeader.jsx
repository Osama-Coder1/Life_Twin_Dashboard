import { LuBell, LuSettings, LuMenu } from "react-icons/lu";

export default function PageHeader({ title, subtitle, onMenuToggle, action }) {
  return (
    <div className="flex items-center justify-between mb-8">
      <div className="flex items-center gap-3 min-w-0">
        <button
          className="w-10 h-10 rounded-lg border border-border bg-bg-card text-text-secondary flex
            items-center justify-center cursor-pointer transition-colors duration-150
            hover:border-border-hover hover:text-text-primary lg:hidden shrink-0"
          onClick={onMenuToggle}
        >
          <LuMenu size={18} />
        </button>
        <div className="min-w-0">
          <h1 className="text-[1.75rem] leading-tight font-bold text-text-primary tracking-tight truncate">
            {title}
          </h1>
          {subtitle && <p className="text-sm text-text-muted mt-1 truncate">{subtitle}</p>}
        </div>
      </div>
      <div className="flex items-center gap-2.5 shrink-0">
        {action}
        <button className="w-10 h-10 rounded-lg border border-border bg-bg-card text-text-secondary flex items-center justify-center cursor-pointer transition-colors duration-150 hover:border-border-hover hover:text-text-primary">
          <LuBell size={17} />
        </button>
        <button className="w-10 h-10 rounded-lg border border-border bg-bg-card text-text-secondary flex items-center justify-center cursor-pointer transition-colors duration-150 hover:border-border-hover hover:text-text-primary">
          <LuSettings size={17} />
        </button>
      </div>
    </div>
  );
}