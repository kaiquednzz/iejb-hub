// Cenas das épocas (D94), na mesma linguagem do presépio (natal.js): formas
// chapadas, sem contorno, luz em dois tons, três níveis de detalhe. Todas num
// quadro de 220×160, sem fundo (moram no meio da barra de cima do Início).
//
// data-toque="<anim>" num grupo: tocar nele toca a animação .anim-<anim>
// (enfeites.css); data-chuva solta enfeites da época de onde o dedo tocou.
import { C } from './natal.js';

const sombraChao = (cx = 110, rx = 92) => `<ellipse cx="${cx}" cy="150" rx="${rx}" ry="5" fill="#000000" opacity="0.1"/>`;
const tufo = (x, cor = '#5E8A4E') => `<path d="M${x} 148 l2-7 2 7 2-9 2 9 2-6 2 6 Z" fill="${cor}"/>`;
const raios = (cx, cy, r1, r2, n, cor, largura = 2.2, gira = 0) => Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2 + gira;
    return `<line x1="${(cx + Math.cos(a) * r1).toFixed(1)}" y1="${(cy + Math.sin(a) * r1).toFixed(1)}" x2="${(cx + Math.cos(a) * r2).toFixed(1)}" y2="${(cy + Math.sin(a) * r2).toFixed(1)}" stroke="${cor}" stroke-width="${largura}" stroke-linecap="round"/>`;
}).join('');
const ovelha = (x, y, s = 1, toque = true) => `<g ${toque ? 'data-toque="pula"' : ''} transform="translate(${x} ${y}) scale(${s})"><g class="anim-alvo">
  <rect x="4" y="8" width="3.2" height="9" rx="1.5" fill="${C.ovelhaCara}"/><rect x="15" y="8" width="3.2" height="9" rx="1.5" fill="${C.ovelhaCara}"/>
  <g fill="${C.la}"><circle cx="4" cy="2" r="7"/><circle cx="12" cy="-2" r="8"/><circle cx="20" cy="2" r="7"/><circle cx="9" cy="7" r="6"/><circle cx="17" cy="7" r="6"/></g>
  <g fill="${C.laSombra}"><circle cx="20" cy="5" r="4.5"/><circle cx="16" cy="9" r="3.5"/></g>
  <ellipse cx="-3" cy="0" rx="5" ry="6.4" fill="${C.ovelhaCara}"/>
  <ellipse cx="-7" cy="-4" rx="3.4" ry="1.6" fill="${C.ovelhaCara}" transform="rotate(-30 -7 -4)"/>
  <ellipse cx="1" cy="-5" rx="3.4" ry="1.6" fill="${C.ovelhaCara}" transform="rotate(30 1 -5)"/>
  <circle cx="-4.5" cy="-1" r="1" fill="#FFFFFF"/>
  <circle cx="8" cy="3" r="17" fill="transparent"/></g></g>`;
const lirio = (x, y, i) => `<g data-toque="balanca" data-i="${i}"><g class="anim-alvo" transform="translate(${x} ${y})">
  <path d="M0 0 C0 -10 1 -20 0 -30" stroke="#4E7A44" stroke-width="2" fill="none"/>
  <path d="M0 -8 C-6 -10 -9 -16 -8 -20 C-5 -16 -2 -14 0 -12 Z" fill="#6E9A5E"/>
  <path d="M0 -30 C-7 -32 -10 -40 -8 -44 C-5 -40 -2 -38 0 -38 C2 -38 5 -40 8 -44 C10 -40 7 -32 0 -30 Z" fill="#F7F2E6"/>
  <path d="M0 -30 C2 -38 5 -40 8 -44 C10 -40 7 -32 0 -30 Z" fill="#E4DCCD"/>
  <path d="M-1 -36 L-2 -42 M1 -36 L2 -42" stroke="#E2A93B" stroke-width="1.1" stroke-linecap="round"/>
  <circle cx="0" cy="-26" r="12" fill="transparent"/></g></g>`;
const chama = (x, y, s, i, cor = '#E9513F', miolo = '#F2C14E') => `<g class="cena-chama" data-i="${i}" transform="translate(${x} ${y}) scale(${s})"><g class="chama-viva"><path d="M0 0c-6 0-10-4-10-10 0-7 6-11 7-18 3 5 2 8 5 10 1-3 3-5 3-8 4 5 4 10 4 16 0 6-4 10-9 10z" fill="${cor}"/><path d="M0-2c-3 0-5-2-5-5 0-4 3-5 4-8 1 2 1 4 2 5 1-1 1-2 2-4 1 2 2 4 2 7 0 3-2 5-5 5z" fill="${miolo}"/></g></g>`;
const coracao = (x, y, s, cor) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 14 C-14 4 -18 -4 -14 -10 C-10 -16 -2 -14 0 -8 C2 -14 10 -16 14 -10 C18 -4 14 4 0 14 Z" fill="${cor}"/>`;

