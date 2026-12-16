import type { ReactNode } from "react";
import { usePage } from "../context";
import type { ComputerAppId } from "../types";
import styles from "./ComputerButton.module.css";

interface ComputerButtonProps {
  app: ComputerAppId;
  post?: number;
  children: ReactNode;
}

export default function ComputerButton({
  app,
  post,
  children,
}: ComputerButtonProps) {
  const { openComputer } = usePage();
  return (
    <button
      className={styles.button}
      type="button"
      onClick={() => openComputer(app, post)}
    >
      {children}
    </button>
  );
}
