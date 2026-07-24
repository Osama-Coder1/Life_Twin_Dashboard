import { iconTone } from "./tones";

export function Card({ className = "", hover = false, children, ...props }) {
  return (
    <div
      className={`card ${hover ? "card-hover" : ""} p-7 flex flex-col ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ icon: Icon, iconColor = "primary", title, subtitle, action, centered = true }) {
  const tone = iconTone[iconColor] || iconTone.primary;

  if (centered && !action) {
    return (
      <div className="flex flex-col items-center text-center mb-6">
        {Icon && (
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 mb-3 ${tone.bg}`}
          >
            <Icon size={21} className={tone.text} />
          </div>
        )}
        <h3 className="text-[0.9375rem] font-semibold text-text-primary tracking-tight">
          {title}
        </h3>
        {subtitle && (
          <p className="text-xs text-text-muted mt-1">{subtitle}</p>
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between mb-6 gap-3">
      <div className="flex items-center gap-3 min-w-0">
        {Icon && (
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${tone.bg}`}
          >
            <Icon size={20} className={tone.text} />
          </div>
        )}
        <div className="min-w-0">
          <h3 className="text-[0.9375rem] font-semibold text-text-primary tracking-tight truncate">
            {title}
          </h3>
          {subtitle && (
            <p className="text-xs text-text-muted mt-0.5 truncate">{subtitle}</p>
          )}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}