// Tests du bot qui ferme les issues incomplètes (node --test).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SECTIONS, missingSections, enforce } from './issue-template.mjs'

const template = readFileSync(new URL('../ISSUE_TEMPLATE/issue.md', import.meta.url), 'utf8')

const filled = SECTIONS.map((title) => `### ${title}\n\nSome text.\n`).join('\n')

test('le modèle déclare exactement les sections vérifiées', () => {
  const headings = [...template.matchAll(/^###\s+(.+)$/gm)].map((m) => m[1].trim())
  assert.deepEqual(headings, SECTIONS)
})

test('le modèle non rempli est refusé : ses commentaires ne comptent pas', () => {
  assert.deepEqual(missingSections(template), SECTIONS)
})

test('une issue complète passe', () => {
  assert.deepEqual(missingSections(filled), [])
})

test('les titres sont comparés sans tenir compte de la casse ni des espaces', () => {
  const body = filled.replace('### Debug log', '##   debug   LOG')
  assert.deepEqual(missingSections(body), [])
})

test('une section vide ou absente est signalée', () => {
  const body = filled.replace('### Debug log\n\nSome text.\n', '### Debug log\n\n<!-- version -->\n')
  assert.deepEqual(missingSections(body), ['Debug log'])
  assert.deepEqual(missingSections(''), SECTIONS)
  assert.deepEqual(missingSections(null), SECTIONS)
})

function fakeGithub() {
  const calls = []
  const record = (name) => async (args) => calls.push([name, args])
  return { calls, rest: { issues: { createComment: record('comment'), update: record('update') } } }
}

const context = (association, body) => ({
  repo: { owner: 'o', repo: 'r' },
  payload: {
    issue: { number: 7, author_association: association, body },
    repository: { html_url: 'https://github.com/o/r', default_branch: 'dev' },
  },
})

test('une issue incomplète est commentée puis fermée', async () => {
  const github = fakeGithub()
  await enforce({ github, context: context('NONE', '') })
  assert.deepEqual(github.calls.map(([name]) => name), ['comment', 'update'])
  assert.match(github.calls[0][1].body, /blob\/dev\/\.github\/ISSUE_TEMPLATE\/issue\.md/)
  for (const title of SECTIONS) assert.ok(github.calls[0][1].body.includes(`- ${title}`))
  assert.equal(github.calls[1][1].state, 'closed')
  assert.equal(github.calls[1][1].state_reason, 'not_planned')
})

test('les issues du propriétaire et des collaborateurs, et les issues complètes, restent ouvertes', async () => {
  for (const ctx of [context('OWNER', ''), context('MEMBER', ''), context('COLLABORATOR', ''), context('NONE', filled)]) {
    const github = fakeGithub()
    await enforce({ github, context: ctx })
    assert.deepEqual(github.calls, [])
  }
})
