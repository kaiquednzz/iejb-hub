// Desenhos do Natal (D93): o presépio (cena do Início) e o mini Jesus que
// acena (Agenda). Uma linguagem só: formas chapadas, sem contorno, luz feita
// com dois tons (lado aceso e lado na sombra), nada de gradiente. Três níveis
// de detalhe: as formas grandes (estábulo, figuras), as do meio (manjedoura,
// cajado, lanterna) e as pequenas (passarinho no telhado, palha, tábuas).

// Paleta da noite de Belém
export const C = {
    ceu: '#1E2A47', ceu2: '#243356', morro: '#2A3B5E', chao: '#3B3328', chaoLuz: '#56462F',
    madeira: '#8A5E3E', madeiraSombra: '#6E4A30', madeiraEscura: '#4A3322', tabua: '#3E2A1C',
    palha: '#E3BE62', palhaSombra: '#C49A44', palhaLuz: '#F0D27E',
    ouro: '#F2C14E', ouroClaro: '#F8DE8A', pele: '#F1C9A5', peleSombra: '#DDAF89', cabelo: '#5E3F2A',
    manto: '#3E5C99', mantoSombra: '#304C82', veu: '#F3EEE6', veuSombra: '#DED6C8',
    tunica: '#8A5A3C', tunicaSombra: '#744A30', capa: '#5F7A4E', capaSombra: '#4D6640', lenco: '#D9CBB4',
    boi: '#8C7868', boiLuz: '#A8937F', boiFocinho: '#C2AE99', chifre: '#EDE2CF',
    la: '#F1ECE3', laSombra: '#D9D0C1', ovelhaCara: '#3A3432',
    faixa: '#F4ECDF', faixaDobra: '#DFD2BE', grama: '#2F4A35',
};

// Estrelinhas do céu (posições fixas: o céu é sempre o mesmo)
const ESTRELAS = [[22, 18, 1.2], [48, 40, 0.9], [70, 14, 1.4], [96, 30, 0.8], [130, 12, 1], [236, 16, 1.1], [262, 36, 0.8],
    [290, 12, 1.4], [318, 30, 1], [340, 14, 0.9], [306, 58, 0.8], [38, 66, 0.8], [338, 78, 1]];

