// Utilitários de data civil e diferenciais de tempo.
// Usa Temporal + Intl.DurationFormat quando disponíveis, com fallback local seguro.

const temTemporal = typeof Temporal !== 'undefined';

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function hojeIsoLocal(agora = new Date()) {
  if (temTemporal) {
    const tz = Temporal.Now.timeZoneId();
    return Temporal.Instant.fromEpochMilliseconds(agora.getTime())
      .toZonedDateTimeISO(tz)
      .toPlainDate()
      .toString();
  }
  return `${agora.getFullYear()}-${pad2(agora.getMonth() + 1)}-${pad2(agora.getDate())}`;
}

export function somarDiasIso(iso, dias) {
  if (temTemporal) {
    return Temporal.PlainDate.from(iso).add({ days: dias }).toString();
  }
  const [y, m, d] = String(iso).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + dias)).toISOString().slice(0, 10);
}

export function diffDiasIso(isoInicio, isoFim) {
  if (temTemporal) {
    return Temporal.PlainDate.from(isoInicio)
      .until(Temporal.PlainDate.from(isoFim), { largestUnit: 'day' })
      .days;
  }
  const [y0, m0, d0] = String(isoInicio).split('-').map(Number);
  const [y1, m1, d1] = String(isoFim).split('-').map(Number);
  const t0 = Date.UTC(y0, m0 - 1, d0);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  return Math.round((t1 - t0) / 86400000);
}

export function formatarDataCurta(iso) {
  const [, m, d] = String(iso).split('-');
  return `${d}/${m}`;
}

export function formatarDataBr(iso) {
  const [y, m, d] = String(iso).split('-');
  return `${d}/${m}/${y}`;
}

function formatarDuracaoFallback(dias, horas, minutos) {
  const partes = [];
  if (dias > 0) partes.push(`${dias}d`);
  if (horas > 0) partes.push(`${horas}h`);
  if (dias === 0 && minutos > 0) partes.push(`${minutos}min`);
  return partes.join(' ') || 'menos de 1min';
}

export function formatarRestanteAteFimDoDia(isoFimInclusivo, agora = new Date()) {
  const proximoDia = somarDiasIso(isoFimInclusivo, 1);

  if (temTemporal) {
    const tz = Temporal.Now.timeZoneId();
    const agoraZdt = Temporal.Instant.fromEpochMilliseconds(agora.getTime()).toZonedDateTimeISO(tz);
    const fimZdt = Temporal.PlainDate.from(proximoDia).toZonedDateTime({ timeZone: tz, plainTime: '00:00:00' });
    if (Temporal.ZonedDateTime.compare(agoraZdt, fimZdt) >= 0) {
      return { encerrado: true, texto: 'Encerrado', isoDuracao: 'PT0M' };
    }
    const dur = agoraZdt.until(fimZdt, { largestUnit: 'day', smallestUnit: 'minute' });
    if (dur.sign <= 0) {
      return { encerrado: false, texto: 'menos de 1min', isoDuracao: 'PT1M' };
    }
    const compacta = dur.days > 0
      ? Temporal.Duration.from({ days: dur.days, hours: dur.hours })
      : dur;
    const texto = typeof Intl !== 'undefined' && typeof Intl.DurationFormat === 'function'
      ? compacta.toLocaleString('pt-BR', { style: 'narrow' })
      : formatarDuracaoFallback(dur.days, dur.hours, dur.minutes);
    return { encerrado: false, texto, isoDuracao: dur.toString() };
  }

  const [y, m, d] = proximoDia.split('-').map(Number);
  const fimMs = new Date(y, m - 1, d, 0, 0, 0, 0).getTime();
  const diffMs = fimMs - agora.getTime();
  if (diffMs <= 0) {
    return { encerrado: true, texto: 'Encerrado', isoDuracao: 'PT0M' };
  }
  const totalMin = Math.floor(diffMs / 60000);
  const dias = Math.floor(totalMin / 1440);
  const horas = Math.floor((totalMin % 1440) / 60);
  const minutos = totalMin % 60;
  if (totalMin === 0) {
    return { encerrado: false, texto: 'menos de 1min', isoDuracao: 'PT1M' };
  }
  let texto;
  if (typeof Intl !== 'undefined' && typeof Intl.DurationFormat === 'function') {
    const obj = dias > 0 ? { days: dias, hours: horas } : { hours: horas, minutes: minutos };
    texto = new Intl.DurationFormat('pt-BR', { style: 'narrow' }).format(obj);
  } else {
    texto = formatarDuracaoFallback(dias, horas, minutos);
  }
  const isoDuracao = `P${dias}DT${horas}H${minutos}M`;
  return { encerrado: false, texto, isoDuracao };
}
