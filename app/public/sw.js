// Service worker do IEJB Hub (escrito à mão, sem Workbox: são poucas regras).
//
// O que ele faz:
//   1. Páginas (navegação): REDE PRIMEIRO, mas com paciência curta. Se a rede
//      responde em até 3 s, abre a versão nova. Se demora mais (Wi-Fi fraco da
//      igreja), abre a última cópia guardada e deixa a rede terminar por trás,
//      atualizando a cópia para a próxima abertura. Sem internet, a cópia.
//   2. /assets/* (JS e CSS do build): CACHE PRIMEIRO. O Vite põe um hash no
//      nome (index-B3oDp4F2.js); se o conteúdo muda, o nome muda. Então um
//      arquivo com o mesmo nome nunca fica velho e pode vir direto do cache.
//      O app é dividido em pedaços por tela (import() em main.js): a lista de
//      TODOS os pedaços do build vem de /build.json (gerado no build, ver
//      vite.config.js), para guardar as telas que a pessoa ainda não abriu
//      (offline continua funcionando) e para saber o que é lixo de build velho.
//   3. Ícones e manifest: usa o do cache e atualiza por trás.
//   4. Supabase (dados) e outros domínios: NÃO passa por aqui. Dado de escala
//      tem que ser fresco; a cópia offline da escala é guardada pelo próprio
//      app (ver src/offline.js), não pelo service worker.
//
// Por que não tem botão "nova versão disponível"? Porque a navegação já é
// rede-primeiro: abrir o app com internet já carrega o build novo (ou, na
// rede lenta, na abertura seguinte). Este arquivo só precisa mudar quando as
// REGRAS acima mudarem.

const CACHE_APP = 'iejb-hub-app';
const CACHE_ASSETS = 'iejb-hub-assets';
// Inclui ícones do PWA versionados em caminhos distintos para forçar atualização instalada.
const ESTATICOS = [
    '/manifest.webmanifest', '/logo-iejb-pequeno.png', '/simbolo-fogo-iejb.png',
    '/icone-192.png', '/icone-fogo-192.png', '/icone-fogo-512.png',
    '/favicon.ico', '/favicon-96x96.png', '/fonts/oswald-700.woff2',
];

// Quanto a navegação espera a rede antes de abrir a cópia guardada (D-rede).
// Em rede boa a página chega bem antes; em rede ruim a pessoa não fica
// olhando tela em branco. Decisão do dono: 3 s.
const PACIENCIA_MS = 3000;

self.addEventListener('install', (evento) => {
    evento.waitUntil((async () => {
        const app = await caches.open(CACHE_APP);
        await app.addAll(ESTATICOS);
        // Guarda a página E os arquivos do build já na instalação (inclusive
        // os pedaços das telas que a pessoa ainda não abriu). Sem isso, na
        // primeira visita o JS/CSS passa antes do SW existir e o app não
        // abriria offline até a segunda visita.
        const resposta = await fetch('/', { cache: 'no-cache' });
        if (resposta.ok) {
            const html = await resposta.clone().text();
            await app.put('/', resposta);
            const lista = await listaDoBuild(html);
            await (await caches.open(CACHE_ASSETS)).addAll(lista ? paraGuardar(lista) : citadosNoHtml(html));
        }
        // Não espera as abas antigas fecharem: as regras são seguras para
        // assumir uma página que já está aberta.
        await self.skipWaiting();
    })());
});

self.addEventListener('activate', (evento) => {
    evento.waitUntil((async () => {
        const nossos = [CACHE_APP, CACHE_ASSETS];
        for (const nome of await caches.keys()) {
            if (!nossos.includes(nome)) await caches.delete(nome);
        }
        await self.clients.claim();
    })());
});

self.addEventListener('fetch', (evento) => {
    const pedido = evento.request;
    if (pedido.method !== 'GET') return;
    const url = new URL(pedido.url);
    if (url.origin !== self.location.origin) return; // Supabase, fontes: direto pra rede

    if (pedido.mode === 'navigate') {
        evento.respondWith(navegacao(pedido, evento));
    } else if (url.pathname.startsWith('/assets/')) {
        evento.respondWith(cachePrimeiro(pedido));
    } else {
        evento.respondWith(cacheEAtualiza(pedido, evento));
    }
});

