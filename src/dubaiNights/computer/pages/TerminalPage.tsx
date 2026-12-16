import { KeyboardEvent, useEffect, useRef, useState } from "react";
import type { AppPageProps } from "../apps";
import {
  TERMINAL_INTRO,
  TERMINAL_PROMPT,
  runTerminalCommand,
} from "../data/terminal";
import styles from "./TerminalPage.module.css";

interface Entry {
  id: number;
  typed: string;
  output: string;
}

export default function TerminalPage({ onClose }: AppPageProps) {
  const [intro, setIntro] = useState(true);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [value, setValue] = useState("");
  const outputRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextId = useRef(0);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const output = outputRef.current;
    if (output) output.scrollTop = output.scrollHeight;
  }, [entries]);

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    const command = value.trim().toLowerCase();
    if (command === "exit") {
      onClose();
      return;
    }
    setValue("");
    if (command === "clear") {
      setIntro(false);
      setEntries([]);
      return;
    }
    const entry = {
      id: nextId.current++,
      typed: value,
      output: runTerminalCommand(command),
    };
    setEntries((previous) => [...previous, entry]);
  };

  return (
    <div ref={outputRef} className={styles.terminal}>
      {intro && `${TERMINAL_INTRO}\n\n`}
      {entries.map(({ id, typed, output }) => (
        <div key={id}>
          <div>
            <span className={styles.prompt}>{TERMINAL_PROMPT}</span>
            <span className={styles.typed}>{typed}</span>
          </div>
          <div>{output}</div>
        </div>
      ))}
      <div className={styles.line}>
        <span className={styles.prompt}>{TERMINAL_PROMPT}</span>
        <input
          ref={inputRef}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={onKeyDown}
          aria-label="Terminal command"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
        />
      </div>
    </div>
  );
}
