// ===== KOLONNER =====
const TABELL_KOLONNER = [
    { id: 'ticker', navn: 'Ticker', fast: true, standard: true, format: 'ticker' },
    { id: 'navn', navn: 'Navn', fast: true, standard: true, format: 'tekst' },
    { id: 'sektor', navn: 'Sektor', fast: false, standard: true, format: 'tekst' },
    { id: 'kurs', navn: 'Kurs', fast: false, standard: true, format: 'kurs', tall: true },
    { id: 'pe', navn: 'P/E', fast: false, standard: true, format: 'ratio', tall: true },
    { id: 'forwardPe', navn: 'Fwd P/E', fast: false, standard: false, format: 'ratio', tall: true },
    { id: 'dividendeYield', navn: 'Dir.avk.', fast: false, standard: true, format: 'prosent', tall: true },
    { id: 'dividendePerAksje', navn: 'Utb./aksje', fast: false, standard: false, format: 'kurs', tall: true },
    { id: 'utbetalingsgrad', navn: 'Utbet.grad', fast: false, standard: false, format: 'prosent', tall: true },
    { id: 'eps', navn: 'EPS', fast: false, standard: false, format: 'kurs', tall: true },
    { id: 'roe', navn: 'ROE', fast: false, standard: true, format: 'prosent', tall: true },
    { id: 'prisPerBok', navn: 'P/B', fast: false, standard: false, format: 'ratio', tall: true },
    { id: 'beta', navn: 'Beta', fast: false, standard: false, format: 'ratio', tall: true },
    { id: 'markedsverdi', navn: 'Mrd. NOK', fast: false, standard: true, format: 'mrd', tall: true },
    { id: 'inntektsVekst', navn: 'Vekst', fast: false, standard: false, format: 'prosent', tall: true },
    { id: 'gjeldTilEk', navn: 'Gjeld/EK', fast: false, standard: false, format: 'ratio', tall: true },
];

const HURTIGFILTER = [
    { id: 'utbytte', navn: 'Utbytteaksjer', test: a => a.dividendeYield != null && a.dividendeYield > 0.03 },
    { id: 'billig', navn: 'Billige (lav P/E)', test: a => a.pe != null && a.pe > 0 && a.pe <= 15 },
    { id: 'hoeyRoe', navn: 'Høy ROE', test: a => a.roe != null && a.roe > 0.15 },
    { id: 'favoritter', navn: 'Mine favoritter', test: a => tilstand.favoritter.includes(a.ticker) },
];

// ===== TILSTAND =====
const tilstand = {
    aktivTab: 'oversikt',
    alleAksjer: ALLE_AKSJER,
    sammenligningsListe: [],
    synligeKolonner: JSON.parse(localStorage.getItem('synligeKolonner')) || TABELL_KOLONNER.filter(k => k.standard).map(k => k.id),
    favoritter: JSON.parse(localStorage.getItem('favoritter')) || [],
    lagredeFilter: JSON.parse(localStorage.getItem('lagredeFilter')) || [],
    filter: {
        sektor: '',
        soketekst: '',
        hurtigfilter: null,
        peMin: null, peMax: null,
        roeMin: null, roeMax: null,
        dividendeYieldMin: null, dividendeYieldMax: null,
        markedsverdiMin: null, markedsverdiMax: null,
    },
};
let sortering = { kolonne: 'markedsverdi', retning: 'desc' };
let filtrerteAksjer = [];

// ===== PREMIUM =====
const premiumTilstand = {
    erPremium: JSON.parse(localStorage.getItem('premiumAktiv') || 'false'),
};

function sjekkPremium() { return premiumTilstand.erPremium; }

function togglePremium() {
    premiumTilstand.erPremium = !premiumTilstand.erPremium;
    localStorage.setItem('premiumAktiv', JSON.stringify(premiumTilstand.erPremium));
    oppdaterPremiumUI();
}

function visPremiumModal() {
    const modal = document.getElementById('premium-modal');
    if (modal) modal.classList.add('aktiv');
}

function lukkPremiumModal() {
    const modal = document.getElementById('premium-modal');
    if (modal) modal.classList.remove('aktiv');
}

function oppdaterPremiumUI() {
    const toggleBtn = document.getElementById('premium-dev-toggle');
    if (toggleBtn) {
        toggleBtn.textContent = sjekkPremium() ? '\ud83d\udc51 Premium: ON' : '\ud83d\udd12 Premium: OFF';
        toggleBtn.classList.toggle('premium-aktiv', sjekkPremium());
    }
    document.querySelectorAll('.premium-badge').forEach(b => {
        b.style.display = sjekkPremium() ? 'none' : 'inline-flex';
    });
}

