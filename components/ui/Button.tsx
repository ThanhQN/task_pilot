import type { ButtonHTMLAttributes } from "react";

import styles from "@/components/ui/Button.module.css";
import { classes } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "default" | "small";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  className,
  variant = "primary",
  size = "default",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      className={classes(
        styles.button,
        styles[variant],
        size === "small" && styles.small,
        className,
      )}
      type={type}
      {...props}
    />
  );
}
