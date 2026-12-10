import styles from "../auth.module.css";

type AuthPanelProps = {
  title: string;
  children: React.ReactNode;
};

/** The auth surface: one quiet, borderless panel. */
export function AuthPanel({ title, children }: AuthPanelProps) {
  return (
    <div className={`${styles.surface} auth-card`}>
      <div className="px-6 py-9 sm:px-11 sm:py-12">
        <h1 className="text-[1.9rem] leading-[1.12] font-medium tracking-[-0.03em] text-foreground sm:text-[2.15rem]">
          {title}
        </h1>
        <div className="mt-8">{children}</div>
      </div>
    </div>
  );
}
