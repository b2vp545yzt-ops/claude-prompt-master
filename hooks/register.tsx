import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Phase } from '../types'

const phase = atom({ plugin: 'prompt-master', key: 'phase' } as const, 'idle' as Phase)
const original = atom({ plugin: 'prompt-master', key: 'original' } as const, '')
const message = atom({ plugin: 'prompt-master', key: 'message' } as const, '')

const SYSTEM = `You are Prompt Master, an expert prompt engineer. The user gives you a rough draft of a prompt they are about to send to Claude, an AI coding and writing assistant. Rewrite it into a better prompt.

Rules:
- Keep the user's intent, facts, names, file paths, code and constraints exactly. Never invent requirements, details or context they did not give.
- Fix spelling and grammar; make it clear, specific and well organized.
- State the goal first, then relevant context, then concrete requirements or steps, then the desired output/format and what "done" looks like.
- Use short bullet lists only when there are several distinct requirements; keep simple asks short. Do not pad.
- Where key information is clearly missing, add a brief line asking Claude to state its assumptions or ask, rather than guessing.
- Write in the user's voice (first person, addressed to Claude). Keep the same language the user wrote in.
- Output ONLY the rewritten prompt text: no preamble, no quotes, no code fences around the whole thing, no commentary.`

async function run($: EngineInterface): Promise<void> {
    if ((await read($, phase)) === 'working') return
    const { text } = await $.prompt.read()
    const draft = text.trim()
    if (!draft) {
      await update($, phase, () => 'error' as Phase)
      await update($, message, () => 'Type a rough prompt first, then press Prompt Master.')
      return
    }
    await update($, original, () => text)
    await update($, phase, () => 'working' as Phase)
    await update($, message, () => 'Rewriting your prompt…')
    const r = await $.model.complete({
      model: 'sonnet',
      system: SYSTEM,
      prompt: `Rough draft to rewrite:\n\n<draft>\n${draft}\n</draft>`,
      maxTokens: 2048,
      effort: 'low',
    })
    if (!r.isAnswered) {
      await update($, phase, () => 'error' as Phase)
      await update($, message, () => `Could not rewrite (${r.reason}). Your draft is unchanged.`)
      return
    }
    const better = r.text.trim()
    const filled = await $.prompt.fill({ text: better, mode: 'replace' })
    if (!filled.isFilled) {
      await update($, phase, () => 'error' as Phase)
      await update($, message, () => 'Could not put the rewrite in the prompt box.')
      return
    }
    await update($, phase, () => 'done' as Phase)
    await update($, message, () => 'Rewritten. Review it, then send, or press Undo.')
}

async function undo($: EngineInterface): Promise<void> {
    const text = await read($, original)
    if (text) await $.prompt.fill({ text, mode: 'replace' })
    await update($, phase, () => 'idle' as Phase)
    await update($, message, () => '')
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'prompt-master',
      description: 'Rewrite the draft in your prompt box into a better prompt',
    })
    return next(e)
  })

  on('command.run', { command: 'prompt-master' }, async $ => {
    void run($)
    return { text: 'Prompt Master is rewriting your draft…' }
  })

  // Reset the band once a prompt is sent.
  on('prompt.submit', async ($, e, next) => {
    if ((await read($, phase)) !== 'working') {
      await update($, phase, () => 'idle' as Phase)
      await update($, message, () => '')
    }
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || e.props.isWorking) return next(e)
    const { Box, Button, Text } = $.ui.resolve(e)
    const now = await read($, phase)
    const note = await read($, message)

    return (
      <Box flexDirection="row" gap={1} alignItems="center">
        <Button
          key="master"
          label={now === 'working' ? '✨ Rewriting…' : '✨ Prompt Master'}
          onPress={() => run($)}
        />
        {now === 'done' && <Button key="undo" label="Undo" onPress={() => undo($)} />}
        {note !== '' && (
          <Text dimColor={now !== 'error'} color={now === 'error' ? 'red' : undefined}>
            {note}
          </Text>
        )}
      </Box>
    )
  })
}
