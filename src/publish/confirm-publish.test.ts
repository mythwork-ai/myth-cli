import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { publishCommand } from './index.js'

describe('publishCommand without a terminal', () => {
  let root: string
  const fetchSpy = vi.fn(async () => {
    throw new Error('reached the network')
  })

  beforeEach(async () => {
    root = await mkdtemp(path.join(os.tmpdir(), 'confirm-publish-'))
    await mkdir(path.join(root, 'src'))
    await writeFile(path.join(root, 'myth.config.json'), JSON.stringify({ name: 'demo' }))
    await writeFile(path.join(root, 'package.json'), JSON.stringify({ name: 'demo' }))
    await writeFile(path.join(root, 'src', 'main.tsx'), 'export {}\n')
    fetchSpy.mockClear()
    vi.stubGlobal('fetch', fetchSpy)
    vi.stubEnv('HOME', root)
    vi.stubEnv('MYTH_SESSION_TOKEN', undefined)
    vi.stubEnv('MYTH_PROJECT_ID', undefined)
  })

  afterEach(async () => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
    await rm(root, { recursive: true, force: true })
  })

  it('sends nothing when no project is named', async () => {
    await expect(publishCommand({ cwd: root })).rejects.toThrow('Nothing was uploaded')
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('names every address it would replace', async () => {
    await expect(publishCommand({ cwd: root, shortName: 'home', apex: true, force: true })).rejects.toThrow(
      'to home.myth.work and the myth.work front page?',
    )
  })

  it('goes ahead with a CI token', async () => {
    vi.stubEnv('MYTH_SESSION_TOKEN', 'fake.jwt.token')
    await expect(publishCommand({ cwd: root })).rejects.not.toThrow('Nothing was uploaded')
    expect(fetchSpy).toHaveBeenCalled()
  })
})
