/** Public subset of the Resonance Audio Web SDK used by the hearth. */
declare module 'resonance-audio' {
  export interface Source {
    readonly input: AudioNode;
    setPosition(x: number, y: number, z: number): void;
  }
  export class ResonanceAudio {
    constructor(context: AudioContext, options: { ambisonicOrder: number });
    readonly output: AudioNode;
    createSource(options: { rolloff: 'none' }): Source;
  }
}
