import { beforeEach, describe, expect, it } from 'vitest'
import { changePassword, signIn, signInDemo, signUp } from './auth'

describe('local accounts', () => {
  beforeEach(() => localStorage.clear())

  it('signs up, rejects duplicates and checks passwords', async () => {
    await signUp('Aysel@Example.az ', 'secret-123', 'usr_aysel')
    await expect(signUp('aysel@example.az', 'other-pass', 'usr_x')).rejects.toThrow('auth.emailTaken')
    expect(await signIn('AYSEL@example.az', 'secret-123')).toEqual({ email: 'aysel@example.az', userId: 'usr_aysel' })
    await expect(signIn('aysel@example.az', 'wrong-pass')).rejects.toThrow('auth.invalid')
    await expect(signIn('nobody@example.az', 'secret-123')).rejects.toThrow('auth.invalid')
    expect(localStorage.getItem('planora.accounts')).not.toContain('secret-123')
  })

  it('changes a password only with the current one', async () => {
    await signUp('a@b.az', 'first-pass', 'usr_a')
    await expect(changePassword('usr_a', 'nope', 'second-pass')).rejects.toThrow('auth.wrongPassword')
    await changePassword('usr_a', 'first-pass', 'second-pass')
    await expect(signIn('a@b.az', 'first-pass')).rejects.toThrow('auth.invalid')
    expect((await signIn('a@b.az', 'second-pass')).userId).toBe('usr_a')
  })

  it('lets the demo account set its first password', async () => {
    signInDemo()
    await expect(signIn('yusif@planora.az', 'anything')).rejects.toThrow('auth.demoOnly')
    await changePassword('usr_yusif', '', 'yusif-pass')
    expect((await signIn('yusif@planora.az', 'yusif-pass')).userId).toBe('usr_yusif')
  })
})
