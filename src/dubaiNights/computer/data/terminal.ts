export const TERMINAL_PROMPT = "raja@dubai:~$ ";

export const TERMINAL_INTRO = "RajaOS terminal. Type help and press Enter.";

export const terminalCommands: Record<string, string> = {
  help: "commands: whoami · skills · projects · stars · contact · clear · exit",
  whoami:
    "Raja Osama — lead engineer, AI engineer, tech lead. Dubai, UAE. 9+ years.",
  skills:
    "JavaScript/TypeScript · React/Next.js · React Native · Node.js · Java/Spring Boot · Python · AWS · LLMs and embeddings · Electron",
  projects:
    "vibex (363★) · rn-foreground-service (164★) · WooShop (113★) · Accounting-System (50★) · Super-Simple-Browser (27★)",
  stars: "760+ stars across my top repos. Go add one: github.com/Raja0sama",
  contact: "rajaosama.me@gmail.com · linkedin.com/in/rajaosama",
};

export const runTerminalCommand = (command: string): string => {
  if (!command) return "";
  return Object.prototype.hasOwnProperty.call(terminalCommands, command)
    ? terminalCommands[command]
    : `command not found: ${command}. Try help`;
};
