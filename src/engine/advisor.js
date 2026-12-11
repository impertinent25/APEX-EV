import { getCanonicalHand } from './cards.js';
import { analyzePostflopHand } from './evaluator.js';
import { calculateEquity, calculatePotMath } from './equity.js';
import {
  getPreflopCellAction,
  getHandPercentileForStack,
  getPositionMeta,
  TOURNAMENT_STAGES,
  TOURNAMENT_FORMATS,
  COVERAGE_META,
  isBountyActive,
  computeBountyMetrics
} from './ranges.js';

export function getStreetName(boardLen) {
  if (boardLen === 0) return 'Pré-Flop';
  if (boardLen === 3) return 'Flop';
  if (boardLen === 4) return 'Turn';
  if (boardLen === 5) return 'River';
  return 'Incompleto';
}

/**
 * Main MTT Poker Guide / Coach decision engine.
 */
export function analyzeSpot(state) {
  const {
    heroCards = [],
    boardCards = [],
    position = 'CO',
    villainPosition = null,
    stackBB = 25,
    stage = 'mid',
    facing = 'rfi',
    potBB = 2.5,
    toCallBB = 0,
    numOpponents = 1,
    iterations = 3500,
    tableSeats = 6,
    format = 'classic',
    coverage = 'symmetric',
    bountyTier = '1'
  } = state;

  if (heroCards.length !== 2) {
    return { ready: false, error: 'Selecione suas 2 cartas da mão para iniciar a análise.' };
  }
  if (![0, 3, 4, 5].includes(boardCards.length)) {
    return { ready: false, error: 'A mesa (board) deve ter 0 (Pré-Flop), 3 (Flop), 4 (Turn) ou 5 (River) cartas.' };
  }

  const street = getStreetName(boardCards.length);
  const canonicalHand = getCanonicalHand(heroCards[0], heroCards[1]);
  const handPercentile = getHandPercentileForStack(canonicalHand, stackBB);
  const posMeta = getPositionMeta(position, tableSeats);
  const stageMeta = TOURNAMENT_STAGES[stage] || TOURNAMENT_STAGES.mid;

  // Run Monte Carlo Equity
  const equity = calculateEquity(heroCards, boardCards, numOpponents, iterations);
  const potMath = calculatePotMath({ potBB, toCallBB, stackBB, equityPct: equity.equityPct });

  if (boardCards.length === 0) {
    return buildPreflopAdvice({
      canonicalHand,
      handPercentile,
      position,
      villainPosition,
      posMeta,
      stackBB,
      stage,
      stageMeta,
      facing,
      potBB,
      toCallBB,
      numOpponents,
      equity,
      potMath,
      street,
      tableSeats,
      format,
      coverage,
      bountyTier
    });
  }

  const postflop = analyzePostflopHand(heroCards, boardCards);
  return buildPostflopAdvice({
    canonicalHand,
    handPercentile,
    position,
    posMeta,
    stackBB,
    stage,
    stageMeta,
    facing,
    potBB,
    toCallBB,
    numOpponents,
    equity,
    potMath,
    postflop,
    street,
    boardLen: boardCards.length
  });
}

