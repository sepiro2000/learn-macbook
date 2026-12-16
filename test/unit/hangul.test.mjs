import test from 'node:test'
import assert from 'node:assert/strict'
import { toQwerty, toHangul, looksLikeKoreanTypo, hasHangul, decompose } from '../../site/js/terminal/hangul.js'

test('toQwerty: commands typed in Korean mode', () => {
  assert.equal(toQwerty('ㅣㄴ'), 'ls')
  assert.equal(toQwerty('ㅊㅇ'), 'cd')
  assert.equal(toQwerty('ㅔㅈㅇ'), 'pwd')
  assert.equal(toQwerty('ㅡㅏ약'), 'mkdir')
  assert.equal(toQwerty('새ㅕ초'), 'touch')
  assert.equal(toQwerty('ㅊㅁㅅ'), 'cat')
  assert.equal(toQwerty('ㄱㅡ'), 'rm')
  assert.equal(toQwerty('ㄷ초ㅐ'), 'echo')
})

test('toQwerty: full syllables are decomposed', () => {
  assert.equal(toQwerty('니'), 'sl')
  assert.equal(toQwerty('한글'), 'gksrmf')
  assert.equal(toQwerty('안녕'), 'dkssud')
})

test('toQwerty: shifted jamo are uppercase keys', () => {
  assert.equal(toQwerty('ㅃㅉㄸㄲㅆㅒㅖ'), 'QWERTOP')
  assert.equal(toQwerty('빠'), 'Qk')
})

test('toQwerty: compound vowels and finals split into two keys', () => {
  assert.equal(toQwerty('ㅘ'), 'hk')
  assert.equal(toQwerty('ㅢ'), 'ml')
  assert.equal(toQwerty('닭'), 'ekfr')
  assert.equal(toQwerty('값'), 'rkqt')
  assert.equal(toQwerty('ㄳ'), 'rt')
})

test('toQwerty: non-Hangul is kept and NFD input works', () => {
  assert.equal(toQwerty('ls -la'), 'ls -la')
  assert.equal(toQwerty('ㅣㄴ -ㅣㅁ'), 'ls -la')
  assert.equal(toQwerty('니'.normalize('NFD')), 'sl')
})

test('looksLikeKoreanTypo', () => {
  assert.equal(looksLikeKoreanTypo('ㅣㄴ'), 'ls')
  assert.equal(looksLikeKoreanTypo('ls'), null)
  assert.equal(looksLikeKoreanTypo(''), null)
  assert.equal(hasHangul('a사진'), true)
  assert.equal(hasHangul('abc'), false)
})

test('toHangul composes 두벌식 (English mode typo of a Korean name)', () => {
  assert.equal(toHangul('tkwls'), '사진')
  assert.equal(toHangul('anstj'), '문서')
  assert.equal(toHangul('gkrry'), '학교')
  assert.equal(toHangul('dkssudgktpdy'), '안녕하세요')
  assert.equal(toHangul('ekfr'), '닭')
  assert.equal(toHangul('dlfrdj'), '읽어')
  assert.equal(toHangul('Rkf'), '깔')
  assert.equal(toHangul('rhk'), '과')
})

test('decompose', () => {
  assert.deepEqual(decompose('각'), ['ㄱ', 'ㅏ', 'ㄱ'])
  assert.deepEqual(decompose('ㅘ'), ['ㅗ', 'ㅏ'])
  assert.deepEqual(decompose('a'), ['a'])
})
