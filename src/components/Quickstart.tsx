import CopyButton from "./CopyButton";

const commands = [
  "git clone \\",
  "  https://github.com/glyph-pool/miner.git",
  "cd miner",
  "cargo build --release",
  "./target/release/glyph-pool-miner \\",
  "  --gateway https://pool.glyphq.org/api",
].join("\n");

export default function Quickstart() {
  return (
    <section className="section quickstart" id="quickstart" aria-labelledby="quickstart-title">
      <div className="shell quickstart-grid">
        <div className="quickstart-copy">
          <p className="kicker">
            <span className="kicker-index mono">06</span>
            Quickstart
          </p>
          <h2 id="quickstart-title">Point a miner at the pool.</h2>
          <p className="section-lede">
            Build the miner from source, then run it against the Glyph Pool gateway. The lease, verification, and commit
            flow is handled by the pool; your job is compute.
          </p>
          <a className="text-link" href="https://github.com/glyph-pool/miner" rel="noreferrer">
            github.com/glyph-pool/miner
            <span aria-hidden="true"> ↗</span>
          </a>
          <dl className="quickstart-notes">
            <div>
              <dt>Gateway</dt>
              <dd className="mono">https://pool.glyphq.org/api</dd>
            </div>
            <div>
              <dt>Binary</dt>
              <dd className="mono">glyph-pool-miner</dd>
            </div>
          </dl>
        </div>

        <div className="terminal" aria-label="Miner quickstart commands">
          <div className="terminal-head">
            <span className="mono terminal-title">shell · build &amp; run</span>
            <CopyButton text={commands} label="Quickstart commands" />
          </div>
          <pre className="terminal-body">
            <code>
              <span className="term-line">
                <span className="term-prompt" aria-hidden="true">
                  $
                </span>{" "}
                git clone \
              </span>
              <span className="term-line term-cont">
                {"    "}https://github.com/glyph-pool/miner.git
              </span>
              <span className="term-line">
                <span className="term-prompt" aria-hidden="true">
                  $
                </span>{" "}
                cd miner
              </span>
              <span className="term-line">
                <span className="term-prompt" aria-hidden="true">
                  $
                </span>{" "}
                cargo build --release
              </span>
              <span className="term-line">
                <span className="term-prompt" aria-hidden="true">
                  $
                </span>{" "}
                ./target/release/glyph-pool-miner \
              </span>
              <span className="term-line term-cont">
                {"    "}--gateway https://pool.glyphq.org/api
              </span>
            </code>
          </pre>
          <p className="terminal-foot mono">requires Git, Rust, and network access to the gateway</p>
        </div>
      </div>
    </section>
  );
}
