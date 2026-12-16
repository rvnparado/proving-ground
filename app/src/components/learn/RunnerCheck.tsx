"use client";

import { useRef, useState } from "react";
import { getRunner, type RunResult } from "@/lib/runner/client";
import { TESTIDS } from "@/lib/testids";

const T = TESTIDS.runner;

export function RunnerCheck() {
  const [code, setCode] = useState("");
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const host = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);

  async function run() {
    if (!host.current || !frame.current) return;
    setRunning(true);
    setResult(null);
    setFailure(null);
    try {
      setResult(
        await getRunner().run(code, "run", {
          stage: { host: host.current, frame: frame.current },
          speed: "normal",
          highlight: false,
          onStep: () => {},
        }),
      );
    } catch (error) {
      setFailure(String((error as Error).message || error));
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="runner-check">
      <label htmlFor="runner-check-code">Test code</label>
      <textarea
        id="runner-check-code"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        rows={12}
        spellCheck={false}
        data-testid={T.checkCode}
      />
      <p>
        {running ? (
          <button type="button" className="ghost-button" onClick={() => getRunner().stop()} data-testid={T.checkStop}>
            Stop
          </button>
        ) : (
          <button type="button" className="button-primary" onClick={run} data-testid={T.checkRun}>
            Run all
          </button>
        )}
      </p>
      <div className="run-stage run-stage--inline" ref={host} data-testid={T.checkStage}>
        <iframe ref={frame} title="Practice page for the runner check" src="about:blank" className="practice-frame" />
      </div>
      <table aria-label="Results" data-testid={T.checkResults}>
        <thead>
          <tr>
            <th scope="col">Test</th>
            <th scope="col">Status</th>
            <th scope="col">Message</th>
          </tr>
        </thead>
        <tbody>
          {result?.tests.map((t) => (
            <tr key={t.name}>
              <td>{t.name}</td>
              <td>{t.status}</td>
              <td>
                <pre>{t.message ?? ""}</pre>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {result?.syntax && <pre>{JSON.stringify(result.syntax)}</pre>}
      {result?.error && <pre>{result.error.message}</pre>}
      {failure && <pre role="alert">{failure}</pre>}
      {result && <p data-testid="runner-check-done">Done in {(result.ms / 1000).toFixed(1)} s</p>}
    </div>
  );
}
