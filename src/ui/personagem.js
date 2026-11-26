import { textoCuraComida } from '../motor/comidas.js';
import { TRIPULANTES } from '../dados/tripulacao.js';
import { SLOTS, TIPOS_ITEM, RARIDADES_ITEM, BASES, slotsDoTipo, COMIDAS, grauItem, BAU } from '../dados/itens.js';
import { SETS, GRAUS_BAU, ITENS_DO_BAU, nomeIlhaBau, rotuloBau, ordenarBaus } from '../dados/sets.js';
import { berries, berriesHtml } from './formato.js';
import { ESTRELAS_MAX, CUSTO_ESTRELA, FRAGMENTOS_DUPLICATA, BONUS_ESTRELA } from '../dados/gacha.js';
import { TAMANHO_PARTY } from '../dados/config.js';
import { statsEfetivos } from '../motor/habilidades.js';
import { PODER_EQUIP } from '../dados/balanceamento.js';
import { itemPorUid, ondeEquipado, podeUsarItem, poderItem } from '../motor/itens.js';
import { nomeItem, iconeItem, textoAtributos, obterSetDoItem } from './ficha.js';
import { num, estrelasHtml } from './formato.js';

import { temArteHeroi, arteHeroi, FOCO_CARD, idArteBase } from '../dados/cards_herois.js';
const arte = (id) => (temArteHeroi(id) ? arteHeroi(id) : TRIPULANTES[id].retrato);
const mini = (id) => TRIPULANTES[id].retrato;
const ICONE_BAU = `assets/equip/bau_${Object.keys(SETS)[0]}.png`;
const ICONE_COMIDA = `assets/equip/${Object.values(COMIDAS)[0].sprite}.png`;
const iconeTipo = (tipo) => `assets/equip/${TIPOS_ITEM[tipo].icone}.png`;

