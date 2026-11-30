// 아주 작은 zip 작성기 — 압축 없이(STORE) 파일을 묶기만 한다.
// PDF·이미지는 이미 압축돼 있어서 다시 압축해도 거의 줄지 않는다. 그래서 라이브러리 없이 이걸로 충분하다.
// 파일 이름은 UTF-8 (일반 비트 11) → 윈도우 탐색기·macOS 모두 한글 이름이 그대로 보인다.
// 한계: zip64 미지원 → 전체 4 GB, 파일 65,535개까지.

const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()

function crc32(d: Uint8Array): number {
  let c = 0xffffffff
  for (let i = 0; i < d.length; i++) c = CRC_TABLE[(c ^ d[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

// zip 안 날짜·시각 (MS-DOS 형식, 2초 단위)
function dosTime(d: Date) {
  const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)
  const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()
  return { time, date }
}

export interface ZipEntry { name: string; data: Uint8Array }

export const ZIP_MAX_BYTES = 0xffffffff - 1024 * 1024

export function makeZip(entries: ZipEntry[], when = new Date()): Blob {
  if (entries.length > 0xffff) throw new Error('파일이 65,535개를 넘어 zip 하나로 묶을 수 없어요.')
  const enc = new TextEncoder()
  const { time, date } = dosTime(when)
  const parts: BlobPart[] = []
  const central: Uint8Array[] = []
  let offset = 0

  for (const e of entries) {
    const name = enc.encode(e.name)
    const crc = crc32(e.data)
    const size = e.data.length
    if (offset + 30 + name.length + size > ZIP_MAX_BYTES) throw new Error('전체 크기가 4 GB를 넘어 zip 하나로 묶을 수 없어요.')

    const lh = new DataView(new ArrayBuffer(30))
    lh.setUint32(0, 0x04034b50, true)
    lh.setUint16(4, 20, true)          // 풀 때 필요한 버전
    lh.setUint16(6, 0x0800, true)      // 비트 11 = UTF-8 이름
    lh.setUint16(8, 0, true)           // STORE
    lh.setUint16(10, time, true)
    lh.setUint16(12, date, true)
    lh.setUint32(14, crc, true)
    lh.setUint32(18, size, true)
    lh.setUint32(22, size, true)
    lh.setUint16(26, name.length, true)
    lh.setUint16(28, 0, true)
    parts.push(lh.buffer, name, e.data as Uint8Array<ArrayBuffer>)

    const ch = new DataView(new ArrayBuffer(46))
    ch.setUint32(0, 0x02014b50, true)
    ch.setUint16(4, 20, true)
    ch.setUint16(6, 20, true)
    ch.setUint16(8, 0x0800, true)
    ch.setUint16(10, 0, true)
    ch.setUint16(12, time, true)
    ch.setUint16(14, date, true)
    ch.setUint32(16, crc, true)
    ch.setUint32(20, size, true)
    ch.setUint32(24, size, true)
    ch.setUint16(28, name.length, true)
    ch.setUint16(30, 0, true)
    ch.setUint16(32, 0, true)
    ch.setUint16(34, 0, true)
    ch.setUint16(36, 0, true)
    ch.setUint32(38, 0, true)
    ch.setUint32(42, offset, true)
    const c = new Uint8Array(46 + name.length)
    c.set(new Uint8Array(ch.buffer), 0)
    c.set(name, 46)
    central.push(c)

    offset += 30 + name.length + size
  }

  const cdSize = central.reduce((s, c) => s + c.length, 0)
  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true)
  end.setUint16(8, entries.length, true)
  end.setUint16(10, entries.length, true)
  end.setUint32(12, cdSize, true)
  end.setUint32(16, offset, true)
  return new Blob([...parts, ...central.map(c => c as Uint8Array<ArrayBuffer>), end.buffer], { type: 'application/zip' })
}
