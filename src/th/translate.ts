import { interfaceText } from './interfaceText'
import { basics } from './basics'
import { songText } from './songText'
import { gameText } from './gameText'

// Keep the original titles, chord keys and stored game state language-independent.
const messages: Record<string, string> = {
  ...interfaceText,
  ...basics,
  ...songText,
  ...gameText,
  'Play only the three marked strings.': 'ดีดเฉพาะสามสายที่ทำเครื่องหมาย',
  open: 'สายเปล่า',
  'on string': 'ที่สาย',
  string: 'สาย',
  major: 'เมเจอร์',
  minor: 'ไมเนอร์',
  'power chord': 'พาวเวอร์คอร์ด',
  'major 7': 'เมเจอร์ 7',
  'minor 7': 'ไมเนอร์ 7',
  'dominant 7': 'โดมินันท์ 7',
  '· Chords': '· คอร์ด',
  '· Melody': '· ทำนอง',
  '· Last': '· ล่าสุด',
  'BPM at 1×': 'BPM ที่ 1×',
  'Master volume': 'เสียงหลัก',
  'Music could not load. Reload to try again.': 'โหลดเพลงไม่ได้ โปรดโหลดหน้าใหม่',
  'Effects could not load. Reload to try again.': 'โหลดเอฟเฟกต์ไม่ได้ โปรดโหลดหน้าใหม่',
}
function word(s: string) {
  return Object.prototype.hasOwnProperty.call(messages, s) ? messages[s] : s
}

