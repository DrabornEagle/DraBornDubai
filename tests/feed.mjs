import test from 'node:test'
import assert from 'node:assert/strict'
import {
  filter,
  filters,
  initialCities,
  examples,
  validPhone,
  cleanPhone,
  inviteOK,
  isUrgent,
} from '../src/domain.mjs'
const browse = (v = {}) => filter(examples, { ...filters, cities: initialCities, ...v })
test('Dubai and Abu Dhabi combine without duplicating posts', () => {
  assert.equal(browse().length, 9)
  assert.equal(browse({ cities: ['AE:Abu Dhabi'] }).length, 3)
  assert.equal(browse({ cities: ['TR:Antalya'] }).length, 0)
})
test('Turkish folding, urgent needs and photos', () => {
  assert.equal(
    browse({ query: 'HAVALIMANINA', kind: 'want', urgent: true, onlyPhoto: true })[0].category,
    'taxi',
  )
  assert.equal(browse({ query: 'ingilizce' }).length, 1)
  assert.equal(browse({ query: 'HİZMET', category: 'service' }).length, 1)
  assert.equal(isUrgent({ created_at: '2001-06-01', urgent: true }), false)
})
test('zero means free, open prices are different', () => {
  assert.equal(browse({ max: '0' }).length, 1)
  assert.equal(browse({ min: '7300', max: '7500', currency: 'AED' })[0].category, 'home')
  assert.equal(browse({ currency: 'TRY' }).length, 0)
})
test('international phone and group URL validation', () => {
  assert.equal(cleanPhone('00 1 202 555 0123'), '+12025550123')
  assert.equal(validPhone('+1 (202) 555-0123'), true)
  assert.equal(validPhone('abc'), false)
  assert.equal(inviteOK('https://chat.whatsapp.com/ABCDEFGHIJKLMNOPQRSTUV'), true)
  assert.equal(inviteOK('https://chat.whatsapp.com.example.org/ABCDEFGHIJKLMNOPQRSTUV'), false)
})