// --- Ano Novo: a igreja com fogos estourando em cima --------------------------
export function anoNovo() {
    const fogo = (x, y, cor, n, r, i) => `<g class="cena-fogo" data-i="${i}" transform="translate(${x} ${y})">${raios(0, 0, r * 0.35, r, n, cor, 2)}${Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2; return `<circle cx="${(Math.cos(a) * (r + 3)).toFixed(1)}" cy="${(Math.sin(a) * (r + 3)).toFixed(1)}" r="1.3" fill="${cor}"/>`; }).join('')}<circle r="2.4" fill="#FFFFFF"/></g>`;
    return `${sombraChao(110, 70)}
${fogo(42, 34, C.ouro, 12, 20, 0)}${fogo(178, 28, '#E9513F', 10, 17, 1)}${fogo(160, 72, C.ouroClaro, 8, 11, 2)}${fogo(56, 82, '#F7F2E6', 8, 10, 3)}
<g data-toque="pula" data-chuva="1"><g class="anim-alvo">
  <rect x="80" y="84" width="60" height="64" fill="#F3EEE6"/><rect x="120" y="84" width="20" height="64" fill="#DED6C8"/>
  <path d="M72 88 L110 58 L110 88 Z" fill="#D8473A"/><path d="M148 88 L110 58 L110 88 Z" fill="#A8261F"/>
  <rect x="101" y="38" width="18" height="24" fill="#F3EEE6"/><rect x="112" y="38" width="7" height="24" fill="#DED6C8"/>
  <path d="M97 40 L110 26 L123 40 Z" fill="#C8322B"/>
  <rect x="108.8" y="8" width="2.6" height="19" rx="1" fill="${C.ouro}"/><rect x="103.5" y="13" width="13.2" height="2.6" rx="1" fill="${C.ouro}"/>
  <rect x="106" y="45" width="8" height="10" rx="4" fill="${C.ouroClaro}"/>
  <rect x="88" y="100" width="11" height="16" rx="5.5" fill="${C.ouroClaro}"/><rect x="123" y="100" width="11" height="16" rx="5.5" fill="${C.ouro}"/>
  <rect x="93" y="100" width="1.2" height="16" fill="${C.palhaSombra}"/><rect x="128" y="100" width="1.2" height="16" fill="${C.palhaSombra}"/>
  <path d="M100 148 L100 126 C100 116 120 116 120 126 L120 148 Z" fill="${C.madeiraSombra}"/>
  <rect x="109.4" y="120" width="1.2" height="28" fill="${C.tabua}"/><circle cx="106" cy="136" r="1.1" fill="${C.ouro}"/><circle cx="114" cy="136" r="1.1" fill="${C.ouro}"/>
  <rect x="94" y="146" width="32" height="4" fill="#CFC5B6"/>
  <rect x="70" y="40" width="80" height="110" fill="transparent"/></g></g>`;
}

// --- Domingo de Ramos e Semana Santa: Jesus chegando no jumentinho -------------
export function semanaSanta() {
    const folhaDeRamo = (x, y, a, cor) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0 C6 -2 14 -2 22 0" stroke="${C.madeiraSombra}" stroke-width="1.2" fill="none"/>${Array.from({ length: 7 }, (_, k) => `<path d="M${3 + k * 3} -0.5 l-2 -5 M${3 + k * 3} 0.5 l-2 5" stroke="${cor}" stroke-width="1.6" stroke-linecap="round"/>`).join('')}</g>`;
    return `${sombraChao(120, 96)}
<!-- Portão de Jerusalém -->
<path d="M8 148 L8 74 C8 58 20 50 34 50 L48 50 C62 50 74 58 74 74 L74 148 L62 148 L62 84 C62 72 54 66 41 66 C28 66 20 72 20 84 L20 148 Z" fill="#DCCBA9"/>
<path d="M62 148 L62 84 C62 72 54 66 41 66 L41 70 C50 70 56 76 56 86 L56 148 Z M74 74 L74 148 L68 148 L68 72 C68 62 62 55 54 52 C66 54 74 62 74 74 Z" fill="#C4B08C"/>
<path d="M8 50 L74 50 L74 44 L8 44 Z" fill="#C4B08C"/>
<g fill="#DCCBA9"><rect x="8" y="36" width="9" height="9"/><rect x="23" y="36" width="9" height="9"/><rect x="38" y="36" width="9" height="9"/><rect x="53" y="36" width="9" height="9"/><rect x="66" y="36" width="8" height="9"/></g>
<path d="M12 98 h8 M12 120 h8 M64 104 h8 M64 128 h8 M30 56 h10 M46 58 h10" stroke="#B7A27E" stroke-width="1.4"/>
<!-- Ramos no chão -->
${folhaDeRamo(82, 146, -6, '#5E8A4E')}${folhaDeRamo(150, 148, 4, '#7BA86A')}${folhaDeRamo(186, 145, -10, '#5E8A4E')}
<!-- Ramo levantado (balança ao toque) -->
<g data-toque="balanca"><g class="anim-alvo">${folhaDeRamo(84, 120, -70, '#6E9A5E')}<rect x="78" y="90" width="20" height="34" fill="transparent"/></g></g>
<!-- Jumentinho -->
<g data-toque="pula"><g class="anim-alvo">
  <rect x="122" y="118" width="5" height="28" rx="2" fill="#857D72"/><rect x="132" y="120" width="5" height="26" rx="2" fill="#9C9488"/>
  <rect x="160" y="118" width="5" height="28" rx="2" fill="#857D72"/><rect x="169" y="120" width="5" height="26" rx="2" fill="#9C9488"/>
  <rect x="121" y="143" width="7" height="4" rx="1" fill="#3A3432"/><rect x="159" y="143" width="7" height="4" rx="1" fill="#3A3432"/>
  <path d="M118 114 C112 112 110 122 114 126" stroke="#857D72" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <ellipse cx="146" cy="114" rx="30" ry="15" fill="#9C9488"/>
  <path d="M120 118 C130 128 160 130 174 120 C170 126 156 130 146 130 C134 130 124 126 120 118 Z" fill="#857D72"/>
  <path d="M168 108 C174 96 180 88 186 86 L194 96 C188 100 182 110 176 118 Z" fill="#9C9488"/>
  <ellipse cx="192" cy="94" rx="12" ry="8" fill="#9C9488" transform="rotate(25 192 94)"/>
  <ellipse cx="199" cy="99" rx="6" ry="5" fill="#BDB5A8"/>
  <circle cx="190" cy="90" r="1.3" fill="${C.ovelhaCara}"/><circle cx="200" cy="99" r="0.9" fill="${C.ovelhaCara}"/>
  <g class="orelha"><ellipse cx="184" cy="78" rx="3" ry="10" fill="#9C9488" transform="rotate(-20 184 78)"/><ellipse cx="184" cy="79" rx="1.4" ry="7" fill="#C9B9AE" transform="rotate(-20 184 79)"/></g>
  <ellipse cx="178" cy="80" rx="3" ry="10" fill="#857D72" transform="rotate(-38 178 80)"/>
  <path d="M170 96 C174 92 176 90 180 88" stroke="#6E665C" stroke-width="3" stroke-linecap="round"/>
  <!-- Manta e o menino Jesus montado -->
  <path d="M130 102 L162 102 L160 120 L132 120 Z" fill="#C8322B"/><path d="M130 118 L162 118 L160 120 L132 120 Z" fill="#A3241E"/>
  <path d="M136 104 C134 90 138 80 146 78 C154 80 158 90 156 104 Z" fill="${C.veu}"/>
  <path d="M146 78 C154 80 158 90 156 104 L151 104 C152 92 150 84 146 80 Z" fill="${C.veuSombra}"/>
  <path d="M140 102 L146 120 L150 120 L146 102 Z" fill="${C.veuSombra}"/>
  <path d="M138 84 L150 80 L157 96 L153 98 Z" fill="#C8322B"/>
  <circle cx="146" cy="62" r="15" fill="none" stroke="${C.ouro}" stroke-width="1.4"/>
  <path d="M135 66 C133 54 140 50 146 50 C152 50 159 54 157 66 L158 78 L134 78 Z" fill="${C.cabelo}"/>
  <circle cx="146" cy="65" r="10" fill="${C.pele}"/>
  <path d="M136 64 C136 56 142 54 146 54 C150 54 156 56 156 64 C153 59 150 58 146.4 58.6 L146 61 L145.6 58.6 C142 58 139 59 136 64 Z" fill="${C.cabelo}"/>
  <ellipse cx="142.5" cy="66" rx="1.1" ry="1.4" fill="#3A2A22"/><ellipse cx="149.5" cy="66" rx="1.1" ry="1.4" fill="#3A2A22"/>
  <path d="M143.5 70 Q146 72.4 148.5 70" stroke="#8A5A3C" stroke-width="1.1" fill="none" stroke-linecap="round"/>
  <path d="M152 86 C158 80 162 74 163 68 L169 69.5 C168 78 163 86 156 92 Z" fill="${C.veuSombra}"/><path d="M153 86 C158 81 161 75 162 69 L165 69.6 C164 77 160 84 155 89 Z" fill="${C.veu}"/><circle cx="166.4" cy="65.6" r="3.6" fill="${C.pele}"/>
  <rect x="110" y="48" width="96" height="100" fill="transparent"/></g></g>`;
}

