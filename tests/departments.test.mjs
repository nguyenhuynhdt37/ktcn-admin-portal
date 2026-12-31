import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { isLeadershipUnit, seoContent, translateNameAndIntro } from '../src/features/departments/utils.ts'

test('only the leadership unit gets the mission and vision fields', () => {
  assert.equal(isLeadershipUnit('ban-lanh-dao-vien'), true)
  assert.equal(isLeadershipUnit('khoa-cong-nghe-thong-tin'), false)
  assert.equal(isLeadershipUnit(''), false)
  assert.equal(isLeadershipUnit(undefined), false)
})

test('history and research are kept on save but are no longer separate editors', () => {
  const form = readFileSync(
    new URL('../src/features/departments/components/DepartmentForm.tsx', import.meta.url), 'utf8',
  )
  for (const key of ['history', 'research_overview']) {
    assert.doesNotMatch(form, new RegExp(`name="translations\\.(vi|en)\\.${key}"`))
    assert.match(form, new RegExp(`${key}: values\\.translations\\[lang\\]\\.${key}`))
    assert.match(form, new RegExp(`${key}: detail\\.translations\\?\\.vi\\?\\.${key}`))
  }
})

test('seo analysis only counts mission and vision where the website shows them', () => {
  const content = { mission: 'M', vision: 'V', history: 'H', research_overview: 'R' }
  assert.deepEqual(seoContent(content, true), { mission: 'M', vision: 'V', history: '', research_overview: '' })
  assert.deepEqual(seoContent(content, false), { mission: '', vision: '', history: '', research_overview: '' })
})

test('a long introduction is translated as html, and a failure changes nothing', async () => {
  const intro = `<p>${'giới thiệu '.repeat(200)}</p>`
  const calls = []
  const post = async (url, body) => {
    calls.push([url, body])
    return { data: { en: `en:${url}` } }
  }
  assert.deepEqual(await translateNameAndIntro(post, 'Khoa Điện', intro), {
    name: 'en:/translation', description: 'en:/translation/html',
  })
  assert.equal(calls[1][1].html, intro)
  assert.ok(calls[0][1].text.length < 1000)

  calls.length = 0
  assert.deepEqual(await translateNameAndIntro(post, 'Khoa Điện'), { name: 'en:/translation', description: undefined })
  assert.equal(calls.length, 1)

  const failing = async (url) => {
    if (url.endsWith('/html')) throw new Error('hết thời gian')
    return { data: { en: 'Name' } }
  }
  await assert.rejects(translateNameAndIntro(failing, 'Khoa Điện', intro))
  await assert.rejects(translateNameAndIntro(async () => ({ data: {} }), 'Khoa Điện', intro))
})
