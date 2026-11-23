import { describe, expect, it } from 'vitest'
import { dictionaryKeys, makeI18n } from './i18n'

const base = (key: string) => key.replace(/_(one|few|many|other)$/, '')

describe('i18n', () => {
  it('has every English key in Azerbaijani and Russian', () => {
    const english = dictionaryKeys('en').map(base)
    for (const lang of ['az', 'ru'] as const) {
      const keys = new Set(dictionaryKeys(lang).map(base))
      expect(english.filter(key => !keys.has(key)), lang).toEqual([])
    }
  })

  it('interpolates, pluralises Russian and translates demo content', () => {
    const ru = makeI18n('ru')
    expect(ru.t('greeting.morning', { name: 'Лейла' })).toBe('Доброе утро, Лейла')
    expect(ru.tn('count.tasks', 1)).toBe('1 задача')
    expect(ru.tn('count.tasks', 3)).toBe('3 задачи')
    expect(ru.tn('count.tasks', 5)).toBe('5 задач')
    expect(makeI18n('az').tc('Web Platform')).toBe('Veb platforma')
    expect(makeI18n('az').tc('My own task')).toBe('My own task')
    expect(makeI18n('az').date('2026-11-23', 'long')).toBe('23 noyabr, bazar ertəsi')
    expect(makeI18n('az').date('2026-11-23')).toBe('23 noy')
    expect(makeI18n('az').weekdays()[0]).toBe('B.e.')
  })
})
