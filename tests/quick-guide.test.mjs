import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { beforeEach, test } from 'node:test'
import { guides, introGuide } from '../src/features/quick-guide/guides/index.ts'
import {
  guideForPath,
  hasSeen,
  markSeen,
  nextAutoGuide,
  stepsForRole,
} from '../src/features/quick-guide/guideUtils.ts'

const ROLES = ['super_admin', 'admin', 'faculty_admin', 'collaborator']
const src = new URL('../src/', import.meta.url)
const sources = readdirSync(src, { recursive: true })
  .filter((file) => file.endsWith('.tsx'))
  .map((file) => readFileSync(new URL(file, src), 'utf8'))
  .join('\n')

let store
beforeEach(() => {
  store = new Map()
  globalThis.localStorage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
  }
})

const navTargets = (role) =>
  stepsForRole(introGuide, role).flatMap((step) => (step.target?.startsWith('nav:') ? [step.target] : []))

test('the introduction follows the menu of each account type', () => {
  assert.deepEqual(navTargets('collaborator'), ['nav:/articles', 'nav:/profile'])
  assert.deepEqual(navTargets('faculty_admin'), [
    'nav:/articles', 'nav:/galleries', 'nav:/departments', 'nav:/programs', 'nav:/teachers', 'nav:/profile',
  ])
  for (const role of ['admin', 'super_admin']) {
    assert.ok(navTargets(role).includes('nav:/users'))
    assert.ok(navTargets(role).includes('nav:/consultations'))
  }
})

test('every step points at something that exists in the interface', () => {
  for (const guide of [introGuide, ...guides]) {
    for (const { target } of guide.steps) {
      if (!target) continue
      const found = target.startsWith('nav:')
        ? sources.includes(`href: '${target.slice(4)}'`)
        : sources.includes(`data-guide="${target}"`)
      assert.ok(found, `${guide.key}: ${target}`)
    }
  }
})

test('guides have unique keys, and steps for every role that can open them', () => {
  const keys = [introGuide, ...guides].map((guide) => guide.key)
  assert.equal(new Set(keys).size, keys.length)
  for (const role of ROLES) assert.ok(stepsForRole(introGuide, role).length >= 3)
})

test('pages open their own guide', () => {
  const key = (path) => guideForPath(path)?.key
  assert.equal(key('/articles'), 'articles')
  assert.equal(key('/articles/'), 'articles')
  assert.equal(key('/articles/create'), 'article-form')
  assert.equal(key('/articles/12/edit'), 'article-form')
  assert.equal(key('/articles/12/preview'), undefined)
  const pages = {
    galleries: 'gallery-form', departments: 'department-form', teachers: 'teacher-form', users: 'user-form',
  }
  for (const [page, form] of Object.entries(pages)) {
    assert.equal(key(`/${page}`), page)
    assert.equal(key(`/${page}/create`), form)
    assert.equal(key(`/${page}/12/edit`), form)
  }
  assert.equal(key('/programs'), 'programs')
  assert.equal(key('/programs/12/edit'), 'program-form')
  assert.equal(key('/consultations'), 'consultations')
  assert.equal(key('/menus'), 'menus')
  assert.equal(key('/users/12/activity'), undefined)
  assert.equal(key('/teachers/nguyen-van-a'), undefined)
  assert.equal(key('/appearance'), undefined)
  assert.equal(key('/'), undefined)
})

test('the introduction comes first, then each page once, per account', () => {
  assert.equal(nextAutoGuide('u1', '/articles').key, introGuide.key)
  markSeen('u1', introGuide.key)
  assert.equal(nextAutoGuide('u1', '/articles').key, 'articles')
  markSeen('u1', 'articles')
  assert.equal(nextAutoGuide('u1', '/articles'), undefined)
  assert.equal(nextAutoGuide('u1', '/articles/create').key, 'article-form')
  assert.equal(nextAutoGuide('u2', '/articles').key, introGuide.key)
})

test('damaged or blocked browser storage does not break or repeat a guide', () => {
  for (const value of ['{hỏng', 'null', '{"a":1}', '5']) {
    globalThis.localStorage = { getItem: () => value, setItem: () => {} }
    assert.equal(hasSeen('u3', 'articles'), false)
  }
  const blocked = () => {
    throw new Error('blocked')
  }
  globalThis.localStorage = { getItem: blocked, setItem: blocked }
  assert.equal(hasSeen('u4', 'articles'), false)
  markSeen('u4', 'articles')
  assert.equal(hasSeen('u4', 'articles'), true)
})

test('a guide scrolls only the content area, never the fixed admin frame', () => {
  // scrollIntoView của driver.js cuộn cả khung overflow-hidden, làm mất thanh đầu trang.
  const source = readFileSync(new URL('features/quick-guide/runGuide.ts', src), 'utf8')
  assert.match(source, /scrollIntoView: false/)
  assert.match(source, /disableActiveInteraction: true/)
})

test('a page guide always waits for at least one part of its page to load', () => {
  // Hướng dẫn chỉ gồm bước không cần chờ sẽ tự kết thúc trước khi trang kịp tải.
  for (const guide of guides) {
    for (const role of ROLES) {
      const steps = stepsForRole(guide, role)
      assert.ok(!steps.length || steps.some((step) => step.target && !step.optional), `${guide.key} (${role})`)
    }
  }
})
