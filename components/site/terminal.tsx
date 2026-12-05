import { CopyButton } from "./copy-button";

export function Terminal({
  title,
  command,
  foot,
}: {
  title: string;
  command: string;
  foot?: string;
}) {
  return (
    <div className="term">
      <div className="term-head">
        <span>{title}</span>
        <CopyButton text={command} label={title} />
      </div>
      <pre>
        <code>
          <span className="prompt">$ </span>
          {command}
        </code>
      </pre>
      {foot ? <div className="term-foot">{foot}</div> : null}
    </div>
  );
}
