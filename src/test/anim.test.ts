import { describe, expect, it } from 'vitest'
import { ANIMS } from '../anim/defs'
import { checkAnim } from '../anim/check'
import { EXERCISE_LIST, animIdOf } from '../data/exercises'

describe('exercise animations', () => {
  it('every exercise, swap, pull-up stage and posture move has an animation', () => {
    const missing = EXERCISE_LIST.filter((e) => !ANIMS[animIdOf(e.id)]).map((e) => e.id)
    expect(missing).toEqual([])
  })
  for (const d of Object.values(ANIMS)) {
    it(`${d.id}: hands and feet stay on target, nothing under the floor`, () => {
      expect(checkAnim(d)).toEqual([])
    })
  }
})
