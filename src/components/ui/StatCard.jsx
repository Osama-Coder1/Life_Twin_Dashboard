import { iconTone } from "./tones";

export default function StatCard({ icon: Icon, iconColor = "primary", label, value, trend, className = "" }) {
  const tone = iconTone[iconColor] || iconTone.primary;
  return (
    <div className={`card card-hover p-6 flex flex-col items-center text-center ${className}`}>
      <div className="flex items-center justify-center gap-2 w-full mb-4">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${tone.bg}`}>
          <Icon size={20} className={tone.text} />
        </div>
        {trend && (
          <span className={`text-xs font-semibold ${trend.startsWith("-") ? "text-danger" : "text-success"}`}>
            {trend}
          </span>
        )}
      </div>
      <div className="text-[1.75rem] font-bold text-text-primary tracking-tight leading-none mb-2">
        {value}
      </div>
      <div className="text-xs text-text-muted font-medium">{label}</div>
    </div>
  );
}