// --- Sexta-feira Santa: sóbria, as três cruzes no monte -------------------------
export function sextaSanta() {
    return `${sombraChao(110, 90)}
<path d="M14 150 C40 108 80 92 110 92 C140 92 180 108 206 150 Z" fill="#8A817B"/>
<path d="M110 92 C140 92 180 108 206 150 L150 150 C150 124 132 102 110 92 Z" fill="#766E68"/>
<rect x="105" y="30" width="10" height="72" rx="1.5" fill="#4A3B30"/><rect x="88" y="46" width="44" height="8" rx="1.5" fill="#4A3B30"/>
<rect x="111" y="30" width="4" height="72" fill="#3A2E25"/>
<path d="M92 54 C100 66 120 66 128 54 L124 54 C118 60 102 60 96 54 Z" fill="#6B4A7A"/>
<path d="M106 54 C108 72 104 84 100 92 L106 92 C110 82 112 68 110 54 Z" fill="#5A3C68"/>
<rect x="55" y="62" width="7" height="50" rx="1.2" fill="#4A3B30"/><rect x="44" y="72" width="29" height="6" rx="1.2" fill="#4A3B30"/>
<rect x="158" y="62" width="7" height="50" rx="1.2" fill="#4A3B30"/><rect x="147" y="72" width="29" height="6" rx="1.2" fill="#4A3B30"/>`;
}

