export const TERMINAL_PROMPT = "raja@dubai:~$ ";

export const TERMINAL_INTRO = "RajaOS terminal. Type help and press Enter.";

export const terminalCommands: Record<string, string> = {
  help: "commands: whoami · skills · projects · stars · contact · clear · exit",
  whoami:
    "Raja Osama. Technical lead and AI engineer in Dubai, 9 years in.",
  skills:
    "JavaScript/TypeScript · React/Next.js · React Native · Node.js · Java/Spring Boot · Python · AWS · LLMs and embeddings · Electron",
  projects:
    "vibex (363★) · rn-foreground-service (164★) · WooShop (113★) · Accounting-System (50★) · Super-Simple-Browser (27★)",
  stars: "750+ stars across my repos: github.com/Raja0sama",
  contact: "rajaosama.me@gmail.com · linkedin.com/in/rajaosama",
};

export const runTerminalCommand = (command: string): string => {
  if (!command) return "";
  return Object.prototype.hasOwnProperty.call(terminalCommands, command)
    ? terminalCommands[command]
    : `command not found: ${command}. Try help`;
};
