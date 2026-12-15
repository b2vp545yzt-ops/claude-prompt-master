export type Phase = 'idle' | 'working' | 'done' | 'error'

declare module 'claude-code' {
  interface PluginState {
    'prompt-master': { phase: Phase; original: string; message: string }
  }
}
