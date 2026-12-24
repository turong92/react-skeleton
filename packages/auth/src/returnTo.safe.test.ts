import { describe, expect, it } from 'vitest'
import { safeReturnPath } from './returnTo'

describe('M5 — safeReturnPath only ever returns a same-origin path', () => {
  it.each([
    ['/\t/evil.example', 'tab (the URL parser drops it: becomes //evil.example)'],
    ['/\n/evil.example', 'newline'],
    ['/\r/evil.example', 'carriage return'],
    ['/\u0000/evil.example', 'NUL'],
    ['/\u007f/evil.example', 'DEL'],
    ['/\\evil.example', 'backslash right after the slash'],
    ['/ok\\..\\..\\evil', 'backslash anywhere'],
    ['//evil.example', 'protocol-relative'],
    ['///evil.example', 'triple slash'],
    ['https://evil.example/', 'absolute'],
    ['javascript:alert(1)', 'script scheme'],
    ['', 'empty'],
    ['/\\\\evil.com', 'two backslashes'],
    ['/%2F%2Fevil.com', 'encoded double slash'],
    ['/%2f%2fevil.com', 'encoded double slash, lower case'],
    ['/%2Fevil.com', 'one encoded slash is // once decoded'],
    ['/%5Cevil.com', 'encoded backslash'],
    ['/%5c%5cevil.com', 'encoded backslashes, lower case'],
    ['/%2F%5Cevil.com', 'encoded slash then backslash'],
    ['/%09/evil.com', 'encoded tab in front (dropped once decoded: //evil.com)'],
    ['/%0a/evil.com', 'encoded newline in front, lower case'],
    ['/%0D%2Fevil.com', 'encoded carriage return in front'],
    ['/a/%2e%2e/%2Fevil.com', 'encoded slash left in front once dots are resolved'],
    ['/%2Fevil.com/../x', 'encoded slash in front that the dots hide'],
    ['/%5Cevil.com/%2e%2e/x', 'encoded backslash in front that the dots hide'],
    ['/.//evil.com', 'double slash left in front once dots are resolved'],
  ])('rejects %j (%s)', (value) => {
    expect(safeReturnPath(value, '/home')).toBe('/home')
  })

  it.each([
    '/',
    '/notes',
    '/notes?page=2#top',
    '/a%2Fb',
    '/files/C%3A%5Cdocs',
    '/notes/%09/tab-further-in',
    '/ünï/日本',
    '/검색/%ED%95%9C%EA%B8%80?q=한글#맨위',
    '/search?q=100%',
    '/search?q=a%5Cb',
    '/go?next=%2F%2Fexample.com#%2F%2Fx',
  ])('keeps the ordinary path %j', (value) => {
    expect(safeReturnPath(value, '/home')).toBe(value)
  })

  it('non-strings fall back', () => {
    expect(safeReturnPath(undefined, '/home')).toBe('/home')
    expect(safeReturnPath({ pathname: '/x' }, '/home')).toBe('/home')
  })
})