// ===== SWOT MOTOR =====
const SWOT_REGLER = {
    styrker: [
        { test: a => a.roe != null && a.roe > 0.2, kort: 'Sv\u00e6rt h\u00f8y egenkapitalavkastning', lang: a => 'Selskapet har en eksepsjonell egenkapitalavkastning (ROE) p\u00e5 ' + formaterTall(a.roe, 'prosent') + ', som indikerer sterk evne til \u00e5 generere profitt fra egenkapitalen.' },
        { test: a => a.roe != null && a.roe > 0.15 && a.roe <= 0.2, kort: 'God egenkapitalavkastning', lang: a => 'Med en ROE p\u00e5 ' + formaterTall(a.roe, 'prosent') + ' viser selskapet god l\u00f8nnsomhet og effektiv bruk av egenkapitalen.' },
        { test: a => a.markedsverdi != null && a.markedsverdi > 50e9, kort: 'Stor og likvid markedsakt\u00f8r', lang: a => 'Med en markedsverdi p\u00e5 ' + formaterTall(a.markedsverdi, 'mrd') + ' er dette et stort, etablert selskap med h\u00f8y likviditet og stabilitet.' },
        { test: a => a.dividendeYield != null && a.dividendeYield > 0.05, kort: 'Attraktivt utbytte', lang: a => 'Direkteavkastning p\u00e5 ' + formaterTall(a.dividendeYield, 'prosent') + ' gj\u00f8r aksjen interessant for utbytteinvestorer som s\u00f8ker stabil inntekt.' },
        { test: a => a.inntektsVekst != null && a.inntektsVekst > 0.15, kort: 'Sterk inntektsvekst', lang: a => 'Selskapet viser imponerende inntektsvekst p\u00e5 ' + formaterTall(a.inntektsVekst, 'prosent') + ', som tyder p\u00e5 ekspansjon og \u00f8kt markedsandel.' },
        { test: a => a.gjeldTilEk != null && a.gjeldTilEk < 0.5, kort: 'Solid finansiell posisjon', lang: a => 'Med lav gjeldsgrad (' + formaterTall(a.gjeldTilEk, 'ratio') + ') har selskapet en robust balanse og god finansiell fleksibilitet.' },
        { test: a => a.bruttoMargin != null && a.bruttoMargin > 0.5, kort: 'H\u00f8y bruttomargin', lang: a => 'Bruttomargin p\u00e5 ' + formaterTall(a.bruttoMargin, 'prosent') + ' indikerer sterke prissettingsmuligheter og effektiv kostnadsstruktur.' },
    ],
    svakheter: [
        { test: a => a.pe != null && a.pe > 30, kort: 'H\u00f8y verdsettelse', lang: a => 'P/E-forhold p\u00e5 ' + formaterTall(a.pe, 'ratio') + ' er h\u00f8yt, noe som kan tyde p\u00e5 at aksjen er dyrt priset relativt til inntjeningen.' },
        { test: a => a.gjeldTilEk != null && a.gjeldTilEk > 2, kort: 'H\u00f8y gjeldsbelastning', lang: a => 'Gjeld/egenkapital-ratio p\u00e5 ' + formaterTall(a.gjeldTilEk, 'ratio') + ' indikerer h\u00f8y finansiell risiko og begrenset handlefrihet.' },
        { test: a => a.beta != null && a.beta > 1.5, kort: 'H\u00f8y volatilitet', lang: a => 'Beta p\u00e5 ' + formaterTall(a.beta, 'ratio') + ' betyr at aksjen svinger betydelig mer enn markedet, noe som medf\u00f8rer h\u00f8yere risiko.' },
        { test: a => a.roe != null && a.roe < 0.05 && a.roe >= 0, kort: 'Lav l\u00f8nnsomhet', lang: a => 'ROE p\u00e5 kun ' + formaterTall(a.roe, 'prosent') + ' tyder p\u00e5 utfordringer med \u00e5 generere tilfredsstillende avkastning p\u00e5 kapitalen.' },
        { test: a => a.inntektsVekst != null && a.inntektsVekst < 0, kort: 'Fallende inntekter', lang: a => 'Negativ inntektsvekst (' + formaterTall(a.inntektsVekst, 'prosent') + ') er bekymringsfullt og kan indikere strukturelle utfordringer.' },
        { test: a => a.dividendeYield != null && a.dividendeYield < 0.01 && a.markedsverdi != null && a.markedsverdi > 10e9, kort: 'Lavt eller intet utbytte', lang: () => 'Selskapet tilbyr minimal eller ingen utbytteutbetaling, noe som kan skuffe inntektsfokuserte investorer.' },
    ],
    muligheter: [
        { test: a => a.sektor === 'Energi' || a.sektor === 'Fornybar energi', kort: 'Energitransisjon', lang: () => 'Globalt skifte mot gr\u00f8nn energi skaper vekstmuligheter for selskaper i energisektoren.' },
        { test: a => a.inntektsVekst != null && a.inntektsVekst > 0.1, kort: 'Vekstbane', lang: () => 'Fortsatt vekst i inntekter kan f\u00f8re til ytterligere markedsandelsgevinster og verdistigelse.' },
        { test: a => a.sektor === 'Teknologi' || a.sektor === 'Helse', kort: 'Sektor med strukturell vekst', lang: () => 'Teknologi- og helsesektoren nyter godt av langsiktige demografiske og digitale trender.' },
        { test: a => a.markedsverdi != null && a.markedsverdi < 5e9 && a.roe != null && a.roe > 0.12, kort: 'Oppkj\u00f8pskandidat', lang: () => 'Som et mindre, l\u00f8nnsomt selskap kan det v\u00e6re attraktivt for st\u00f8rre akt\u00f8rer som s\u00f8ker oppkj\u00f8p.' },
        { test: a => a.gjeldTilEk != null && a.gjeldTilEk < 0.5, kort: 'Ekspansjonsmuligheter', lang: () => 'Solid balanse gir rom for organisk vekst eller oppkj\u00f8p uten \u00e5 belaste kapitalen un\u00f8dig.' },
    ],
    trusler: [
        { test: a => a.beta != null && a.beta > 1.3, kort: 'Markedsvolatilitet', lang: () => 'H\u00f8y beta gj\u00f8r aksjen mer f\u00f8lsom for generelle markedsnedganger.' },
        { test: a => a.gjeldTilEk != null && a.gjeldTilEk > 1.5, kort: 'Refinansieringsrisiko', lang: () => 'H\u00f8y gjeld medf\u00f8rer risiko ved renteendringer og kredittilgang.' },
        { test: a => a.sektor === 'Shipping' || a.sektor === 'Industri', kort: 'Syklisk sektor', lang: () => 'Sykliske sektorer p\u00e5virkes sterkt av konjunkturer og kan falle markant i nedgangstider.' },
        { test: a => a.pe != null && a.pe > 40, kort: 'Verdsettelsesrisiko', lang: () => 'Ekstremt h\u00f8y P/E gj\u00f8r aksjen s\u00e5rbar for korreksjon dersom vekstforventningene ikke innfris.' },
        { test: a => a.markedsverdi != null && a.markedsverdi < 1e9, kort: 'Lav likviditet', lang: () => 'Sm\u00e5 selskaper har ofte lavere likviditet, noe som kan f\u00f8re til store kursutslag ved salg.' },
    ],
};

function genererSWOT(aksje, detaljert) {
    const swot = { styrker: [], svakheter: [], muligheter: [], trusler: [] };
    ['styrker', 'svakheter', 'muligheter', 'trusler'].forEach(kat => {
        SWOT_REGLER[kat].forEach(r => {
            if (r.test(aksje)) {
                swot[kat].push({ kort: r.kort, lang: detaljert ? (typeof r.lang === 'function' ? r.lang(aksje) : r.lang) : null });
            }
        });
        if (swot[kat].length === 0) {
            const fallbacks = { styrker: 'Etablert akt\u00f8r p\u00e5 Oslo B\u00f8rs', svakheter: 'Begrenset datagrunnlag for full vurdering', muligheter: 'Generell markedsvekst kan l\u00f8fte aksjen', trusler: 'Makro\u00f8konomisk usikkerhet' };
            swot[kat].push({ kort: fallbacks[kat], lang: detaljert ? fallbacks[kat] + '.' : null });
        }
    });
    return swot;
}

function genererInvestorVurdering(aksje) {
    let type, risiko;
    if (aksje.dividendeYield > 0.05 && aksje.roe > 0.12) type = 'Denne aksjen passer best for utbytteinvestorer som s\u00f8ker stabil inntekt kombinert med moderat vekst.';
    else if (aksje.inntektsVekst > 0.15 && aksje.pe > 20) type = 'Denne aksjen egner seg for vekstinvestorer med h\u00f8y risikotoleranse.';
    else if (aksje.pe != null && aksje.pe > 0 && aksje.pe < 15 && aksje.roe > 0.1) type = 'Denne aksjen passer verdiinvestorer som s\u00f8ker undervurderte kvalitetsselskaper.';
    else type = 'Denne aksjen egner seg for balanserte investorer.';
    if (aksje.beta > 1.5 || (aksje.gjeldTilEk != null && aksje.gjeldTilEk > 2)) risiko = ' Aksjen inneb\u00e6rer h\u00f8y risiko knyttet til volatilitet og gjeldsbelastning.';
    else if (aksje.beta > 1.2) risiko = ' Aksjen inneb\u00e6rer moderat risiko og krever aktiv overv\u00e5king.';
    else risiko = ' Aksjen har akseptabel risiko for langsiktige investorer.';
    return type + risiko;
}

function visSWOTModal(ticker) {
    const aksje = tilstand.alleAksjer.find(a => a.ticker === ticker);
    if (!aksje) return;
    if (!sjekkPremium()) { visPremiumModal(); return; }
    const swot = genererSWOT(aksje, true);
    const vurdering = genererInvestorVurdering(aksje);
    const kvadranter = [
        { kat: 'styrker', klasse: 'styrker', tittel: '\ud83d\udcaa Styrker' },
        { kat: 'svakheter', klasse: 'svakheter', tittel: '\u26a0\ufe0f Svakheter' },
        { kat: 'muligheter', klasse: 'muligheter', tittel: '\ud83d\ude80 Muligheter' },
        { kat: 'trusler', klasse: 'trusler', tittel: '\u26a1 Trusler' },
    ];
    let html = '<div class="modal-overlay aktiv" id="swot-modal" onclick="if(event.target.id===\'swot-modal\')lukkSWOTModal()">' +
        '<div class="modal swot-modal-innhold" onclick="event.stopPropagation()">' +
        '<button class="modal-lukk" onclick="lukkSWOTModal()">&times;</button>' +
        '<h2>SWOT-analyse: ' + aksje.navn + '</h2>' +
        '<p class="modal-beskrivelse">' + aksje.ticker.replace('.OL','') + ' \u2022 ' + aksje.sektor + ' \u2022 ' + formaterTall(aksje.kurs, 'kurs') + ' NOK</p>' +
        '<div class="swot-grid">';
    kvadranter.forEach(k => {
        html += '<div class="swot-kvadrant ' + k.klasse + '"><h4>' + k.tittel + '</h4><ul class="swot-liste">';
        swot[k.kat].forEach(p => {
            html += '<li><strong>' + p.kort + '</strong>' + (p.lang ? '<br>' + p.lang : '') + '</li>';
        });
        html += '</ul></div>';
    });
    html += '</div><div class="swot-investor-vurdering"><h5>Investorvurdering</h5><p>' + vurdering + '</p></div></div></div>';
    const existing = document.getElementById('swot-modal');
    if (existing) existing.remove();
    document.body.insertAdjacentHTML('beforeend', html);
}

function lukkSWOTModal() {
    const m = document.getElementById('swot-modal');
    if (m) m.remove();
}