// --- Páscoa: o túmulo vazio ao nascer do sol ------------------------------------
export function pascoa() {
    return `${sombraChao(110, 96)}
<g data-toque="acende"><g class="anim-alvo">
  <circle cx="160" cy="62" r="34" fill="${C.ouroClaro}" opacity="0.35"/>
  <g class="cena-raios">${raios(160, 62, 30, 40, 12, C.ouro, 2.4)}</g>
  <circle cx="160" cy="62" r="24" fill="${C.ouro}"/>
  <path d="M160 38 A24 24 0 0 1 184 62 L176 62 A16 16 0 0 0 160 46 Z" fill="${C.ouroClaro}"/>
  <circle cx="160" cy="62" r="40" fill="transparent"/></g></g>
<path d="M0 150 C24 104 72 88 116 96 C160 104 196 120 220 150 Z" fill="#8FAE6E"/>
<path d="M116 96 C160 104 196 120 220 150 L170 150 C162 126 142 106 116 96 Z" fill="#7A995B"/>
<!-- Túmulo na rocha, com o lençol dobrado lá dentro -->
<path d="M22 150 C22 106 46 86 80 86 C114 86 136 106 136 150 Z" fill="#B8AB96"/>
<path d="M80 86 C114 86 136 106 136 150 L122 150 C122 116 104 92 80 90 Z" fill="#A2957F"/>
<circle cx="40" cy="118" r="2.2" fill="#A2957F"/><circle cx="58" cy="100" r="1.6" fill="#A2957F"/><circle cx="118" cy="122" r="2" fill="#8E826D"/><path d="M48 136 l8 -4 M104 104 l6 4" stroke="#A2957F" stroke-width="1.4" stroke-linecap="round"/>
<path d="M56 150 L56 126 C56 112 68 104 80 104 C92 104 104 112 104 126 L104 150 Z" fill="#3A3432"/>
<path d="M64 150 L66 140 L94 140 L96 150 Z" fill="#F3EEE6"/><path d="M66 140 L94 140 L92 144 L68 144 Z" fill="#DED6C8"/>
<!-- A pedra rolada (rola ao toque) -->
<g data-toque="rola"><g class="anim-alvo">
  <circle cx="132" cy="130" r="19" fill="#CBBFAD"/>
  <path d="M132 111 A19 19 0 0 1 151 130 A19 19 0 0 1 132 149 A15 15 0 0 0 132 111 Z" fill="#B3A691"/>
  <path d="M122 120 Q130 126 126 138" stroke="#A2957F" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  <circle cx="132" cy="130" r="21" fill="transparent"/></g></g>
${lirio(172, 150, 0)}${lirio(186, 150, 1)}${lirio(200, 150, 2)}
${tufo(10)}${tufo(150)}
<!-- Borboleta -->
<g data-toque="voa"><g class="anim-alvo" transform="translate(30 60)">
  <ellipse cx="-4" cy="-2" rx="5" ry="6.5" fill="#F2A7A1"/><ellipse cx="4" cy="-2" rx="5" ry="6.5" fill="#E58B85"/>
  <ellipse cx="-3" cy="5" rx="3.4" ry="4" fill="#F2A7A1"/><ellipse cx="3" cy="5" rx="3.4" ry="4" fill="#E58B85"/>
  <rect x="-0.9" y="-6" width="1.8" height="14" rx="0.9" fill="#3A3432"/>
  <circle cx="0" cy="0" r="12" fill="transparent"/></g></g>`;
}

// --- Pentecostes: a pomba e as línguas de fogo sobre a Bíblia aberta ------------
export function pentecostes() {
    return `${sombraChao(110, 70)}
<g class="cena-raios-lentos">${raios(110, 46, 30, 44, 14, C.ouroClaro, 1.8)}</g>
<g data-toque="voa"><g class="anim-alvo">
  <g class="asa-esq"><path d="M104 46 C92 30 74 22 58 24 C66 30 72 36 76 42 C68 42 62 44 58 48 C74 50 90 52 104 50 Z" fill="#FFFFFF"/><path d="M76 42 C68 42 62 44 58 48 C74 50 90 52 104 50 L104 48 C92 46 84 44 76 42 Z" fill="#E7E2DA"/></g>
  <g class="asa-dir"><path d="M116 46 C128 30 146 22 162 24 C154 30 148 36 144 42 C152 42 158 44 162 48 C146 50 130 52 116 50 Z" fill="#F4F1EC"/><path d="M144 42 C152 42 158 44 162 48 C146 50 130 52 116 50 L116 48 C128 46 136 44 144 42 Z" fill="#E0DAD0"/></g>
  <ellipse cx="110" cy="50" rx="9" ry="14" fill="#FFFFFF"/>
  <path d="M104 62 L110 74 L116 62 Z" fill="#EDE8E0"/>
  <circle cx="110" cy="36" r="7" fill="#FFFFFF"/>
  <path d="M107 30 L110 25 L113 30 Z" fill="${C.ouro}"/>
  <circle cx="107.4" cy="35" r="1.1" fill="${C.ovelhaCara}"/><circle cx="112.6" cy="35" r="1.1" fill="${C.ovelhaCara}"/>
  <path d="M100 52 Q110 56 120 52" stroke="#E0DAD0" stroke-width="1.2" fill="none"/>
  <rect x="56" y="20" width="108" height="56" fill="transparent"/></g></g>
<!-- Bíblia aberta -->
<path d="M110 132 C96 124 72 124 58 130 L58 148 C72 142 96 142 110 150 Z" fill="#F7F2E6"/>
<path d="M110 132 C124 124 148 124 162 130 L162 148 C148 142 124 142 110 150 Z" fill="#E9E2D3"/>
<path d="M56 130 L56 150 C72 144 96 144 110 152 C124 144 148 144 164 150 L164 130 L162 130 L162 148 C148 142 124 142 110 150 C96 142 72 142 58 148 L58 130 Z" fill="#8A1F1A"/>
<path d="M66 134 h34 M66 138 h30 M66 142 h34 M120 134 h34 M124 138 h30 M120 142 h34" stroke="#C9BFAE" stroke-width="1.1"/>
<rect x="109.4" y="132" width="1.2" height="18" fill="#C9BFAE"/>
<path d="M114 148 L114 158 L117 155 L120 158 L120 148 Z" fill="${C.ouro}"/>
<g data-toque="acende"><g class="anim-alvo">${chama(84, 122, 0.7, 0)}${chama(110, 118, 0.85, 1, '#C8322B', C.ouro)}${chama(136, 122, 0.7, 2)}<rect x="70" y="92" width="80" height="32" fill="transparent"/></g></g>`;
}