export function criarPersonagem(acoes) {
  const raiz = document.getElementById('personagem');
  let aberta = false;
  let aba = 'personagens';
  let filtro = 'tudo';
  let usaveis = false;
  let busca = '';
  let sel = null;
  let ultimo = null;
  let assinatura = '';
  let aviso = '';

  raiz.addEventListener('click', (e) => {
    if (e.target === raiz || e.target.closest('[data-fechar]')) return fechar();
    const d = e.target.closest('[data-aba],[data-sel],[data-filtro],[data-vestir],[data-despir],[data-escalar],[data-tirar],[data-evoluir],[data-ficha],[data-forja],[data-melhores],[data-bau],[data-preferir],[data-comprar],[data-limite],[data-nav],[data-slot-porao],[data-abrir-todos]');
    if (!d) return;
    const ds = d.dataset;
    aviso = '';
    if (ds.aba) aba = ds.aba;
    else if (ds.sel) sel = ds.sel;
    else if (ds.nav) sel = vizinho(Number(ds.nav));
    else if (ds.filtro) filtro = ds.filtro;
    else if (ds.vestir) {
      if (!ultimo.tripulantes[sel]?.obtido) aviso = 'Ative o personagem primeiro.';
      else {
        const it = itemPorUid(ultimo, Number(ds.vestir));
        if (it && !podeUsarItem(ultimo, sel, it)) aviso = `Requer nível ${it.nivelReq}.`;
        else acoes.equipar(sel, Number(ds.vestir));
      }
    } else if (ds.despir) acoes.desequipar(sel, ds.despir);
    else if (ds.escalar) {
      if (acoes.escalar(sel) === false) aviso = 'Sem vaga em campo (tire alguém antes) ou herói em expedição.';
    } else if (ds.tirar) acoes.tirar(sel);
    else if (ds.evoluir) acoes.evoluir?.(sel);
    else if (ds.melhores !== undefined) {
      aviso = ultimo.tripulantes[sel]?.obtido ? equiparMelhores() : 'Ative o personagem primeiro.';
    } else if (ds.ficha) { fechar(); return acoes.ficha(sel); }
    else if (ds.slotPorao !== undefined) {
      if (acoes.abrirPorao?.()) { fechar(); return; }
      aviso = 'Expanda mais espaços no Porão de Carga do Navio (Cabine Nv 6).';
    } else if (ds.abrirTodos !== undefined) {
      if (acoes.mostrarRevealTodosBaus) {
        const chaves = ordenarBaus(Object.entries(ultimo.baus ?? {}).filter(([, q]) => q > 0)).map(([c]) => c);
        const r = acoes.mostrarRevealTodosBaus(chaves, MAX_ABRIR);
        if (r?.cheio && !r.itens?.length) aviso = 'Inventário cheio! Expanda espaços no Porão de Carga do Navio.';
      } else {
        aviso = abrirTodosBaus();
      }
    } else if (ds.bau) {
      if (acoes.mostrarRevealBau) {
        const qtd = e.shiftKey ? Math.min(MAX_ABRIR, ultimo.baus?.[ds.bau] ?? 1) : 1;
        const r = acoes.mostrarRevealBau(ds.bau, qtd);
        if (r?.cheio && !r.itens?.length) aviso = 'Inventário cheio! Expanda espaços no Porão de Carga do Navio.';
      } else {
        aviso = abrirBaus(ds.bau, e.shiftKey);
      }
    }
    else if (ds.preferir) acoes.preferirComida(ds.preferir);
    else if (ds.comprar) { if (acoes.comprarComida(ds.comprar, 10) === false) aviso = 'Berries insuficientes.'; }
    else if (ds.limite) acoes.limiteComida(Number(ds.limite));
    else if (ds.forja !== undefined) { fechar(); return acoes.forja(); }
    redesenhar();
  });
  raiz.addEventListener('change', (e) => {
    if (e.target.matches('[data-usaveis]')) { usaveis = e.target.checked; redesenhar(); }
  });
  raiz.addEventListener('input', (e) => {
    if (!e.target.matches('[data-busca]')) return;
    busca = e.target.value.toLowerCase();
    const grade = raiz.querySelector('.pg-grade');
    if (grade && (aba === 'personagens' || !['baus', 'comidas'].includes(filtro))) grade.innerHTML = aba === 'personagens' ? gradePersonagens(ultimo) : gradeItens(ultimo);
  });

  const contarObtidos = (estado) => Object.values(estado.tripulantes).filter((x) => x.obtido).length;
  const montarAssinatura = (estado) => {
    const t = estado.tripulantes[sel];
    return [aba, filtro, usaveis, sel, t?.obtido, t?.nivel, t?.estrelas, JSON.stringify(t?.equip), estado.party.join(), t?.fragmentos,
      contarObtidos(estado), estado.inventario.length, estado.bauCapacidade ?? BAU.inicial, estado.inventario.map((i) => i.uid).join(), JSON.stringify(estado.baus),
      JSON.stringify(estado.comidas), estado.comidaAuto, estado.comidaPreferida, filtro === 'comidas' ? Math.floor(estado.berries) : 0].join('|');
  };

  function vizinho(passo) {
    const ordem = (id) => (ultimo.party.includes(id) ? 0 : 1);
    const lista = Object.keys(TRIPULANTES).filter((id) => ultimo.tripulantes[id]?.obtido)
      .sort((a, b) => ordem(a) - ordem(b) || (ultimo.tripulantes[b].nivel ?? 0) - (ultimo.tripulantes[a].nivel ?? 0));
    if (!lista.length) return sel;
    const i = lista.indexOf(sel);
    return lista[(i + passo + lista.length) % lista.length];
  }
  document.addEventListener('keydown', (e) => {
    if (!aberta || !['ArrowLeft', 'ArrowRight'].includes(e.key) || e.target.closest?.('input,textarea')) return;
    e.preventDefault();
    sel = vizinho(e.key === 'ArrowRight' ? 1 : -1);
    aviso = '';
    redesenhar();
  });

  function abrir(estado, abaInicial = 'personagens', filtroInicial = null) {
    aberta = true;
    raiz.hidden = false;
    aba = abaInicial;
    if (filtroInicial) filtro = filtroInicial;
    if (!sel || !estado.tripulantes[sel]?.obtido) sel = estado.party[0];
    redesenhar(estado);
  }
  let fechar = () => { aberta = false; raiz.hidden = true; };
  const alternar = (estado, a) => (aberta ? fechar() : abrir(estado, a));

  function atualizar(estado) {
    ultimo = estado;
    if (!aberta) return;
    if (montarAssinatura(estado) !== assinatura) redesenhar(estado);
  }

  function redesenhar(estado = ultimo) {
    ultimo = estado;
    if (!aberta || !estado) return;
    assinatura = montarAssinatura(estado);
    const foco = document.activeElement?.matches?.('[data-busca]');
    raiz.innerHTML = `<section class="pg-janela" role="dialog" aria-modal="true" aria-label="Personagem">
      <header class="pg-titulo"><div class="pg-nav"><button type="button" class="pg-seta" data-nav="-1" aria-label="Personagem anterior" title="Anterior (←)">‹</button><span>${TRIPULANTES[sel].nome.toUpperCase()}</span><button type="button" class="pg-seta" data-nav="1" aria-label="Próximo personagem" title="Próximo (→)">›</button></div><button type="button" class="pg-x" data-fechar aria-label="Fechar">✕</button></header>
      <div class="pg-corpo">${esquerda(estado)}${direita(estado)}</div></section>`;
    if (foco) { const b = raiz.querySelector('[data-busca]'); b.focus(); b.setSelectionRange(b.value.length, b.value.length); }
  }

  function esquerda(estado) {
    const def = TRIPULANTES[sel];
    const t = estado.tripulantes[sel];
    const s = statsEfetivos(estado, sel);
    const parte = (total, frac) => (PODER_EQUIP.ligado ? `: herói ${num(Math.round(total * (1 - frac)))} + equipamento ${num(Math.round(total * frac))}` : '');
    const linhas = [
      ['⚔', num(Math.round(s.atk)), `Ataque${parte(s.atk, s.parteEquip.atk)}`],
      ['❤', num(s.hpMax), `Vida máxima${parte(s.hpMax, s.parteEquip.hp)}`],
      ['✦', `${Math.round(s.crit * 100)}%`, 'Chance de crítico'],
      ['✸', `${s.critMult.toFixed(1)}x`, 'Dano crítico'],
      ['⏱', `${s.intervalo.toFixed(2)}s`, 'Intervalo de ataque'],
      ['➶', def.alcance ?? 1, 'Alcance'],
    ].map(([i, v, tt]) => `<li title="${tt}"><i>${i}</i>${v}</li>`).join('');
    const slots = Object.entries(SLOTS).map(([slot, ds]) => {
      const it = itemPorUid(estado, t.equip?.[slot]);
      if (!it) return `<button class="pg-slot vazio" title="${ds.nome} (vazio)"><img src="${iconeTipo(ds.tipo)}" alt=""></button>`;
      const r = RARIDADES_ITEM[it.raridade];
      return `<button class="pg-slot" style="--rar:${r.cor}" data-despir="${slot}"><img src="${iconeItem(it)}" alt="">${it.refino ? `<b>+${it.refino}</b>` : ''}</button>`;
    }).join('');
    const est = estrelasHtml(t.estrelas, ESTRELAS_MAX ?? 5);
    const fragQtd = t.fragmentos ?? 0;
    const fragProx = t.estrelas >= ESTRELAS_MAX ? null : CUSTO_ESTRELA[(t.estrelas || 1) + 1];
    const fragPct = fragProx ? Math.min(100, (fragQtd / fragProx) * 100) : 100;
    const pronto = fragProx && fragQtd >= fragProx;
    const F = FRAGMENTOS_DUPLICATA;
    const info = `<span class="pg-frag-info" tabindex="0" aria-label="Como conseguir fragmentos">i
      <span class="pg-card-info" role="tooltip">
        <b class="pci-tit">Fragmentos</b>
        <span class="pci-sub">Herói repetido no gacha</span>
        <span class="pci-rar"><em class="r">R <b>${F.R}</b></em><em class="sr">SR <b>${F.SR}</b></em><em class="ssr">SSR <b>${F.SSR}</b></em></span>
        <span class="pci-sub">Ruínas Antigas · expedição 24 h</span>
        <span class="pci-lin"><b>+2</b> do herói enviado</span>
        <span class="pci-sep"></span>
        <b class="pci-tit">Cada estrela</b>
        <span class="pci-lin"><b>+${BONUS_ESTRELA * 100}%</b> ATK e HP <small>(acumula · 5★ ≈ ${((1 + BONUS_ESTRELA) ** 4).toFixed(1)}x)</small></span>
        <span class="pci-lin"><b>+1</b> ponto de talento</span>
      </span></span>`;
    const frag = !t.obtido ? '' : `<div class="pg-frag" title="${fragProx ? 'Fragmentos vêm de repetidos no gacha e das Ruínas Antigas' : 'Estrelas no máximo'}">
        <span class="pg-frag-barra"><i style="width:${fragPct}%"></i></span>
        <small>${fragProx ? `<b>${num(fragQtd)}/${fragProx}</b> para ${t.estrelas + 1}★` : `<b>${num(fragQtd)}</b> fragmentos · máx`}${info}</small>
      </div>${pronto ? `
      <button type="button" class="pg-frag-btn" data-evoluir="1" title="Gasta ${fragProx} fragmentos">Evoluir ${t.estrelas + 1}★</button>` : ''}`;
    const emCampo = estado.party.includes(sel);
    const botao = emCampo
      ? `<button type="button" class="pg-btn" data-tirar="1" ${estado.party.length > 1 ? '' : 'disabled title="Precisa ficar pelo menos 1 em campo"'}>Tirar de campo</button>`
      : `<button type="button" class="pg-btn ouro" data-escalar="1" title="${estado.party.length >= TAMANHO_PARTY ? 'Troca com o último da party' : ''}">Escalar</button>`;
    const [fx, fy] = FOCO_CARD[idArteBase(sel)] ?? [50, 20];
    const fyArte = Math.max(8, Math.min(45, fy));
    const posArte = temArteHeroi(sel) ? `;background-position:${fx}% ${fyArte}%` : ';background-position:center';
    return `<aside class="pg-esq">
      <div class="pg-arte rar-${def.raridade ?? 'R'}" style="background-image:url('${arte(sel)}')${posArte}"><span class="pg-nv">Nv ${t.nivel}</span>${emCampo ? '<span class="pg-campo">EM CAMPO</span>' : (!t.obtido ? '<span class="pg-bloq-tag">BLOQUEADO</span>' : '')}</div>
      <div class="pg-info">
        <ul class="pg-stats">${linhas}</ul>
        <div class="pg-dir"><button type="button" class="pg-traje pg-traje-melhores" data-melhores title="Veste em ${TRIPULANTES[sel].curto} a peça mais forte livre de cada espaço">Equipar melhores</button><div class="pg-slots">${slots}</div></div>
      </div>
      <div class="pg-rodape"><div class="pg-estrelas">${est}${frag}</div>${botao}</div>
    </aside>`;
  }

  function direita(estado) {
    const ab = (id, txt) => `<button type="button" class="${aba === id ? 'ativo' : ''}" data-aba="${id}">${txt}</button>`;
    let conteudo;
    if (aba === 'trajes') {
      conteudo = '<div class="pg-embreve"><span>!</span><p>Trajes <b>em breve</b>.</p></div>';
    } else if (aba === 'equipamentos') {
      const filtros = [['tudo', 'TUDO', 'Tudo'], ...Object.keys(TIPOS_ITEM).map((k) => [k, `<img src="${iconeTipo(k)}" alt="">`, TIPOS_ITEM[k].nome]),
        ['baus', `<img src="${ICONE_BAU}" alt="">`, 'Baús'], ['comidas', `<img src="${ICONE_COMIDA}" alt="">`, 'Comidas']]
        .map(([k, html, nome]) => `<button type="button" class="${filtro === k ? 'ativo' : ''}${k === 'baus' ? ' sep' : ''}" data-filtro="${k}" title="${nome}">${html}</button>`).join('');
      const ehEquip = !['baus', 'comidas'].includes(filtro);
      const extra = ehEquip
        ? ''
        : filtro === 'comidas' ? limitesComida(estado)
          : `<span class="pg-dica-filtro">Shift+clique abre até ${MAX_ABRIR}</span><button type="button" class="pg-abrir-todos" data-abrir-todos ${Object.values(estado.baus ?? {}).some((q) => q > 0) ? '' : 'disabled'} title="Abre até ${MAX_ABRIR} baús de uma vez">Abrir todos (até ${MAX_ABRIR})</button>`;
      const grade = filtro === 'baus' ? gradeBaus(estado) : filtro === 'comidas' ? gradeComidas(estado) : gradeItens(estado);
      conteudo = `<div class="pg-filtros">${filtros}${extra}</div>
        <div class="pg-grade itens">${grade}</div>
        <div class="pg-inv-rodape">${aviso ? `<span class="pg-aviso">${aviso}</span>` : ''}<span>${estado.inventario.length}/${estado.bauCapacidade ?? '?'}</span>
          <span class="pg-berries">${berriesHtml(estado.berries)}</span><button type="button" data-forja>Forja</button></div>`;
    } else {
      conteudo = `<div class="pg-grade herois">${gradePersonagens(estado)}</div>`;
    }
    return `<div class="pg-dir-painel">
      <nav class="pg-abas">${ab('personagens', 'PERSONAGENS')}${ab('equipamentos', 'EQUIPAMENTOS')}${ab('trajes', 'TRAJES')}
        <input class="pg-busca" data-busca placeholder="🔍" value="${busca}" ${aba === 'trajes' ? 'hidden' : ''}></nav>
      <div class="pg-conteudo">${conteudo}</div></div>`;
  }

  function gradePersonagens(estado) {
    const ordem = (id) => (estado.party.includes(id) ? 0 : estado.tripulantes[id].obtido ? 1 : 2);
    return Object.keys(TRIPULANTES)
      .filter((id) => !busca || TRIPULANTES[id].nome.toLowerCase().includes(busca))
      .sort((a, b) => ordem(a) - ordem(b) || (estado.tripulantes[b].nivel ?? 0) - (estado.tripulantes[a].nivel ?? 0))
      .map((id) => {
        const t = estado.tripulantes[id];
        const cls = [id === sel && 'sel', !t.obtido && 'bloq', estado.party.includes(id) && 'campo'].filter(Boolean).join(' ');
        const podeClicar = t.obtido;
        const nomeAcessivel = `${TRIPULANTES[id].nome}, ${t.obtido ? `nível ${t.nivel}` : 'bloqueado'}`;
        const badge = t.obtido ? `<span class="nv">${t.nivel}</span>` : '';
        return `<button type="button" class="pg-heroi ${cls}" ${podeClicar ? `data-sel="${id}"` : 'disabled'} aria-label="${nomeAcessivel}" title="${TRIPULANTES[id].nome}${t.obtido ? '' : ' (não obtido)'}">
          <img src="${mini(id)}" alt="" loading="lazy" decoding="async">${badge}</button>`;
      }).join('');
  }

  function gradeItens(estado) {
    const itens = estado.inventario.filter((it) => {
      const tipo = BASES[it.base]?.tipo;
      if (filtro !== 'tudo' && tipo !== filtro) return false;
      if (usaveis && !podeUsarItem(estado, sel, it)) return false;
      return !busca || nomeItem(it).toLowerCase().includes(busca);
    });
    const cel = itens.map((it) => {
      const r = RARIDADES_ITEM[it.raridade];
      const [dono] = ondeEquipado(estado, it.uid);
      const ok = podeUsarItem(estado, sel, it);
      return `<button class="pg-item${ok ? '' : ' nao'}" style="--rar:${r.cor}" data-vestir="${it.uid}">
        <img src="${iconeItem(it)}" alt="">${it.refino ? `<b>+${it.refino}</b>` : ''}${dono ? `<img class="dono" src="${mini(dono)}" alt="">` : ''}</button>`;
    });
    if (filtro === 'tudo' && !usaveis && !busca) {
      const cap = estado.bauCapacidade ?? BAU.inicial;
      const total = Math.max(BAU.maximo, cap, cel.length);
      const vazios = Math.max(0, cap - cel.length);
      const trancados = Math.max(0, total - Math.max(cap, cel.length));
      return cel.join('')
        + '<div class="pg-item vazio"></div>'.repeat(vazios)
        + '<button type="button" class="pg-item bloq-slot" data-slot-porao title="Espaço trancado — expanda no Porão de Carga do Navio"><img class="pg-lock-ico" src="assets/ui/ui_pg_lock.png" alt=""></button>'.repeat(trancados);
    }
    const vazios = Math.max(0, 24 - cel.length);
    return cel.join('') + '<div class="pg-item vazio"></div>'.repeat(vazios);
  }

  function gradeBaus(estado) {
    const cel = ordenarBaus(Object.entries(estado.baus ?? {}).filter(([, q]) => q > 0)).map(([chave, q]) => {
      const [set, grau] = chave.split('|');
      const titulo = `${rotuloBau(set, grau)} · Clique para abrir (Shift+clique abre até ${MAX_ABRIR})`;
      return `<button class="pg-item" style="--rar:${GRAUS_BAU[grau]?.cor}" data-bau="${chave}" title="${titulo}"><img src="assets/equip/bau_${set}.png" alt=""><b>${num(q)}</b></button>`;
    });
    if (!cel.length) return '<p class="pg-vazio">Nenhum baú. Os monstros de cada ilha deixam cair o baú daquela ilha (separados apenas por raridade); os chefes sempre deixam.</p>';
    return cel.join('') + '<div class="pg-item vazio"></div>'.repeat(Math.max(0, 48 - cel.length));
  }
  const MAX_ABRIR = 50;
  function abrirTodosBaus() {
    const saiu = [];
    for (const chave of Object.keys(ultimo.baus ?? {})) {
      while ((ultimo.baus[chave] ?? 0) > 0 && saiu.length < MAX_ABRIR) {
        const r = acoes.abrirBau(chave);
        if (!r || r.cheio) return r?.cheio ? `Porão cheio${saiu.length ? ` (saíram ${saiu.length})` : ''}.` : resumoAbertos(saiu);
        saiu.push(r.item);
      }
    }
    return resumoAbertos(saiu);
  }
  function resumoAbertos(saiu) {
    if (!saiu.length) return '';
    if (saiu.length === 1) return `Saiu: ${nomeItem(saiu[0])} (${RARIDADES_ITEM[saiu[0].raridade].nome}).`;
    return `Saíram ${saiu.length} itens — veja em Tudo.`;
  }
  function abrirBaus(chave, todos) {
    const n = todos ? Math.min(MAX_ABRIR, ultimo.baus?.[chave] ?? 0) : 1;
    const saiu = [];
    for (let i = 0; i < n; i++) {
      const r = acoes.abrirBau(chave);
      if (!r || r.cheio) { if (r?.cheio) return `Baú de itens cheio${saiu.length ? ` (saíram ${saiu.length})` : ''}.`; break; }
      saiu.push(r.item);
    }
    if (!saiu.length) return '';
    if (saiu.length === 1) return `Saiu: ${nomeItem(saiu[0])} (${RARIDADES_ITEM[saiu[0].raridade].nome}).`;
    return `Saíram ${saiu.length} itens — veja em Tudo.`;
  }
  function limitesComida(estado) {
    const lim = estado.comidaAuto ?? 0.5;
    return `<span class="pg-limites" title="Comer sozinho quando a vida cair abaixo de">🍖${[0.3, 0.5, 0.7, 0.9].map((v) =>
      `<button class="${Math.abs(v - lim) < 0.01 ? 'ativo' : ''}" data-limite="${v}">${v * 100}%</button>`).join('')}</span>`;
  }
  function gradeComidas(estado) {
    const est = estado.comidas ?? {};
    const pref = estado.comidaPreferida;
    const nvMax = Math.max(1, ...estado.party.map((id) => estado.tripulantes[id]?.nivel ?? 1));
    const meus = Object.entries(est).filter(([k, q]) => q > 0 && COMIDAS[k])
      .sort(([a], [b]) => COMIDAS[b].nivel - COMIDAS[a].nivel)
      .map(([k, q]) => `<button class="pg-item${k === pref ? ' pref' : ''}" style="--rar:${k === pref ? '#e0a52a' : '#5a4a3a'}" data-preferir="${k}" data-comida="${k}"><img src="assets/equip/${COMIDAS[k].sprite}.png" alt=""><b>${num(q)}</b></button>`);
    const loja = Object.entries(COMIDAS).filter(([, c]) => c.fonte !== 'elite' && c.nivel <= nvMax)
      .sort(([, a], [, b]) => b.cura - a.cura).slice(0, 12)
      .map(([k, c]) => `<button class="pg-item loja${estado.berries < c.preco * 10 ? ' nao' : ''}" style="--rar:#3f6b3a" data-comprar="${k}" data-comida="${k}"><img src="assets/equip/${c.sprite}.png" alt=""><b>×10</b></button>`);
    return (meus.join('') || '<p class="pg-vazio">Sem comida — sem comida não há cura!</p>')
      + '<div class="pg-sub">Loja</div>' + loja.join('');
  }

  function equiparMelhores() {
    const est = ultimo;
    const t = est.tripulantes[sel];
    let trocas = 0;
    for (const slot of Object.keys(SLOTS)) {
      const tipo = SLOTS[slot].tipo;
      const outrosSlots = slotsDoTipo(tipo).filter((x) => x !== slot).map((x) => t.equip?.[x]);
      const cand = est.inventario.filter((it) => {
        const b = BASES[it.base];
        if (b?.tipo !== tipo || !podeUsarItem(est, sel, it)) return false;
        if (outrosSlots.includes(it.uid)) return false;
        const [dono] = ondeEquipado(est, it.uid);
        return !dono || dono === sel;
      }).sort((a, b) => poderItem(b, t.nivel) - poderItem(a, t.nivel));
      const atual = itemPorUid(est, t.equip?.[slot]);
      const melhor = cand[0];
      if (melhor && melhor.uid !== atual?.uid && (!atual || poderItem(melhor, t.nivel) > poderItem(atual, t.nivel))) {
        acoes.equipar(sel, melhor.uid, slot);
        trocas++;
      }
    }
    return trocas ? `${trocas} peça(s) trocada(s).` : 'Já está com as melhores peças livres.';
  }

  const card = document.createElement('div');
  card.className = 'pg-card';
  card.hidden = true;
  document.body.append(card);
  const cardExtra = (el) => {
    if (el?.dataset.bau) {
      const [set, grau] = el.dataset.bau.split('|');
      const g = GRAUS_BAU[grau];
      const pct = Object.entries(ITENS_DO_BAU[grau] ?? {}).map(([r, p]) => `<li style="color:${RARIDADES_ITEM[r].cor}">${RARIDADES_ITEM[r].nome} ${p}%</li>`).join('');
      return `<div class="pgc-topo" style="--rar:${g.cor}"><img src="assets/equip/bau_${set}.png" alt=""><div><b style="color:${g.cor}">${g.nome}</b><small>Baú · ${nomeIlhaBau(set)}</small></div></div>
        <ul class="pgc-atr">${pct}</ul><div class="pgc-dica">Clique: abrir 1 · Shift+clique: todos (${num(ultimo.baus?.[el.dataset.bau] ?? 0)})</div>`;
    }
    if (el?.dataset.comida) {
      const k = el.dataset.comida; const c = COMIDAS[k];
      const compra = !!el.dataset.comprar;
      return `<div class="pgc-topo" style="--rar:#5a4a3a"><img src="assets/equip/${c.sprite}.png" alt=""><div><b>${c.nome}</b><small>Comida · Nv ${c.nivel}</small></div></div>
        <ul class="pgc-atr"><li>Regenera ${textoCuraComida(c)}</li></ul>
        <div class="pgc-req">No estoque: ${num(ultimo.comidas?.[k] ?? 0)}</div>
        <div class="pgc-dica">${compra ? `Clique: comprar 10 por ${berries(c.preco * 10)}` : ultimo.comidaPreferida === k ? 'Clique: voltar ao automático (melhor do estoque)' : 'Clique: comer esta automaticamente'}</div>`;
    }
    return null;
  };
  const itemDoAlvo = (el) => {
    if (!el || !ultimo) return null;
    if (el.dataset.vestir) return itemPorUid(ultimo, Number(el.dataset.vestir));
    if (el.dataset.despir) return itemPorUid(ultimo, ultimo.tripulantes[sel]?.equip?.[el.dataset.despir]);
    return null;
  };
  raiz.addEventListener('mouseover', (e) => {
    const el = e.target.closest('[data-vestir],[data-despir],[data-bau],[data-comida]');
    const it = itemDoAlvo(el);
    const extra = it ? null : cardExtra(el);
    if (!it && !extra) { card.hidden = true; return; }
    card.innerHTML = it ? htmlCard(it, !!el.dataset.despir) : extra;
    card.hidden = false;
    posicionar(el);
  });
  raiz.addEventListener('mouseout', (e) => {
    if (!e.relatedTarget?.closest?.('[data-vestir],[data-despir],[data-bau],[data-comida]')) card.hidden = true;
  });
  const fecharOriginal = fechar;
  fechar = () => { card.hidden = true; fecharOriginal(); };
  function posicionar(el) {
    const r = el.getBoundingClientRect();
    const w = card.offsetWidth, h = card.offsetHeight;
    let x = r.right + 8, y = r.top;
    if (x + w > innerWidth - 8) x = r.left - w - 8;
    if (y + h > innerHeight - 8) y = innerHeight - h - 8;
    card.style.left = `${Math.max(8, x)}px`;
    card.style.top = `${Math.max(8, y)}px`;
  }
  function htmlCard(it, vestido) {
    const r = RARIDADES_ITEM[it.raridade];
    const b = BASES[it.base];
    const tipo = TIPOS_ITEM[b?.tipo]?.nome ?? '';
    const [dono] = ondeEquipado(ultimo, it.uid);
    const ok = podeUsarItem(ultimo, sel, it);
    const set = obterSetDoItem(it);
    const nvSel = ultimo.tripulantes[sel]?.nivel;
    const atrs = textoAtributos(it, sel, nvSel).split(' · ').map((a) => `<li>${a}</li>`).join('');
    let comp = '';
    if (!vestido && b) {
      const slotAlvo = slotsDoTipo(b.tipo)[0];
      const atual = itemPorUid(ultimo, ultimo.tripulantes[sel]?.equip?.[slotAlvo]);
      if (atual && atual.uid !== it.uid) {
        const d = poderItem(it, nvSel) - poderItem(atual, nvSel);
        comp = `<div class="pgc-comp ${d > 0 ? 'mais' : d < 0 ? 'menos' : ''}">${d > 0 ? '▲ Melhor' : d < 0 ? '▼ Pior' : '= Igual'} que ${nomeItem(atual)}</div>`;
      } else if (!atual) comp = '<div class="pgc-comp mais">▲ Espaço vazio</div>';
    }
    return `<div class="pgc-topo" style="--rar:${r.cor}"><img src="${iconeItem(it)}" alt="">
        <div><b style="color:${r.cor}">${nomeItem(it)}${it.refino ? ` +${it.refino}` : ''}</b><small>${r.nome} (grau ${grauItem(it.raridade)}/10) · ${tipo}</small></div></div>
      <ul class="pgc-atr">${atrs}</ul>
      ${set ? `<div class="pgc-set">Set: ${set.nome}</div>` : ''}
      <div class="pgc-req ${ok ? '' : 'nao'}">Nível necessário: ${it.nivelReq ?? 1}</div>
      ${dono ? `<div class="pgc-dono"><img src="${mini(dono)}" alt="">Equipado em ${TRIPULANTES[dono].curto}</div>` : ''}
      ${comp}
      <div class="pgc-dica">${vestido ? 'Clique para remover' : ok ? 'Clique para equipar' : 'Nível insuficiente'}</div>`;
  }

  function abrirHeroi(estado, id) {
    if (estado.tripulantes[id]?.obtido) sel = id;
    abrir(estado, 'equipamentos');
  }
  function abrirParaEscalar(estado, id, msg = '') {
    if (estado.tripulantes[id]?.obtido) sel = id;
    aviso = msg;
    abrir(estado, 'personagens');
  }
  return { abrir, abrirHeroi, abrirParaEscalar, fechar: () => fechar(), alternar, atualizar };
}
