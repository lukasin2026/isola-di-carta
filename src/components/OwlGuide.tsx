import React, { useState } from 'react';
import { audioEngine } from '../services/audioEngine';
import { ttsService } from '../services/ttsService';
import type { Quest } from '../types/curriculum';

interface OwlGuideProps {
  quest?: Quest;
  variant?: 'world3d' | 'paper';
  hideFab?: boolean;
  externalOpen?: boolean;
  onExternalClose?: () => void;
  onOwlOpen?: () => void;
}

interface StepGuide {
  howIt: string[];
  howZh: string[];
}

function getStepGuide(quest?: Quest): StepGuide {
  if (!quest) {
    return {
      howIt: [
        'Scorri la strada 3D da sinistra a destra per vedere tutte le tappe della stagione, oppure usa la capsula in alto per saltare subito a un capitolo.',
        'I cubi colorati sono completati e rigiocabili; i cubi grigi ti aspettano e puoi aprirli in qualsiasi ordine! Tocca un cubo per vedere il titolo e poi premi «▶ 开始闯关».',
        'Segui il gufetto esploratore con il cappello rosso con la stella! In basso trovi i 7 Padiglioni (incluso Scuola 1ª Media) e la Mappa totale; in alto a sinistra il tasto arancione ← porta alla Piazza 3D!',
      ],
      howZh: [
        '左右滑动 3D 惊奇花之王国路线图可浏览本季全部关卡，点顶部章节胶囊可直接飞跃到对应单元，点「🎯 第 N 关」一秒回到冒险小猫头鹰身边。',
        '彩色 3D 方块 = 已点亮（可重玩），灰色方块 = 未完成（任意灰块都能直接点击先看预览再闯关）。',
        '底部是一排「主题挑战馆」（初一学科 / 语用剧场 / 词库折纸 / 阅读灯塔 / 数学工坊 / 心声树洞 / 折纸乐园）和「📖 关卡总表」；点左上角大橙色 ← 返回键，还能进入 3D 主题乐园大厅！',
      ],
    };
  }

  switch (quest.kind) {
    case 'comic_sequence':
      return {
        howIt: [
          'Leggi o ascolta (🔊) le vignette qui sotto e osserva gli occhi dei personaggi.',
          'Tocca «+ Metti nella storia» sulla vignetta che viene per 1ª, poi 2ª e 3ª.',
          'Se vuoi cambiare idea, tocca una vignetta già inserita per spostarla. Poi premi «Controlla la storia insieme».',
        ],
        howZh: [
          '先读或点 🔊 听下面几格漫画，留意谁先发问、谁在回答。',
          '按先后顺序点击「+ Metti nella storia」，把对话排进 1°、2°、3° 格子里。',
          '想调换顺序时，直接点上面已放好的格子即可拿下来；排好后点「Controlla la storia insieme」。',
        ],
      };
    case 'implicit_meaning':
      return {
        howIt: [
          'Guarda bene il disegno sopra e ascolta la frase detta dal personaggio.',
          'Chiediti: che cosa sta succedendo nella stanza? Perché ha detto proprio quelle parole?',
          'Tocca la risposta che spiega il vero messaggio nascosto.',
        ],
        howZh: [
          '仔细看上面的图画线索，再听人物说了什么话。',
          '想一想：画面里发生了什么？他说这句话背后其实想提醒或表达什么？',
          '点击你觉得最符合真实意思的卡片，选错也没有关系哦！',
        ],
      };
    case 'metaphor':
      return {
        howIt: [
          'Tocca il tasto «🪞 Apri Specchio» per confrontare l’immagine buffa con il senso reale.',
          'Ricorda: una metafora non è letterale, descrive come si comporta una persona.',
          'Scegli la spiegazione vera nella vita di tutti i giorni.',
        ],
        howZh: [
          '可以先点一下「🪞 Apri Specchio」打开双面镜，对比“字面搞笑画面”和“生活真实意思”。',
          '记住：比喻不是真的变成动物或物体，而是形容人的动作或特点。',
          '选出最贴近生活真实含义的答案。',
        ],
      };
    case 'social_situation':
      return {
        howIt: [
          'Immagina di essere nella scena insieme ai compagni o alla maestra.',
          'Scegli una frase gentile, chiara e calma che ti faccia sentire serena.',
          'Tocca la carta che preferisci: non serve fare discorsi lunghi!',
        ],
        howZh: [
          '把自己想象成画面里的主角，和同学或老师在一起。',
          '选一句礼貌、温和、让自己心里舒服的简短话语。',
          '点击你选好的卡片即可，不需要说很长的话！',
        ],
      };
    case 'lexical_naming':
    case 'synonyms':
      return {
        howIt: [
          'Guarda le piccole etichette-indizio (🏷️) e leggi la frase con lo spazio vuoto.',
          'Prova a immaginare quale parola suona meglio e più precisa dentro la frase.',
          'Tocca la parola scelta per completare la frase e ascoltarla.',
        ],
        howZh: [
          '先看图画下面的小标签线索（🏷️），再读一遍带横线的句子。',
          '想一想哪一个意大利语词填进去意思最准确、最生动。',
          '直接点击选中的词语卡片，句子会自动补全并朗读给你听。',
        ],
      };
    case 'narrative_order':
      return {
        howIt: [
          'Osserva le parole colorate all’inizio di ogni pezzo (es. Prima, Poi, All’improvviso, Alla fine).',
          'Tocca «+ Aggiungi alla storia» partendo dall’inizio fino alla conclusione.',
          'Quando tutti i pezzi sono in fila, premi «Leggi tutta la storia».',
        ],
        howZh: [
          '先看每张卡片开头带颜色的连接词（例如 Prima 首先 → Poi 接着 → Alla fine 最后）。',
          '按故事发生的先后顺序点击「+ Aggiungi alla storia」放进上面的步骤框里。',
          '全部放好后，点击「Leggi tutta la storia」就能连贯听完整个故事！',
        ],
      };
    case 'concept_match':
      return {
        howIt: [
          'Se c’è la Mappa Lampo in alto, puoi aprirla prima per ripassare l’idea chiave in 10 secondi.',
          'Passo 1: tocca una tessera a sinistra per selezionarla e ascoltarla.',
          'Passo 2: tocca a destra la casella o categoria giusta per collegarla!',
        ],
        howZh: [
          '如果上方有「🗺️ 闪电导图」，可以先点开 10 秒钟看懂核心知识脉络。',
          '第 1 步：先点左边的一张知识卡片（会变黄并自动朗读）。',
          '第 2 步：再点右边对应的概念或分类盒子，全部配对成功就过关啦！',
        ],
      };
    case 'math_word_problem':
      return {
        howIt: [
          'Passo 1: tocca i pezzi della frase che contengono numeri per far apparire le barre colorate.',
          'Passo 2: guarda le barre e scegli se unire (+), togliere (−), ripetere (×) o dividere (÷).',
          'Passo 3: usa il tuo super calcolo e tocca il numero giusto!',
        ],
        howZh: [
          '第 1 步：点选句子里带数字的关键片段，它们会自动变成彩色长度条。',
          '第 2 步：看着长度条，判断是合并（+）、拿走（−）、重复（×）还是平分（÷）。',
          '第 3 步：发挥你的心算超能力，点击正确答案！',
        ],
      };
    case 'reading_comprehension':
      return {
        howIt: [
          'Leggi le carte una alla volta oppure ascoltale con 🔊.',
          'Se una parola ha la linea verde tratteggiata sotto, toccala per vedere subito cosa significa!',
          'Poi rispondi alla domanda: la carta con la prova si illuminerà di giallo.',
        ],
        howZh: [
          '一张卡片一张卡片慢慢读，或者点每张卡片右边的 🔊 听朗读。',
          '遇到带绿色虚线下划线的生词，直接点一下就能立刻看到中文意思！',
          '然后选择下面问题的答案，答对或提示时原文证据卡片会自动变黄高亮。',
        ],
      };
    case 'oral_expression':
      return {
        howIt: [
          'Ascolta l’esempio di Pieghetta o tocca i mattoncini di partenza per prendere ispirazione.',
          'Puoi toccare «Parla 🎙️» per registrare la tua voce, oppure scegliere «🎴 Preferisco una carta-frase».',
          'Infine tocca «Custodisci nell’Albero dei Sussurri»: qui non ci sono voti!',
        ],
        howZh: [
          '可以先听小折示范，或点一下起手句砖块找灵感。',
          '点击红色圆圈录音，如果今天不想开口也可以直接点「🎴 用贴纸卡片回应」。',
          '最后点「Custodisci nell’Albero dei Sussurri」保存就行，这里没有任何评分！',
        ],
      };
  }
}