// --- Dia das Mães: um buquê no vaso, com um cartãozinho -------------------------
export function maes() {
    const tulipa = (x, y, cor, sombra, i) => `<g data-toque="floresce" data-i="${i}"><g class="anim-alvo" transform="translate(${x} ${y})"><path d="M-7 0 C-8 -9 -5 -14 0 -16 C5 -14 8 -9 7 0 C4 3 -4 3 -7 0 Z" fill="${cor}"/><path d="M0 -16 C5 -14 8 -9 7 0 C5 2 3 2.6 1 2.8 C3 -4 3 -10 0 -16 Z" fill="${sombra}"/><path d="M-7 -4 L-3 -14 L0 -6 L3 -14 L7 -4" fill="${cor}"/><circle cx="0" cy="-6" r="11" fill="transparent"/></g></g>`;
    const margarida = (x, y, i) => `<g data-toque="floresce" data-i="${i}"><g class="anim-alvo" transform="translate(${x} ${y})">${Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * 360; return `<ellipse cx="0" cy="-7" rx="2.4" ry="5.4" fill="#FFFFFF" transform="rotate(${a})"/>`; }).join('')}<circle r="3.6" fill="${C.ouro}"/><circle cx="1" cy="1" r="1.6" fill="#D4A033"/><circle r="12" fill="transparent"/></g></g>`;
    return `${sombraChao(110, 46)}
<path d="M110 104 C104 86 92 72 80 62 M110 104 C110 84 108 64 104 50 M110 104 C116 84 126 70 138 62 M110 104 C114 88 120 76 124 60 M110 104 C102 90 96 82 88 82" stroke="#4E7A44" stroke-width="2.4" fill="none"/>
<path d="M96 86 C88 82 84 74 86 68 C92 72 96 78 96 86 Z M124 84 C132 80 136 72 134 66 C128 70 124 76 124 84 Z" fill="#6E9A5E"/>
${tulipa(80, 64, '#E9513F', '#C8322B', 0)}${tulipa(104, 52, '#F2A7A1', '#E58B85', 1)}${tulipa(138, 64, '#E9513F', '#C8322B', 2)}
${margarida(124, 60, 3)}${margarida(88, 82, 4)}
<!-- Vaso -->
<path d="M88 104 L132 104 L126 148 L94 148 Z" fill="#4F7CB8"/><path d="M114 104 L132 104 L126 148 L112 148 Z" fill="#3E6699"/>
<rect x="84" y="100" width="52" height="8" rx="2" fill="#5B8AC8"/><rect x="118" y="100" width="18" height="8" rx="2" fill="#4874AD"/>
<path d="M96 120 C104 116 116 116 124 120" stroke="#F7F2E6" stroke-width="1.6" fill="none" opacity="0.5"/>
<!-- Cartãozinho com coração, preso com fita -->
<path d="M132 108 C140 112 146 118 148 124" stroke="${C.ouro}" stroke-width="1.2" fill="none"/>
<g data-toque="balanca"><g class="anim-alvo"><rect x="140" y="122" width="22" height="16" rx="1.5" fill="#F7F2E6" transform="rotate(8 151 130)"/>${coracao(151, 129, 0.32, '#E9513F')}<rect x="138" y="118" width="28" height="24" fill="transparent"/></g></g>`;
}

// --- Dia dos Pais: a Bíblia aberta na mesa, os óculos e o café --------------------
export function pais() {
    return `${sombraChao(110, 92)}
<rect x="14" y="128" width="192" height="8" rx="2" fill="#A07049"/><rect x="14" y="134" width="192" height="14" fill="${C.madeira}"/>
<path d="M20 140 h40 M80 142 h30 M140 140 h50" stroke="${C.madeiraSombra}" stroke-width="1.2"/>
<path d="M98 126 C84 116 56 114 38 120 L38 128 C56 122 84 124 98 132 Z" fill="#F7F2E6"/>
<path d="M98 126 C112 116 140 114 158 120 L158 128 C140 122 112 124 98 132 Z" fill="#E9E2D3"/>
<path d="M46 120 h40 M48 116 h34 M108 120 h42 M110 116 h36" stroke="#C9BFAE" stroke-width="1"/>
<path d="M100 128 L100 146 L103 143 L106 146 L106 128 Z" fill="#C8322B"/>
<g data-toque="pula"><g class="anim-alvo"><circle cx="66" cy="112" r="6" fill="none" stroke="#3A3432" stroke-width="1.8"/><circle cx="82" cy="112" r="6" fill="none" stroke="#3A3432" stroke-width="1.8"/><path d="M72 112 Q74 109 76 112" stroke="#3A3432" stroke-width="1.6" fill="none"/><path d="M60 110 L50 106" stroke="#3A3432" stroke-width="1.6" stroke-linecap="round"/><circle cx="64.5" cy="110.5" r="1.4" fill="#FFFFFF" opacity="0.7"/><rect x="48" y="100" width="44" height="20" fill="transparent"/></g></g>
<!-- Caneca de café, com vapor -->
<g data-toque="sopra"><g class="anim-alvo">
  <path d="M188 104 C198 104 200 118 188 120" stroke="#3E6699" stroke-width="4" fill="none"/>
  <rect x="164" y="98" width="26" height="30" rx="4" fill="#4F7CB8"/><rect x="180" y="98" width="10" height="30" rx="3" fill="#3E6699"/>
  <ellipse cx="177" cy="99" rx="13" ry="3" fill="#5E3F2A"/>
  ${coracao(177, 112, 0.28, '#F7F2E6')}
  <g class="cena-vapor"><path d="M170 92 C166 86 174 82 170 74 M178 90 C174 82 182 78 178 68 M186 92 C182 86 190 82 186 76" stroke="#D9CBB4" stroke-width="2" fill="none" stroke-linecap="round"/></g>
  <rect x="160" y="66" width="40" height="64" fill="transparent"/></g></g>`;
}