// ===== HJELPEFUNKSJONER =====
function formaterTall(verdi, type) {
    if (verdi === null || verdi === undefined) return '\u2014';
    const formatter = new Intl.NumberFormat('nb-NO', { maximumFractionDigits: 2 });
    switch (type) {
        case 'kurs':
            return new Intl.NumberFormat('nb-NO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(verdi);
        case 'prosent':
            return (verdi * 100).toFixed(1) + '%';
        case 'ratio':
            return formatter.format(verdi);
        case 'mrd':
            if (verdi >= 1e9) return formatter.format(verdi / 1e9) + ' mrd';
            if (verdi >= 1e6) return formatter.format(verdi / 1e6) + ' mill';
            return formatter.format(verdi);
        case 'tekst':
            return verdi || '\u2014';
        case 'score':
            return verdi.toFixed(1);
        default:
            return formatter.format(verdi);
    }
}

function formaterKolonneVerdi(aksje, kolonne) {
    const def = TABELL_KOLONNER.find(k => k.id === kolonne);
    if (!def) return '\u2014';
    if (kolonne === 'ticker') {
        const erFav = tilstand.favoritter.includes(aksje.ticker);
        return '<button class="favoritt-knapp ' + (erFav ? 'favoritt-aktiv' : '') +
            '" onclick="event.stopPropagation();toggleFavoritt(\'' + aksje.ticker + '\')">' +
            (erFav ? '\u2605' : '\u2606') + '</button><strong>' + aksje.ticker.replace('.OL', '') + '</strong>';
    }
    if (kolonne === 'sektor') return '<span style="color:var(--text-secondary)">' + (aksje.sektor || '\u2014') + '</span>';
    const verdi = aksje[kolonne];
    return formaterTall(verdi, def.format);
}

// ===== NAVIGASJON =====
function byttTab(tabNavn) {
    tilstand.aktivTab = tabNavn;
    document.querySelectorAll('.visning').forEach(v => v.classList.remove('aktiv'));
    document.querySelectorAll('.tab-knapp').forEach(k => k.classList.remove('aktiv'));
    document.getElementById('visning-' + tabNavn).classList.add('aktiv');
    document.querySelector('[data-tab="' + tabNavn + '"]').classList.add('aktiv');
}

// ===== TABELL =====
function renderTabellHeader() {
    const tr = document.querySelector('#aksje-tabell thead tr');
    let html = '';
    tilstand.synligeKolonner.forEach(kolId => {
        const def = TABELL_KOLONNER.find(k => k.id === kolId);
        if (!def) return;
        const erTall = def.tall ? ' tall' : '';
        html += '<th data-kolonne="' + kolId + '" class="sorterbar' + erTall + '">' + def.navn + '</th>';
    });
    html += '<th class="handling-kolonne">Handling</th>';
    tr.innerHTML = html;
    oppdaterSorteringsUI();
    tr.querySelectorAll('th.sorterbar').forEach(th => {
        th.addEventListener('click', () => sorterTabell(th.dataset.kolonne));
    });
}

function renderTabell(aksjer) {
    const tbody = document.getElementById('aksje-tbody');
    const infoEl = document.getElementById('tabell-teller');
    if (infoEl) infoEl.textContent = aksjer.length + ' av ' + tilstand.alleAksjer.length + ' aksjer';
    if (aksjer.length === 0) {
        tbody.innerHTML = '<tr><td colspan="' + (tilstand.synligeKolonner.length + 1) +
            '" style="text-align:center;padding:40px;color:var(--text-secondary)">Ingen aksjer funnet</td></tr>';
        return;
    }
    tbody.innerHTML = aksjer.map(a => {
        const erLagtTil = tilstand.sammenligningsListe.includes(a.ticker);
        let rader = '';
        tilstand.synligeKolonner.forEach(kolId => {
            const def = TABELL_KOLONNER.find(k => k.id === kolId);
            const erTall = def && def.tall ? ' class="tall"' : '';
            rader += '<td' + erTall + '>' + formaterKolonneVerdi(a, kolId) + '</td>';
        });
        rader += '<td class="handling-kolonne"><button class="swot-knapp" onclick="visSWOTModal(\'' + a.ticker + '\')">SWOT</button>' +
            '<button class="sammenlign-rad-knapp ' + (erLagtTil ? 'lagt-til' : '') +
            '" data-ticker="' + a.ticker + '" onclick="toggleSammenligning(\'' + a.ticker + '\')">' +
            (erLagtTil ? '&#10003;' : '+') + '</button></td>';
        return '<tr>' + rader + '</tr>';
    }).join('');
}

function sorterTabell(kolonne) {
    if (sortering.kolonne === kolonne) {
        sortering.retning = sortering.retning === 'asc' ? 'desc' : 'asc';
    } else {
        sortering.kolonne = kolonne;
        sortering.retning = ['ticker', 'navn', 'sektor'].includes(kolonne) ? 'asc' : 'desc';
    }
    oppdaterSorteringsUI();
    appliserFilter();
}

function oppdaterSorteringsUI() {
    document.querySelectorAll('#aksje-tabell th.sorterbar').forEach(th => {
        th.classList.remove('aktiv-sort', 'sort-asc', 'sort-desc');
        if (th.dataset.kolonne === sortering.kolonne) {
            th.classList.add('aktiv-sort', 'sort-' + sortering.retning);
        }
    });
}

// ===== FILTER =====
function appliserFilter() {
    const f = tilstand.filter;
    let aksjer = tilstand.alleAksjer;

    // Sektor
    if (f.sektor) aksjer = aksjer.filter(a => a.sektor === f.sektor);

    // Søk
    if (f.soketekst) {
        const s = f.soketekst.toLowerCase();
        aksjer = aksjer.filter(a => a.navn.toLowerCase().includes(s) || a.ticker.toLowerCase().includes(s));
    }

    // Hurtigfilter
    if (f.hurtigfilter) {
        const hf = HURTIGFILTER.find(h => h.id === f.hurtigfilter);
        if (hf) aksjer = aksjer.filter(hf.test);
    }

    // Range-filter
    if (f.peMin != null) aksjer = aksjer.filter(a => a.pe != null && a.pe >= f.peMin);
    if (f.peMax != null) aksjer = aksjer.filter(a => a.pe != null && a.pe <= f.peMax);
    if (f.roeMin != null) aksjer = aksjer.filter(a => a.roe != null && a.roe * 100 >= f.roeMin);
    if (f.roeMax != null) aksjer = aksjer.filter(a => a.roe != null && a.roe * 100 <= f.roeMax);
    if (f.dividendeYieldMin != null) aksjer = aksjer.filter(a => a.dividendeYield != null && a.dividendeYield * 100 >= f.dividendeYieldMin);
    if (f.dividendeYieldMax != null) aksjer = aksjer.filter(a => a.dividendeYield != null && a.dividendeYield * 100 <= f.dividendeYieldMax);
    if (f.markedsverdiMin != null) aksjer = aksjer.filter(a => a.markedsverdi != null && a.markedsverdi / 1e9 >= f.markedsverdiMin);
    if (f.markedsverdiMax != null) aksjer = aksjer.filter(a => a.markedsverdi != null && a.markedsverdi / 1e9 <= f.markedsverdiMax);

    // Sortering
    filtrerteAksjer = [...aksjer];
    if (sortering.kolonne) {
        filtrerteAksjer.sort((a, b) => {
            let va = a[sortering.kolonne], vb = b[sortering.kolonne];
            if (va === null || va === undefined) return 1;
            if (vb === null || vb === undefined) return -1;
            if (typeof va === 'string') { va = va.toLowerCase(); vb = vb.toLowerCase(); }
            let r = va < vb ? -1 : va > vb ? 1 : 0;
            return sortering.retning === 'desc' ? -r : r;
        });
    }

    renderTabell(filtrerteAksjer);
    oppdaterFilterChips();
}

function oppdaterFilterChips() {
    const container = document.getElementById('aktive-filter-chips');
    if (!container) return;
    const f = tilstand.filter;
    let chips = [];

    if (f.sektor) chips.push({ tekst: 'Sektor: ' + f.sektor, fjern: () => { f.sektor = ''; document.getElementById('sektor-filter').value = ''; } });
    if (f.soketekst) chips.push({ tekst: 'Søk: ' + f.soketekst, fjern: () => { f.soketekst = ''; document.getElementById('sok-input').value = ''; } });
    if (f.hurtigfilter) {
        const hf = HURTIGFILTER.find(h => h.id === f.hurtigfilter);
        chips.push({ tekst: hf ? hf.navn : f.hurtigfilter, fjern: () => { f.hurtigfilter = null; document.querySelectorAll('.hurtigfilter-knapp').forEach(k => k.classList.remove('aktiv')); } });
    }
    if (f.peMin != null) chips.push({ tekst: 'P/E min: ' + f.peMin, fjern: () => { f.peMin = null; const el = document.getElementById('pe-min'); if (el) el.value = ''; } });
    if (f.peMax != null) chips.push({ tekst: 'P/E max: ' + f.peMax, fjern: () => { f.peMax = null; const el = document.getElementById('pe-max'); if (el) el.value = ''; } });
    if (f.roeMin != null) chips.push({ tekst: 'ROE min: ' + f.roeMin + '%', fjern: () => { f.roeMin = null; const el = document.getElementById('roe-min'); if (el) el.value = ''; } });
    if (f.roeMax != null) chips.push({ tekst: 'ROE max: ' + f.roeMax + '%', fjern: () => { f.roeMax = null; const el = document.getElementById('roe-max'); if (el) el.value = ''; } });
    if (f.dividendeYieldMin != null) chips.push({ tekst: 'Dir.avk. min: ' + f.dividendeYieldMin + '%', fjern: () => { f.dividendeYieldMin = null; const el = document.getElementById('dy-min'); if (el) el.value = ''; } });
    if (f.dividendeYieldMax != null) chips.push({ tekst: 'Dir.avk. max: ' + f.dividendeYieldMax + '%', fjern: () => { f.dividendeYieldMax = null; const el = document.getElementById('dy-max'); if (el) el.value = ''; } });
    if (f.markedsverdiMin != null) chips.push({ tekst: 'Mrd min: ' + f.markedsverdiMin, fjern: () => { f.markedsverdiMin = null; const el = document.getElementById('mv-min'); if (el) el.value = ''; } });
    if (f.markedsverdiMax != null) chips.push({ tekst: 'Mrd max: ' + f.markedsverdiMax, fjern: () => { f.markedsverdiMax = null; const el = document.getElementById('mv-max'); if (el) el.value = ''; } });

    if (chips.length === 0) {
        container.innerHTML = '';
        return;
    }

    container.innerHTML = chips.map((c, i) =>
        '<span class="filter-chip">' + c.tekst +
        '<button class="chip-fjern" data-idx="' + i + '">&times;</button></span>'
    ).join('') + '<button class="nullstill-knapp" onclick="nullstillAlleFilter()">Nullstill alle</button>';

    container.querySelectorAll('.chip-fjern').forEach(btn => {
        btn.addEventListener('click', () => {
            chips[parseInt(btn.dataset.idx)].fjern();
            appliserFilter();
        });
    });
}

function nullstillAlleFilter() {
    tilstand.filter = {
        sektor: '', soketekst: '', hurtigfilter: null,
        peMin: null, peMax: null, roeMin: null, roeMax: null,
        dividendeYieldMin: null, dividendeYieldMax: null,
        markedsverdiMin: null, markedsverdiMax: null,
    };
    document.getElementById('sektor-filter').value = '';
    document.getElementById('sok-input').value = '';
    document.querySelectorAll('.hurtigfilter-knapp').forEach(k => k.classList.remove('aktiv'));
    document.querySelectorAll('.range-inputs input').forEach(inp => { inp.value = ''; });
    appliserFilter();
}

function toggleHurtigfilter(id) {
    if (tilstand.filter.hurtigfilter === id) {
        tilstand.filter.hurtigfilter = null;
    } else {
        tilstand.filter.hurtigfilter = id;
    }
    document.querySelectorAll('.hurtigfilter-knapp').forEach(k => {
        k.classList.toggle('aktiv', k.dataset.id === tilstand.filter.hurtigfilter);
    });
    appliserFilter();
}

function initRangeFilter() {
    const felter = [
        { min: 'pe-min', max: 'pe-max', filterMin: 'peMin', filterMax: 'peMax' },
        { min: 'roe-min', max: 'roe-max', filterMin: 'roeMin', filterMax: 'roeMax' },
        { min: 'dy-min', max: 'dy-max', filterMin: 'dividendeYieldMin', filterMax: 'dividendeYieldMax' },
        { min: 'mv-min', max: 'mv-max', filterMin: 'markedsverdiMin', filterMax: 'markedsverdiMax' },
    ];
    let timer;
    felter.forEach(f => {
        const minEl = document.getElementById(f.min);
        const maxEl = document.getElementById(f.max);
        if (minEl) minEl.addEventListener('input', () => {
            clearTimeout(timer);
            timer = setTimeout(() => { tilstand.filter[f.filterMin] = minEl.value ? parseFloat(minEl.value) : null; appliserFilter(); }, 400);
        });
        if (maxEl) maxEl.addEventListener('input', () => {
            clearTimeout(timer);
            timer = setTimeout(() => { tilstand.filter[f.filterMax] = maxEl.value ? parseFloat(maxEl.value) : null; appliserFilter(); }, 400);
        });
    });
}

// ===== KOLONNE-VELGER =====
function initKolonneVelger() {
    const knapp = document.getElementById('kolonne-velger-knapp');
    const dropdown = document.getElementById('kolonne-dropdown');
    if (!knapp || !dropdown) return;

    knapp.addEventListener('click', (e) => {
        e.stopPropagation();
        dropdown.classList.toggle('skjult');
        if (!dropdown.classList.contains('skjult')) renderKolonneDropdown();
    });
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.filter-gruppe.kolonne-velger-gruppe')) dropdown.classList.add('skjult');
    });
}

