const tones = {
  primary: "bg-primary/12 text-primary-light",
  success: "bg-success/12 text-success",
  warning: "bg-warning/12 text-warning",
  danger: "bg-danger/12 text-danger",
  purple: "bg-purple/12 text-purple",
  neutral: "bg-bg-inset text-text-muted border border-border",
};

export default function Badge({ tone = "neutral", className = "", children }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-md text-[0.6875rem] font-bold
        uppercase tracking-wide ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}