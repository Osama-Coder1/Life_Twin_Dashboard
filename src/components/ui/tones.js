// Static class map so Tailwind's JIT compiler can see full class names
// (never build class names via string interpolation).
export const iconTone = {
  primary: { bg: "bg-primary/12", text: "text-primary-light" },
  success: { bg: "bg-success/12", text: "text-success" },
  warning: { bg: "bg-warning/12", text: "text-warning" },
  danger: { bg: "bg-danger/12", text: "text-danger" },
  purple: { bg: "bg-purple/12", text: "text-purple" },
  cyan: { bg: "bg-cyan/12", text: "text-cyan" },
};