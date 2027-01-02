import fs from 'fs'; import assert from 'assert'
import * as R from './regras.js'
const base = { names: { primary: 'Padaria Teste' }, basic_category: 'casual_eatery', taxonomy: { primary: 'casual_eatery' }, lat: -23.5, lng: -46.5, confidence: .9 }
const e = o => R.empresa({ ...base, ...o })
assert.equal(e({}).ramo, 'padaria'); assert.equal(e({}).situacao, 'sem')
assert.equal(e({ websites: ['https://www.instagram.com/loja.x/?igsh=1'] }).situacao, 'rede'); assert.equal(e({ websites: ['https://www.instagram.com/loja.x/?igsh=1'] }).insta, 'loja.x')
assert.equal(e({ websites: ['http://WWW.Loja.com.br/'] }).situacao, 'com'); assert.equal(e({ websites: [''] }).situacao, 'sem')
assert.equal(e({ websites: ['http://netflix.com'] }).situacao, 'com') // termina em x.com, mas não é o X
assert.equal(e({ names: { primary: 'Condomínio Bolos' }, basic_category: 'historic_site', taxonomy: null }), null)
assert.equal(e({ operating_status: 'permanently_closed' }), null)
assert.equal(e({ phones: ['+551161927060'] }).tel, '+5511961927060'); assert.equal(e({ phones: ['+5526718770'] }).tel, ''); assert.equal(e({ phones: ['+551120927060'] }).tel, '+551120927060')
assert.equal(R.arruma([e({ phones: ['+551120927060'] }), e({ names: { primary: 'Pad. Teste' }, phones: ['+551120927060'], websites: ['http://padteste.com.br'] })]).length, 1)
assert(R.palpites(e({ names: { primary: 'A Poesia Pães' } })).includes('apoesiapaes.com.br'))
const q = { type: 'Polygon', coordinates: [[[0, 0], [2, 0], [2, 2], [0, 2], [0, 0]]] }; assert(R.dentro(q, 1, 1)); assert(!R.dentro(q, 3, 1))
assert(R.indice([{ nome: 'x', telefone: '+551120927060' }])(e({ phones: ['+551120927060'] }))); assert(!R.indice([{ nome: 'Outra', telefone: '', whatsapp: '', instagram: '' }])(e({})))
assert(R.indice([{ nome: 'PADARIA  teste', status: 'sem interesse' }])(e({}))) // quem dispensou não volta
assert(R.chance(e({ phones: ['+5511961927060'] })) > R.chance(e({ phones: ['+551120927060'] })))
console.log('regras ok')