function buildPreflopAdvice(ctx) {
  const {
    canonicalHand, handPercentile, position, villainPosition = null, stackBB,
    stage, stageMeta, facing, potBB, toCallBB, equity, potMath, street,
    tableSeats = 6, format = 'classic', coverage = 'symmetric', bountyTier = '1'
  } = ctx;

  const rawAction = getPreflopCellAction({
    hand: canonicalHand,
    position,
    villainPosition,
    stackBB,
    stage,
    facing,
    tableSeats,
    format,
    coverage,
    bountyTier
  });

  const bountyOn = isBountyActive(format, stage);
  const bounty = computeBountyMetrics({ format, stage, coverage, bountyTier, stackBB, potBB, toCallBB });
  const fmtMeta = TOURNAMENT_FORMATS[format] || TOURNAMENT_FORMATS.classic;
  const covMeta = COVERAGE_META[coverage] || COVERAGE_META.symmetric;

  const reasons = [];
  let actionCode = rawAction;
  let actionLabel = 'FOLD (DESISTIR)';
  let sizingHint = '—';
  let confidence = 'Alta';
  let studyTip = '';

  const isICMHeavy = stage === 'bubble' || stage === 'ft';

  if (rawAction === 'shove') {
    actionCode = 'shove';
    const isIsoBounty = bountyOn && coverage === 'covering' && facing === 'raise';
    actionLabel = isIsoBounty ? 'ISO-SHOVE (CAÇAR BOUNTY)' : 'ALL-IN (SHOVE)';
    sizingHint = `All-in (${stackBB} BB)`;
    if (isIsoBounty) {
      reasons.push(`Você cobre o agressor em ${fmtMeta.label} — o bounty adiciona ≈ +${bounty.bountyValueBB} BB de valor extra no pote.`);
      reasons.push(`Iso-shove com ${canonicalHand} (Top ${handPercentile}%) isola o alvo e impede outros jogadores de entrarem pelo bounty.`);
      studyTip = 'Em PKO/Mystery, dar Iso-Shove cobrindo stacks curtos maximiza sua chance de levar o bounty sem dividir o pote multiway.';
    } else if (bountyOn && coverage === 'covered' && facing === 'raise') {
      reasons.push(`Estando COBERTO em ${fmtMeta.label}, evitar flat-call é regra de ouro GTO: prefira 3-bet shove polarizado com ${canonicalHand}.`);
      reasons.push('Ir all-in gera fold equity imediata e impede que big stacks entrem baratos para caçar seu bounty.');
      studyTip = 'Paradoxo do PKO: quando você é coberto, dê menos flat e mais 3-bet/shove para proteger seu stack.';
    } else if (facing === 'rfi' && stackBB <= 14) {
      reasons.push(`Com ${stackBB} BB em ${position} (${tableSeats}-Max), você está na zona de Push/Fold.`);
      reasons.push(`${canonicalHand} (Top ${handPercentile}%) tem ótima combinação de fold equity e equidade ao ser paga.`);
      studyTip = bountyOn && coverage === 'covering'
        ? 'Como você cobre a mesa, seu range de shove abre ainda mais para pressionar stacks menores.'
        : 'Abaixo de 14 BB com antes ativos, ir de all-in direto evita que os blinds realizem equidade grátis.';
    } else {
      reasons.push(`${canonicalHand} (Top ${handPercentile}%) está no topo do range para ir all-in neste cenário de ${stackBB} BB.`);
      studyTip = 'Contra 3-bet ou open com stack curto/médio, all-in simplifica a decisão e protege sua equidade.';
    }
  } else if (rawAction === 'raise') {
    actionCode = 'raise';
    const openSize = stackBB <= 25 ? '2.0 BB (Min-raise)' : '2.2 BB';
    actionLabel = facing === 'limp' ? 'RAISE (ISOLAR LIMP)' : `RAISE (OPEN ${openSize})`;
    sizingHint = facing === 'limp' ? '3.0 a 3.5 BB' : openSize;
    reasons.push(`${canonicalHand} (Top ${handPercentile}%) está dentro do range lucrativo de abertura em ${position} (${tableSeats}-Max).`);
    if (bountyOn && coverage === 'covering') {
      reasons.push(`Em ${fmtMeta.label} cobrindo a mesa, abrir mais wide coloca pressão máxima nos stacks menores.`);
    } else {
      reasons.push(`Com ${stackBB} BB, abrir pequeno (${openSize}) arrisca menos fichas para roubar blinds e antes.`);
    }
    studyTip = tableSeats === 9 && ['UTG', 'UTG+1', 'UTG+2'].includes(position)
      ? 'Em mesa 9-Max, posições iniciais (UTG a UTG+2) exigem ranges bem mais fechados porque há mais jogadores para falar atrás.'
      : 'Em MTTs modernos, opens menores (2.0x–2.2x) reduzem o risco quando você toma 3-bet.';
  } else if (rawAction === '3bet') {
    actionCode = 'raise';
    const isWheelBluff = ['A5s', 'A4s', 'A3s', 'A2s'].includes(canonicalHand);
    const threeBetSize = position === 'BTN' || position === 'CO' ? '3x o open (IP)' : '3.5x a 4x o open (OOP)';
    actionLabel = facing === '3bet' ? (isWheelBluff ? '4-BET BLEFE (BLOCKER)' : '4-BET (VALOR)') : (isWheelBluff ? '3-BET BLEFE POLARIZADO' : '3-BET (RE-RAISE)');
    sizingHint = threeBetSize;
    if (isWheelBluff) {
      reasons.push(`${canonicalHand} é o blefe polarizado clássico do GTO: bloqueia AA/AK do vilão e tem excelente jogabilidade (flush nut + sequência baixa).`);
    } else {
      reasons.push(`${canonicalHand} (Top ${handPercentile}%) é forte para construir pote e isolar o agressor.`);
    }
    if (bountyOn && coverage === 'covered') {
      reasons.push(`Estando coberto em ${fmtMeta.label}, 3-betar em vez de dar flat evita potes multiway perigosos.`);
    } else if (position === 'SB') {
      reasons.push('No Small Blind (fora de posição), o GTO prefere 3-bet linear em vez de dar flat.');
    } else {
      reasons.push('3-betar tira mãos especulativas dos blinds e dá a iniciativa no pós-flop.');
    }
    studyTip = 'Em posição (CO/BTN) e no BB, use 3-bets polarizadas (valor no topo + A5s–A2s como blefe); no SB, use 3-bet linear.';
  } else if (rawAction === 'call') {
    actionCode = 'call';
    const isSBLimp = facing === 'rfi' && position === 'SB';
    actionLabel = isSBLimp
      ? 'LIMP NO SB (GTO)'
      : facing === 'allin' && bountyOn && coverage === 'covering'
        ? 'CALL (CAÇAR BOUNTY)'
        : 'FLAT / CALL (PAGAR)';
    sizingHint = isSBLimp ? 'Completar 0.5 BB' : toCallBB > 0 ? `Pagar ${toCallBB} BB` : 'Completar / Pagar';
    if (isSBLimp) {
      reasons.push(`Com ${stackBB} BB no Small Blind (BB Ante ativo), dar Limp com ${canonicalHand} evita inflar um pote fora de posição contra o BB.`);
      reasons.push('Estratégia GTO de SB Limp protege seu range médio e realiza equidade barato.');
      studyTip = 'No SB com 18–55 BB em MTTs, misturar Limps (mãos jogáveis médias + alguns traps) com Raises é superior a jogar só Raise-or-Fold.';
    } else if (facing === 'allin' && bountyOn && coverage === 'covering') {
      reasons.push(`Bounty Power: o bounty adiciona ≈ +${bounty.bountyValueBB} BB ao pote, reduzindo a equidade necessária em ~${bounty.equityDiscountPct}%.`);
      reasons.push(`${canonicalHand} (Equidade ~${equity.equityPct}%) vira call muito lucrativo em ${fmtMeta.label} — mesmo que fosse fold em MTT clássico!`);
      studyTip = 'Em PKO/Mystery, nunca use tabelas de MTT clássico para pagar all-in quando você cobre um bounty gordo.';
    } else if (facing === '3bet' && bountyOn && coverage === 'covering') {
      reasons.push(`Cobrindo o vilão em ${fmtMeta.label}, dar flat na 3-bet mantém mãos piores e o bounty dele vivos no pote.`);
      studyTip = 'GTO Wizard PKO: quem cobre prefere pagar mais 3-bets em vez de 4-betar light e espantar o bounty.';
    } else {
      reasons.push(`${canonicalHand} tem ótimas odds e jogabilidade para defender em ${position} (${tableSeats}-Max).`);
      reasons.push('Dar call mantém mãos dominadas do vilão no pote sem inflar demais o risco pré-flop.');
      studyTip = position === 'BB'
        ? 'Defender o Big Blind com frequência em torneios é essencial por causa do ante e do desconto de 1 BB.'
        : 'Em posição (CO/BTN), mãos conectadas e suited realizam muito mais equidade no pós-flop.';
    }
  } else {
    actionCode = 'fold';
    actionLabel = 'FOLD (DESISTIR)';
    sizingHint = 'Preservar stack';
    reasons.push(`${canonicalHand} (Top ${handPercentile}%) está fora do range lucrativo para ${position} (${tableSeats}-Max) com ${stackBB} BB.`);
    if (bountyOn && coverage === 'covered') {
      reasons.push(`Como você está COBERTO em ${fmtMeta.label}, pagar ou dar flat marginal coloca seu torneio em risco sem chance de ganhar bounty.`);
    } else if (facing === 'allin' && potMath.potOddsPct > 0) {
      reasons.push(`Equidade estimada (${equity.equityPct}%) insuficiente frente às pot odds (${potMath.potOddsPct}%).`);
    }
    studyTip = 'Disciplina pré-flop economiza fichas cruciais — especialmente em 9-Max ou quando você é coberto em torneios Bounty.';
  }

  if (handPercentile >= 12 && handPercentile <= 28 && (facing === 'raise' || facing === 'allin')) {
    confidence = 'Média';
  }
  if (isICMHeavy && !bountyOn && (actionCode === 'call' || actionCode === 'shove') && handPercentile > 8) {
    confidence = 'Marginal (Spot de ICM)';
  }

  const icmNote = bounty.bountyNote
    ? `${bounty.bountyNote} | ${stageMeta.label}`
    : isICMHeavy
      ? `⚠️ Alerta de ICM (${stageMeta.label}): ${stageMeta.desc}`
      : `${fmtMeta.label} • ${stageMeta.label}: ${stageMeta.desc}`;

  return {
    ready: true,
    street,
    canonicalHand,
    handPercentile,
    actionCode,
    actionLabel,
    sizingHint,
    confidence,
    reasons,
    icmNote,
    studyTip,
    equity,
    potMath,
    bounty,
    postflop: null
  };
}