// compacto: só o estábulo e a estrela (sem céu, morros e chão largo), para
// caber ao lado da saudação do Início sem ocupar espaço (pedido do Kaique)
export function presepio({ compacto = false } = {}) {
    const estrelas = ESTRELAS.map(([x, y, r], i) =>
        `<circle class="pisca-ceu" data-i="${i % 5}" cx="${x}" cy="${y}" r="${r}" fill="#FFFFFF"/>`).join('');
    // Tábuas da parede do fundo
    const tabuas = Array.from({ length: 8 }, (_, i) => `<rect x="${126 + i * 15}" y="74" width="1.6" height="76" fill="${C.tabua}"/>`).join('');
    // Fiapos de palha no telhado e no chão
    const fiapos = [[110, 80, 18], [126, 72, 14], [146, 62, 16], [164, 52, 12], [196, 52, 14], [214, 62, 16], [234, 72, 12], [250, 80, 16]]
        .map(([x, y, w], i) => `<rect x="${x}" y="${y}" width="${w}" height="1.6" rx="0.8" fill="${i % 2 ? C.palhaLuz : C.palhaSombra}" transform="rotate(${x < 180 ? -26 : 26} ${x} ${y})"/>`).join('');
    const palhaChao = [[150, 151, 10, -12], [196, 150, 12, 10], [214, 152, 9, -8], [138, 152, 8, 14], [262, 150, 10, -6]]
        .map(([x, y, w, a]) => `<rect x="${x}" y="${y}" width="${w}" height="1.5" rx="0.7" fill="${C.palha}" transform="rotate(${a} ${x} ${y})"/>`).join('');
    const ceu = compacto ? '' : `
<rect width="360" height="168" fill="${C.ceu}"/>
<path d="M0 118 C60 100 110 112 150 104 C200 94 260 112 360 98 L360 168 L0 168 Z" fill="${C.ceu2}"/>
<path d="M0 132 C50 120 90 128 120 122 L120 168 L0 168 Z M250 124 C290 116 330 126 360 118 L360 168 L250 168 Z" fill="${C.morro}"/>
${estrelas}`;
    return `${ceu}
<!-- Estrela de Belém -->
<g class="presepio-estrela" data-toque="estrela">
  <circle class="presepio-estrela-halo" cx="180" cy="22" r="15" fill="${C.ouroClaro}" opacity="0.18"/>
  <path d="M180 4 L183.5 18.5 L198 22 L183.5 25.5 L180 44 L176.5 25.5 L162 22 L176.5 18.5 Z" fill="${C.ouro}"/>
  <path d="M180 4 L183.5 18.5 L180 22 Z M198 22 L183.5 25.5 L180 22 Z M180 44 L176.5 25.5 L180 22 Z M162 22 L176.5 18.5 L180 22 Z" fill="${C.ouroClaro}"/>
  <path d="M188 14 L181.5 20.5 M172 14 L178.5 20.5 M188 30 L181.5 23.5 M172 30 L178.5 23.5" stroke="${C.ouroClaro}" stroke-width="1.2" stroke-linecap="round"/>
  <circle cx="180" cy="22" r="22" fill="transparent"/>
</g>
<!-- Chão e a poça de luz da lanterna -->
${compacto ? `<ellipse cx="182" cy="151" rx="100" ry="6" fill="#000000" opacity="0.12"/>` : `<path d="M0 150 L360 150 L360 168 L0 168 Z" fill="${C.chao}"/>
<ellipse cx="184" cy="153" rx="84" ry="7" fill="${C.chaoLuz}"/>
<path d="M18 150 l3-7 2 7 3-9 2 9 3-6 2 6 Z M330 150 l3-8 2 8 3-6 2 6 3-9 2 9 Z M286 150 l2-6 2 6 2-8 2 8 Z" fill="${C.grama}"/>`}
<!-- Estábulo: parede do fundo, colunas, viga e telhado de palha -->
<rect x="120" y="72" width="124" height="78" fill="${C.madeiraEscura}"/>
${tabuas}
<rect x="112" y="78" width="9" height="72" fill="${C.madeira}"/>
<rect x="117" y="78" width="4" height="72" fill="${C.madeiraSombra}"/>
<rect x="240" y="78" width="9" height="72" fill="${C.madeiraSombra}"/>
<rect x="106" y="78" width="150" height="7" fill="${C.madeira}"/>
<rect x="106" y="83" width="150" height="2" fill="${C.madeiraSombra}"/>
<path d="M96 82 L180 36 L180 48 L106 88 Z" fill="${C.palha}"/>
<path d="M264 82 L180 36 L180 48 L254 88 Z" fill="${C.palhaSombra}"/>
${fiapos}
<!-- Passarinho no telhado -->
<g class="presepio-passaro"><ellipse cx="214" cy="57" rx="4.5" ry="3" fill="#2A2018"/><circle cx="217.5" cy="54.5" r="2.2" fill="#2A2018"/><path d="M219.5 54.5 L222 55 L219.5 55.6 Z" fill="${C.ouro}"/><path d="M210 56 L206 54 L208 58 Z" fill="#2A2018"/></g>
<!-- A luz da estrela descendo até a manjedoura -->
<path class="presepio-facho" d="M176 30 L184 30 L204 124 L156 124 Z" fill="${C.ouroClaro}" opacity="0.12"/>
<!-- Lanterna pendurada na viga -->
<rect x="225.4" y="85" width="1.2" height="9" fill="${C.tabua}"/>
<circle class="presepio-lanterna-luz" cx="226" cy="101" r="14" fill="${C.ouroClaro}" opacity="0.16"/>
<path d="M221 94 L231 94 L230 96 L222 96 Z" fill="${C.tabua}"/>
<rect x="221.5" y="96" width="9" height="10" rx="1" fill="${C.ouro}"/>
<rect x="225.4" y="96" width="1.2" height="10" fill="${C.palhaSombra}"/>
<path d="M221 106 L231 106 L230 108 L222 108 Z" fill="${C.tabua}"/>
<!-- Feno à esquerda, fora do estábulo -->
<rect x="76" y="134" width="30" height="16" rx="2" fill="${C.palhaSombra}"/>
<rect x="76" y="134" width="30" height="6" rx="2" fill="${C.palha}"/>
<rect x="84" y="134" width="1.4" height="16" fill="${C.madeiraSombra}"/><rect x="97" y="134" width="1.4" height="16" fill="${C.madeiraSombra}"/>
<!-- Boi deitado ao fundo -->
<g class="presepio-boi" data-toque="mexe">
  <ellipse cx="140" cy="136" rx="20" ry="11" fill="${C.boi}"/>
  <ellipse cx="136" cy="132" rx="12" ry="6" fill="${C.boiLuz}"/>
  <path d="M130 120 C130 112 140 110 144 116 L146 128 C140 132 132 130 130 126 Z" fill="${C.boiLuz}"/>
  <ellipse cx="140" cy="128" rx="6" ry="4.5" fill="${C.boiFocinho}"/>
  <circle cx="138" cy="128" r="0.9" fill="${C.ovelhaCara}"/><circle cx="142" cy="128" r="0.9" fill="${C.ovelhaCara}"/>
  <circle cx="136" cy="119" r="1.1" fill="${C.ovelhaCara}"/>
  <path d="M131 114 C127 112 126 108 128 106 C129 109 131 111 133 112 Z M143 113 C147 111 148 107 146 105 C145 108 143 110 141 111 Z" fill="${C.chifre}"/>
  <ellipse cx="128" cy="118" rx="3.5" ry="2" fill="${C.boi}" transform="rotate(-25 128 118)"/>
  <ellipse cx="140" cy="128" rx="24" ry="20" fill="transparent"/>
</g>
<!-- Maria, ajoelhada -->
<path d="M156 98 C143 102 139 122 137 150 L175 150 C173 128 168 104 156 98 Z" fill="${C.manto}"/>
<path d="M156 98 C163 104 168 124 170 150 L175 150 C173 128 168 104 156 98 Z" fill="${C.mantoSombra}"/>
<path d="M148 108 C146 94 168 92 167 107 L169 122 C165 113 151 113 146 122 Z" fill="${C.veu}"/>
<path d="M167 107 L169 122 C167 118 165 115 163 114 C165 111 166 109 167 107 Z" fill="${C.veuSombra}"/>
<circle cx="157" cy="104.5" r="6" fill="${C.pele}"/>
<path d="M163 104.5 C163 108.5 160 110.5 157 110.5 C160 108.5 161 106.5 161 103.5 Z" fill="${C.peleSombra}"/>
<path d="M150.5 103 C151 96 163 95.5 163.5 102 C160 99.5 154 99.5 150.5 103 Z" fill="${C.cabelo}"/>
<path d="M149.5 101 C151 95 163 94.5 164.5 101 C160 97 154 97 149.5 101 Z" fill="${C.veu}"/>
<circle cx="155" cy="105" r="0.8" fill="${C.cabelo}"/><circle cx="159.3" cy="105" r="0.8" fill="${C.cabelo}"/><path d="M155.6 107.6 Q157.2 108.8 158.8 107.6" stroke="${C.peleSombra}" stroke-width="0.8" fill="none"/>
<ellipse cx="168" cy="118" rx="3.2" ry="2.4" fill="${C.pele}"/>
<!-- Manjedoura com o menino -->
<g class="presepio-manjedoura">
  <path d="M162 134 L170 150 M170 134 L162 150 M190 134 L198 150 M198 134 L190 150" stroke="${C.madeiraSombra}" stroke-width="3" stroke-linecap="round"/>
  <path d="M159 122 L201 122 L196 136 L164 136 Z" fill="${C.madeira}"/>
  <path d="M159 122 L201 122 L200 125 L160 125 Z" fill="#A07049"/>
  <path d="M164 136 L196 136 L197 133 L163 133 Z" fill="${C.madeiraSombra}"/>
  <path d="M158 123 l3-5 3 4 3-6 3 5 3-5 3 6 3-6 3 6 3-5 3 5 3-6 3 5 3-4 3 6 Z" fill="${C.palha}"/>
  <path d="M160 121 l4-3 M171 120 l3 -4 M188 120 l4 -4 M196 121 l3 -3" stroke="${C.palhaLuz}" stroke-width="1.2" stroke-linecap="round"/>
</g>
<g class="presepio-menino" data-toque="menino">
  <circle class="presepio-aureola" cx="172" cy="111" r="9" fill="${C.ouroClaro}" opacity="0.28"/>
  <circle cx="172" cy="111" r="8.5" fill="none" stroke="${C.ouro}" stroke-width="1.4"/>
  <ellipse cx="183" cy="116" rx="13" ry="6" fill="${C.faixa}"/>
  <path d="M176 112 Q180 118 178 122 M184 110.5 Q188 116 186 121.5 M190 112 Q193 116 192 120" stroke="${C.faixaDobra}" stroke-width="1.2" fill="none"/>
  <circle cx="172" cy="113" r="5.4" fill="${C.pele}"/>
  <path d="M167 112 C167 107 175 106 177 110 C174 109 170 109 167 112 Z" fill="${C.cabelo}"/>
  <circle cx="170.5" cy="113.5" r="0.7" fill="${C.cabelo}"/><circle cx="173.8" cy="113.5" r="0.7" fill="${C.cabelo}"/>
  <path d="M171 115.6 Q172.2 116.6 173.4 115.6" stroke="${C.peleSombra}" stroke-width="0.7" fill="none"/>
  <g class="presepio-mao"><circle cx="179" cy="110" r="2.1" fill="${C.pele}"/></g>
  <circle cx="178" cy="114" r="15" fill="transparent"/>
</g>
<!-- José, de pé com o cajado -->
<path d="M212 98 C206 104 203 126 202 150 L236 150 C235 126 232 104 226 98 Z" fill="${C.tunica}"/>
<path d="M219 98 C226 102 230 124 231 150 L236 150 C235 126 232 104 226 98 Z" fill="${C.tunicaSombra}"/>
<path d="M210 100 C203 110 201 130 202 150 L214 150 C212 130 213 112 218 102 Z" fill="${C.capa}"/>
<path d="M210 100 C206 108 204 120 204 132 L208 132 C208 120 210 110 214 103 Z" fill="${C.capaSombra}"/>
<path d="M210 94 C209 82 229 82 228 94 L230 106 C226 100 213 100 208 106 Z" fill="${C.lenco}"/>
<path d="M228 94 L230 106 C228 103 226 101 224 100 C226 98 227 96 228 94 Z" fill="#C4B49A"/>
<circle cx="219" cy="93" r="6.3" fill="${C.pele}"/>
<path d="M225 93 C225 97 222 99.5 219 99.5 C222 97.5 223 95.5 223 92.5 Z" fill="${C.peleSombra}"/>
<path d="M212.8 94 C212.5 101 216 104 219 104 C222 104 225.5 101 225.2 94 C223 97.5 215 97.5 212.8 94 Z" fill="${C.cabelo}"/>
<path d="M211.5 89.5 C213 85 225 85 226.5 89.5 L226 91 C222 88.5 216 88.5 212 91 Z" fill="${C.lenco}"/>
<rect x="211.6" y="88.6" width="14.8" height="1.8" rx="0.9" fill="${C.capa}"/>
<circle cx="216.8" cy="92.6" r="0.8" fill="${C.cabelo}"/><circle cx="221.2" cy="92.6" r="0.8" fill="${C.cabelo}"/>
<rect x="234.5" y="80" width="3" height="70" rx="1.5" fill="#7A5638"/>
<rect x="236.5" y="80" width="1" height="70" fill="${C.madeiraSombra}"/>
<circle cx="235" cy="112" r="3" fill="${C.pele}"/>
<!-- Ovelha deitada na frente -->
<g class="presepio-ovelha" data-toque="pula">
  <g fill="${C.la}"><circle cx="262" cy="141" r="7"/><circle cx="271" cy="138" r="8"/><circle cx="281" cy="141" r="7"/><circle cx="268" cy="146" r="6"/><circle cx="278" cy="146" r="6"/></g>
  <g fill="${C.laSombra}"><circle cx="281" cy="144" r="4.5"/><circle cx="276" cy="148" r="3.5"/></g>
  <ellipse cx="256" cy="138" rx="5" ry="6.4" fill="${C.ovelhaCara}"/>
  <ellipse cx="252" cy="134" rx="3.4" ry="1.6" fill="${C.ovelhaCara}" transform="rotate(-30 252 134)"/>
  <ellipse cx="260" cy="133" rx="3.4" ry="1.6" fill="${C.ovelhaCara}" transform="rotate(30 260 133)"/>
  <circle cx="254.5" cy="137" r="1" fill="#FFFFFF"/>
  <circle cx="270" cy="142" r="16" fill="transparent"/>
</g>
${palhaChao}`;
}

