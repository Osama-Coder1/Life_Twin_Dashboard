export function Label({ children }) {
  return (
    <label className="block text-xs font-semibold text-text-secondary mb-2 tracking-wide text-center">
      {children}
    </label>
  );
}

export function Input({ className = "", ...props }) {
  return (
    <input
      className={`w-full h-12 px-4 bg-bg-inset border border-border rounded-xl text-sm text-center
        text-text-primary placeholder-text-faint transition-colors duration-150
        focus-ring ${className}`}
      {...props}
    />
  );
}

export function Select({ className = "", children, ...props }) {
  return (
    <select
      className={`w-full h-12 px-4 bg-bg-inset border border-border rounded-xl text-sm text-center
        text-text-primary transition-colors duration-150 focus-ring cursor-pointer ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}

export function FieldGroup({ label, children, className = "" }) {
  return (
    <div className={className}>
      <Label>{label}</Label>
      {children}
    </div>
  );
}