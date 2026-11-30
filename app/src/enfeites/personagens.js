// Personagens que acenam na Agenda (D93): o mini Jesus (Natal e Páscoa), a
// pombinha (Pentecostes) e a ovelhinha (Dia do Pastor). Quadro de 64×84; o
// braço (ou a asa, ou a orelha) fica em .mini-braco, que é o que acena.
// Formas chapadas, luz em dois tons.

// Paleta dos personagens
const C = {
    ouro: '#F2C14E', ouroClaro: '#F8DE8A', pele: '#F1C9A5', peleSombra: '#DDAF89', cabelo: '#5E3F2A', tunica: '#8A5A3C', la: '#F1ECE3', laSombra: '#D9D0C1', ovelhaCara: '#3A3432',
};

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

// Pombinha (Pentecostes) e ovelhinha (Dia do Pastor)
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
