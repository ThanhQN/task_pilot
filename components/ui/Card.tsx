import type { HTMLAttributes } from "react";

import styles from "@/components/ui/Card.module.css";
import { classes } from "@/lib/utils";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
}

export function Card({ className, interactive = false, ...props }: CardProps) {
  return (
    <div
      className={classes(styles.card, interactive && styles.interactive, className)}
      {...props}
    />
  );
}
