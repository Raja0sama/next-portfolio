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
  // Fired only when the rounded percentage or the step changes.
  onIntroProgress?(stage: IntroStage): void;
  // The city is fully lit: show the title and the "press any key" prompt.
  onIntroReady?(): void;
  // The camera entered or left the apartment.
  onRoomChange?(inRoom: boolean): void;
  // The visitor clicked the monitor while inside the apartment.
  onScreenClick?(): void;
}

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
  dispose(): void;
}
