const variants = {
  primary:
    "bg-primary text-white shadow-[0_1px_0_rgba(255,255,255,0.08)_inset] hover:bg-primary-dark hover:shadow-glow-primary active:scale-[0.98]",
  success:
    "bg-success text-white hover:bg-success-dark hover:shadow-glow-success active:scale-[0.98]",
  danger:
    "bg-danger text-white hover:bg-danger-dark hover:shadow-glow-danger active:scale-[0.98]",
  secondary:
    "bg-bg-inset text-text-primary border border-border hover:border-border-hover hover:bg-bg-card-hover active:scale-[0.98]",
  ghost:
    "bg-transparent text-text-secondary hover:bg-bg-inset hover:text-text-primary active:scale-[0.98]",
  outline:
    "bg-transparent text-text-primary border border-border hover:border-primary hover:text-primary active:scale-[0.98]",
};

const sizes = {
  sm: "h-10 px-4 text-[0.8125rem] gap-1.5",
  md: "h-12 px-6 text-sm gap-2",
  lg: "h-14 px-7 text-[0.9375rem] gap-2.5",
  icon: "h-12 w-12 justify-center",
  "icon-sm": "h-10 w-10 justify-center",
};

export default function Button({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}) {
  return (
    <button
      className={`inline-flex items-center justify-center text-center rounded-xl font-semibold cursor-pointer border-none
        transition-all duration-200 ease-out disabled:opacity-50 disabled:pointer-events-none
        whitespace-nowrap select-none
        ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}