// Display-only labels composed by the exercise and game engines.
const prefixes: Record<string, string> = {
  Lesson: 'บทเรียนที่',
  'Song page': 'หน้าเพลงที่',
  Build: 'ฝึกจับคอร์ด',
  Heard: 'ได้ยิน',
  Try: 'ลอง',
  Play: 'เล่น',
  'Strum down from': 'ตีลงจากสาย',
  Strum: 'ตีคอร์ด',
  Fret: 'เฟรต',
  fret: 'เฟรต',
  Barre: 'ทาบสาย',
  Last: 'ล่าสุด',
  Best: 'ดีที่สุด',
  Pass: 'รอบที่',
  Next: 'ถัดไป',
  'Best score': 'คะแนนสูงสุด',
  'Personal best': 'สถิติส่วนตัว',
  Retry: 'ลองใหม่',
  Key: 'กุญแจ',
  Star: 'ดาว',
  Column: 'ช่อง',
  Flip: 'สลับไฟ',
  Heat: 'ความร้อน',
  collect: 'เก็บ',
  Gate: 'ประตู',
  Lock: 'แม่กุญแจ',
  Phase: 'เฟส',
  Room: 'ห้อง',
  Lost: 'เสีย',
  Dealt: 'สร้างความเสียหาย',
  Elder: 'จอม',
  Equipped: 'สวมใส่',
  Listen: 'ฟัง',
  Pick: 'เลือก',
}
const units: Record<string, string> = {
  points: 'คะแนน',
  steps: 'ขั้น',
  strums: 'ครั้ง',
  notes: 'โน้ต',
  strings: 'สาย',
  cents: 'เซนต์',
  milliseconds: 'มิลลิวินาที',
  'milliseconds early or late': 'มิลลิวินาทีก่อนหรือหลังจังหวะ',
  'BPM at 1×': 'BPM ที่ 1×',
  dmg: 'ความเสียหาย',
  heat: 'ความร้อน',
  fuel: 'เชื้อเพลิง',
  suns: 'ดวง',
  sections: 'ส่วน',
  moves: 'ตา',
  inlays: 'ลายทอง',
  tones: 'โน้ต',
  required: 'ครั้งที่ต้องเล่น',
  lines: 'เส้น',
  charge: 'พลังสะสม',
  saved: 'คนที่ช่วยได้',
  oxygen: 'ออกซิเจน',
  cleared: 'ชิ้น',
  'swaps left': 'สิทธิ์สลับที่เหลือ',
  lit: 'ดวงที่ติด',
  'broken rests': 'ครั้งที่ดีดตอนพัก',
  relic: 'ชิ้น',
  relics: 'ชิ้น',
  chain: 'ต่อเนื่อง',
}
const prefix = new RegExp('^(' + Object.keys(prefixes).join('|') + ') (.+)$')
const unit = new RegExp('^([+−-]?\\d+(?: / \\d+)?) (' + Object.keys(units).join('|') + ')$')
function phrase(s: string): string {
  if (Object.prototype.hasOwnProperty.call(messages, s)) return messages[s]
  if (/^\d+(?:\.\d+)?s$/.test(s)) return s.slice(0, -1) + ' วิ'
  if (!/[a-zA-Z]{2}/.test(s)) return s
  const marked = s.match(/^(.+) (hit|miss|wrong)$/)
  if (marked) return phrase(marked[1]) + ' ' + word(marked[2])
  if (/^Strike · (?:\d+ dmg|\+\d+ heat)$/.test(s))
    return s
      .replace(/^Strike · (\d+) dmg$/, 'โจมตี · พลัง $1')
      .replace(/^Strike · (\+\d+) heat$/, 'ตีดาบ · ความร้อน $1')
  if (s.includes(' · ')) return s.split(' · ').map(phrase).join(' · ')
  if (s.startsWith('· ')) return '· ' + phrase(s.slice(2))
  if (s.startsWith('Use the movable '))
    return s.replace(
      /^Use the movable (.+) shape\. Lay the side of your index across the strings from (.) to high e at fret (\d+)\..+$/,
      'ใช้รูปคอร์ด $1 แบบเลื่อนได้ ทาบด้านข้างนิ้วชี้จากสาย $2 ถึง e สูงที่เฟรต $3 วางนิ้วโป้งหลังคอแล้วลงนิ้วอื่นทีละนิ้ว',
    )
  if (s.endsWith('Keep these fingers down throughout the exercise.')) {
    return s
      .replace(
        /(Index|Middle|Ring|Little) finger on (.+?) at fret (\d+)\. /g,
        (_, finger, strings, fret) => word(finger) + ' กดสาย ' + strings + ' เฟรต ' + fret + ' · ',
      )
      .replace('Keep these fingers down throughout the exercise.', 'กดนิ้วเหล่านี้ค้างไว้ตลอดแบบฝึก')
  }
  if (s.startsWith('Pick each of the '))
    return s.replace(
      /^Pick each of the (\d+) strings in turn, starting on (.)\..+$/,
      'ไล่ดีดทีละสายให้ครบ $1 สาย เริ่มที่สาย $2 ถ้ามีเสียงแกรกให้ขยับปลายนิ้วเข้าใกล้ลวดเฟรต ข้ามสายที่มี ×',
    )
  if (s.startsWith('At each stack,'))
    return s.replace(
      /^At each stack, brush from (.) through high e\..+$/,
      'เมื่อเห็นกลุ่มตัวเลข ให้ตีจากสาย $1 ถึง e สูง ตีช้า ๆ สองครั้งแล้วลดช่วงห่างในสองครั้งถัดไป ปล่อยให้คอร์ดสุดท้ายกังวาน',
    )
  if (s.startsWith('Check each string,'))
    return s.replace(/^Check each string, then strum from (.)\.$/, 'ตรวจทีละสาย แล้วตีคอร์ดจากสาย $1')
  if (s.startsWith('Pick ') && s.includes('relic'))
    return s.replace(/^Pick (\d+) relics?$/, 'เลือกของวิเศษ $1 ชิ้น')
  if (s.endsWith(' entered')) return 'เข้าสู่' + phrase(s.slice(0, -8))
  if (s.endsWith(' defeated')) return 'ปราบ' + phrase(s.slice(0, -9)) + ' แล้ว'
  if (s.endsWith(' forged')) return 'ตี' + phrase(s.slice(0, -7)) + ' สำเร็จ'
  if (s.startsWith('collect ')) return s.replace(/^collect (\d+) suns$/, 'เก็บดวงอาทิตย์ $1 ดวง')
  const pref = s.match(prefix)
  if (pref) return prefixes[pref[1]] + ' ' + phrase(pref[2])
  const count = s.match(unit)
  if (count) return count[1] + ' ' + units[count[2]]
  return s
    .replace(
      /^(Index|Middle|Ring|Little) on (\d+)$/,
      (_, finger, fret) => word(finger) + ' เฟรต ' + fret,
    )
    .replace(
      /^([A-G](?:b|#|♯)?) (major 7|minor 7|dominant 7|major|minor|power chord)\b/,
      (_, root, q) => root + ' ' + word(q),
    )
    .replace(
      /^([eEADGB]) string(?:, fret (\d+))?/,
      (_, string, n) => 'สาย ' + string + (n ? ' เฟรต ' + n : ''),
    )
    .replace(/^([eEADGB]) fret (\d+)$/, 'สาย $1 เฟรต $2')
    .replace(/^(\d+) of 3 stars$/, '$1 จาก 3 ดาว')
    .replace(/^(\d+)× chain$/, 'ต่อเนื่อง $1 เท่า')
    .replace(/^(\d+) BPM at 1×$/, '$1 BPM ที่ 1×')
}
export function translateThai(value: string) {
  const key = value.trim()
  if (!key) return value
  return value.replace(key, () => phrase(key))
}
