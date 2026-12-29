import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'

export class JsonRepository {
  constructor(directory, filename) {
    this.directory = directory
    this.filePath = path.join(directory, filename)
    this.queue = Promise.resolve()
  }

  async initialize() {
    await mkdir(this.directory, { recursive: true })
    try {
      const contents = await readFile(this.filePath, 'utf8')
      if (contents.trim() === '') await this.write([])
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      await this.write([])
    }
  }

  async read() {
    await this.queue
    return JSON.parse(await readFile(this.filePath, 'utf8'))
  }

  update(mutator) {
    const operation = this.queue.then(async () => {
      const current = JSON.parse(await readFile(this.filePath, 'utf8'))
      const { data, result } = await mutator(current)
      if (data !== undefined) await this.writeNow(data)
      return result
    })
    this.queue = operation.catch(() => {})
    return operation
  }

  write(data) {
    const pending = this.queue.then(() => this.writeNow(data))
    this.queue = pending.catch(() => {})
    return pending
  }

  async writeNow(data) {
    await mkdir(this.directory, { recursive: true })
    const temporaryPath = `${this.filePath}.${randomUUID()}.tmp`
    await writeFile(temporaryPath, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
    await rename(temporaryPath, this.filePath)
  }
}
