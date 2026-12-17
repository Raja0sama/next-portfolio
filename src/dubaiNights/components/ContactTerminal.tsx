import { FormEvent, useId, useState } from "react";
import { CONTACT_EMAIL } from "../data/profile";
import styles from "./ContactTerminal.module.css";

export default function ContactTerminal() {
  const inputId = useId();
  const [message, setMessage] = useState("");
  const [output, setOutput] = useState("");
  const [isError, setIsError] = useState(false);

  const send = (event: FormEvent) => {
    event.preventDefault();
    const body = message.trim();
    if (!body) {
      setOutput("Type a message first.");
      setIsError(true);
      return;
    }
    setIsError(false);
    setOutput(
      `Opening your email app. If nothing opens, write to ${CONTACT_EMAIL}`,
    );
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
      "Hello from your portfolio",
    )}&body=${encodeURIComponent(body)}`;
  };

  return (
    <div className={styles.term}>
      <label htmlFor={inputId}>Message</label>
      <form onSubmit={send}>
        <input
          id={inputId}
          value={message}
          onChange={(event) => {
            setMessage(event.target.value);
            setIsError(false);
          }}
          placeholder="What are you working on?"
          autoComplete="off"
        />
        <button type="submit">Send by email</button>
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