// --- Dia do Pastor: o cajado e as ovelhas no pasto --------------------------------
export function pastor() {
    return `${sombraChao(110, 96)}
<circle cx="182" cy="40" r="14" fill="${C.ouro}"/><circle cx="182" cy="40" r="20" fill="${C.ouroClaro}" opacity="0.3"/>
<path d="M0 150 C30 116 80 104 120 110 C160 116 196 128 220 150 Z" fill="#8FAE6E"/>
<path d="M120 110 C160 116 196 128 220 150 L172 150 C166 132 148 116 120 110 Z" fill="#7A995B"/>
<g data-toque="balanca"><g class="anim-alvo"><path d="M36 150 L36 64 C36 48 56 46 58 60 C59 68 52 70 50 64" stroke="#7A5638" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M38 150 L38 66" stroke="${C.madeiraSombra}" stroke-width="1.6"/><rect x="26" y="44" width="40" height="106" fill="transparent"/></g></g>
${ovelha(70, 126, 1.1)}${ovelha(118, 120, 0.95)}${ovelha(160, 132, 1.15)}${ovelha(100, 140, 0.7)}
${tufo(56)}${tufo(146)}${tufo(196)}`;
}

// --- Reforma: a porta de Wittenberg com as 95 teses e o martelo --------------------
export function reforma() {
    const rosa = `<g transform="translate(36 40)"><circle r="20" fill="#4F7CB8"/><circle r="20" fill="none" stroke="${C.ouro}" stroke-width="2.4"/>${Array.from({ length: 5 }, (_, k) => { const a = (k / 5) * Math.PI * 2 - Math.PI / 2; return `<circle cx="${(Math.cos(a) * 8).toFixed(1)}" cy="${(Math.sin(a) * 8).toFixed(1)}" r="7" fill="#FFFFFF"/>`; }).join('')}${coracao(0, 1, 0.5, '#C8322B')}<rect x="-1.2" y="-6" width="2.4" height="11" fill="#3A3432"/><rect x="-4" y="-3" width="8" height="2.2" fill="#3A3432"/></g>`;
    return `${sombraChao(122, 70)}
${rosa}
<rect x="78" y="22" width="88" height="128" rx="4" fill="${C.madeira}"/>
<path d="M78 26 C78 23 80 22 84 22 L122 22 L122 150 L78 150 Z" fill="#9A6A46"/>
<path d="M100 22 L100 150 M122 22 L122 150 M144 22 L144 150" stroke="${C.madeiraSombra}" stroke-width="1.6"/>
<rect x="78" y="40" width="88" height="5" fill="#3A3432"/><rect x="78" y="124" width="88" height="5" fill="#3A3432"/>
<circle cx="84" cy="42.5" r="1.6" fill="#8E826D"/><circle cx="160" cy="42.5" r="1.6" fill="#8E826D"/><circle cx="84" cy="126.5" r="1.6" fill="#8E826D"/><circle cx="160" cy="126.5" r="1.6" fill="#8E826D"/>
<circle cx="154" cy="88" r="4" fill="none" stroke="#3A3432" stroke-width="2"/>
<!-- As teses pregadas -->
<g transform="rotate(-3 116 82)"><rect x="96" y="54" width="40" height="54" fill="#F3EBDC"/><rect x="128" y="54" width="8" height="54" fill="#E4D9C4"/>
<path d="M101 64 h22 M101 69 h28 M101 74 h24 M101 79 h28 M101 84 h20 M101 89 h28 M101 94 h24 M101 99 h16" stroke="#9C8E80" stroke-width="1.2"/>
<circle cx="116" cy="57" r="1.8" fill="#6E665C"/></g>
<!-- Martelo (bate ao toque) -->
<g data-toque="bate"><g class="anim-alvo">
  <rect x="168" y="62" width="34" height="5.4" rx="2" fill="#A07049" transform="rotate(-38 168 64)"/>
  <rect x="160" y="54" width="10" height="20" rx="2" fill="#7E8A96" transform="rotate(-38 165 64)"/>
  <rect x="160" y="54" width="4" height="20" rx="1.5" fill="#9AA5B0" transform="rotate(-38 165 64)"/>
  <rect x="156" y="36" width="52" height="48" fill="transparent"/></g></g>`;
}

