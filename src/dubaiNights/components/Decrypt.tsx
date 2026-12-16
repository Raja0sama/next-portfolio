import { useContext } from "react";
import { useDecryptText } from "../hooks/useDecryptText";
import { DecryptContext } from "./Section";

interface DecryptProps {
  as?: "div" | "h1" | "h2" | "p";
  className?: string;
  children: string;
}

export default function Decrypt({
  as: Tag = "div",
  className,
  children,
}: DecryptProps) {
  const text = useDecryptText(children, useContext(DecryptContext));
  return <Tag className={className}>{text}</Tag>;
}