export const OwlGuide: React.FC<OwlGuideProps> = ({
  quest,
  variant = 'paper',
  hideFab = false,
  externalOpen,
  onExternalClose,
  onOwlOpen,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = externalOpen !== undefined;
  const open = isControlled ? externalOpen : internalOpen;
  const guide = getStepGuide(quest);

  const closeGuide = () => {
    if (isControlled) {
      onExternalClose?.();
    } else {
      setInternalOpen(false);
    }
  };

  const handleToggle = () => {
    if (!open) {
      audioEngine.playHint();
      onOwlOpen?.();
      if (!isControlled) setInternalOpen(true);
    } else {
      audioEngine.playTap();
      closeGuide();
    }
  };

  const speakGuideIt = () => {
    const parts = [
      ...guide.howIt,
      quest?.hint.clueIt ? `Piccolo indizio: ${quest.hint.clueIt}` : '',
    ].filter(Boolean);
    ttsService.speakItalian(parts.join(' '), undefined, 'gentle');
  };

  const speakGuideZh = () => {
    const parts = [
      ...guide.howZh,
      quest?.hint.zhSummary ? `小提示：${quest.hint.zhSummary}` : '',
    ].filter(Boolean);
    ttsService.speakChinese(parts.join(' '), undefined, 'gentle');
  };

  return (
    <>
      {!hideFab && (variant === 'world3d' ? (
        <button
          type="button"
          className="owl-fab--world3d no-print"
          onClick={handleToggle}
          aria-label="Chiedi aiuto al Gufo Saggio · 点击猫头鹰博士获取提示"
          title="Gufo Saggio · 不知道怎么做？点我提示"
        >
          <img
            src="./assets/world3d/helper_owl_wonder.webp"
            alt="Gufo Saggio Wonder"
            className="owl-fab--world3d__img"
          />
          <span className="owl-fab--world3d__tag">Gufo 博士</span>
        </button>
      ) : (
        <button
          type="button"
          className="owl-fab no-print"
          onClick={handleToggle}
          aria-label="Chiedi aiuto al Gufo Saggio · 点击智慧猫头鹰获取提示"
          title="Gufo Saggio · 不知道怎么做？点我提示"
        >
          <svg viewBox="0 0 84 84" width="54" height="54" aria-hidden="true">
            {/* Warm soft badge */}
            <circle cx="42" cy="42" r="40" fill="#FDF5DF" stroke="#D89D2B" strokeWidth="2.5" />
            {/* Owl ear tufts */}
            <polygon points="22,28 16,13 33,22" fill="#A6744F" />
            <polygon points="62,28 68,13 51,22" fill="#A6744F" />
            {/* Owl body */}
            <ellipse cx="42" cy="48" rx="24" ry="25" fill="#B9845B" />
            <ellipse cx="42" cy="54" rx="15" ry="16" fill="#FAF0DA" />
            {/* Feather chevrons on belly */}
            <path d="M35,51 Q38,54 41,51 M43,51 Q46,54 49,51 M39,58 Q42,61 45,58" fill="none" stroke="#C5986F" strokeWidth="2" strokeLinecap="round" />
            {/* Wings */}
            <path d="M19,44 Q14,56 23,65 Q27,54 24,44 Z" fill="#8F6140" />
            <path d="M65,44 Q70,56 61,65 Q57,54 60,44 Z" fill="#8F6140" />
            {/* Big gentle wise owl eyes */}
            <circle cx="33" cy="36" r="10" fill="#FFFDF8" stroke="#8F6140" strokeWidth="1.8" />
            <circle cx="51" cy="36" r="10" fill="#FFFDF8" stroke="#8F6140" strokeWidth="1.8" />
            <circle cx="33" cy="36" r="5" fill="#2C2825" />
            <circle cx="51" cy="36" r="5" fill="#2C2825" />
            <circle cx="31.5" cy="34" r="1.8" fill="#FFFFFF" />
            <circle cx="49.5" cy="34" r="1.8" fill="#FFFFFF" />
            {/* Professor golden round spectacles */}
            <circle cx="33" cy="36" r="10.8" fill="none" stroke="#E09D1B" strokeWidth="2.2" />
            <circle cx="51" cy="36" r="10.8" fill="none" stroke="#E09D1B" strokeWidth="2.2" />
            <path d="M43.5,35.5 Q42,34.5 40.5,35.5" fill="none" stroke="#E09D1B" strokeWidth="2" />
            {/* Cute golden beak */}
            <polygon points="38,41 46,41 42,47" fill="#E7B24B" />
            {/* Royal-blue bow tie */}
            <polygon points="35,66 42,69 35,72" fill="#2563EB" />
            <polygon points="49,66 42,69 49,72" fill="#2563EB" />
            <circle cx="42" cy="69" r="2.2" fill="#FFD426" />
          </svg>
          <span className="owl-fab__label">
            <strong>Gufo</strong>
            <span>博士提示</span>
          </span>
        </button>
      ))}

      {open && (
        <div
          className="modal-backdrop no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Gufo Saggio · 智慧小猫头鹰提示"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeGuide();
          }}
        >
          <div className="modal-panel owl-modal">
            <div className="wonder-modal-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <img
                  src="./assets/world3d/helper_owl_wonder.webp"
                  alt="Gufo 博士"
                  className="wonder-modal-mascot"
                />
                <div>
                  <div className="game-stage__eyebrow">Gufo Saggio · 智慧猫头鹰博士</div>
                  <h2 style={{ fontSize: '1.28rem', marginTop: '2px' }}>
                    {quest ? `Come fare: ${quest.titleIt}` : 'Come esplorare l’Isola'}
                  </h2>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button type="button" className="btn btn--tts btn--sm" onClick={speakGuideIt}>
                  🔊 Ascolta (IT)
                </button>
                <button type="button" className="btn btn--scaffold btn--sm" onClick={speakGuideZh}>
                  🔊 中文讲解
                </button>
              </div>
            </div>

            {/* Italian step-by-step */}
            <div className="owl-section owl-section--it">
              <div className="owl-section__title">🇮🇹 Guida passo passo (Italiano)</div>
              <ol className="owl-steps">
                {guide.howIt.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ol>
              {quest && (
                <p style={{ marginTop: '8px', fontSize: '0.92rem', color: 'var(--teal-dark)', fontWeight: 700 }}>
                  💡 Indizio: {quest.hint.clueIt}
                </p>
              )}
            </div>

            {/* Chinese step-by-step */}
            <div className="scaffold-box">
              <div className="scaffold-box__title">🇨🇳 中文一步步讲解（不用着急）</div>
              <ol className="owl-steps">
                {guide.howZh.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ol>
              {quest && (
                <>
                  <p style={{ marginTop: '8px', fontWeight: 600 }}>
                    📌 本关思路：{quest.hint.zhSummary}
                  </p>
                  {quest.hint.keyWords.length > 0 && (
                    <div className="scaffold-chips">
                      {quest.hint.keyWords.map((kw) => (
                        <span key={kw.it} className="scaffold-chip">
                          <strong>{kw.it}</strong> = {kw.zh}
                        </span>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.86rem', color: 'var(--ink-soft)' }}>
                💛 Non c’è fretta! Prova un passo alla volta.
              </span>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={() => {
                  audioEngine.playTap();
                  closeGuide();
                }}
              >
                Grazie Gufo, ci provo! →
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
