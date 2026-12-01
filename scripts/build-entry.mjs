import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..')
const topicsDir = join(root, 'topics')
const entryPath = join(root, 'entry.json')
const types = ['choice', 'truefalse', 'fill', 'open', 'proof']
const errors = []

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch (error) {
    errors.push(`${path}: ${error.message}`)
    return null
  }
}

function folders(path) {
  return readdirSync(path).filter((name) => statSync(join(path, name)).isDirectory()).sort()
}

function checkName(meta, path) {
  if (typeof meta?.name?.pl !== 'string' || typeof meta?.name?.en !== 'string') errors.push(`${path}: "name" needs "pl" and "en"`)
}

function checkTask(task, path, exams) {

  const fail = (message) => errors.push(`${path}: ${message}`)

  if (typeof task.id !== 'string') fail('missing "id"')
  if (!types.includes(task.type)) fail(`"type" must be one of ${types.join(', ')}`)
  if (typeof task.prompt !== 'string') fail('missing "prompt"')
  if (typeof task.solution !== 'string') fail('missing "solution"')
  if (!Number.isInteger(task.points) || task.points < 1) fail('"points" must be a positive integer')
  if (task.exam !== undefined && !exams[task.exam]) fail(`unknown exam "${task.exam}"`)

  if (task.type === 'choice') {
    if (!Array.isArray(task.options) || task.options.length < 2) fail('"options" needs at least 2 items')
    else if (!Number.isInteger(task.answer) || task.answer < 0 || task.answer >= task.options.length) fail('"answer" must be an option index')
  }

  if (task.type === 'truefalse' && (!Array.isArray(task.statements) || task.statements.some((item) => typeof item.text !== 'string' || typeof item.answer !== 'boolean'))) {
    fail('"statements" must be [{ "text": string, "answer": boolean }]')
  }

  if (task.type === 'fill' && (!Array.isArray(task.blanks) || task.blanks.some((item) => typeof item.text !== 'string' || !Array.isArray(item.answers) || item.answers.length === 0))) {
    fail('"blanks" must be [{ "text": string, "answers": string[] }]')
  }

  if (task.type === 'open' && typeof task.answer !== 'string') fail('"answer" must be a string')
}

const entry = readJson(entryPath)
const exams = entry?.exams ?? {}
const ids = new Map()
const tree = {}
const daily = {}

let count = 0

for (const topic of folders(topicsDir)) {

  const topicMeta = readJson(join(topicsDir, topic, '_meta.json'))
  const subtopics = {}

  checkName(topicMeta, join('topics', topic, '_meta.json'))

  for (const subtopic of folders(join(topicsDir, topic))) {

    const dir = join(topicsDir, topic, subtopic)
    const meta = readJson(join(dir, '_meta.json'))
    const tasks = readdirSync(dir).filter((name) => name.endsWith('.json') && name !== '_meta.json').sort()

    checkName(meta, join('topics', topic, subtopic, '_meta.json'))

    for (const file of tasks) {

      const path = join('topics', topic, subtopic, file)
      const task = readJson(join(dir, file))

      if (!task) continue

      checkTask(task, path, exams)

      if (ids.has(task.id)) errors.push(`${path}: duplicate id "${task.id}" (also in ${ids.get(task.id)})`)

      ids.set(task.id, path)

      if (task.type === 'choice') (daily[topic] ??= []).push(`${topic}/${subtopic}/${file}`)
    }

    if (tasks.length > 0) subtopics[subtopic] = { name: meta?.name, tasks }

    count += tasks.length
  }

  if (Object.keys(subtopics).length > 0) tree[topic] = { name: topicMeta?.name, subtopics }
}

if (errors.length > 0) {
  console.error(errors.join('\n'))
  process.exit(1)
}

writeFileSync(entryPath, `${JSON.stringify({ ...entry, tree, daily }, null, 2)}\n`)

console.log(`JSON Entry: ${Object.keys(tree).length} topics, ${count} tasks, ${Object.values(daily).flat().length} daily tasks`)