// --- Aniversário da IEJB (julho): o bolo com a chama, bandeirinhas e confete ------
export function aniversario() {
    const cores = ['#C8322B', C.ouro, '#4F7CB8', '#5E8A4E', '#F2A7A1'];
    const bandeiras = Array.from({ length: 9 }, (_, k) => {
        const x = 18 + k * 23;
        const y = 14 + Math.sin((k / 8) * Math.PI) * 10;
        return `<path d="M${x} ${y} L${x + 18} ${y + 1} L${x + 9} ${y + 16} Z" fill="${cores[k % cores.length]}"/>`;
    }).join('');
    return `${sombraChao(110, 70)}
<path d="M12 12 Q110 36 214 12" stroke="#3A3432" stroke-width="1.2" fill="none"/>
${bandeiras}
<g data-toque="pula" data-chuva="1"><g class="anim-alvo">
  <rect x="58" y="104" width="104" height="44" rx="6" fill="#F7F2E6"/><rect x="132" y="104" width="30" height="44" rx="6" fill="#E9E2D3"/>
  <path d="M58 112 C58 106 62 104 68 104 L152 104 C158 104 162 106 162 112 L162 116 C158 116 158 124 152 124 C146 124 146 116 140 116 C134 116 134 128 128 128 C122 128 122 116 116 116 C110 116 110 124 104 124 C98 124 98 116 92 116 C86 116 86 126 80 126 C74 126 74 116 68 116 C63 116 62 120 58 120 Z" fill="#C8322B"/>
  <rect x="76" y="80" width="68" height="26" rx="5" fill="#F7F2E6"/><rect x="124" y="80" width="20" height="26" rx="5" fill="#E9E2D3"/>
  <path d="M76 86 C76 82 78 80 82 80 L138 80 C142 80 144 82 144 86 L144 88 C140 88 140 94 136 94 C132 94 132 88 128 88 C124 88 124 96 120 96 C116 96 116 88 112 88 C108 88 108 94 104 94 C100 94 100 88 96 88 C92 88 92 92 88 92 C84 92 84 88 80 88 C78 88 76 89 76 89 Z" fill="#F2A7A1"/>
  <g fill="#F2C14E"><circle cx="70" cy="136" r="2"/><circle cx="96" cy="140" r="2"/><circle cx="126" cy="134" r="2"/><circle cx="150" cy="140" r="2"/></g>
  <rect x="107" y="56" width="6" height="25" rx="1.5" fill="#F7F2E6"/><path d="M107 62 L113 58 M107 70 L113 66 M107 78 L113 74" stroke="#C8322B" stroke-width="1.6"/>
  ${chama(110, 56, 0.6, 0)}
  <rect x="54" y="36" width="112" height="114" fill="transparent"/></g></g>
<g fill="${C.ouro}"><rect x="30" y="90" width="4" height="8" rx="1" transform="rotate(20 32 94)"/><circle cx="190" cy="96" r="2.4" fill="#4F7CB8"/><rect x="186" y="124" width="4" height="8" rx="1" fill="#F2A7A1" transform="rotate(-25 188 128)"/><circle cx="34" cy="130" r="2" fill="#C8322B"/></g>`;
}

// --- Dia dos Namorados: dois passarinhos no galho ---------------------------------
export function namorados() {
    const passaro = (x, y, cor, sombra, vira) => `<g transform="translate(${x} ${y}) scale(${vira} 1)"><ellipse cx="0" cy="0" rx="14" ry="11" fill="${cor}"/><path d="M-6 2 C-2 10 8 10 12 2 C8 6 0 6 -6 2 Z" fill="${sombra}"/><circle cx="10" cy="-8" r="7.4" fill="${cor}"/><path d="M16 -9 L22 -7 L16 -5 Z" fill="${C.ouro}"/><circle cx="12" cy="-9" r="1.3" fill="${C.ovelhaCara}"/><path d="M-12 -2 L-22 -8 L-20 2 Z" fill="${sombra}"/></g>`;
    return `${sombraChao(110, 70)}
<path d="M10 104 C60 96 140 98 210 108" stroke="${C.madeira}" stroke-width="5" fill="none" stroke-linecap="round"/>
<path d="M150 100 C160 90 172 88 180 90 M60 100 C54 92 44 88 36 90" stroke="${C.madeira}" stroke-width="3" fill="none" stroke-linecap="round"/>
<path d="M180 90 C186 84 194 86 194 92 C188 94 184 93 180 90 Z M36 90 C30 84 22 86 22 92 C28 94 32 93 36 90 Z" fill="#6E9A5E"/>
<g data-toque="pula" data-chuva="1"><g class="anim-alvo">${passaro(92, 86, '#E9513F', '#C8322B', 1)}${passaro(128, 86, '#F2A7A1', '#E58B85', -1)}<rect x="70" y="66" width="80" height="34" fill="transparent"/></g></g>
<g class="cena-sobe">${coracao(110, 44, 0.5, '#E9513F')}</g><g class="cena-sobe" data-i="1">${coracao(96, 58, 0.3, '#F2A7A1')}</g>`;
}