function buildPostflopAdvice(ctx) {
  const {
    canonicalHand, handPercentile, position, stackBB,
    stage, stageMeta, facing, potBB, toCallBB, equity, potMath, postflop, street, boardLen
  } = ctx;

  const isICMHeavy = stage === 'bubble' || stage === 'ft';
  const icmBuffer = isICMHeavy ? 5 : 0; // Require +5% equity cushion on Bubble/FT
  const tier = postflop.strengthTier; // monster | strong | medium | weak | air
  const hasStrongDraw = postflop.cleanOuts >= 8;
  const hasMediumDraw = postflop.cleanOuts >= 4 && postflop.cleanOuts < 8;
  const isRiver = boardLen === 5;
  const isLowSPR = potMath.spr > 0 && potMath.spr <= 3.0;

  let actionCode = 'check';
  let actionLabel = 'CHECK';
  let sizingHint = '—';
  let confidence = 'Alta';
  const reasons = [];
  let studyTip = '';

  const effectiveFacingBet = facing !== 'check' || toCallBB > 0;
  const requiredEq = potMath.potOddsPct + icmBuffer;

  if (!effectiveFacingBet) {
    // Hero is first to act or checked to
    if (tier === 'monster') {
      actionCode = isLowSPR ? 'shove' : 'bet';
      actionLabel = isLowSPR ? 'ALL-IN (VALOR — SPR BAIXO)' : 'APOSTAR POR VALOR';
      sizingHint = isLowSPR
        ? `All-in (${stackBB} BB)`
        : postflop.texture.includes('Molhado') ? '66% a 75% do pote' : '33% a 50% do pote';
      reasons.push(`Você tem uma mão muito forte: ${postflop.detailLabel} (equidade estimada de ${equity.equityPct}%).`);
      reasons.push(postflop.texture.includes('Molhado')
        ? 'O board é coordenado — aposte maior para cobrar draws e extrair valor agora.'
        : 'No board mais seco, apostar constrói o pote mantendo mãos piores do vilão pagando.');
      studyTip = isLowSPR
        ? `Com SPR de ${potMath.spr}, comprometa seu stack confortavelmente com mãos monstros.`
        : 'Evite slowplay excessivo em torneios, especialmente em mesas coordenadas onde turn/river podem matar sua ação.';
    } else if (tier === 'strong') {
      actionCode = 'bet';
      actionLabel = 'APOSTAR (VALOR / PROTEÇÃO)';
      sizingHint = postflop.texture.includes('Seco') ? '33% do pote' : '50% a 66% do pote';
      reasons.push(`${postflop.detailLabel} tem excelente equidade (${equity.equityPct}%) e extrai valor de pares piores e draws.`);
      reasons.push(`Em ${street} (${postflop.texture}), apostar protege sua equidade contra overcards e cartas de draw.`);
      studyTip = 'Em boards secos, C-bets pequenas (25%–33% do pote) funcionam muito bem com boa parte do seu range.';
    } else if (hasStrongDraw && !isRiver) {
      actionCode = isLowSPR ? 'shove' : 'bet';
      actionLabel = isLowSPR ? 'ALL-IN (SEMI-BLEFE)' : 'APOSTAR (SEMI-BLEFE)';
      sizingHint = isLowSPR ? `All-in (${stackBB} BB)` : '50% a 66% do pote';
      reasons.push(`Você tem um draw poderoso (${postflop.cleanOuts} outs limpos; equidade de ${equity.equityPct}%).`);
      reasons.push('O semi-blefe te dá duas formas de ganhar o pote: fold imediato do vilão ou acertar seu draw no turn/river.');
      studyTip = 'Regra prática (4 e 2): multiplique seus outs por 4 no Flop ou por 2 no Turn para estimar sua chance de acertar.';
    } else if (tier === 'medium') {
      actionCode = 'check';
      actionLabel = 'CHECK (CONTROLE DE POTE)';
      sizingHint = 'Check-call se apostar pequeno';
      confidence = 'Média';
      reasons.push(`${postflop.detailLabel} tem valor de showdown, mas dificilmente toma call de 3 ruas de mãos piores.`);
      reasons.push('Dar check controla o tamanho do pote e induz blefes do adversário.');
      studyTip = 'Mãos de força média (como 2º par ou Top Pair com kicker fraco) brilham em potes pequenos/médios.';
    } else if (hasMediumDraw && !isRiver && (position === 'BTN' || position === 'CO')) {
      actionCode = 'bet';
      actionLabel = 'APOSTAR (C-BET / SEMI-BLEFE LEVE)';
      sizingHint = '33% do pote';
      confidence = 'Média';
      reasons.push(`Em posição (${position}), você pode pressionar com ${postflop.draws[0] || 'draw'} usando uma aposta pequena.`);
      reasons.push('Se tomar call, ainda possui outs para melhorar nas próximas ruas.');
      studyTip = 'Apostas pequenas de 33% precisam funcionar apenas 25% das vezes para dar lucro imediato.';
    } else {
      actionCode = 'check';
      actionLabel = isRiver ? 'CHECK / DESISTIR' : 'CHECK (CONTROLE)';
      sizingHint = 'Não inflar o pote sem equidade';
      reasons.push(`Sua mão (${postflop.detailLabel}) tem baixa força atual (${equity.equityPct}% de equidade) neste board.`);
      reasons.push('Sem um draw forte ou blockers relevantes, blefar aqui queima fichas importantes no torneio.');
      studyTip = 'Escolher bons blefes envolve ter equidade de melhora (draws) ou blockers das mãos fortes do vilão.';
    }
  } else {
    // Facing a bet or all-in!
    const facingAllin = facing === 'allin' || toCallBB >= stackBB;

    if (tier === 'monster') {
      if (facingAllin) {
        actionCode = 'call';
        actionLabel = 'CALL (PAGAR ALL-IN)';
        sizingHint = `Pagar ${potMath.effectiveCall} BB`;
      } else {
        actionCode = isLowSPR ? 'shove' : 'raise';
        actionLabel = isLowSPR ? 'ALL-IN (RAISE POR VALOR)' : 'RAISE (VALOR)';
        sizingHint = isLowSPR ? `All-in (${stackBB} BB)` : `2.5x a 3x a aposta`;
      }
      reasons.push(`Mão monstro (${postflop.detailLabel}) com ${equity.equityPct}% de equidade estimada.`);
      if (potMath.potOddsPct > 0) {
        reasons.push(`Equidade muito acima das pot odds necessárias (${potMath.potOddsPct}%). EV estimado do call: ${potMath.callEvBB >= 0 ? '+' : ''}${potMath.callEvBB} BB.`);
      }
      studyTip = 'Contra apostas em boards molhados, aumentar com mãos monstros evita que o vilão veja cartas grátis baratas.';
    } else if (tier === 'strong') {
      if (facingAllin && isICMHeavy && equity.equityPct < requiredEq + 4) {
        actionCode = 'fold';
        actionLabel = 'FOLD DISCIPLINADO (ICM)';
        sizingHint = 'Preservar vida no torneio';
        confidence = 'Marginal (Spot de ICM)';
        reasons.push(`Apesar de ter ${postflop.detailLabel}, pagar all-in em ${stageMeta.label} exige margem extra de equidade.`);
        reasons.push(`Equidade (${equity.equityPct}%) está apertada frente às pot odds ajustadas pelo ICM (${requiredEq.toFixed(1)}%).`);
        studyTip = 'Na Bolha e na Mesa Final, sobreviver vale mais do que dobrar em spots marginais.';
      } else if (equity.equityPct >= requiredEq || !facingAllin) {
        actionCode = 'call';
        actionLabel = 'CALL (PAGAR)';
        sizingHint = toCallBB > 0 ? `Pagar ${potMath.effectiveCall} BB` : 'Pagar aposta';
        reasons.push(`${postflop.detailLabel} tem ${equity.equityPct}% de equidade — superior às pot odds de ${potMath.potOddsPct}%.`);
        reasons.push('Dar call mantém os blefes do adversário no pote e protege seu range de check-call.');
        studyTip = 'Nem toda mão forte precisa dar raise: dar call em posição controla a variância e deixa o vilão continuar blefando.';
      } else {
        actionCode = 'fold';
        actionLabel = 'FOLD (DESISTIR)';
        sizingHint = 'Pot odds desfavoráveis';
        confidence = 'Média';
        reasons.push(`A aposta é muito grande em relação à sua equidade (${equity.equityPct}% vs ${potMath.potOddsPct}% exigidos).`);
        studyTip = 'Respeite overbets e shoves no river/turn quando sua mão vira apenas um bluff-catcher.';
      }
    } else if (hasStrongDraw && !isRiver) {
      if (equity.equityPct >= requiredEq - 3) {
        if (!facingAllin && isLowSPR && !isICMHeavy) {
          actionCode = 'shove';
          actionLabel = 'CHECK-RAISE / ALL-IN (SEMI-BLEFE)';
          sizingHint = `All-in (${stackBB} BB)`;
          confidence = 'Média';
          reasons.push(`Combo/Draw forte (${postflop.cleanOuts} outs, ${equity.equityPct}% de equidade) com SPR baixo (${potMath.spr}).`);
          reasons.push('Ir all-in gera fold equity imediata e garante que você veja todas as cartas restantes.');
        } else {
          actionCode = 'call';
          actionLabel = 'CALL (DRAW COM ODDS)';
          sizingHint = toCallBB > 0 ? `Pagar ${potMath.effectiveCall} BB` : 'Pagar para ver a próxima carta';
          reasons.push(`Você tem ${postflop.cleanOuts} outs limpos (${equity.equityPct}% de equidade) contra pot odds de ${potMath.potOddsPct}%.`);
          reasons.push('Além das pot odds diretas, você tem implied odds se acertar seu draw.');
        }
        studyTip = 'Nunca dê fold em Flush Draw ou OESD contra apostas pequenas (33% pote) — suas odds quase sempre justificam o call.';
      } else {
        actionCode = 'fold';
        actionLabel = 'FOLD (SEM ODDS PARA O DRAW)';
        sizingHint = 'Aposta cara demais para o draw';
        reasons.push(`Sua equidade (${equity.equityPct}%) não compensa o preço exigido (${potMath.potOddsPct}%${isICMHeavy ? ' + pressão de ICM' : ''}).`);
        studyTip = 'Draws fortes perdem muito valor no Turn (apenas 1 carta para bater) frente a apostas grandes.';
      }
    } else if (tier === 'medium' && !facingAllin && (facing === 'small_bet' || equity.equityPct >= requiredEq)) {
      actionCode = 'call';
      actionLabel = 'CALL (BLUFF-CATCHER)';
      sizingHint = toCallBB > 0 ? `Pagar ${potMath.effectiveCall} BB` : 'Pagar aposta pequena';
      confidence = 'Média';
      reasons.push(`${postflop.detailLabel} tem equidade suficiente (${equity.equityPct}%) contra apostas pequenas (${potMath.potOddsPct}% necessários).`);
      reasons.push('Evite dar raise com mãos médias — pagar mantém o pote sob controle.');
      studyTip = 'Se o vilão continuar apostando pesado nas próximas ruas sem você melhorar, prepare-se para largar.';
    } else {
      actionCode = 'fold';
      actionLabel = 'FOLD (DESISTIR)';
      sizingHint = 'Economizar fichas';
      reasons.push(`${postflop.detailLabel} tem equidade insuficiente (${equity.equityPct}%) para pagar (${potMath.potOddsPct}% necessários).`);
      if (potMath.callEvBB < 0) {
        reasons.push(`EV estimado do call é negativo (${potMath.callEvBB} BB). Desistir preserva seu stack para spots melhores.`);
      }
      studyTip = 'Bons jogadores de torneio se destacam pelos folds disciplinados pós-flop quando não acertam o board.';
    }
  }

  const icmNote = isICMHeavy
    ? `⚠️ Alerta de ICM (${stageMeta.label}): Exigimos +${icmBuffer}% de equidade extra para arriscar o stack. ${stageMeta.desc}`
    : `Fase ${stageMeta.label} • SPR: ${potMath.spr > 0 ? potMath.spr : '—'} • ${stageMeta.desc}`;

  return {
    ready: true,
    street,
    canonicalHand,
    handPercentile,
    actionCode,
    actionLabel,
    sizingHint,
    confidence,
    reasons,
    icmNote,
    studyTip,
    equity,
    potMath,
    postflop
  };
}
