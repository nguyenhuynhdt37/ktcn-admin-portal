import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { afterEach, test } from 'node:test'
import { fitWithin, renameForType, shrinkImage } from '../src/shared/utils/uploadImage.ts'

const src = new URL('../src/', import.meta.url)
const file = (type, bytes, name = 'anh.goc.png') => new File([bytes], name, { type })

/** Trình duyệt giả: ảnh có kích thước cho trước, canvas trả về blob nhỏ. */
function browser({ width, height, output = 1000, forceType }) {
  const calls = { sizes: [], closed: 0 }
  globalThis.createImageBitmap = async () => ({ width, height, close: () => { calls.closed += 1 } })
  globalThis.document = {
    createElement: () => ({
      getContext: () => ({ drawImage: () => {} }),
      toBlob(done, type) {
        calls.sizes.push([this.width, this.height])
        done(new Blob([new Uint8Array(output)], { type: forceType ?? type }))
      },
    }),
  }
  return calls
}
afterEach(() => {
  delete globalThis.createImageBitmap
  delete globalThis.document
})

test('images keep their ratio and are never enlarged', () => {
  assert.deepEqual(fitWithin(4000, 3000, 1920), { width: 1920, height: 1440 })
  assert.deepEqual(fitWithin(1000, 4000, 1000), { width: 250, height: 1000 })
  assert.deepEqual(fitWithin(640, 480, 1920), { width: 640, height: 480 })
  assert.deepEqual(fitWithin(9000, 1, 1920), { width: 1920, height: 1 })
})

test('a large photo is shrunk once, even when the request is sent again', async () => {
  const calls = browser({ width: 4000, height: 3000 })
  const small = await shrinkImage(file('image/jpeg', new Uint8Array(9000), 'the.jpeg'), 1000)
  assert.deepEqual([small.name, small.type, small.size], ['the.jpg', 'image/jpeg', 1000])
  assert.deepEqual(calls.sizes, [[1000, 750]])
  assert.equal(await shrinkImage(small, 1000), small)
  assert.equal(calls.sizes.length, 1)
  assert.equal(calls.closed, 1)
})

test('png becomes webp to keep transparency, or stays png where webp is unsupported', async () => {
  browser({ width: 4000, height: 3000 })
  const webp = await shrinkImage(file('image/png', new Uint8Array(9000)))
  assert.deepEqual([webp.name, webp.type], ['anh.goc.webp', 'image/webp'])
  browser({ width: 4000, height: 3000, forceType: 'image/png' })
  const png = await shrinkImage(file('image/png', new Uint8Array(9000)))
  assert.deepEqual([png.name, png.type], ['anh.goc.png', 'image/png'])
  assert.equal(renameForType('khong-duoi', 'image/jpeg'), 'khong-duoi.jpg')
})

test('files that must not change are sent as they are', async () => {
  const calls = browser({ width: 4000, height: 3000 })
  for (const type of ['image/svg+xml', 'image/gif', 'image/webp', 'application/pdf', 'video/mp4']) {
    const original = file(type, new Uint8Array(9000))
    assert.equal(await shrinkImage(original), original)
  }
  const animated = file('image/png', new TextEncoder().encode(`PNG acTL ${'x'.repeat(9000)}`))
  assert.equal(await shrinkImage(animated), animated)
  assert.equal(calls.sizes.length, 0)

  browser({ width: 800, height: 600 })
  const light = file('image/jpeg', new Uint8Array(9000))
  assert.equal(await shrinkImage(light), light)

  browser({ width: 4000, height: 3000, output: 9999 })
  assert.equal(await shrinkImage(light), light)

  globalThis.createImageBitmap = async () => { throw new Error('ảnh hỏng') }
  assert.equal(await shrinkImage(light), light)
})

test('every upload goes through the shared client, which shrinks images and waits longer', () => {
  const client = readFileSync(new URL('services/http/client.ts', src), 'utf8')
  const path = client.match(/UPLOAD_PATH = '([^']+)'/)[1]
  assert.match(client, /config\.timeout = UPLOAD_TIMEOUT/)
  let uploads = 0
  for (const name of readdirSync(src, { recursive: true })) {
    if (!/\.tsx?$/.test(name) || name.endsWith('http/client.ts')) continue
    const source = readFileSync(new URL(name, src), 'utf8')
    for (const { index } of source.matchAll(/media\/upload/g)) {
      const call = source.slice(Math.max(0, index - 160), index + 20)
      assert.match(call, new RegExp(`httpClient\\.post<[\\s\\S]*\\(\\s*'${path}'`), name)
      uploads += 1
    }
  }
  assert.ok(uploads >= 15, `chỉ thấy ${uploads} nơi tải tệp`)
})