function renderKolonneDropdown() {
    const dropdown = document.getElementById('kolonne-dropdown');
    dropdown.innerHTML = TABELL_KOLONNER.map(k => {
        const checked = tilstand.synligeKolonner.includes(k.id) ? 'checked' : '';
        const disabled = k.fast ? 'disabled' : '';
        return '<label><input type="checkbox" value="' + k.id + '" ' + checked + ' ' + disabled +
            ' onchange="toggleKolonne(\'' + k.id + '\')">' + k.navn + '</label>';
    }).join('');
}

function toggleKolonne(id) {
    const idx = tilstand.synligeKolonner.indexOf(id);
    if (idx > -1) tilstand.synligeKolonner.splice(idx, 1);
    else tilstand.synligeKolonner.push(id);
    localStorage.setItem('synligeKolonner', JSON.stringify(tilstand.synligeKolonner));
    renderTabellHeader();
    renderTabell(filtrerteAksjer);
}

// ===== FAVORITTER =====
function toggleFavoritt(ticker) {
    const idx = tilstand.favoritter.indexOf(ticker);
    if (idx > -1) tilstand.favoritter.splice(idx, 1);
    else {
        if (!sjekkPremium() && tilstand.favoritter.length >= 3) { visPremiumModal(); return; }
        tilstand.favoritter.push(ticker);
    }
    localStorage.setItem('favoritter', JSON.stringify(tilstand.favoritter));
    renderTabell(filtrerteAksjer);
}

// ===== LAGREDE FILTER =====
function initLagredeFilter() {
    oppdaterLagredeFilterUI();
}

function oppdaterLagredeFilterUI() {
    const sel = document.getElementById('lagrede-filter-select');
    if (!sel) return;
    sel.innerHTML = '<option value="">Lagrede filter...</option>' +
        tilstand.lagredeFilter.map((f, i) =>
            '<option value="' + i + '">' + f.navn + '</option>'
        ).join('');
}

function lagreNaaverendeFilter() {
    if (!sjekkPremium() && tilstand.lagredeFilter.length >= 2) { visPremiumModal(); return; }
    const navn = prompt('Gi filteret et navn:');
    if (!navn) return;
    tilstand.lagredeFilter.push({ navn, filter: JSON.parse(JSON.stringify(tilstand.filter)), dato: new Date().toISOString() });
    localStorage.setItem('lagredeFilter', JSON.stringify(tilstand.lagredeFilter));
    oppdaterLagredeFilterUI();
}

