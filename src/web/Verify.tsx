import { useEffect, useState } from 'react';
import type { VerifyResult } from '../shared/api';
import { api } from './api';
import { Modal, formatBytes } from './ui';

export async function sha256(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function Verify({ initialFile, onClose }: { initialFile?: File; onClose: () => void }) {
  const [state, setState] = useState<{ file: File; hash?: string; result?: VerifyResult; error?: string } | null>(null);

  const run = async (file: File) => {
    setState({ file });
    try {
      const hash = await sha256(file);
      setState({ file, hash });
      const result = await api.verify(file.name, hash);
      setState({ file, hash, result });
    } catch (e) {
      setState((s) => ({ file, hash: s?.hash, error: (e as Error).message }));
    }
  };

  useEffect(() => {
    if (initialFile) void run(initialFile);
  }, [initialFile]);

  return (
    <Modal title="Verify a download" onClose={onClose}>
      <p>
        Drop a release zip anywhere on the page (or pick it below). Its SHA-256 is computed locally in the browser and compared with the
        checksums published on the latest GitHub release of every game in your library.
      </p>
      <p className="muted small">
        If antivirus flags a file that matches the official checksum, it’s almost certainly a false positive on an unsigned exe. If it does
        not match, don’t run it.
      </p>
      <input type="file" data-autofocus onChange={(e) => e.target.files?.[0] && run(e.target.files[0])} />
      {state && (
        <div className="verify-result">
          <p>
            <strong>{state.file.name}</strong> <span className="muted">{formatBytes(state.file.size)}</span>
          </p>
          {!state.hash && !state.error && <p>Hashing…</p>}
          {state.hash && <p className="mono small break">SHA-256: {state.hash}</p>}
          {state.result && (
            <div className={`verdict verdict-${state.result.verdict}`}>
              <strong>
                {{ match: '✔ Match', mismatch: '✖ Mismatch', 'no-checksum': '? No checksum published', 'unknown-file': '? Unknown file' }[state.result.verdict]}
              </strong>
              <p>{state.result.message}</p>
              {state.result.matches.map((m) => (
                <p key={m.repo + m.asset} className="mono small break">
                  expected {m.expected} ({m.repo} {m.tag}, {m.source})
                </p>
              ))}
            </div>
          )}
          {state.error && <pre className="error-box">{state.error}</pre>}
        </div>
      )}
    </Modal>
  );
}