async function navegacao(pedido, evento) {
    const app = await caches.open(CACHE_APP);
    // O app é uma página só: guarda sempre como "/", sem ?query
    // (evita uma cópia por link com ?utm=...).
    const daRede = fetch(pedido).then(async (resposta) => {
        if (resposta.ok && !resposta.redirected) await app.put('/', resposta.clone());
        return resposta;
    });
    const guardada = await app.match('/');
    const semCopia = () => new Response('Sem conexão e o app ainda não foi aberto com internet neste aparelho.', {
        status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
    if (!guardada) return daRede.catch(semCopia);

    // Corrida: a rede contra a paciência. Rede que FALHA (sem internet) cai na
    // cópia na hora; rede que só DEMORA cai na cópia depois de PACIENCIA_MS.
    let relogio;
    const venceu = await Promise.race([
        daRede.then((resposta) => ({ resposta }), () => ({ falhou: true })),
        new Promise((pronto) => { relogio = setTimeout(() => pronto({ demorou: true }), PACIENCIA_MS); }),
    ]);
    clearTimeout(relogio);

    if (venceu.resposta) {
        // Página nova servida pela rede: agora sim o cache acompanha o build
        // dela (guarda os pedaços novos, apaga os do build velho). Sem await:
        // não atrasa a página.
        if (venceu.resposta.ok && !venceu.resposta.redirected) {
            evento.waitUntil(venceu.resposta.clone().text().then(acompanharBuild).catch(() => {}));
        }
        return venceu.resposta;
    }
    // Abriu pela cópia. A rede termina por trás e atualiza a cópia de "/",
    // mas NÃO limpa os arquivos velhos agora: a cópia que acabou de abrir é de
    // um build anterior e vai pedir os JS/CSS DELE (que, depois de um deploy,
    // só existem no cache). A limpeza fica para a próxima abertura pela rede.
    if (venceu.demorou) evento.waitUntil(daRede.catch(() => {}));
    return guardada;
}

// --- Arquivos do build -------------------------------------------------------

// Os arquivos que o HTML cita direto (o JS e o CSS de entrada)
const citadosNoHtml = (html) => [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
// Na instalação e na troca de build, guarda o que o app precisa para abrir
// as telas: JS e CSS. Fontes e imagens entram quando forem usadas.
const paraGuardar = (lista) => lista.filter((a) => /\.(js|css)$/.test(a));

// A lista completa do build (build.json), só se ela for do MESMO build que o
// HTML: tudo que o HTML cita tem que estar nela. Se não bate (deploy no meio
// do caminho, arquivo faltando), devolve null e ninguém apaga nada.
async function listaDoBuild(html) {
    try {
        const resposta = await fetch('/build.json', { cache: 'no-cache' });
        if (!resposta.ok) return null;
        const { arquivos } = await resposta.json();
        if (!Array.isArray(arquivos) || arquivos.length === 0) return null;
        const doHtml = citadosNoHtml(html);
        if (doHtml.length === 0 || !doHtml.every((a) => arquivos.includes(a))) return null;
        return arquivos;
    } catch {
        return null;
    }
}

// Cada deploy gera arquivos com hash novo. Depois que uma página do build
// novo abriu pela rede: guarda os pedaços novos que faltam (para as telas
// ainda não visitadas abrirem offline) e apaga do cache o que não é deste build.
async function acompanharBuild(html) {
    const lista = await listaDoBuild(html);
    if (!lista) return; // sem lista confiável: melhor não apagar nada
    const usados = new Set(lista);
    const assets = await caches.open(CACHE_ASSETS);
    const guardados = new Set();
    for (const pedido of await assets.keys()) {
        const caminho = new URL(pedido.url).pathname;
        if (usados.has(caminho)) guardados.add(caminho);
        else await assets.delete(pedido);
    }
    const faltam = paraGuardar(lista).filter((a) => !guardados.has(a));
    // Um por um: se um falhar (rede caiu), os outros ainda entram
    await Promise.all(faltam.map((a) => assets.add(a).catch(() => {})));
}

async function cachePrimeiro(pedido) {
    const assets = await caches.open(CACHE_ASSETS);
    // ignoreVary: o servidor manda "Vary: Origin" e o <script crossorigin> do
    // Vite envia Origin, mas a cópia feita na instalação não. Sem isto o cache
    // nunca "batia" e o app não abria offline. Seguro aqui porque arquivo com
    // hash no nome tem sempre o mesmo conteúdo.
    const guardada = await assets.match(pedido, { ignoreVary: true });
    if (guardada) return guardada;
    const resposta = await fetch(pedido);
    if (resposta.ok) await assets.put(pedido, resposta.clone());
    return resposta;
}

async function cacheEAtualiza(pedido, evento) {
    const app = await caches.open(CACHE_APP);
    const guardada = await app.match(pedido);
    const daRede = fetch(pedido).then(async (resposta) => {
        if (resposta.ok) await app.put(pedido, resposta.clone());
        return resposta;
    });
    if (guardada) {
        evento.waitUntil(daRede.catch(() => {})); // atualiza por trás
        return guardada;
    }
    return daRede;
}

// ---------------------------------------------------------------------------
// Notificações push (D18, D25)
// O servidor (função enviar-push) manda { titulo, corpo, url, tag }.
// No iPhone, todo push PRECISA virar notificação visível: se o service worker
// recebe e não mostra nada, o iOS cancela a inscrição depois de algumas vezes.
// ---------------------------------------------------------------------------
self.addEventListener('push', (evento) => {
    let dados = {};
    try { dados = evento.data?.json() ?? {}; } catch { dados = { corpo: evento.data?.text() }; }
    evento.waitUntil(self.registration.showNotification(dados.titulo || 'IEJB Hub', {
        body: dados.corpo || 'Tem novidade na escala.',
        icon: '/icone-fogo-192.png',
        badge: '/simbolo-fogo-iejb.png',
        tag: dados.tag,          // mesma escala: a notificação nova substitui a antiga
        renotify: !!dados.tag,   // ...mas ainda vibra/toca de novo
        data: { url: dados.url || '/' },
    }));
});

// Tocar na notificação: abre o app (ou traz para frente o que já está aberto)
self.addEventListener('notificationclick', (evento) => {
    evento.notification.close();
    const destino = new URL(evento.notification.data?.url || '/', self.location.origin).href;
    evento.waitUntil((async () => {
        const abertos = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        const app = abertos.find((c) => new URL(c.url).origin === self.location.origin);
        if (app) {
            await app.focus();
            return app.navigate(destino).catch(() => {});
        }
        return self.clients.openWindow(destino);
    })());
});