function lastLagretFilter(idx) {
    if (idx === '' || idx == null) return;
    const lagret = tilstand.lagredeFilter[parseInt(idx)];
    if (!lagret) return;
    tilstand.filter = JSON.parse(JSON.stringify(lagret.filter));
    // Synk UI
    document.getElementById('sektor-filter').value = tilstand.filter.sektor || '';
    document.getElementById('sok-input').value = tilstand.filter.soketekst || '';
    document.querySelectorAll('.hurtigfilter-knapp').forEach(k => {
        k.classList.toggle('aktiv', k.dataset.id === tilstand.filter.hurtigfilter);
    });
    const rangeMap = { 'pe-min': 'peMin', 'pe-max': 'peMax', 'roe-min': 'roeMin', 'roe-max': 'roeMax', 'dy-min': 'dividendeYieldMin', 'dy-max': 'dividendeYieldMax', 'mv-min': 'markedsverdiMin', 'mv-max': 'markedsverdiMax' };
    Object.entries(rangeMap).forEach(([elId, key]) => {
        const el = document.getElementById(elId);
        if (el) el.value = tilstand.filter[key] != null ? tilstand.filter[key] : '';
    });
    appliserFilter();
}

function slettLagretFilter(idx) {
    tilstand.lagredeFilter.splice(idx, 1);
    localStorage.setItem('lagredeFilter', JSON.stringify(tilstand.lagredeFilter));
    oppdaterLagredeFilterUI();
}

// ===== SAMMENLIGNING =====
function toggleSammenligning(ticker) {
    if (tilstand.sammenligningsListe.includes(ticker)) {
        tilstand.sammenligningsListe = tilstand.sammenligningsListe.filter(t => t !== ticker);
    } else if (tilstand.sammenligningsListe.length < 5) {
        tilstand.sammenligningsListe.push(ticker);
    }
    oppdaterSammenligningUI();
    oppdaterSammenligningKnapper();
}

function oppdaterSammenligningKnapper() {
    document.querySelectorAll('.sammenlign-rad-knapp').forEach(k => {
        const t = k.dataset.ticker;
        if (tilstand.sammenligningsListe.includes(t)) {
            k.classList.add('lagt-til'); k.innerHTML = '&#10003;';
        } else {
            k.classList.remove('lagt-til'); k.textContent = '+';
        }
    });
}

// ===== RANGERING =====
const NOKKELTAL_DEF = [
    { id: 'dividendeYield', navn: 'Direkteavkastning', retning: 1, format: 'prosent' },
    { id: 'pe', navn: 'P/E-forhold', retning: -1, format: 'ratio' },
    { id: 'forwardPe', navn: 'Forward P/E', retning: -1, format: 'ratio' },
    { id: 'roe', navn: 'Egenkapitalavkastning (ROE)', retning: 1, format: 'prosent' },
    { id: 'eps', navn: 'Fortjeneste per aksje (EPS)', retning: 1, format: 'kurs' },
    { id: 'prisPerBok', navn: 'Pris/Bok (P/B)', retning: -1, format: 'ratio' },
    { id: 'beta', navn: 'Beta (risiko)', retning: -1, format: 'ratio' },
    { id: 'inntektsVekst', navn: 'Inntektsvekst', retning: 1, format: 'prosent' },
    { id: 'bruttoMargin', navn: 'Bruttomargin', retning: 1, format: 'prosent' },
    { id: 'markedsverdi', navn: 'Markedsverdi', retning: 1, format: 'mrd' },
    { id: 'dividendePerAksje', navn: 'Utbytte per aksje', retning: 1, format: 'kurs' },
    { id: 'utbetalingsgrad', navn: 'Utbetalingsgrad', retning: -1, format: 'prosent' },
    { id: 'gjeldTilEk', navn: 'Gjeld/Egenkapital', retning: -1, format: 'ratio' },
];
let valgteNokkeltal = {};

function initRangering() {
    const container = document.getElementById('nokkeltal-velger');
    container.innerHTML = NOKKELTAL_DEF.map(d => {
        const rtekst = d.retning > 0 ? '\u2191 H\u00f8yere er bedre' : '\u2193 Lavere er bedre';
        const rkl = d.retning > 0 ? 'hoey' : 'lav';
        return '<div class="nokkeltal-item" data-id="' + d.id + '" onclick="toggleNokkeltal(\'' + d.id + '\')">' +
            '<input type="checkbox" id="nok-' + d.id + '">' +
            '<span class="nokkeltal-label">' + d.navn + '</span>' +
            '<button class="retning-toggle ' + rkl + '" data-id="' + d.id +
            '" onclick="event.stopPropagation();byttRetning(\'' + d.id + '\')">' + rtekst + '</button></div>';
    }).join('');
    NOKKELTAL_DEF.forEach(d => { valgteNokkeltal[d.id] = { valgt: false, retning: d.retning }; });
    document.getElementById('ranger-knapp').addEventListener('click', utfoerRangering);
}

function toggleNokkeltal(id) {
    const item = document.querySelector('.nokkeltal-item[data-id="' + id + '"]');
    const cb = document.getElementById('nok-' + id);
    valgteNokkeltal[id].valgt = !valgteNokkeltal[id].valgt;
    cb.checked = valgteNokkeltal[id].valgt;
    item.classList.toggle('valgt', valgteNokkeltal[id].valgt);
}

function byttRetning(id) {
    valgteNokkeltal[id].retning *= -1;
    const knapp = document.querySelector('.retning-toggle[data-id="' + id + '"]');
    if (valgteNokkeltal[id].retning > 0) {
        knapp.textContent = '\u2191 H\u00f8yere er bedre'; knapp.className = 'retning-toggle hoey';
    } else {
        knapp.textContent = '\u2193 Lavere er bedre'; knapp.className = 'retning-toggle lav';
    }
}

function utfoerRangering() {
    if (!sjekkPremium()) { visPremiumModal(); return; }
    const valgte = Object.entries(valgteNokkeltal).filter(([_, v]) => v.valgt).map(([id]) => id);
    if (valgte.length === 0) { alert('Velg minst \u00e9tt n\u00f8kkeltall.'); return; }
    const vekter = {};
    valgte.forEach(id => { vekter[id] = valgteNokkeltal[id].retning; });
    const sektorV = document.getElementById('rangering-sektor').value;
    let aksjer = tilstand.alleAksjer;
    if (sektorV) aksjer = aksjer.filter(a => a.sektor === sektorV);

    const medData = []; const utenData = [];
    aksjer.forEach(a => {
        if (valgte.every(n => a[n] != null)) medData.push({...a});
        else utenData.push(a);
    });

    if (medData.length === 0) {
        alert('Ingen aksjer har data for alle valgte n\u00f8kkeltall.'); return;
    }

    valgte.forEach(n => {
        const verdier = medData.map(a => a[n]);
        const minV = Math.min(...verdier), maxV = Math.max(...verdier);
        const spenn = maxV !== minV ? maxV - minV : 1;
        medData.forEach(a => {
            let norm = (a[n] - minV) / spenn * 100;
            if (vekter[n] < 0) norm = 100 - norm;
            a['_' + n + '_score'] = Math.round(norm * 10) / 10;
        });
    });
    medData.forEach(a => {
        const total = valgte.reduce((s, n) => s + (a['_' + n + '_score'] || 0), 0);
        a.totalScore = Math.round(total / valgte.length * 10) / 10;
    });
    medData.sort((a, b) => b.totalScore - a.totalScore);
    medData.forEach((a, i) => { a.rang = i + 1; });

    visRangeringResultat(medData, valgte, utenData.length);
}

