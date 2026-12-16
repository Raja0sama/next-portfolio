import { FormEvent, useId, useState } from "react";
import { usePage } from "../context";
import { CONTACT_EMAIL } from "../data/profile";
import { useTimers } from "../hooks/useTimers";
import styles from "./ContactTerminal.module.css";

const ROUTING_MS = 900;

export default function ContactTerminal() {
  const { glitch } = usePage();
  const inputId = useId();
  const [message, setMessage] = useState("");
  const [output, setOutput] = useState("");
  const [isError, setIsError] = useState(false);
  const setTimer = useTimers();

  const transmit = (event: FormEvent) => {
    event.preventDefault();
    if (!message.trim()) {
      setOutput("> empty signal. Type a message first.");
      setIsError(true);
      return;
    }
    setIsError(false);
    setOutput("> encoding… routing via beacon…");
    glitch();
    setTimer(
      "reply",
      () =>
        setOutput(
          `> beacon offline: message not sent. Email it to ${CONTACT_EMAIL}`
        ),
      ROUTING_MS
    );
  };

  return (
    <div className={styles.term}>
      <label htmlFor={inputId}>&gt; message</label>
      <form onSubmit={transmit}>
        <input
          id={inputId}
          value={message}
          onChange={(event) => {
            setMessage(event.target.value);
            setIsError(false);
          }}
          placeholder="Let's build something together"
          autoComplete="off"
        />
        <button type="submit">Transmit</button>
      </form>
      <div
        className={isError ? `${styles.out} ${styles.error}` : styles.out}
        role="status"
      >
        {output}
      </div>
    </div>
  );
}