// --- Dia das Crianças: pipa e balões --------------------------------------------
export function criancas() {
    const balao = (x, y, cor, sombra, i) => `<g data-toque="sobe" data-i="${i}"><g class="anim-alvo"><path d="M${x} ${y + 22} C${x - 4} ${y + 40} ${x + 6} ${y + 52} ${x} ${y + 70}" stroke="#6E665C" stroke-width="1" fill="none"/><ellipse cx="${x}" cy="${y}" rx="15" ry="18" fill="${cor}"/><path d="M${x} ${y - 18} C${x + 10} ${y - 18} ${x + 15} ${y - 8} ${x + 15} ${y} C${x + 15} ${y + 10} ${x + 8} ${y + 17} ${x} ${y + 18} C${x + 8} ${y + 8} ${x + 8} ${y - 8} ${x} ${y - 18} Z" fill="${sombra}"/><path d="M${x - 3} ${y + 18} L${x + 3} ${y + 18} L${x} ${y + 22} Z" fill="${sombra}"/><ellipse cx="${x - 6}" cy="${y - 7}" rx="3" ry="5" fill="#FFFFFF" opacity="0.45"/><circle cx="${x}" cy="${y}" r="20" fill="transparent"/></g></g>`;
    return `${sombraChao(110, 80)}
<!-- Pipa -->
<g data-toque="balanca"><g class="anim-alvo">
  <path d="M60 12 L84 40 L60 76 L36 40 Z" fill="${C.ouro}"/><path d="M60 12 L84 40 L60 40 Z" fill="#E9513F"/><path d="M60 40 L60 76 L36 40 Z" fill="#4F7CB8"/>
  <path d="M60 12 L60 76 M36 40 L84 40" stroke="#7A5638" stroke-width="1.2"/>
  <path d="M60 76 C56 88 66 94 60 106 C54 118 64 124 60 136" stroke="#6E665C" stroke-width="1" fill="none"/>
  <path d="M58 90 l-6 -3 0 6 Z M62 112 l6 -3 0 6 Z M58 128 l-6 -3 0 6 Z" fill="#E9513F"/>
  <rect x="32" y="10" width="56" height="70" fill="transparent"/></g></g>
${balao(146, 50, '#E9513F', '#C8322B', 0)}${balao(174, 62, '#4F7CB8', '#3E6699', 1)}${balao(126, 70, C.ouro, '#D4A033', 2)}
<!-- Barquinho de papel -->
<g data-toque="pula"><g class="anim-alvo"><path d="M86 136 L130 136 L122 148 L94 148 Z" fill="#F7F2E6"/><path d="M108 136 L130 136 L122 148 L108 148 Z" fill="#E4DCCD"/><path d="M96 136 L108 112 L120 136 Z" fill="#FFFFFF"/><path d="M108 112 L120 136 L108 136 Z" fill="#EDE8E0"/><rect x="84" y="108" width="48" height="42" fill="transparent"/></g></g>
${tufo(20)}${tufo(190)}`;
}

// --- Personagens que acenam na Agenda (64×84, o braço/asa em .mini-braco) ---------
export function pombinha() {
    return `<ellipse cx="32" cy="81" rx="14" ry="2.4" fill="#000000" opacity="0.1"/>
<rect x="28" y="70" width="2" height="9" rx="1" fill="${C.ouro}"/><rect x="34" y="70" width="2" height="9" rx="1" fill="${C.ouro}"/>
<path d="M18 52 L6 58 L10 50 L4 44 L18 46 Z" fill="#E7E2DA"/>
<ellipse cx="30" cy="54" rx="17" ry="16" fill="#FFFFFF"/>
<path d="M16 58 C22 70 40 72 46 60 C40 66 24 66 16 58 Z" fill="#E7E2DA"/>
<circle cx="40" cy="34" r="11" fill="#FFFFFF"/>
<path d="M50 33 L58 36 L50 39 Z" fill="${C.ouro}"/>
<circle cx="43" cy="32" r="1.8" fill="${C.ovelhaCara}"/><circle cx="43.6" cy="31.4" r="0.6" fill="#FFFFFF"/>
<circle cx="46" cy="38" r="2" fill="#F2A7A1" opacity="0.6"/>
<g class="mini-braco"><path d="M26 48 C18 38 12 30 10 20 C18 22 26 30 32 42 Z" fill="#F4F1EC"/><path d="M14 26 C18 30 22 36 26 42 L30 44 C26 34 20 28 14 26 Z" fill="#E0DAD0"/></g>`;
}
export function ovelhinha() {
    return `<ellipse cx="32" cy="81" rx="18" ry="2.6" fill="#000000" opacity="0.1"/>
<rect x="18" y="64" width="5" height="15" rx="2.4" fill="${C.ovelhaCara}"/><rect x="38" y="64" width="5" height="15" rx="2.4" fill="${C.ovelhaCara}"/>
<g fill="${C.la}"><circle cx="18" cy="54" r="11"/><circle cx="30" cy="48" r="12"/><circle cx="43" cy="54" r="11"/><circle cx="24" cy="63" r="10"/><circle cx="38" cy="63" r="10"/></g>
<g fill="${C.laSombra}"><circle cx="44" cy="60" r="6"/><circle cx="38" cy="67" r="5"/></g>
<ellipse cx="32" cy="34" rx="11" ry="13" fill="${C.ovelhaCara}"/>
<g fill="${C.la}"><circle cx="26" cy="22" r="5"/><circle cx="32" cy="20" r="5.5"/><circle cx="38" cy="22" r="5"/></g>
<ellipse cx="27.5" cy="34" rx="1.8" ry="2.2" fill="#FFFFFF"/><ellipse cx="36.5" cy="34" rx="1.8" ry="2.2" fill="#FFFFFF"/>
<circle cx="27.8" cy="34.6" r="1" fill="${C.ovelhaCara}"/><circle cx="36.8" cy="34.6" r="1" fill="${C.ovelhaCara}"/>
<path d="M29 41 Q32 43.4 35 41" stroke="#F2A7A1" stroke-width="1.3" fill="none" stroke-linecap="round"/>
<ellipse cx="18" cy="30" rx="6" ry="2.6" fill="${C.ovelhaCara}" transform="rotate(-24 18 30)"/>
<g class="mini-braco"><ellipse cx="47" cy="29" rx="6" ry="2.6" fill="${C.ovelhaCara}" transform="rotate(24 47 29)"/><ellipse cx="47" cy="29" rx="3.2" ry="1.2" fill="#F2A7A1" transform="rotate(24 47 29)"/></g>`;
}