function visRangeringResultat(aksjer, valgte, ekskludert) {
    const container = document.getElementById('rangering-resultat');
    const info = document.getElementById('rangering-info');
    const thead = document.getElementById('rangering-thead-rad');
    const tbody = document.getElementById('rangering-tbody');
    container.classList.remove('skjult');

    const vektProsent = Math.round(100 / valgte.length);
    info.textContent = aksjer.length + ' aksjer rangert \u2022 ' + valgte.length + ' n\u00f8kkeltall, lik vekting (' + vektProsent + '% hver)' +
        (ekskludert > 0 ? ' \u2022 ' + ekskludert + ' ekskludert pga. manglende data' : '');

    let hdr = '<th>Rang</th><th>Ticker</th><th>Navn</th><th class="tall">Poeng</th>';
    valgte.forEach(id => {
        const d = NOKKELTAL_DEF.find(x => x.id === id);
        hdr += '<th class="tall">' + (d ? d.navn : id) + '</th>';
    });
    thead.innerHTML = hdr;
    tbody.innerHTML = aksjer.map(a => {
        const sc = a.totalScore >= 70 ? 'var(--accent-groenn)' : a.totalScore >= 40 ? 'var(--accent-gul)' : 'var(--accent-roed)';
        const bw = Math.max(a.totalScore, 2);
        // Build score breakdown for title
        const breakdown = valgte.map(id => {
            const d = NOKKELTAL_DEF.find(x => x.id === id);
            return (d ? d.navn : id) + ': ' + (a['_' + id + '_score'] || 0).toFixed(1);
        }).join('\n');
        let r = '<td><strong>#' + a.rang + '</strong></td><td>' + a.ticker.replace('.OL','') +
            '</td><td>' + a.navn + '</td><td class="tall" title="' + breakdown.replace(/"/g, '&quot;') + '">' + formaterTall(a.totalScore, 'score') +
            '<div class="score-bar-container"><div class="score-bar" style="width:' + bw + '%;background:' + sc + '"></div></div></td>';
        valgte.forEach(id => {
            const d = NOKKELTAL_DEF.find(x => x.id === id);
            const scoreVal = a['_' + id + '_score'] != null ? a['_' + id + '_score'].toFixed(1) : '';
            r += '<td class="tall" title="Score: ' + scoreVal + '">' + formaterTall(a[id], d ? d.format : 'ratio') + '</td>';
        });
        return '<tr>' + r + '</tr>';
    }).join('');

    // Show explanation for #1
    if (aksjer.length > 0) {
        visRangeringForklaring(aksjer[0], valgte);
    }
}

function visRangeringForklaring(aksje, valgte) {
    const container = document.getElementById('rangering-forklaring-container');
    if (!container) return;
    let html = '<div class="rangering-forklaring kort">';
    html += '<h3>Hvorfor er ' + aksje.navn + ' #1?</h3>';
    html += '<p class="kort-beskrivelse">Score per n\u00f8kkeltall (0\u2013100), normalisert med min\u2013max-metoden. Lik vekting p\u00e5 alle valgte n\u00f8kkeltall.</p>';
    valgte.forEach(id => {
        const d = NOKKELTAL_DEF.find(x => x.id === id);
        const score = aksje['_' + id + '_score'] || 0;
        const retning = d && d.retning > 0 ? 'H\u00f8yere er bedre' : 'Lavere er bedre';
        const barColor = score >= 70 ? 'var(--accent-groenn)' : score >= 40 ? 'var(--accent-gul)' : 'var(--accent-roed)';
        html += '<div class="forklaring-rad">' +
            '<span class="forklaring-etikett">' + (d ? d.navn : id) + '</span>' +
            '<span class="forklaring-verdi">' + formaterTall(aksje[id], d ? d.format : 'ratio') + '</span>' +
            '<div class="score-bar-container" style="width:120px"><div class="score-bar" style="width:' + Math.max(score, 2) + '%;background:' + barColor + '"></div></div>' +
            '<span class="forklaring-poeng">' + score.toFixed(1) + '</span>' +
            '<span class="forklaring-retning">' + retning + '</span></div>';
    });
    html += '</div>';
    container.innerHTML = html;
}

// ===== SAMMENLIGNING =====
const SAMM_FELTER = [
    { id: 'kurs', navn: 'Kurs', format: 'kurs', retning: 0 },
    { id: 'markedsverdi', navn: 'Markedsverdi', format: 'mrd', retning: 1 },
    { id: 'pe', navn: 'P/E', format: 'ratio', retning: -1 },
    { id: 'forwardPe', navn: 'Forward P/E', format: 'ratio', retning: -1 },
    { id: 'dividendeYield', navn: 'Direkteavkastning', format: 'prosent', retning: 1 },
    { id: 'eps', navn: 'EPS', format: 'kurs', retning: 1 },
    { id: 'roe', navn: 'ROE', format: 'prosent', retning: 1 },
    { id: 'prisPerBok', navn: 'Pris/Bok', format: 'ratio', retning: -1 },
    { id: 'beta', navn: 'Beta', format: 'ratio', retning: -1 },
    { id: 'inntektsVekst', navn: 'Inntektsvekst', format: 'prosent', retning: 1 },
    { id: 'bruttoMargin', navn: 'Bruttomargin', format: 'prosent', retning: 1 },
    { id: 'dividendePerAksje', navn: 'Utbytte/aksje', format: 'kurs', retning: 1 },
    { id: 'utbetalingsgrad', navn: 'Utbetalingsgrad', format: 'prosent', retning: 0 },
    { id: 'exDividendeDato', navn: 'Ex-utbytte dato', format: 'tekst', retning: 0 },
    { id: 'gjeldTilEk', navn: 'Gjeld/EK', format: 'ratio', retning: -1 },
    { id: 'femtiToUkerHoey', navn: '52-ukers h\u00f8y', format: 'kurs', retning: 0 },
    { id: 'femtiToUkerLav', navn: '52-ukers lav', format: 'kurs', retning: 0 },
];

function initSammenligning() {
    const sokInput = document.getElementById('sammenligning-sok');
    let timer;
    sokInput.addEventListener('input', () => {
        clearTimeout(timer);
        timer = setTimeout(() => visSokForslag(sokInput.value), 200);
    });
    sokInput.addEventListener('focus', () => { if (sokInput.value.trim()) visSokForslag(sokInput.value); });
    document.addEventListener('click', e => {
        if (!e.target.closest('.sammenligning-sok-container')) skjulForslag();
    });
    document.getElementById('sammenlign-knapp').addEventListener('click', utfoerSammenligning);
}

function visSokForslag(tekst) {
    const container = document.getElementById('sammenligning-forslag');
    const s = tekst.toLowerCase().trim();
    if (!s) { skjulForslag(); return; }
    const treff = tilstand.alleAksjer.filter(a =>
        !tilstand.sammenligningsListe.includes(a.ticker) &&
        (a.navn.toLowerCase().includes(s) || a.ticker.toLowerCase().includes(s))
    ).slice(0, 8);
    if (!treff.length) { container.classList.add('skjult'); return; }
    container.innerHTML = treff.map(a =>
        '<div class="forslag-item" onclick="velgFraForslag(\'' + a.ticker + '\')">' +
        '<span>' + a.navn + '</span><span class="ticker">' + a.ticker.replace('.OL','') + '</span></div>'
    ).join('');
    container.classList.remove('skjult');
}

function skjulForslag() { document.getElementById('sammenligning-forslag').classList.add('skjult'); }

function velgFraForslag(ticker) {
    toggleSammenligning(ticker);
    document.getElementById('sammenligning-sok').value = '';
    skjulForslag();
}

function oppdaterSammenligningUI() {
    const container = document.getElementById('valgte-aksjer');
    const knapp = document.getElementById('sammenlign-knapp');
    container.innerHTML = tilstand.sammenligningsListe.map(ticker => {
        const a = tilstand.alleAksjer.find(x => x.ticker === ticker);
        return '<div class="chip"><span>' + (a ? a.navn : ticker) +
            '</span><button class="chip-fjern" onclick="toggleSammenligning(\'' + ticker + '\')">&times;</button></div>';
    }).join('');
    knapp.disabled = tilstand.sammenligningsListe.length < 2;
}

function utfoerSammenligning() {
    if (!sjekkPremium()) { visPremiumModal(); return; }
    if (tilstand.sammenligningsListe.length < 2) return;
    const aksjer = tilstand.sammenligningsListe.map(t => tilstand.alleAksjer.find(a => a.ticker === t)).filter(Boolean);
    visSammenligningResultat(aksjer);
}

function visSammenligningResultat(aksjer) {
    const res = document.getElementById('sammenligning-resultat');
    const kort = document.getElementById('sammenligning-kort-container');
    res.classList.remove('skjult');
    const beste = {}, darligste = {};
    SAMM_FELTER.forEach(f => {
        if (f.retning === 0) return;
        const v = aksjer.map(a => ({ ticker: a.ticker, verdi: a[f.id] })).filter(x => x.verdi != null);
        if (v.length < 2) return;
        v.sort((a, b) => a.verdi - b.verdi);
        if (f.retning > 0) { beste[f.id] = v[v.length-1].ticker; darligste[f.id] = v[0].ticker; }
        else { beste[f.id] = v[0].ticker; darligste[f.id] = v[v.length-1].ticker; }
    });
    kort.innerHTML = aksjer.map(a => {
        const rader = SAMM_FELTER.map(f => {
            let kl = '';
            if (beste[f.id] === a.ticker) kl = 'beste-verdi';
            else if (darligste[f.id] === a.ticker) kl = 'darligste-verdi';
            return '<div class="sammenligning-rad"><span class="etikett">' + f.navn +
                '</span><span class="verdi ' + kl + '">' + formaterTall(a[f.id], f.format) + '</span></div>';
        }).join('');
        return '<div class="sammenligning-kort"><div class="sammenligning-kort-header"><h3>' + a.navn +
            '</h3><span class="ticker-label">' + a.ticker.replace('.OL','') + ' \u00B7 ' + a.sektor +
            '</span><div class="kurs-stor">' + formaterTall(a.kurs, 'kurs') + ' NOK</div></div>' + rader + '</div>';
    }).join('');

    document.getElementById('anbefaling-container').innerHTML = lagAnbefaling(aksjer, beste, darligste);
}

// ===== ANBEFALINGSMOTOR =====
function lagAnbefaling(aksjer, beste, darligste) {
    if (aksjer.length < 2) return '';

    const scoreFelter = SAMM_FELTER.filter(f => f.retning !== 0);

    const poeng = aksjer.map(a => {
        let antallBest = 0, antallDarligst = 0;
        const styrker = [], svakheter = [];
        scoreFelter.forEach(f => {
            if (a[f.id] == null) return;
            if (beste[f.id] === a.ticker) {
                antallBest++;
                styrker.push({ felt: f, verdi: a[f.id] });
            }
            if (darligste[f.id] === a.ticker) {
                antallDarligst++;
                svakheter.push({ felt: f, verdi: a[f.id] });
            }
        });
        return { aksje: a, antallBest, antallDarligst, styrker, svakheter, score: antallBest - antallDarligst };
    });

    poeng.sort((a, b) => b.score - a.score);
    const vinner = poeng[0];

    function fmtV(felt, verdi) {
        return formaterTall(verdi, felt.format);
    }

    let html = '<div class="anbefaling-boks">';
    html += '<h3>Analyse og anbefaling</h3>';

    html += '<div class="anbefaling-vinner">' + vinner.aksje.navn + ' scorer best totalt (' +
        vinner.antallBest + ' av ' + scoreFelter.length + ' n\u00f8kkeltall med best verdi)</div>';

    poeng.forEach(p => {
        html += '<div class="anbefaling-aksje">';
        html += '<h4>' + p.aksje.navn + ' (' + p.aksje.ticker.replace('.OL','') + ')</h4>';

        if (p.styrker.length > 0) {
            p.styrker.forEach(s => {
                const retTekst = s.felt.retning > 0 ? 'h\u00f8yest' : 'lavest';
                html += '<div class="anbefaling-punkt styrke">Best p\u00e5 ' + s.felt.navn.toLowerCase() +
                    ': ' + fmtV(s.felt, s.verdi) + ' (' + retTekst + ' er best)</div>';
            });
        }
        if (p.svakheter.length > 0) {
            p.svakheter.forEach(s => {
                const retTekst = s.felt.retning > 0 ? 'lavest' : 'h\u00f8yest';
                html += '<div class="anbefaling-punkt svakhet">Svakest p\u00e5 ' + s.felt.navn.toLowerCase() +
                    ': ' + fmtV(s.felt, s.verdi) + ' (' + retTekst + ' blant de valgte)</div>';
            });
        }
        if (p.styrker.length === 0 && p.svakheter.length === 0) {
            html += '<div class="anbefaling-punkt">Midt p\u00e5 treet p\u00e5 de fleste n\u00f8kkeltall</div>';
        }
        html += '</div>';
    });

    html += '<div class="anbefaling-tekst" style="margin-top:16px;border-top:1px solid var(--border-color);padding-top:16px;">';
    if (vinner.antallBest > vinner.antallDarligst) {
        const hovedStyrker = vinner.styrker.slice(0, 3).map(s => s.felt.navn.toLowerCase()).join(', ');
        html += '<strong>Konklusjon:</strong> Basert p\u00e5 n\u00f8kkeltallene er <strong>' + vinner.aksje.navn +
            '</strong> det sterkeste valget, spesielt innen ' + hovedStyrker + '. ';
    } else {
        html += '<strong>Konklusjon:</strong> Aksjene er relativt jevne. <strong>' + vinner.aksje.navn +
            '</strong> har en liten fordel totalt sett. ';
    }

    const medUtbytte = aksjer.filter(a => a.dividendeYield != null && a.dividendeYield > 0);
    if (medUtbytte.length > 0) {
        const besteUtbytte = medUtbytte.reduce((a, b) => (a.dividendeYield || 0) > (b.dividendeYield || 0) ? a : b);
        html += 'For utbytteinvestorer er <strong>' + besteUtbytte.navn +
            '</strong> mest interessant med ' + formaterTall(besteUtbytte.dividendeYield, 'prosent') + ' dividendegrad';
        if (besteUtbytte.dividendePerAksje) {
            html += ' (' + formaterTall(besteUtbytte.dividendePerAksje, 'kurs') + ' NOK per aksje)';
        }
        html += '. ';
    }

    const medBeta = aksjer.filter(a => a.beta != null);
    if (medBeta.length >= 2) {
        const lavBeta = medBeta.reduce((a, b) => a.beta < b.beta ? a : b);
        const hoyBeta = medBeta.reduce((a, b) => a.beta > b.beta ? a : b);
        if (lavBeta.ticker !== hoyBeta.ticker) {
            html += 'Risikomessig er <strong>' + lavBeta.navn + '</strong> (beta ' +
                formaterTall(lavBeta.beta, 'ratio') + ') mer stabil enn <strong>' + hoyBeta.navn +
                '</strong> (beta ' + formaterTall(hoyBeta.beta, 'ratio') + ').';
        }
    }

    html += '</div></div>';
    return html;
}

// ===== N\u00d8KKELTALL-FORKLARINGER =====
const FORKLARINGER = [
    { tittel: 'P/E (Pris/Fortjeneste)', ikon: '\ud83d\udcca', beskrivelse: 'Pris delt p\u00e5 fortjeneste per aksje. Viser hvor mange \u00e5r det tar \u00e5 \u00abtjene inn\u00bb aksjekursen med dagens overskudd. En P/E p\u00e5 15 betyr at du betaler 15 kr for hver krone selskapet tjener.', hint: 'Lavere er ofte bedre', hintType: 'lav' },
    { tittel: 'Forward P/E', ikon: '\ud83d\udd2e', beskrivelse: 'Samme som P/E, men bruker analytikernes forventede fremtidige fortjeneste i stedet for historisk. Nyttig for \u00e5 se om markedet forventer vekst eller nedgang.', hint: 'Lavere er ofte bedre', hintType: 'lav' },
    { tittel: 'Direkteavkastning', ikon: '\ud83d\udcb0', beskrivelse: 'Hvor mye utbytte du f\u00e5r i prosent av aksjekursen. Hvis en aksje koster 100 kr og betaler 5 kr i utbytte, er direkteavkastningen 5%. H\u00f8yere betyr mer penger tilbake til deg.', hint: 'H\u00f8yere er bedre', hintType: 'hoey' },
    { tittel: 'Utbytte per aksje', ikon: '\ud83e\ude99', beskrivelse: 'Hvor mange kroner selskapet betaler i utbytte per aksje per \u00e5r. Dette er den faktiske utbetalingen du mottar som aksjon\u00e6r.', hint: 'H\u00f8yere er bedre', hintType: 'hoey' },
    { tittel: 'Utbetalingsgrad', ikon: '\ud83e\udd67', beskrivelse: 'Hvor stor andel av overskuddet som betales ut som utbytte. 50% betyr at halvparten av overskuddet g\u00e5r til aksjon\u00e6rene. For h\u00f8y (over 80-90%) kan tyde p\u00e5 at utbyttet ikke er b\u00e6rekraftig.', hint: 'Moderat er best (30-70%)', hintType: 'noytral' },
    { tittel: 'EPS (Fortjeneste per aksje)', ikon: '\ud83d\udcc8', beskrivelse: 'Hvor mye overskudd selskapet genererer per aksje du eier. H\u00f8yere EPS betyr at selskapet er mer l\u00f8nnsomt per aksje.', hint: 'H\u00f8yere er bedre', hintType: 'hoey' },
    { tittel: 'ROE (Egenkapitalavkastning)', ikon: '\ud83c\udfe6', beskrivelse: 'M\u00e5ler hvor flinke selskapet er til \u00e5 tjene penger p\u00e5 egenkapitalen (pengene de har). En ROE p\u00e5 15% betyr at selskapet tjener 15 \u00f8re for hver krone i egenkapital.', hint: 'H\u00f8yere er bedre (over 10%)', hintType: 'hoey' },
    { tittel: 'P/B (Pris/Bok)', ikon: '\ud83d\udcd5', beskrivelse: 'Aksjekursen delt p\u00e5 bokf\u00f8rt verdi per aksje. Under 1 kan bety at aksjen er billig i forhold til eiendelene. Over 3 kan bety at markedet har h\u00f8ye forventninger.', hint: 'Lavere er ofte bedre', hintType: 'lav' },
    { tittel: 'Beta', ikon: '\ud83c\udfa2', beskrivelse: 'M\u00e5ler hvor mye aksjen svinger sammenlignet med markedet. Beta 1.0 = svinger like mye som markedet. Over 1 = mer volatil. Under 1 = mer stabil. H\u00f8y beta betyr h\u00f8yere risiko, men ogs\u00e5 potensielt h\u00f8yere avkastning.', hint: 'Lavere er tryggere', hintType: 'lav' },
    { tittel: 'Markedsverdi', ikon: '\ud83c\udfe2', beskrivelse: 'Samlet verdi av alle utst\u00e5ende aksjer i selskapet. Store selskaper (over 10 mrd) er typisk tryggere og mer likvide enn sm\u00e5.', hint: 'Avhenger av strategi', hintType: 'noytral' },
    { tittel: 'Inntektsvekst', ikon: '\ud83d\ude80', beskrivelse: 'Hvor mye selskapets inntekter har vokst det siste \u00e5ret i prosent. Positiv vekst betyr at selskapet selger mer enn f\u00f8r.', hint: 'Positiv vekst er bra', hintType: 'hoey' },
    { tittel: 'Bruttomargin', ikon: '\u2702\ufe0f', beskrivelse: 'Hvor mye selskapet sitter igjen med etter varekostnader, i prosent av inntektene. H\u00f8yere margin betyr bedre l\u00f8nnsomhet p\u00e5 det de selger.', hint: 'H\u00f8yere er bedre', hintType: 'hoey' },
    { tittel: 'Gjeld/EK', ikon: '\u2696\ufe0f', beskrivelse: 'Gjeld delt p\u00e5 egenkapital. Viser hvor mye selskapet er bel\u00e5nt. En verdi p\u00e5 1 betyr like mye gjeld som egenkapital. Over 2 kan tyde p\u00e5 h\u00f8y risiko.', hint: 'Lavere er tryggere', hintType: 'lav' },
    { tittel: 'EBITDA', ikon: '\u2699\ufe0f', beskrivelse: 'Driftsresultat f\u00f8r renter, skatt og avskrivninger. Viser den underliggende l\u00f8nnsomheten i driften, uten at finansiering og regnskapsregler p\u00e5virker. Nyttig for \u00e5 sammenligne selskaper.', hint: 'H\u00f8yere er bedre', hintType: 'hoey' },
];

function initForklaringer() {
    const grid = document.getElementById('forklaring-grid');
    grid.innerHTML = FORKLARINGER.map(f =>
        '<div class="forklaring-kort">' +
        '<h3><span class="ikon">' + f.ikon + '</span> ' + f.tittel + '</h3>' +
        '<p>' + f.beskrivelse + '</p>' +
        '<span class="forklaring-hint ' + f.hintType + '">' + f.hint + '</span>' +
        '</div>'
    ).join('');
}

// ===== ENDRINGSDETEKSJON =====
function detekterEndringer() {
    const forrigeRaw = localStorage.getItem('forrigeAksjedata');
    if (forrigeRaw) {
        try {
            const forrige = JSON.parse(forrigeRaw);
            const forrigeMap = {};
            forrige.forEach(a => { forrigeMap[a.ticker] = a.kurs; });
            tilstand.alleAksjer.forEach(a => {
                if (forrigeMap[a.ticker] != null && a.kurs != null && forrigeMap[a.ticker] !== a.kurs) {
                    a._endret = true;
                    a._forrigeKurs = forrigeMap[a.ticker];
                }
            });
        } catch (e) { /* ignorer */ }
    }
    localStorage.setItem('forrigeAksjedata', JSON.stringify(tilstand.alleAksjer.map(a => ({ ticker: a.ticker, kurs: a.kurs }))));
}

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
    // Navigasjon
    document.querySelectorAll('.tab-knapp').forEach(k => {
        k.addEventListener('click', () => byttTab(k.dataset.tab));
    });

    // Hero-knapper
    const heroStartBtn = document.getElementById('hero-start-knapp');
    if (heroStartBtn) heroStartBtn.addEventListener('click', () => byttTab('oversikt'));
    const heroMetodikkBtn = document.getElementById('hero-metodikk-knapp');
    if (heroMetodikkBtn) heroMetodikkBtn.addEventListener('click', () => byttTab('nokkeltal'));

    // Sektorer
    ['sektor-filter', 'rangering-sektor'].forEach(id => {
        const el = document.getElementById(id);
        SEKTORER.forEach(s => {
            const opt = document.createElement('option');
            opt.value = s; opt.textContent = s; el.appendChild(opt);
        });
    });

    // Sektor-filter
    document.getElementById('sektor-filter').addEventListener('change', (e) => {
        tilstand.filter.sektor = e.target.value;
        appliserFilter();
    });

    // Søk
    let debounce;
    document.getElementById('sok-input').addEventListener('input', (e) => {
        clearTimeout(debounce);
        debounce = setTimeout(() => {
            tilstand.filter.soketekst = e.target.value.toLowerCase().trim();
            appliserFilter();
        }, 200);
    });

    // Hurtigfiltre
    document.querySelectorAll('.hurtigfilter-knapp').forEach(k => {
        k.addEventListener('click', () => toggleHurtigfilter(k.dataset.id));
    });

    // Range-filter
    initRangeFilter();

    // Kolonne-velger
    initKolonneVelger();

    // Lagrede filter
    initLagredeFilter();
    const lagreFilterKnapp = document.getElementById('lagre-filter-knapp');
    if (lagreFilterKnapp) lagreFilterKnapp.addEventListener('click', lagreNaaverendeFilter);
    const lagredeFilterSelect = document.getElementById('lagrede-filter-select');
    if (lagredeFilterSelect) lagredeFilterSelect.addEventListener('change', (e) => lastLagretFilter(e.target.value));

    // Endringsdeteksjon
    detekterEndringer();

    // Tabell
    renderTabellHeader();
    appliserFilter();

    // Rangering + Sammenligning + Forklaringer
    initRangering();
    initSammenligning();
    initForklaringer();

    // Premium
    oppdaterPremiumUI();
    const premiumModal = document.getElementById('premium-modal');
    if (premiumModal) {
        premiumModal.addEventListener('click', (e) => { if (e.target.id === 'premium-modal') lukkPremiumModal(); });
        premiumModal.querySelectorAll('[data-lukk-modal]').forEach(btn => btn.addEventListener('click', lukkPremiumModal));
    }
    const devToggle = document.getElementById('premium-dev-toggle');
    if (devToggle) devToggle.addEventListener('click', togglePremium);
});
