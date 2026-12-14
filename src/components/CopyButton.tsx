import { useEffect, useState } from 'react';
import { copyText } from '../utils/clipboard';

interface Props {
  getText: () => string;
  label: string;
  disabled?: boolean;
  variant?: 'primary' | 'quiet';
}

export function CopyButton({ getText, label, disabled, variant = 'quiet' }: Props) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');

  useEffect(() => {
    if (state === 'idle') return;
    const t = setTimeout(() => setState('idle'), 1800);
    return () => clearTimeout(t);
  }, [state]);

  async function onClick() {
    setState((await copyText(getText())) ? 'done' : 'failed');
  }

  return (
    <button type="button" className={`btn ${variant}`} onClick={onClick} disabled={disabled}>
      {state === 'done' ? 'Copied' : state === 'failed' ? 'Copy failed, select the text and copy it' : label}
    </button>
  );
}
