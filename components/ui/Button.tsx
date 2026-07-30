import Link from "next/link";

type Variant = "primary" | "secondary";
type Size = "sm" | "lg";

const HEIGHT: Record<Size, string> = {
  sm: "var(--control-h-sm)",
  lg: "var(--control-h-lg)",
};

type SharedProps = {
  children: React.ReactNode;
  variant?: Variant;
  size?: Size;
  className?: string;
};

type LinkButtonProps = SharedProps & {
  href: string;
  type?: never;
  disabled?: never;
  onClick?: never;
};

type NativeButtonProps = SharedProps & {
  href?: never;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
};

export type ButtonProps = LinkButtonProps | NativeButtonProps;

/**
 * Primary = gold gradient on near-black text with a soft glow.
 * Secondary = gold hairline outline.
 * Both meet the 44px touch target at lg; sm is nav-only (36px) where the
 * surrounding hit area covers the difference.
 *
 * Renders as <Link> when `href` is set, otherwise as a native <button>
 * (forms, disabled states, submit).
 */
export function Button(props: ButtonProps) {
  const {
    children,
    variant = "primary",
    size = "lg",
    className = "",
  } = props;

  const base =
    "inline-flex items-center justify-center gap-2 rounded-pill font-medium whitespace-nowrap " +
    "transition-all duration-base ease-standard active:translate-y-px active:scale-[0.99] " +
    "disabled:pointer-events-none disabled:opacity-55";

  const style: React.CSSProperties =
    variant === "primary"
      ? {
          height: HEIGHT[size],
          padding: size === "lg" ? "0 28px" : "0 18px",
          background: "var(--gradient-gold)",
          color: "var(--text-on-gold)",
          boxShadow: "var(--glow-gold-sm)",
          fontSize: size === "lg" ? "var(--fs-body)" : "var(--fs-small)",
        }
      : {
          height: HEIGHT[size],
          padding: size === "lg" ? "0 28px" : "0 18px",
          border: "1px solid var(--border-strong)",
          color: "var(--gold-300)",
          fontSize: size === "lg" ? "var(--fs-body)" : "var(--fs-small)",
        };

  const hover =
    variant === "primary"
      ? "hover:brightness-110 hover:shadow-glow"
      : "hover:border-strong hover:text-gold-100";

  if ("href" in props && props.href) {
    return (
      <Link href={props.href} className={`${base} ${hover} ${className}`} style={style}>
        {children}
      </Link>
    );
  }

  const { type = "button", disabled, onClick } = props as NativeButtonProps;

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`${base} ${hover} ${className}`}
      style={style}
    >
      {children}
    </button>
  );
}
