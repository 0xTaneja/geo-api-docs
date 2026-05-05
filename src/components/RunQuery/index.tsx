import React, { useState } from 'react';
import BrowserOnly from '@docusaurus/BrowserOnly';
import CodeBlock from '@theme/CodeBlock';
import styles from './styles.module.css';

interface RunQueryProps {
  /** GraphQL query body (a string). */
  query: string;
  /** Default variable values shown in the editor. */
  variables?: Record<string, unknown>;
  /** Override the API endpoint. Defaults to testnet. */
  endpoint?: string;
  /** Hide the query block (only show variables + run button + response). */
  hideQuery?: boolean;
}

const DEFAULT_ENDPOINT = 'https://testnet-api.geobrowser.io/graphql';

function RunQueryInner({
  query,
  variables = {},
  endpoint = DEFAULT_ENDPOINT,
  hideQuery = false,
}: RunQueryProps) {
  const initialVars = JSON.stringify(variables, null, 2);
  const [open, setOpen] = useState(false);
  const [varsText, setVarsText] = useState(initialVars);
  const [response, setResponse] = useState<string | null>(null);
  const [statusLine, setStatusLine] = useState<string | null>(null);
  const [errorLine, setErrorLine] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={styles.tryItTrigger}
      >
        ▶ Try it live
      </button>
    );
  }

  async function run() {
    setLoading(true);
    setErrorLine(null);
    setResponse(null);
    setStatusLine(null);

    let parsedVars: Record<string, unknown>;
    try {
      parsedVars = varsText.trim() ? JSON.parse(varsText) : {};
    } catch (e) {
      setErrorLine(`Invalid JSON in variables: ${(e as Error).message}`);
      setLoading(false);
      return;
    }

    const t0 = performance.now();
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, variables: parsedVars }),
      });
      const json = await res.json();
      const elapsed = Math.round(performance.now() - t0);
      const hasErrors = Array.isArray(json.errors) && json.errors.length > 0;
      setStatusLine(
        `${res.status} ${res.statusText} · ${elapsed}ms${hasErrors ? ' · GraphQL errors returned' : ''}`,
      );
      setResponse(JSON.stringify(json, null, 2));
    } catch (e) {
      setErrorLine(`Network error: ${(e as Error).message}`);
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setVarsText(initialVars);
    setResponse(null);
    setErrorLine(null);
    setStatusLine(null);
  }

  return (
    <div className={styles.runQuery}>
      <div className={styles.header}>
        <span className={styles.headerLabel}>Try it live</span>
        <span className={styles.endpoint}>POST {endpoint}</span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className={styles.closeButton}
          aria-label="Hide query runner"
        >
          ✕ Hide
        </button>
      </div>

      {!hideQuery && (
        <CodeBlock language="graphql" showLineNumbers={false}>
          {query.trim()}
        </CodeBlock>
      )}

      <div className={styles.label}>Variables</div>
      <textarea
        className={styles.varsInput}
        value={varsText}
        onChange={(e) => setVarsText(e.target.value)}
        rows={Math.min(12, Math.max(3, varsText.split('\n').length))}
        spellCheck={false}
        aria-label="Query variables (JSON)"
      />

      <div className={styles.actions}>
        <button
          type="button"
          onClick={run}
          disabled={loading}
          className={styles.runButton}
        >
          {loading ? 'Running…' : '▶ Run query'}
        </button>
        <button
          type="button"
          onClick={reset}
          disabled={loading}
          className={styles.resetButton}
        >
          Reset
        </button>
      </div>

      {errorLine && <div className={styles.error}>{errorLine}</div>}

      {response && (
        <>
          <div className={styles.responseHeader}>
            <span className={styles.label}>Response</span>
            {statusLine && <span className={styles.status}>{statusLine}</span>}
          </div>
          <CodeBlock language="json">{response}</CodeBlock>
        </>
      )}
    </div>
  );
}

export default function RunQuery(props: RunQueryProps) {
  return (
    <BrowserOnly fallback={<div className={styles.loading}>Loading interactive query runner…</div>}>
      {() => <RunQueryInner {...props} />}
    </BrowserOnly>
  );
}
