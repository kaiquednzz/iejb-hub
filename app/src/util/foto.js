// Fotos de perfil: comprimir no aparelho, subir, mostrar.
//
// Por que comprimir aqui e não no servidor? A foto de um iPhone tem 3 a 5 MB;
// recortada em quadrado de 320 px e salva em WebP/JPEG ela fica com ~25 KB.
// O plano gratuito do Supabase tem 1 GB de arquivos e 5 GB de tráfego por mês
// (e redimensionar no servidor é recurso pago). O bucket também recusa
// qualquer coisa acima de 200 KB, então ninguém fura isso pelo console.
//
// Cada troca gera um NOME NOVO de arquivo. Como o arquivo nunca muda, ele pode
// ficar no cache do aparelho por um ano: a foto só é baixada uma vez.
import { supabase } from '../supabase.js';
import { h } from './dom.js';

const LADO = 320;
const UM_ANO = String(60 * 60 * 24 * 365);

export function urlDaFoto(caminho) {
    if (!caminho) return null;
    return supabase.storage.from('fotos').getPublicUrl(caminho).data.publicUrl;
}

// Fotos que já apareceram nesta sessão: a próxima vez entra pronta. Com lazy e
// decodificação à parte, as iniciais piscavam antes da foto a cada tela (D195).
const fotosVistas = new Set();

// Círculo da pessoa: a foto, ou as iniciais se não tiver (ou se a foto falhar)
export function avatar(pessoa, classe = 'pessoa-avatar') {
    // As iniciais saem por CSS (::before): não são texto do botão ou da linha onde o avatar está (nome acessível, WCAG 2.5.3)
    const caixa = h('span', { class: classe, 'aria-hidden': 'true', 'data-iniciais': iniciais(pessoa) });
    const url = urlDaFoto(pessoa?.foto);
    if (url) {
        const vista = fotosVistas.has(url);
        const img = h('img', { src: url, alt: '', loading: vista ? 'eager' : 'lazy', decoding: vista ? 'sync' : 'async', width: 64, height: 64 });
        if (vista) caixa.classList.add('com-foto');
        img.addEventListener('error', () => { fotosVistas.delete(url); caixa.classList.remove('com-foto'); img.remove(); }); // volta para as iniciais
        img.addEventListener('load', () => { fotosVistas.add(url); caixa.classList.add('com-foto'); });
        caixa.append(img);
    }
    return caixa;
}

export function iniciais(pessoa) {
    const partes = (pessoa?.apelido || pessoa?.nome || '?').trim().split(/\s+/);
    return (partes[0][0] + (partes.length > 1 ? partes.at(-1)[0] : '')).toUpperCase();
}

// Recorta o quadrado que a pessoa escolheu (util/recorte.js) ou, sem
// recorte, o centro; reduz e comprime. WebP quando o navegador sabe gerar
// (Chrome, Android); o Safari do iPhone devolve PNG nesse caso, aí vai JPEG.
export async function comprimirFoto(arquivo, recorte = null, imagemPronta = null) {
    const imagem = imagemPronta ?? await carregar(arquivo);
    const lado = recorte?.lado ?? Math.min(imagem.width, imagem.height);
    const sx = recorte?.sx ?? (imagem.width - lado) / 2;
    const sy = recorte?.sy ?? (imagem.height - lado) / 2;
    const tela = document.createElement('canvas');
    tela.width = LADO;
    tela.height = LADO;
    const ctx = tela.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(imagem, sx, sy, lado, lado, 0, 0, LADO, LADO);
    imagem.close?.();

    let blob = await paraBlob(tela, 'image/webp', 0.82);
    if (blob?.type !== 'image/webp') blob = await paraBlob(tela, 'image/jpeg', 0.82);
    if (!blob) throw new Error('Não foi possível processar a foto.');
    return blob;
}

// createImageBitmap já respeita a rotação da foto (EXIF) nos navegadores atuais
export async function carregar(arquivo) {
    if (!arquivo.type.startsWith('image/')) throw new Error('Escolha uma imagem.');
    try {
        return await createImageBitmap(arquivo, { imageOrientation: 'from-image' });
    } catch {
        // Reserva para navegadores sem createImageBitmap com arquivo
        const url = URL.createObjectURL(arquivo);
        try {
            const img = new Image();
            img.src = url;
            await img.decode();
            return img;
        } finally {
            URL.revokeObjectURL(url);
        }
    }
}

const paraBlob = (tela, tipo, qualidade) => new Promise((ok) => tela.toBlob(ok, tipo, qualidade));

// Sobe a foto nova, aponta a pessoa para ela e apaga a antiga.
// Devolve o caminho novo (ou null quando removeu).
// `destino` (opcional) troca a pasta e o jeito de gravar: o primeiro acesso
// (D62) guarda em contas/<id da conta>/ e só confirma no "Continuar".
export async function trocarFoto(pessoa, arquivo, recorte = null, imagem = null, destino = null) {
    const anterior = pessoa.foto;
    let caminho = null;
    if (arquivo) {
        const blob = await comprimirFoto(arquivo, recorte, imagem);
        const extensao = blob.type === 'image/webp' ? 'webp' : 'jpg';
        caminho = `${destino?.pasta ?? pessoa.id}/${crypto.randomUUID()}.${extensao}`;
        const { error } = await supabase.storage.from('fotos')
            .upload(caminho, blob, { contentType: blob.type, cacheControl: UM_ANO, upsert: false });
        if (error) throw error;
    }
    const { error } = destino
        ? await destino.definir(caminho)
        : await supabase.rpc('definir_foto', { p_pessoa: pessoa.id, p_caminho: caminho });
    if (error) {
        if (caminho) await supabase.storage.from('fotos').remove([caminho]);
        throw error;
    }
    // A antiga não serve mais para nada: libera o espaço (erro aqui não importa)
    if (anterior) supabase.storage.from('fotos').remove([anterior]);
    return caminho;
}

// Imagem de evento (vai para o Google pelo site): sem cortar, só reduz para
// no máximo 1200 px no lado maior. Fica entre 80 e 200 KB; o bucket aceita 400.
// `recorte` (opcional, D163): o enquadramento escolhido no mural ({ sx, sy, largura, altura }).
export async function reduzirImagem(arquivo, maior = 1200, recorte = null) {
    const imagem = await carregar(arquivo);
    const r = recorte ?? { sx: 0, sy: 0, largura: imagem.width, altura: imagem.height };
    const escala = Math.min(1, maior / Math.max(r.largura, r.altura));
    const tela = document.createElement('canvas');
    tela.width = Math.round(r.largura * escala);
    tela.height = Math.round(r.altura * escala);
    const ctx = tela.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(imagem, r.sx, r.sy, r.largura, r.altura, 0, 0, tela.width, tela.height);
    imagem.close?.();

    for (const qualidade of [0.82, 0.7, 0.55]) {
        let blob = await paraBlob(tela, 'image/webp', qualidade);
        if (blob?.type !== 'image/webp') blob = await paraBlob(tela, 'image/jpeg', qualidade);
        if (blob && blob.size <= 400 * 1024) return blob;
    }
    throw new Error('A imagem ficou grande demais. Tente outra.');
}
