// node --test supabase/tests/funcoes/
import test from 'node:test';
import assert from 'node:assert/strict';
import { chamadaInterna } from '../../functions/_shared/interno.js';

const SEGREDO = 'a'.repeat(40);
const pedido = (cabecalhos) => new Request('https://x.test', { method: 'POST', headers: cabecalhos });

test('aceita só o segredo certo', async () => {
    assert.equal(await chamadaInterna(pedido({ 'x-segredo-interno': SEGREDO }), SEGREDO), true);
    assert.equal(await chamadaInterna(pedido({ 'x-segredo-interno': SEGREDO.slice(1) + 'b' }), SEGREDO), false);
    assert.equal(await chamadaInterna(pedido({}), SEGREDO), false);
});

test('a chave publicável e o Authorization não servem', async () => {
    assert.equal(await chamadaInterna(pedido({ apikey: SEGREDO, authorization: `Bearer ${SEGREDO}` }), SEGREDO), false);
});

test('sem segredo configurado, ninguém passa', async () => {
    for (const s of [undefined, '', 'curto']) {
        assert.equal(await chamadaInterna(pedido({ 'x-segredo-interno': s ?? '' }), s), false);
    }
});