// Mini Jesus (menino, de túnica e faixa vermelha) acenando
export function miniJesus({ veste = '#F3EEE6', vesteSombra = '#E0D8CB', faixa = '#C8322B', faixaSombra = '#A3241E' } = {}) {
    return `
<ellipse cx="32" cy="81" rx="15" ry="2.6" fill="#000000" opacity="0.12"/>
<circle class="mini-aureola" cx="32" cy="22" r="17" fill="${C.ouroClaro}" opacity="0.3"/>
<circle cx="32" cy="22" r="16" fill="none" stroke="${C.ouro}" stroke-width="1.6"/>
<path d="M18 26 C16 12 24 7 32 7 C40 7 48 12 46 26 L47 38 L17 38 Z" fill="${C.cabelo}"/>
<path d="M20 38 C14 50 12 66 13 77 L51 77 C52 66 50 50 44 38 Z" fill="${veste}"/>
<path d="M36 38 C44 44 48 62 48 77 L51 77 C52 66 50 50 44 38 Z" fill="${vesteSombra}"/>
<path d="M21 40 L28 38 L46 70 L41 74 Z" fill="${faixa}"/>
<path d="M40 60 L46 70 L41 74 L37 66 Z" fill="${faixaSombra}"/>
<path d="M18 44 C12 50 11 58 13 63 L18 62 C18 56 19 50 22 46 Z" fill="${veste}"/>
<circle cx="15" cy="64" r="3.6" fill="${C.pele}"/>
<g class="mini-braco">
  <path d="M42 44 C48 38 52 30 54 22 L59 24 C57 33 52 42 46 47 Z" fill="${vesteSombra}"/>
  <path d="M42 44 C47 39 50 33 52 26 L55 27 C53 34 50 40 46 46 Z" fill="${veste}"/>
  <circle cx="57" cy="19" r="4.3" fill="${C.pele}"/>
  <path d="M54 15.5 L54.5 12.5 M56.6 14.6 L57.2 11.4 M59.2 15 L60 12.2" stroke="${C.pele}" stroke-width="1.8" stroke-linecap="round"/>
</g>
<circle cx="32" cy="25" r="12.5" fill="${C.pele}"/>
<path d="M44 25 C44 31 39 37 32 37.5 C38 35 41 31 41.5 25 Z" fill="${C.peleSombra}"/>
<path d="M19.5 24 C19 14 26 11 32 11 C38 11 45 14 44.5 24 C42 18 37 16 32.5 17 L32 21 L31.5 17 C27 16 22 18 19.5 24 Z" fill="${C.cabelo}"/>
<ellipse cx="27.5" cy="26.5" rx="1.4" ry="1.8" fill="#3A2A22"/><ellipse cx="36.5" cy="26.5" rx="1.4" ry="1.8" fill="#3A2A22"/>
<circle cx="27.9" cy="25.9" r="0.45" fill="#FFFFFF"/><circle cx="36.9" cy="25.9" r="0.45" fill="#FFFFFF"/>
<circle cx="24.5" cy="30.5" r="2.2" fill="#F2A7A1" opacity="0.55"/><circle cx="39.5" cy="30.5" r="2.2" fill="#F2A7A1" opacity="0.55"/>
<path d="M29 31 Q32 34 35 31" stroke="#8A5A3C" stroke-width="1.3" fill="none" stroke-linecap="round"/>
<ellipse cx="26" cy="78.5" rx="5" ry="2.4" fill="${C.tunica}"/><ellipse cx="38" cy="78.5" rx="5" ry="2.4" fill="${C.tunica}"/>`;
}
