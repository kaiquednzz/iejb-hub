import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classificarFalha, decidir } from '../../functions/_shared/entrega.js';

test('classifica a falha pelo status', () => {
    assert.equal(classificarFalha(410), 'sumiu');
    for (const s of [undefined, 429, 500, 503]) assert.equal(classificarFalha(s), 'passageira', String(s));
    for (const s of [400, 401, 403, 404, 413]) assert.equal(classificarFalha(s), 'definitiva', String(s));
});

test('volta para a fila só quando nenhum aparelho recebeu', () => {
    const r = decidir([
        { destinatario: 'a', falha: 'passageira', erro: '503' },
        { destinatario: 'b', ok: true },
        { destinatario: 'b', falha: 'passageira', erro: '500' },
        { destinatario: 'c', falha: 'definitiva', erro: '403' },
        { destinatario: 'd', falha: 'sumiu', erro: '410' },
        { destinatario: 'e', falha: 'sumiu', erro: '410' },
        { destinatario: 'e', falha: 'passageira', erro: 'rede' },
    ]);
    assert.deepEqual(r.devolver, [{ destinatario: 'a', erro: '503' }, { destinatario: 'e', erro: 'rede' }]);
    assert.deepEqual(r.anotar, [{ destinatario: 'b', erro: '500' }, { destinatario: 'c', erro: '403' }]);
});

test('tudo entregue: nada a gravar', () => {
    assert.deepEqual(decidir([{ destinatario: 'a', ok: true }]), { devolver: [], anotar: [] });
});
