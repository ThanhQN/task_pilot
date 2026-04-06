import styles from "@/components/ui/EmptyState.module.css";

export function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className={styles.empty}>
      <p className={styles.title}>{title}</p>
      <p>{description}</p>
    </div>
  );
}
