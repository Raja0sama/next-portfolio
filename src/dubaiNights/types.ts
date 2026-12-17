export type ComputerAppId = "blog" | "rnf" | "term" | "vibex";

export interface ComputerState {
  open: boolean;
  app: ComputerAppId;
  post: number;
}

export interface ComputerProps extends ComputerState {
  reducedMotion: boolean;
  onAppChange(app: ComputerAppId): void;
  onPostChange(post: number): void;
  onClose(): void;
}

export interface IntroStage {
  step: "01" | "02" | "03" | "04";
  label: string;
  progress: number;
}

export interface SceneOptions {
  reducedMotion: boolean;
  // A returning visitor: skip the wireframe build and go straight to lighting the first block.
  quickIntro?: boolean;
  // Fired only when the rounded percentage or the step changes.
  onIntroProgress?(stage: IntroStage): void;
  // The city is fully lit: show the title and the "press any key" prompt.
  onIntroReady?(): void;
  // The camera entered or left the apartment.
  onRoomChange?(inRoom: boolean): void;
  // The visitor clicked the monitor while inside the apartment.
  onScreenClick?(): void;
  // GitHub stars to hang in the sky, one light each.
  stars?: number;
  visitorName?: string;
  // Ids of the hidden tokens already found.
  collected?: number[];
  // The pointer moved onto (or off) something clickable in the city.
  onHover?(label: string | null): void;
  // The visitor clicked a lit chapter sign; `chapter` is its index.
  onSignClick?(chapter: number): void;
  onCollect?(id: number): void;
  // Fired when the skyline run's whole-number score changes and when it ends.
  onRunUpdate?(run: RunState): void;
}

export interface RunState {
  score: number;
  // Units per second.
  speed: number;
  over: boolean;
}

export type TimeOfDay = "auto" | "dusk" | "night" | "dawn";

export interface SceneHandle {
  // The visitor dismissed the intro: blend the camera from orbit onto the scroll path.
  start(): void;
  // While open (and in the apartment) the camera eases onto the monitor.
  setComputerOpen(open: boolean): void;
  // Screen glitch plus a soft whoosh.
  glitch(): void;
  chime(): void;
  boom(): void;
  // Returns the new rave state.
  toggleRave(): boolean;
  // Resolves to the new sound state; rejects when audio is unavailable.
  toggleSound(): Promise<boolean>;
  setRain(on: boolean): void;
  setTimeOfDay(mode: TimeOfDay): void;
  setVisitorName(name: string): void;
  // Drag to look around while on; the camera eases back when it turns off.
  setPhotoMode(on: boolean): void;
  // The current frame as a captioned JPEG data URL, or null when it cannot be read.
  capture(): string | null;
  // Tilt the phone to look and steer. Must be called from a tap; resolves to whether it is on.
  enableTilt(): Promise<boolean>;
  setGoldShip(on: boolean): void;
  // The endless skyline run: steer through the gaps while the ship keeps speeding up.
  startRun(): void;
  stopRun(): void;
  // Touch steering for the run, -1..1.
  setRunSteer(steer: number): void;
  dispose(): void;
}
