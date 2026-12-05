export function SectionHeading({
  index,
  label,
  title,
  description,
}: {
  index: string;
  label: string;
  title: string;
  description: string;
}) {
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(260px,0.56fr)] lg:items-end">
      <div>
        <p className="mono-label">
          {index} / {label}
        </p>
        <h2 className="section-title mt-3 max-w-[18ch]">{title}</h2>
      </div>
      <p className="max-w-[46ch] text-[13.5px] leading-relaxed text-muted">{description}</p>
    </div>
  );
}
