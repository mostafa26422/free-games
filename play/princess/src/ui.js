import { renderPaperDollSvg } from './paper_doll.js';
import { renderColoringPageSvg, addStroke, undoStroke, clearDrawings } from './coloring_book.js';
import { renderBallroomSvg, PRINCE_OUTFIT_COLORS } from './ballroom.js';
import { PIANO_KEYS, PRESET_SONGS, getKeyByKeyboard, createPianoPlayer } from './piano.js';
import { generateRoyalName } from './names.js';
import { createInitialState, getActiveCharacter, updateActiveCharacter } from './state.js';
import { announcePrincess, speakText } from './speech.js';
import {
  getEpisodeById,
  resolveEpisodeEnding,
  renderEpisodeSceneSvg
} from './episodes.js';
import {
  renderCastleSceneSvg,
  renderCarriageSvg,
  isCastleItemOwned,
  getShopItems,
  purchaseCastleItem,
  ROYAL_DISHES,
  CARRIAGE_DESTINATIONS,
  CARRIAGE_FRIENDS
} from './castle.js';
import {
  getSubjectLessons,
  getLessonById,
  checkQuizAnswer,
  checkSpellingWord,
  shuffleLetters,
  checkMelodyEcho,
  awardLessonStars,
  getAcademyProgress
} from './lessons.js';
import { createTourController } from './tour.js';

const DRESSING_TABS = [
  { id: 'profile', icon: '👑', label: 'Profile' },
  { id: 'hair', icon: '💇‍♀️', label: 'Hair' },
  { id: 'gowns', icon: '👗', label: 'Gowns' },
  { id: 'tiaras', icon: '💎', label: 'Tiaras' },
  { id: 'accessories', icon: '🪄', label: 'Magic' },
  { id: 'makeup', icon: '💄', label: 'Makeup' },
  { id: 'powers-pets', icon: '✨', label: 'Pets' },
  { id: 'pals', icon: '👭', label: 'Pals' }
];

const WORLDS = [
  {
    id: 'dressing',
    icon: '👗',
    label: 'Dressing Room',
    shortLabel: 'Dress Up',
    defaultTab: 'profile',
    tagline: 'Gowns, hair, tiaras, makeup, powers & pals'
  },
  {
    id: 'coloring',
    icon: '🎨',
    label: 'Coloring',
    shortLabel: 'Coloring',
    defaultTab: 'coloring',
    tagline: 'Paint royal pages & free-draw masterpieces'
  },
  {
    id: 'academy',
    icon: '🏫',
    label: 'Academy',
    shortLabel: 'Academy',
    defaultTab: 'academy',
    tagline: '25 royal lessons across 5 magical subjects'
  },
  {
    id: 'stories',
    icon: '📖',
    label: 'Stories',
    shortLabel: 'Stories',
    defaultTab: 'episodes',
    tagline: 'Interactive princess episodes & choices'
  },
  {
    id: 'castle',
    icon: '🏰',
    label: 'My Castle',
    shortLabel: 'Castle',
    defaultTab: 'castle',
    tagline: 'Build & decorate your royal exterior & throne room'
  },
  {
    id: 'shop',
    icon: '🛍️',
    label: 'Royal Shop',
    shortLabel: 'Shop',
    defaultTab: 'shop',
    tagline: 'Spend Royal Stars ⭐ on special castle treasures'
  },
  {
    id: 'carriage',
    icon: '🐴',
    label: 'Carriage',
    shortLabel: 'Carriage',
    defaultTab: 'carriage',
    tagline: 'Customize your royal carriage & travel with friends'
  }
];

function getActiveWorld(activeTab) {
  if (activeTab === 'hub') return 'hub';
  if (activeTab === 'ballroom') return 'castle';
  if (activeTab === 'coloring') return 'coloring';
  if (activeTab === 'academy') return 'academy';
  if (activeTab === 'episodes') return 'stories';
  if (activeTab === 'castle') return 'castle';
  if (activeTab === 'shop') return 'shop';
  if (activeTab === 'carriage') return 'carriage';
  return 'dressing';
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderSwatches(items, selectedId, dataAttr, colorKey = 'hex') {
  return `<div class="swatch-grid">
    ${items
      .map((item) => {
        const bg = item[colorKey] || item.primary || '#FFFFFF';
        const isTransparent = bg === 'transparent';
        const active = item.id === selectedId ? 'is-active' : '';
        return `<button type="button" class="swatch-btn ${active} ${isTransparent ? 'is-clear' : ''}" data-${dataAttr}="${item.id}" title="${escapeHtml(item.label)}" aria-label="${escapeHtml(item.label)}" style="--swatch-bg: ${isTransparent ? '#FFFFFF' : bg}">
          ${isTransparent ? '✕' : ''}
        </button>`;
      })
      .join('')}
  </div>`;
}

function renderItemButtons(items, selectedId, dataAttr) {
  return `<div class="option-grid">
    ${items
      .map((item) => {
        const active = item.id === selectedId ? 'is-active' : '';
        return `<button type="button" class="option-btn ${active}" data-${dataAttr}="${item.id}">
          ${escapeHtml(item.label)}
        </button>`;
      })
      .join('')}
  </div>`;
}

export function mountApp({ root, store, config, coloringData, coloringController, soundPlayer, ballroomConfig, lessonsConfig, episodesConfig, castleConfig }) {
  let shopFilter = 'all';
  let shopNotice = null;
  let powerBurstActive = false;
  let powerBurstTimer = null;
  let carriageTravelPhase = 'idle';
  let carriageTravelTimer = null;
  const pianoPlayer = createPianoPlayer();
  let activeSongId = null;
  let danceMusicActive = false;

  function playDanceLoop() {
    if (!danceMusicActive) return;
    pianoPlayer.playSong('royal-waltz', {
      onDone: () => {
        if (danceMusicActive) {
          playDanceLoop();
        }
      }
    });
  }

  function syncBallroomDanceMusic(state) {
    const shouldPlay = Boolean(state?.ballroom?.dancing && !state?.muted);
    if (shouldPlay && !danceMusicActive) {
      danceMusicActive = true;
      playDanceLoop();
    } else if (!shouldPlay && danceMusicActive) {
      danceMusicActive = false;
      pianoPlayer.stopSong();
    }
  }
  let academySubjectFilter = lessonsConfig?.subjects?.[0]?.id || 'all';
  let coloringToolsOpen = false;
  let academySession = {
    lessonId: null,
    stepIndex: 0,
    feedback: null,
    pendingAdvance: null,
    completed: false,
    newlyAwarded: false,
    spellingTiles: [],
    enteredLetters: [],
    usedTileIds: [],
    playedNotes: []
  };
  let academyAdvanceTimer = null;

  let episodeSession = {
    active: false,
    episodeId: episodesConfig?.episodes?.[0]?.id || 'new-princess-at-school',
    beatIndex: 0,
    kindnessCount: 0,
    selectedChoice: null,
    completed: false,
    justEarnedStars: 0
  };

  function dispatchGameEvent(detail) {
    if (typeof globalThis.CustomEvent !== 'function' || typeof globalThis.dispatchEvent !== 'function') {
      return;
    }
    try {
      globalThis.dispatchEvent(
        new CustomEvent('princess:event', { detail: { v: 1, ...detail } })
      );
    } catch {
      // Never let an event listener break gameplay.
    }
  }

  function currentEpisode() {
    return getEpisodeById(episodesConfig, episodeSession.episodeId) || episodesConfig?.episodes?.[0] || null;
  }

  function startEpisode(episodeId) {
    const episode = getEpisodeById(episodesConfig, episodeId) || episodesConfig?.episodes?.[0];
    if (!episode) return false;
    episodeSession = {
      active: true,
      episodeId: episode.id,
      beatIndex: 0,
      kindnessCount: 0,
      selectedChoice: null,
      completed: false,
      justEarnedStars: 0,
      mayaPrincess: null
    };
    soundPlayer.playCue('ui-click');
    render(store.getState());
    return true;
  }

  function selectEpisodeChoice(choiceId) {
    const episode = currentEpisode();
    const beat = episode?.beats?.[episodeSession.beatIndex];
    const choice = beat?.choices?.find((c) => c.id === choiceId);
    if (!choice) return false;
    episodeSession.selectedChoice = choice;
    episodeSession.kindnessCount += Number(choice.kindnessDelta || 0);
    soundPlayer.playCue(choice.kindnessDelta > 0 ? 'sparkle-chime' : 'ui-click');
    render(store.getState());
    dispatchGameEvent({
      type: 'state',
      label: 'episode-choice',
      episodeId: episode.id,
      beatIndex: episodeSession.beatIndex,
      choiceId: choice.id
    });
    return true;
  }

  function selectFirstEpisodeChoice() {
    const episode = currentEpisode();
    const beat = episode?.beats?.[episodeSession.beatIndex];
    const choice = beat?.choices?.[0];
    return choice ? selectEpisodeChoice(choice.id) : false;
  }

  function advanceEpisodeBeat() {
    const episode = currentEpisode();
    const beats = episode?.beats || [];
    if (!episode || !beats.length) return false;
    episodeSession.selectedChoice = null;
    if (episodeSession.beatIndex + 1 < beats.length) {
      episodeSession.beatIndex += 1;
    } else {
      episodeSession.completed = true;
      const current = store.getState();
      const completedList = Array.isArray(current.episodes?.completed) ? current.episodes.completed : [];
      const ending = resolveEpisodeEnding(episode, episodeSession.kindnessCount);
      const passedWelcoming = ending?.id === 'welcoming' || episodeSession.kindnessCount >= (episode?.kindnessThreshold ?? 3);
      const palId = episode?.palId || (episode?.id === 'new-princess-at-school' ? 'maya' : null);
      const shouldUnlockPal = Boolean(palId && passedWelcoming && current.pals?.[palId] && !current.pals[palId].unlocked);
      const shouldAwardEpisode = !completedList.includes(episode.id);
      if (shouldAwardEpisode || shouldUnlockPal) {
        const reward = shouldAwardEpisode ? (typeof episode.starReward === 'number' ? episode.starReward : 2) : 0;
        if (reward > 0) {
          episodeSession.justEarnedStars = reward;
        }
        store.update((s) => {
          if (shouldAwardEpisode) {
            s.academy = {
              ...s.academy,
              stars: (s.academy?.stars || 0) + reward
            };
            s.episodes = {
              ...s.episodes,
              completed: [...completedList, episode.id]
            };
          }
          if (shouldUnlockPal && s.pals?.[palId]) {
            s.pals[palId].unlocked = true;
          }
          return s;
        });
        if (shouldAwardEpisode) {
          soundPlayer.playCue('royal-fanfare');
        }
      }
      render(store.getState());
      dispatchGameEvent({
        type: 'win',
        label: 'episode-complete',
        episodeId: episode.id,
        kindness: episodeSession.kindnessCount,
        stars: episodeSession.justEarnedStars || 0
      });
      return true;
    }
    render(store.getState());
    dispatchGameEvent({
      type: 'step',
      label: 'episode-beat',
      episodeId: episode.id,
      beatIndex: episodeSession.beatIndex,
      totalBeats: beats.length
    });
    return true;
  }

  function finishAcademyLesson(lesson) {
    if (!lesson) return;
    academySession.completed = true;
    store.update((s) => {
      const res = awardLessonStars(s.academy, lesson.id, lessonsConfig?.starRewardPerLesson || 3);
      s.academy = { stars: res.stars, completedLessons: res.completedLessons };
      academySession.newlyAwarded = res.newlyCompleted;
      return s;
    });
    triggerSparkle();
    dispatchGameEvent({
      type: 'win',
      label: 'lesson-complete',
      lessonId: lesson.id,
      subjectId: lesson.subjectId || null,
      stars: academySession.newlyAwarded ? (lessonsConfig?.starRewardPerLesson || 3) : 0
    });
  }

  function buildPrincessTourSteps() {
    const episode = episodesConfig?.episodes?.[0];
    if (!episode) return [];
    const hairstyle = config?.items?.hairstyles?.[1] || config?.items?.hairstyles?.[0];
    const hairColor = config?.palettes?.hairColors?.[1] || config?.palettes?.hairColors?.[0];
    const gown = config?.items?.gowns?.[1] || config?.items?.gowns?.[0];
    const gownColor = config?.palettes?.gownColors?.[1] || config?.palettes?.gownColors?.[0];
    const steps = [
      {
        label: 'choose-hairstyle',
        run() {
          store.update((s) => {
            s.activeTab = 'hair';
            updateActiveCharacter(s, {
              ...(hairstyle?.id ? { hairstyle: hairstyle.id } : {}),
              ...(hairColor?.id ? { hairColor: hairColor.id } : {})
            });
            return s;
          });
          soundPlayer.playCue('sparkle-select');
        }
      },
      {
        label: 'choose-gown',
        run() {
          store.update((s) => {
            s.activeTab = 'gowns';
            updateActiveCharacter(s, {
              ...(gown?.id ? { gown: gown.id, gownMode: 'preset' } : {}),
              ...(gownColor?.id ? { gownColor: gownColor.id } : {})
            });
            return s;
          });
          soundPlayer.playCue('sparkle-select');
        }
      },
      {
        label: 'open-story',
        run() {
          clearAcademyAdvanceTimer();
          academySession.lessonId = null;
          academySession.completed = false;
          store.update((s) => {
            s.activeTab = 'episodes';
            return s;
          });
          return startEpisode(episode.id);
        }
      }
    ];
    const beats = Array.isArray(episode.beats) ? episode.beats : [];
    beats.forEach((beat, beatIndex) => {
      if (Array.isArray(beat.choices) && beat.choices.length > 0) {
        steps.push({
          label: `story-choice-${beatIndex + 1}`,
          run() {
            return selectFirstEpisodeChoice();
          }
        });
      }
      steps.push({
        label: `story-advance-${beatIndex + 1}`,
        run() {
          return advanceEpisodeBeat();
        }
      });
    });
    return steps;
  }

  const tourController = createTourController({
    steps: buildPrincessTourSteps(),
    intervalMs: 950,
    dispatch: dispatchGameEvent,
    onStop: (reason) => {
      // Nothing to restore: the tour only moves game state forward and every
      // step is idempotent. Clear any transient session so control is obvious.
      if (reason === 'complete' || reason === 'user-input') {
        render(store.getState());
      }
    }
  });

  function getControlState() {
    const state = store.getState();
    const character = getActiveCharacter(state);
    const episode = currentEpisode();
    return {
      game: 'princess',
      version: 1,
      tour: tourController.getState(),
      state: {
        activeTab: state.activeTab,
        activeWorld: getActiveWorld(state.activeTab),
        princess: {
          name: character?.name || '',
          hairstyle: character?.hairstyle || null,
          hairColor: character?.hairColor || null,
          gown: character?.gown || null,
          gownColor: character?.gownColor || null
        },
        stars: Number(state.academy?.stars || 0),
        completedEpisodes: Array.isArray(state.episodes?.completed) ? [...state.episodes.completed] : [],
        episode: {
          active: episodeSession.active,
          episodeId: episode?.id || episodeSession.episodeId,
          beatIndex: episodeSession.beatIndex,
          totalBeats: Array.isArray(episode?.beats) ? episode.beats.length : 0,
          completed: episodeSession.completed,
          kindness: episodeSession.kindnessCount
        },
        lesson: {
          lessonId: academySession.lessonId,
          stepIndex: academySession.stepIndex,
          completed: academySession.completed
        }
      }
    };
  }

  function clearAcademyAdvanceTimer() {
    if (academyAdvanceTimer) {
      clearTimeout(academyAdvanceTimer);
      academyAdvanceTimer = null;
    }
    academySession.pendingAdvance = null;
  }
  const sparkleLayer = () => root.querySelector('.sparkle-burst-layer');

  function speakWord(word) {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined') {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(word);
        utter.rate = 0.85;
        utter.pitch = 1.1;
        window.speechSynthesis.speak(utter);
      } catch {
        // Ignore speech synthesis errors
      }
    }
  }

  function flashPianoKey(keyId, durationMs = 240) {
    const keyEl = root.querySelector(`[data-piano-key="${keyId}"]`);
    if (!keyEl) return;
    keyEl.classList.add('is-pressed');
    setTimeout(() => {
      keyEl.classList.remove('is-pressed');
    }, Math.min(450, Math.max(140, durationMs)));
  }

  function triggerSparkle() {
    const layer = sparkleLayer();
    if (!layer) return;
    layer.classList.remove('is-bursting');
    void layer.offsetWidth;
    layer.classList.add('is-bursting');
  }

  function renderKingdomMapSvg() {
    return `
      <svg class="kingdom-map-svg" viewBox="0 0 320 220" role="img" aria-label="Starlight Kingdom Map">
        <rect x="0" y="0" width="320" height="220" rx="16" fill="#eef6ff" stroke="#c7d8f5" stroke-width="2" />
        <path d="M160 40 L160 180 M50 110 L270 110" stroke="#d5e2f7" stroke-width="4" stroke-dasharray="6 4" />
        <!-- North: Crystal Castle -->
        <g transform="translate(160, 32)">
          <rect x="-46" y="-18" width="92" height="32" rx="10" fill="#fde2ff" stroke="#d680e6" stroke-width="1.5" />
          <text x="0" y="3" text-anchor="middle" font-size="12" font-weight="600" fill="#5a189a">🏰 Crystal Castle</text>
        </g>
        <!-- South: Coral Bay -->
        <g transform="translate(160, 188)">
          <rect x="-42" y="-16" width="84" height="30" rx="10" fill="#d8f3dc" stroke="#52b788" stroke-width="1.5" />
          <text x="0" y="3" text-anchor="middle" font-size="12" font-weight="600" fill="#1b4332">🐚 Coral Bay</text>
        </g>
        <!-- West: Whispering Woods -->
        <g transform="translate(66, 110)">
          <rect x="-56" y="-16" width="112" height="30" rx="10" fill="#e9f5db" stroke="#718355" stroke-width="1.5" />
          <text x="0" y="3" text-anchor="middle" font-size="12" font-weight="600" fill="#334125">🌲 Whispering Woods</text>
        </g>
        <!-- East: Sunlit Meadow -->
        <g transform="translate(254, 110)">
          <rect x="-54" y="-16" width="108" height="30" rx="10" fill="#fff3b0" stroke="#e09f3e" stroke-width="1.5" />
          <text x="0" y="3" text-anchor="middle" font-size="12" font-weight="600" fill="#7f4f24">🌻 Sunlit Meadow</text>
        </g>
        <!-- Center: Royal Fountain -->
        <circle cx="160" cy="110" r="22" fill="#bde0fe" stroke="#4ea8de" stroke-width="2" />
        <text x="160" y="114" text-anchor="middle" font-size="14">⛲</text>
        <!-- Compass Rose -->
        <g transform="translate(284, 34)">
          <circle cx="0" cy="0" r="20" fill="#ffffff" stroke="#a5b4fc" stroke-width="1.5" />
          <text x="0" y="-8" text-anchor="middle" font-size="9" font-weight="700" fill="#e63946">N</text>
          <text x="0" y="15" text-anchor="middle" font-size="9" font-weight="700" fill="#457b9d">S</text>
          <text x="11" y="3" text-anchor="middle" font-size="9" font-weight="700" fill="#457b9d">E</text>
          <text x="-11" y="3" text-anchor="middle" font-size="9" font-weight="700" fill="#457b9d">W</text>
        </g>
      </svg>
    `;
  }

  function renderEpisodesTab(state) {
    if (!episodesConfig || !Array.isArray(episodesConfig.episodes) || episodesConfig.episodes.length === 0) {
      return `<div class="panel-card"><p>Episodes are loading...</p></div>`;
    }
    const stars = state.academy?.stars || 0;
    const completedEpisodes = Array.isArray(state.episodes?.completed) ? state.episodes.completed : [];

    if (!episodeSession.active) {
      return `
        <div class="episode-overview-card">
          <div class="episode-header">
            <div>
              <h2 class="episode-title">📖 Royal Story Episodes</h2>
              <p class="episode-subtitle">Choose an interactive story to play and earn Royal Stars!</p>
            </div>
            <div class="academy-stars-pill">⭐ ${stars} Stars</div>
          </div>
          <div class="episode-selector-grid">
            ${episodesConfig.episodes
              .map((ep) => {
                const isDone = completedEpisodes.includes(ep.id);
                const beatCount = Array.isArray(ep.beats) ? ep.beats.length : 0;
                const reward = typeof ep.starReward === 'number' ? ep.starReward : 2;
                return `
                  <div class="episode-select-card ${isDone ? 'is-completed' : ''}">
                    <div class="episode-select-meta">
                      <span class="episode-select-badge">${isDone ? '⭐ Completed' : `✨ +${reward} Stars`}</span>
                      <span class="episode-select-beats">${beatCount} scenes</span>
                    </div>
                    <h3 class="episode-select-title">${escapeHtml(ep.title)}</h3>
                    ${ep.description ? `<p class="episode-select-desc">${escapeHtml(ep.description)}</p>` : ''}
                    <button type="button" class="primary-btn" data-episode-start="${escapeHtml(ep.id)}">
                      ${isDone ? '🔄 Play Again' : '▶ Start Episode'}
                    </button>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      `;
    }

    const episode = getEpisodeById(episodesConfig, episodeSession.episodeId) || episodesConfig.episodes[0];
    const beats = Array.isArray(episode.beats) ? episode.beats : [];
    const totalBeats = beats.length + 1;
    const isAlreadyCompleted = completedEpisodes.includes(episode.id);

    if (episodeSession.completed) {
      const palId = episode?.palId || (episode?.id === 'new-princess-at-school' ? 'maya' : null);
      const ending = resolveEpisodeEnding(episode, episodeSession.kindnessCount);
      const sceneSvg = renderEpisodeSceneSvg(episode, beats.length - 1, state.princess, config, {
        mayaMood: ending?.mayaMood || 'happy',
        reactionType: ending?.reactionType || 'celebrate',
        mayaPrincess: (palId && state.pals?.[palId]) || episodeSession.mayaPrincess
      });
      const rewardBadge = episodeSession.justEarnedStars > 0
        ? `<div class="episode-reward-pill">⭐ +${episodeSession.justEarnedStars} Royal Stars Earned!</div>`
        : isAlreadyCompleted
          ? `<div class="episode-reward-pill">⭐ Episode Completed</div>`
          : '';

      return `
        <div class="episode-player-card">
          <div class="episode-header">
            <div class="episode-header-left">
              <button type="button" class="pill-btn episode-back-btn" data-episode-back="true">← Episodes</button>
              <div>
                <h2 class="episode-title">📖 ${escapeHtml(episode.title)}</h2>
                <p class="episode-subtitle">Beat ${totalBeats} of ${totalBeats} · ${escapeHtml(ending?.title || 'The End')}</p>
              </div>
            </div>
            <div class="academy-stars-pill">⭐ ${stars} Stars</div>
          </div>
          <div class="episode-scene-wrap">${sceneSvg}</div>
          <div class="episode-story-box">
            ${rewardBadge}
            <p class="episode-story-text">${escapeHtml(ending?.story || '')}</p>
            <div class="episode-actions-row">
              <button type="button" class="pill-btn" data-episode-read="${escapeHtml(ending?.story || '')}">🔊 Read Aloud</button>
              <button type="button" class="primary-btn" data-episode-replay="true">🔄 Replay Episode</button>
            </div>
          </div>
        </div>
      `;
    }

    const beat = beats[episodeSession.beatIndex] || beats[0];
    const choice = episodeSession.selectedChoice;
    const mayaMood = choice ? choice.mayaMood : 'neutral';
    const reactionType = choice ? choice.reactionType : 'none';
    const palId = episode?.palId || (episode?.id === 'new-princess-at-school' ? 'maya' : null);
    if (palId && !state.pals?.[palId]) {
      const rolledPal = {
        id: palId,
        unlocked: false,
        ...createInitialState(config).princess,
        ...(episode.palDefaults || {}),
        name: episode.palName || episode.mayaName || 'Princess Maya',
        petId: 'none'
      };
      store.update((s) => {
        s.pals = { ...(s.pals || {}), [palId]: rolledPal };
        return s;
      });
      state = store.getState();
    }
    const sceneSvg = renderEpisodeSceneSvg(episode, episodeSession.beatIndex, state.princess, config, {
      mayaMood,
      reactionType,
      playerAction: choice ? (choice.kindnessDelta > 0 ? 'kind' : 'unfriendly') : 'idle',
      mayaPrincess: (palId && state.pals?.[palId]) || episodeSession.mayaPrincess
    });
    const displayText = choice ? choice.reactionText : beat.story;

    return `
      <div class="episode-player-card">
        <div class="episode-header">
          <div class="episode-header-left">
            <button type="button" class="pill-btn episode-back-btn" data-episode-back="true">← Episodes</button>
            <div>
              <h2 class="episode-title">📖 ${escapeHtml(episode.title)}</h2>
              <p class="episode-subtitle">Beat ${episodeSession.beatIndex + 1} of ${totalBeats} · ${escapeHtml(beat.title)}</p>
            </div>
          </div>
          <div class="academy-stars-pill">⭐ ${stars} Stars</div>
        </div>
        <div class="episode-scene-wrap">${sceneSvg}</div>
        <div class="episode-story-box">
          <p class="episode-story-text">${escapeHtml(displayText)}</p>
          <div class="episode-read-row">
            <button type="button" class="pill-btn" data-episode-read="${escapeHtml(displayText)}">🔊 Read Aloud</button>
          </div>
          ${
            choice
              ? `<div class="episode-continue-row">
                  <button type="button" class="primary-btn" data-episode-continue="true">Continue ➔</button>
                </div>`
              : `<div class="episode-choices-grid">
                  ${(beat.choices || [])
                    .map(
                      (c) => `
                        <button type="button" class="episode-choice-btn" data-episode-choice="${escapeHtml(c.id)}">
                          ${escapeHtml(c.label)}
                        </button>
                      `
                    )
                    .join('')}
                </div>`
          }
        </div>
      </div>
    `;
  }

  function renderAcademyTab(state) {
    if (!lessonsConfig || !Array.isArray(lessonsConfig.subjects)) {
      return '<div class="panel-section"><p>Royal Academy lessons are loading...</p></div>';
    }

    const academy = state.academy || { stars: 0, completedLessons: [] };
    const progress = getAcademyProgress(academy, lessonsConfig);

    if (!academySession.lessonId) {
      return `
        <div class="academy-header-card">
          <div>
            <h3 class="section-title">🏫 Royal Academy</h3>
            <p class="academy-subtitle">Complete lessons to earn Royal Stars! (${progress.completedCount}/${progress.totalCount} completed)</p>
          </div>
          <div class="academy-stars-pill">⭐ ${progress.stars} Stars</div>
        </div>
        <div class="academy-filter-pills" role="tablist" aria-label="Academy subjects">
          <button type="button" class="pill-btn ${academySubjectFilter === 'all' ? 'is-active' : ''}" data-academy-subject="all">All (${progress.totalCount})</button>
          ${lessonsConfig.subjects
            .map((subj) => {
              const subjLessons = getSubjectLessons(subj);
              const doneCount = subjLessons.filter((l) => academy.completedLessons.includes(l.id)).length;
              return `<button type="button" class="pill-btn ${academySubjectFilter === subj.id ? 'is-active' : ''}" data-academy-subject="${escapeHtml(subj.id)}">${subj.icon} ${escapeHtml(subj.title)} (${doneCount}/${subjLessons.length})</button>`;
            })
            .join('')}
        </div>
        <div class="academy-subject-grid">
          ${lessonsConfig.subjects
            .filter((subj) => academySubjectFilter === 'all' || subj.id === academySubjectFilter)
            .map((subj) => {
              const lessons = getSubjectLessons(subj);
              return `
                <div class="academy-subject-group">
                  <div class="academy-subject-header">
                    <span class="academy-subject-icon">${subj.icon}</span>
                    <span class="academy-subject-info">
                      <strong>${escapeHtml(subj.title)}</strong>
                      <span>${escapeHtml(subj.subtitle)}</span>
                    </span>
                  </div>
                  <div class="academy-lesson-list">
                    ${lessons
                      .map((lesson, idx) => {
                        const isDone = academy.completedLessons.includes(lesson.id);
                        return `
                          <button type="button" class="academy-subject-card ${isDone ? 'is-completed' : ''}" data-academy-lesson="${lesson.id}">
                            <span class="academy-subject-info">
                              <strong>Lesson ${idx + 1}: ${escapeHtml(lesson.title)}</strong>
                              <span>${escapeHtml(lesson.subtitle)}</span>
                            </span>
                            <span class="academy-subject-status">${isDone ? '⭐' : '▶'}</span>
                          </button>
                        `;
                      })
                      .join('')}
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      `;
    }

    const lesson = getLessonById(lessonsConfig, academySession.lessonId);
    if (!lesson) {
      academySession.lessonId = null;
      return renderAcademyTab(state);
    }

    if (academySession.completed) {
      return `
        <div class="academy-complete-card">
          <div class="academy-complete-burst">🌟</div>
          <h3>${escapeHtml(lesson.title)} Complete!</h3>
          <p>${academySession.newlyAwarded ? `You earned +${lessonsConfig.starRewardPerLesson || 3} Royal Stars! ⭐` : 'Great practice! You already earned stars for this lesson.'}</p>
          <button type="button" class="action-btn primary" data-academy-back="true">Back to Academy 🏫</button>
        </div>
      `;
    }

    let bodyHtml = '';
    const isLocked = Boolean(academySession.pendingAdvance);
    if (lesson.type === 'quiz' || lesson.type === 'compass') {
      const questions = lesson.questions || [];
      const q = questions[academySession.stepIndex];
      bodyHtml = `
        <div class="academy-progress-label">Question ${academySession.stepIndex + 1} of ${questions.length}</div>
        ${lesson.type === 'compass' ? renderKingdomMapSvg() : ''}
        <p class="academy-prompt">${escapeHtml(q.prompt)}</p>
        <div class="academy-options-grid">
          ${q.options
            .map((opt) => {
              let stateClass = '';
              if (academySession.pendingAdvance && academySession.pendingAdvance.selectedAnswer === opt) {
                stateClass = academySession.pendingAdvance.isCorrect ? 'is-correct' : 'is-wrong';
              }
              return `<button type="button" class="option-btn academy-opt-btn ${stateClass}" data-academy-answer="${escapeHtml(opt)}" ${isLocked ? 'disabled' : ''}>${escapeHtml(opt)}</button>`;
            })
            .join('')}
        </div>
      `;
    } else if (lesson.type === 'spelling') {
      const words = lesson.words || [];
      const entry = words[academySession.stepIndex];
      const slots = entry.word.split('').map((_, idx) => academySession.enteredLetters[idx] || '_');
      bodyHtml = `
        <div class="academy-progress-label">Word ${academySession.stepIndex + 1} of ${words.length}</div>
        <p class="academy-prompt">Hint: ${escapeHtml(entry.hint)}</p>
        <div class="academy-spell-controls">
          <button type="button" class="action-btn secondary" data-academy-hear-word="${escapeHtml(entry.word)}">Hear Word 🔊</button>
          <button type="button" class="action-btn secondary" data-academy-clear-spell="true" ${isLocked ? 'disabled' : ''}>Clear ↺</button>
        </div>
        <div class="academy-spell-slots">
          ${slots.map((ch) => `<span class="spell-slot ${ch !== '_' ? 'is-filled' : ''}">${escapeHtml(ch)}</span>`).join('')}
        </div>
        <div class="academy-tile-grid">
          ${academySession.spellingTiles
            .map((tile) => {
              const used = academySession.usedTileIds.includes(tile.id);
              return `<button type="button" class="spell-tile-btn ${used ? 'is-used' : ''}" data-academy-tile-id="${tile.id}" data-academy-tile-letter="${tile.letter}" ${used || isLocked ? 'disabled' : ''}>${escapeHtml(tile.letter)}</button>`;
            })
            .join('')}
        </div>
      `;
    } else if (lesson.type === 'melody') {
      const melodies = lesson.melodies || [];
      const mel = melodies[academySession.stepIndex];
      const whiteKeys = PIANO_KEYS.filter((k) => !k.isBlack);
      bodyHtml = `
        <div class="academy-progress-label">Melody ${academySession.stepIndex + 1} of ${melodies.length}: ${escapeHtml(mel.title)}</div>
        <p class="academy-prompt">Listen to the ${mel.notes.length}-note melody, then echo it on the keys below!</p>
        <div class="academy-spell-controls">
          <button type="button" class="action-btn primary" data-academy-play-melody="true">Listen to Melody 🎵</button>
          <button type="button" class="action-btn secondary" data-academy-clear-melody="true" ${isLocked ? 'disabled' : ''}>Clear Notes ↺</button>
        </div>
        <div class="academy-melody-dots">
          ${mel.notes
            .map((_, idx) => {
              const played = academySession.playedNotes[idx];
              return `<span class="melody-dot ${played ? 'is-filled' : ''}">${played ? escapeHtml(played) : '♪'}</span>`;
            })
            .join('')}
        </div>
        <div class="academy-mini-piano">
          ${whiteKeys
            .map(
              (k) =>
                `<button type="button" class="academy-piano-key" data-academy-note="${k.id}" ${isLocked ? 'disabled' : ''}>${escapeHtml(k.label)}</button>`
            )
            .join('')}
        </div>
      `;
    }

    const feedbackHtml = academySession.feedback
      ? `<div class="academy-feedback ${academySession.feedback.ok ? 'is-ok' : 'is-try-again'}">${escapeHtml(academySession.feedback.text)}</div>`
      : '';

    return `
      <div class="academy-lesson-view">
        <div class="academy-lesson-topbar">
          <button type="button" class="action-btn secondary" data-academy-back="true">← Back</button>
          <strong>${lesson.icon} ${escapeHtml(lesson.title)}</strong>
        </div>
        ${bodyHtml}
        ${feedbackHtml}
      </div>
    `;
  }

  function renderCastleTab(state) {
    const castleState = state.castle || {};
    const validViews = ['exterior', 'throne', 'bedroom', 'kitchen', 'ballroom'];
    const activeView = validViews.includes(castleState.activeView) ? castleState.activeView : 'exterior';
    const viewConfig = (castleConfig && castleConfig[activeView]) || {};
    const viewState = castleState[activeView] || {};
    const activeChar = getActiveCharacter(state);
    const princessSvg =
      activeView === 'throne' || activeView === 'bedroom' || activeView === 'kitchen'
        ? renderPaperDollSvg(activeChar, config, {})
        : '';
    const sceneSvg =
      activeView === 'ballroom'
        ? renderBallroomSvg(state.ballroom, ballroomConfig, activeChar, config)
        : renderCastleSceneSvg(castleState, castleConfig, { princessSvg });

    const categoriesByView = {
      exterior: [
        { key: 'styles', stateKey: 'style', label: '🏰 Castle Style' },
        { key: 'wallColors', stateKey: 'wallColor', label: '🧱 Wall Color' },
        { key: 'roofColors', stateKey: 'roofColor', label: '🔺 Roof Color' },
        { key: 'flags', stateKey: 'flags', label: '🚩 Flags' },
        { key: 'gates', stateKey: 'gates', label: '🚪 Royal Gate' },
        { key: 'gardens', stateKey: 'gardens', label: '🌸 Garden & Pond' }
      ],
      throne: [
        { key: 'wallColors', stateKey: 'wallColor', label: '🎨 Wall Color' },
        { key: 'rugs', stateKey: 'rugs', label: '🧶 Royal Rug' },
        { key: 'thrones', stateKey: 'thrones', label: '👑 Throne' },
        { key: 'chandeliers', stateKey: 'chandeliers', label: '✨ Chandelier' },
        { key: 'banners', stateKey: 'banners', label: '🎗️ Wall Drapes' },
        { key: 'windows', stateKey: 'windows', label: '🪟 Window View' }
      ],
      bedroom: [
        { key: 'wallColors', stateKey: 'wallColor', label: '🎨 Wall Color' },
        { key: 'beds', stateKey: 'beds', label: '🛏️ Royal Bed' },
        { key: 'bedding', stateKey: 'bedding', label: '🛌 Bedding' },
        { key: 'rugs', stateKey: 'rugs', label: '🧶 Cozy Rug' },
        { key: 'lamps', stateKey: 'lamps', label: '💡 Night Lamp' },
        { key: 'plushies', stateKey: 'plushies', label: '🧸 Plushie' }
      ],
      kitchen: [
        { key: 'wallColors', stateKey: 'wallColor', label: '🎨 Wall Color' },
        { key: 'tables', stateKey: 'tables', label: '🍽️ Dining Table' },
        { key: 'tablecloths', stateKey: 'tablecloths', label: '🧺 Tablecloth' },
        { key: 'hearths', stateKey: 'hearths', label: '🔥 Kitchen Hearth' },
        { key: 'centerpieces', stateKey: 'centerpieces', label: '🫖 Centerpiece' }
      ]
    };
    const categories = categoriesByView[activeView] || [];

    const roomInteractiveControls =
      activeView === 'bedroom'
        ? `
          <div class="control-group" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
            <button type="button" class="pill-btn ${viewState.sleeping ? 'is-active' : ''}" data-bedroom-toggle="sleeping">
              ${viewState.sleeping ? '☀️ Wake Up' : '💤 Sleep in Bed'}
            </button>
            <button type="button" class="pill-btn ${viewState.lampOn !== false ? 'is-active' : ''}" data-bedroom-toggle="lampOn">
              ${viewState.lampOn !== false ? '💡 Lamp: On' : '🌙 Lamp: Off'}
            </button>
          </div>
        `
        : activeView === 'kitchen'
          ? `
            <div class="control-group" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px;">
              <button type="button" class="pill-btn" data-kitchen-cook="true">👩‍🍳 Ask Chef to Cook</button>
              <button type="button" class="pill-btn ${viewState.dining ? 'is-active' : ''}" data-kitchen-eat="true">
                ${viewState.dining ? '💖 Finish Meal' : '🍽️ Eat at Table'}
              </button>
              <span style="font-size:0.88rem;font-weight:700;">
                ${(ROYAL_DISHES.find((d) => d.id === viewState.currentDish) || ROYAL_DISHES[0]).icon}
                ${escapeHtml((ROYAL_DISHES.find((d) => d.id === viewState.currentDish) || ROYAL_DISHES[0]).label)}
              </span>
            </div>
          `
          : '';

    const bodyHtml =
      activeView === 'ballroom'
        ? `
          <div class="ballroom-layout">
            <section class="stage-card is-ballroom-mode ballroom-hero-stage" aria-label="Royal Ballroom Stage">
              <div class="princess-banner">${escapeHtml(activeChar.name)}</div>
              <div class="doll-stage is-ballroom-stage">
                ${sceneSvg}
                <div class="sparkle-burst-layer" aria-hidden="true">
                  <span>✨</span><span>⭐</span><span>💖</span><span>✨</span>
                </div>
              </div>
            </section>
            <div class="ballroom-lower-grid">
              <section class="controls-card" aria-label="Ballroom Studio">
                <div class="tab-panel">${renderTabPanel({ ...state, activeTab: 'ballroom' })}</div>
              </section>
              <section class="controls-card ballroom-piano-panel" aria-label="Royal Piano">
                ${renderPianoHtml()}
              </section>
            </div>
          </div>
        `
        : `
          <div class="castle-builder-grid">
            <div class="castle-preview-card">
              ${sceneSvg}
            </div>
            <div class="castle-controls-list">
              ${roomInteractiveControls}
              ${categories
                .map((cat) => {
                  const items = viewConfig[cat.key] || [];
                  const selectedId = viewState[cat.stateKey];
                  return `
                    <div class="control-group">
                      <div class="control-label">${cat.label}</div>
                      <div class="castle-option-grid">
                        ${items
                          .map((item) => {
                            const owned = isCastleItemOwned(state, item);
                            const isSelected = selectedId === item.id;
                            const swatch = item.hex
                              ? `<span class="castle-swatch" style="background:${item.hex}"></span>`
                              : `<span class="castle-opt-icon">${item.icon || '✨'}</span>`;
                            return `
                              <button
                                type="button"
                                class="castle-opt-btn ${isSelected ? 'is-active' : ''} ${!owned ? 'is-locked' : ''}"
                                data-castle-view-target="${activeView}"
                                data-castle-cat="${cat.stateKey}"
                                data-castle-item="${item.id}"
                                data-castle-owned="${owned ? '1' : '0'}"
                              >
                                ${swatch}
                                <span class="castle-opt-label">${escapeHtml(item.label)}</span>
                                ${!owned ? `<span class="castle-lock-badge">🔒 ${item.price}⭐</span>` : ''}
                              </button>
                            `;
                          })
                          .join('')}
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </div>
        `;

    return `
      <div class="castle-builder-layout">
        <div class="castle-builder-header">
          <div>
            <h2>🏰 My Castle</h2>
            <p>Customize your castle rooms, kitchen, bedroom & ballroom!</p>
          </div>
          <div class="castle-header-actions">
            <div class="castle-view-toggle" role="tablist" aria-label="Castle View">
              <button type="button" class="pill-btn ${activeView === 'exterior' ? 'is-active' : ''}" data-castle-view="exterior">🏰 Exterior</button>
              <button type="button" class="pill-btn ${activeView === 'throne' ? 'is-active' : ''}" data-castle-view="throne">👑 Throne Room</button>
              <button type="button" class="pill-btn ${activeView === 'bedroom' ? 'is-active' : ''}" data-castle-view="bedroom">🛏️ Bedroom</button>
              <button type="button" class="pill-btn ${activeView === 'kitchen' ? 'is-active' : ''}" data-castle-view="kitchen">🍽️ Kitchen & Dining</button>
              <button type="button" class="pill-btn ${activeView === 'ballroom' ? 'is-active' : ''}" data-castle-view="ballroom">💃 Ballroom</button>
            </div>
            <button type="button" class="pill-btn castle-shop-shortcut" data-goto-shop="true">🛍️ Visit Shop (⭐ ${state.academy?.stars ?? 0})</button>
          </div>
        </div>
        ${bodyHtml}
      </div>
    `;
  }

  function renderCarriageTab(state) {
    const cgState = state.carriage || {};
    const cgConfig = (castleConfig && castleConfig.carriage) || {};
    const activeChar = getActiveCharacter(state);
    const princessSvg = renderPaperDollSvg(activeChar, config, { includePet: false });
    const savedMaya = state.pals && state.pals['new-princess-at-school'];
    const mayaData = savedMaya || {
      ...createInitialState(config).princess,
      name: 'Princess Maya',
      skinTone: 'warm-tan',
      hairstyle: 'long-braid',
      hairColor: 'espresso-brown',
      gown: 'sparkle-tulle',
      gownColor: 'lavender-dream',
      tiara: 'royal-crown',
      petId: 'none'
    };
    const mayaSvg = renderPaperDollSvg(mayaData, config, { includePet: false });
    const princeSkin = (config?.palettes?.skinTones || []).find((c) => c.id === state.ballroom?.princeSkinToneId);
    const princeHair = (config?.palettes?.hairColors || []).find((c) => c.id === state.ballroom?.princeHairColorId);
    const princeConfig = {
      outfitColor: state.ballroom?.princeOutfitColor || 'royal-blue',
      skinHex: princeSkin?.hex || '#FCD5B5',
      hairHex: princeHair?.hex || '#4B2E1E'
    };
    const sceneSvg = renderCarriageSvg(cgState, cgConfig, {
      princessSvg,
      mayaSvg,
      princessConfig: config,
      princeConfig,
      travelPhase: carriageTravelPhase
    });
    const invited = Array.isArray(cgState.invitedFriends) ? cgState.invitedFriends : [];
    const isRiding = carriageTravelPhase === 'riding';

    const categories = [
      { key: 'styles', label: '🎃 Carriage Style' },
      { key: 'colors', label: '🎨 Carriage Color' },
      { key: 'wheels', label: '🛞 Trim & Wheels' },
      { key: 'horses', label: '🐴 Horses & Unicorns' },
      { key: 'banners', label: '👑 Banner & Decor' }
    ];

    return `
      <div class="castle-builder-layout">
        <div class="castle-builder-header">
          <div>
            <h2>🐴 Royal Carriage</h2>
            <p>Customize your carriage, pick a destination & invite friends!</p>
          </div>
          <div class="castle-header-actions">
            <button type="button" class="pill-btn ${isRiding ? 'is-active' : ''}" data-carriage-ride="toggle">${isRiding ? '🛑 Stop Ride' : '✨ Take a Ride!'}</button>
            <button type="button" class="pill-btn castle-shop-shortcut" data-goto-shop="true">🛍️ Visit Shop (⭐ ${state.academy?.stars ?? 0})</button>
          </div>
        </div>
        <div class="castle-builder-grid">
          <div class="castle-preview-card">
            ${sceneSvg}
          </div>
          <div class="castle-controls-list">
            <div class="control-group">
              <div class="control-label">🗺️ Travel to Destination</div>
              <div class="castle-option-grid">
                ${CARRIAGE_DESTINATIONS.map(
                  (d) => `
                    <button type="button" class="castle-opt-btn ${cgState.destination === d.id ? 'is-active' : ''}" data-carriage-dest="${d.id}">
                      <span class="castle-opt-icon">${d.icon}</span>
                      <span class="castle-opt-label">${escapeHtml(d.label)}</span>
                    </button>
                  `
                ).join('')}
              </div>
            </div>
            <div class="control-group">
              <div class="control-label">👯 Invite Friends to Visit</div>
              <div class="castle-option-grid">
                ${CARRIAGE_FRIENDS.map(
                  (f) => `
                    <button type="button" class="castle-opt-btn ${invited.includes(f.id) ? 'is-active' : ''}" data-carriage-friend="${f.id}">
                      <span class="castle-opt-icon">${f.icon}</span>
                      <span class="castle-opt-label">${escapeHtml(f.label)}</span>
                    </button>
                  `
                ).join('')}
              </div>
            </div>
            ${categories
              .map((cat) => {
                const items = cgConfig[cat.key] || [];
                const selectedId = cgState[cat.key];
                return `
                  <div class="control-group">
                    <div class="control-label">${cat.label}</div>
                    <div class="castle-option-grid">
                      ${items
                        .map((item) => {
                          const owned = isCastleItemOwned(state, item);
                          const isSelected = selectedId === item.id;
                          const swatch = item.hex
                            ? `<span class="castle-swatch" style="background:${item.hex}"></span>`
                            : `<span class="castle-opt-icon">${item.icon || '✨'}</span>`;
                          return `
                            <button
                              type="button"
                              class="castle-opt-btn ${isSelected ? 'is-active' : ''} ${!owned ? 'is-locked' : ''}"
                              data-carriage-cat="${cat.key}"
                              data-carriage-item="${item.id}"
                              data-carriage-owned="${owned ? '1' : '0'}"
                            >
                              ${swatch}
                              <span class="castle-opt-label">${escapeHtml(item.label)}</span>
                              ${!owned ? `<span class="castle-lock-badge">🔒 ${item.price}⭐</span>` : ''}
                            </button>
                          `;
                        })
                        .join('')}
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;
  }

  function renderShopTab(state) {
    const stars = state.academy?.stars ?? 0;
    const allItems = getShopItems(castleConfig);
    const filtered = shopFilter === 'all' ? allItems : allItems.filter((i) => i.view === shopFilter);

    return `
      <div class="royal-shop-layout">
        <div class="royal-shop-header">
          <div>
            <h2>🛍️ Royal Shop</h2>
            <p>Spend your earned Royal Stars on special castle treasures!</p>
          </div>
          <div class="royal-shop-actions">
            <span class="hub-stat-pill shop-star-balance">⭐ ${stars} Royal Stars</span>
            <button type="button" class="pill-btn" data-goto-castle="true">🏰 Back to Castle</button>
          </div>
        </div>
        ${
          shopNotice
            ? `<div class="shop-notice ${shopNotice.ok ? 'is-success' : 'is-warn'}">${escapeHtml(shopNotice.text)}</div>`
            : ''
        }
        <div class="shop-filter-bar">
          <button type="button" class="pill-btn ${shopFilter === 'all' ? 'is-active' : ''}" data-shop-filter="all">✨ All (${allItems.length})</button>
          <button type="button" class="pill-btn ${shopFilter === 'exterior' ? 'is-active' : ''}" data-shop-filter="exterior">🏰 Exterior</button>
          <button type="button" class="pill-btn ${shopFilter === 'throne' ? 'is-active' : ''}" data-shop-filter="throne">👑 Throne Room</button>
        </div>
        <div class="royal-shop-grid">
          ${filtered
            .map((item) => {
              const owned = isCastleItemOwned(state, item);
              const canAfford = stars >= item.price;
              const preview = item.hex
                ? `<span class="shop-item-swatch" style="background:${item.hex}"></span>`
                : `<span class="shop-item-icon">${item.icon || '✨'}</span>`;
              return `
                <div class="shop-item-card ${owned ? 'is-owned' : ''}">
                  <div class="shop-item-top">
                    ${preview}
                    <span class="shop-item-cat">${escapeHtml(item.categoryLabel)}</span>
                  </div>
                  <div class="shop-item-title">${escapeHtml(item.label)}</div>
                  <div class="shop-item-desc">${escapeHtml(item.description || 'Special royal castle upgrade')}</div>
                  <div class="shop-item-footer">
                    ${
                      owned
                        ? `<span class="shop-owned-badge">✅ Owned</span>`
                        : `<button type="button" class="pill-btn shop-buy-btn ${!canAfford ? 'is-disabled' : ''}" data-shop-buy="${item.id}" ${!canAfford ? 'disabled' : ''}>Buy for ⭐ ${item.price}</button>`
                    }
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  }

  function renderTabPanel(state) {
    if (state.activeTab === 'castle') return renderCastleTab(state);
    if (state.activeTab === 'carriage') return renderCarriageTab(state);
    if (state.activeTab === 'shop') return renderShopTab(state);
    const p = getActiveCharacter(state);
    const palettes = config.palettes;
    const items = config.items;

    switch (state.activeTab) {
      case 'profile':
        return `
          <div class="panel-section">
            <label class="field-label" for="princess-name-input">Royal Name</label>
            <div class="name-row">
              <input id="princess-name-input" class="text-input" type="text" maxlength="60" value="${escapeHtml(p.name)}" placeholder="Enter princess name..." />
              <button type="button" class="action-btn secondary" data-action="random-name">🎲 Random Royal Name</button>
            </div>
          </div>
          <div class="panel-section">
            <h3 class="section-title">Skin Tone</h3>
            ${renderSwatches(palettes.skinTones, p.skinTone, 'skin-tone')}
          </div>
        `;
      case 'hair':
        return `
          <div class="panel-section">
            <h3 class="section-title">Hairstyle</h3>
            ${renderItemButtons(items.hairstyles, p.hairstyle, 'hairstyle')}
          </div>
          <div class="panel-section">
            <h3 class="section-title">Hair Color</h3>
            ${renderSwatches(palettes.hairColors, p.hairColor, 'hair-color')}
          </div>
        `;
      case 'gowns': {
        const isCustom = p.gownMode === 'custom';
        const customOpts = config.customGownOptions || {};
        const cg = p.customGown || {};
        const renderCustomColorSwatches = (selectedHex, colorField) => `
          <div class="swatch-grid">
            ${(customOpts.colors || [])
              .map((c) => {
                const active = c.hex.toLowerCase() === String(selectedHex || '').toLowerCase() ? 'is-active' : '';
                return `<button type="button" class="swatch-btn ${active}" data-custom-gown-color="${colorField}" data-color-hex="${c.hex}" title="${escapeHtml(c.label)}" aria-label="${escapeHtml(c.label)}" style="--swatch-bg: ${c.hex}"></button>`;
              })
              .join('')}
          </div>`;
        const renderCustomButtons = (list, selectedId, field) => `
          <div class="option-grid">
            ${(list || [])
              .map((item) => {
                const active = item.id === selectedId ? 'is-active' : '';
                return `<button type="button" class="option-btn ${active}" data-custom-gown-field="${field}" data-value="${item.id}">${escapeHtml(item.label)}</button>`;
              })
              .join('')}
          </div>`;

        return `
          <div class="panel-section">
            <div class="gown-mode-toggle" role="group" aria-label="Gown Design Mode">
              <button type="button" class="option-btn ${!isCustom ? 'is-active' : ''}" data-gown-mode="preset">👗 Preset Gowns</button>
              <button type="button" class="option-btn ${isCustom ? 'is-active' : ''}" data-gown-mode="custom">✨ Design Your Own</button>
            </div>
          </div>
          ${isCustom
            ? `
              <div class="panel-section">
                <h3 class="section-title">Bodice</h3>
                ${renderCustomButtons(customOpts.bodices, cg.bodiceId, 'bodiceId')}
              </div>
              <div class="panel-section">
                <h3 class="section-title">Skirt</h3>
                ${renderCustomButtons(customOpts.skirts, cg.skirtId, 'skirtId')}
              </div>
              <div class="panel-section">
                <h3 class="section-title">Sleeves</h3>
                ${renderCustomButtons(customOpts.sleeves, cg.sleevesId, 'sleevesId')}
              </div>
              <div class="panel-section">
                <h3 class="section-title">Waist Trim</h3>
                ${renderCustomButtons(customOpts.waistTrims, cg.waistTrimId, 'waistTrimId')}
              </div>
              <div class="panel-section">
                <h3 class="section-title">Pattern</h3>
                ${renderCustomButtons(customOpts.patterns, cg.patternId, 'patternId')}
              </div>
              <div class="panel-section">
                <h3 class="section-title">Skirt Color</h3>
                ${renderCustomColorSwatches(cg.skirtColor, 'skirtColor')}
              </div>
              <div class="panel-section">
                <h3 class="section-title">Bodice Color</h3>
                ${renderCustomColorSwatches(cg.bodiceColor, 'bodiceColor')}
              </div>
              <div class="panel-section">
                <h3 class="section-title">Trim &amp; Pattern Color</h3>
                ${renderCustomColorSwatches(cg.trimColor, 'trimColor')}
              </div>
            `
            : `
              <div class="panel-section">
                <h3 class="section-title">Royal Gown</h3>
                ${renderItemButtons(items.gowns, p.gown, 'gown')}
              </div>
              <div class="panel-section">
                <h3 class="section-title">Gown Color</h3>
                ${renderSwatches(palettes.gownColors, p.gownColor, 'gown-color', 'primary')}
              </div>
            `}
        `;
      }
      case 'tiaras':
        return `
          <div class="panel-section">
            <h3 class="section-title">Tiara & Crown</h3>
            ${renderItemButtons(items.tiaras, p.tiara, 'tiara')}
          </div>
          <div class="panel-section">
            <h3 class="section-title">Metal</h3>
            ${renderSwatches(palettes.tiaraMetals, p.tiaraMetal, 'tiara-metal')}
          </div>
          <div class="panel-section">
            <h3 class="section-title">Gemstone</h3>
            ${renderSwatches(palettes.tiaraGems, p.tiaraGem, 'tiara-gem')}
          </div>
          <div class="panel-section">
            <h3 class="section-title">Tiara Size</h3>
            ${renderItemButtons(palettes.tiaraSizes || [], p.tiaraSizeId, 'tiaraSizeId')}
          </div>
          <div class="panel-section">
            <h3 class="section-title">Tiara Sparkle</h3>
            ${renderItemButtons(palettes.tiaraEffects || [], p.tiaraEffectId, 'tiaraEffectId')}
          </div>
          <div class="panel-section">
            <h3 class="section-title">Necklace</h3>
            ${renderItemButtons(items.accessories.necklaces, p.necklace, 'necklace')}
          </div>
        `;
      case 'accessories':
        return `
          <div class="panel-section">
            <h3 class="section-title">Handheld Magic</h3>
            ${renderItemButtons(items.accessories.handheld, p.handheld, 'handheld')}
          </div>
          <div class="panel-section">
            <h3 class="section-title">Fairy & Butterfly Wings</h3>
            ${renderItemButtons(items.accessories.wings, p.wings, 'wings')}
          </div>
          <div class="panel-section">
            <h3 class="section-title">Princess Shoes</h3>
            ${renderItemButtons(items.shoes || [], p.shoesId, 'shoesId')}
          </div>
          <div class="panel-section">
            <h3 class="section-title">Shoe Color</h3>
            ${renderSwatches(palettes.shoeColors || [], p.shoeColorId, 'shoeColorId')}
          </div>
        `;
      case 'makeup':
        return `
          <div class="panel-section">
            <div class="section-header-row">
              <h3 class="section-title">Lipstick</h3>
              <button type="button" class="action-btn small secondary" data-action="clear-makeup">✨ Clear Makeup</button>
            </div>
            ${renderSwatches(palettes.makeup.lipstick, p.makeup.lipstick, 'makeup-lipstick')}
          </div>
          <div class="panel-section">
            <h3 class="section-title">Blush</h3>
            ${renderSwatches(palettes.makeup.blush, p.makeup.blush, 'makeup-blush')}
          </div>
          <div class="panel-section">
            <h3 class="section-title">Eyeshadow</h3>
            ${renderSwatches(palettes.makeup.eyeshadow, p.makeup.eyeshadow, 'makeup-eyeshadow')}
          </div>
          <div class="panel-section">
            <h3 class="section-title">Face Gems</h3>
            ${renderItemButtons(palettes.makeup.faceGems, p.makeup.faceGems, 'makeup-facegems')}
          </div>
        `;
      case 'ballroom': {
        const b = state.ballroom || {};
        const renderBallroomOptions = (title, field, list) => `
          <div class="panel-section">
            <h3>${title}</h3>
            <div class="option-grid">
              ${(list || [])
                .map(
                  (item) =>
                    `<button type="button" class="option-btn ${item.id === b[field] ? 'is-active' : ''}" data-ballroom-field="${field}" data-ballroom-value="${item.id}">${escapeHtml(item.label)}</button>`
                )
                .join('')}
            </div>
          </div>
        `;
        return `
          <div class="panel-section">
            <h3>Dance with the Prince</h3>
            <div class="action-row">
              <button type="button" class="primary-btn ${b.dancing ? 'is-active' : ''}" data-action="toggle-dance">
                ${b.dancing ? '💃 Dancing Together!' : '💃 Dance with the Prince'}
              </button>
            </div>
            <div class="swatch-grid" style="margin-top: 10px;">
              ${PRINCE_OUTFIT_COLORS.map(
                (c) =>
                  `<button type="button" class="swatch-btn ${c.id === b.princeOutfitColor ? 'is-active' : ''}" data-ballroom-field="princeOutfitColor" data-ballroom-value="${c.id}" title="${escapeHtml(c.label)}" aria-label="Prince ${escapeHtml(c.label)}" style="--swatch-bg: ${c.primary}"></button>`
              ).join('')}
            </div>
            <div class="swatch-grid" style="margin-top: 8px;">
              ${(config?.palettes?.skinTones || [])
                .map(
                  (c) =>
                    `<button type="button" class="swatch-btn ${c.id === b.princeSkinToneId ? 'is-active' : ''}" data-ballroom-field="princeSkinToneId" data-ballroom-value="${c.id}" title="Prince Skin: ${escapeHtml(c.label)}" aria-label="Prince Skin ${escapeHtml(c.label)}" style="--swatch-bg: ${c.hex}"></button>`
                )
                .join('')}
            </div>
            <div class="swatch-grid" style="margin-top: 8px;">
              ${(config?.palettes?.hairColors || [])
                .map(
                  (c) =>
                    `<button type="button" class="swatch-btn ${c.id === b.princeHairColorId ? 'is-active' : ''}" data-ballroom-field="princeHairColorId" data-ballroom-value="${c.id}" title="Prince Hair: ${escapeHtml(c.label)}" aria-label="Prince Hair ${escapeHtml(c.label)}" style="--swatch-bg: ${c.hex}"></button>`
                )
                .join('')}
            </div>
          </div>
          ${renderBallroomOptions('Dance Style', 'danceStyle', ballroomConfig?.danceStyles)}
          <div class="panel-section">
            <h3>Invite Royal Guests</h3>
            <div class="action-row" style="margin-bottom: 10px;">
              <button type="button" class="option-btn" data-action="invite-all-guests">🎉 Invite Everyone</button>
              <button type="button" class="option-btn" data-action="clear-guests">Clear Floor</button>
            </div>
            <div class="option-grid">
              ${(ballroomConfig?.guests || [])
                .map((g) => {
                  const isInvited = Array.isArray(b.invitedGuests) && b.invitedGuests.includes(g.id);
                  return `<button type="button" class="option-btn ${isInvited ? 'is-active' : ''}" data-action="toggle-guest" data-guest-id="${g.id}">${escapeHtml(g.label)}</button>`;
                })
                .join('')}
            </div>
          </div>
          ${renderBallroomOptions('Sky & Windows', 'skyTheme', ballroomConfig?.skyThemes)}
          ${renderBallroomOptions('Chandelier', 'chandelier', ballroomConfig?.chandeliers)}
          ${renderBallroomOptions('Banners & Drapes', 'bannerStyle', ballroomConfig?.bannerStyles)}
          <div class="panel-section">
            <h3>Banner Color</h3>
            <div class="swatch-grid">
              ${(ballroomConfig?.bannerColors || [])
                .map(
                  (c) =>
                    `<button type="button" class="swatch-btn ${c.id === b.bannerColor ? 'is-active' : ''}" data-ballroom-field="bannerColor" data-ballroom-value="${c.id}" title="${escapeHtml(c.label)}" aria-label="${escapeHtml(c.label)}" style="--swatch-bg: ${c.hex}"></button>`
                )
                .join('')}
            </div>
          </div>
          ${renderBallroomOptions('Floor & Carpet', 'floor', ballroomConfig?.floors)}
          ${renderBallroomOptions('Flowers & Pillars', 'decor', ballroomConfig?.decors)}
        `;
      }

      case 'coloring': {
        const activePage = coloringController.getPage(state.coloring.activePageId);
        const pageFills = state.coloring.fillsByPage[activePage.id] || {};
        const pageDrawings = (state.coloring.drawingsByPage && state.coloring.drawingsByPage[activePage.id]) || [];
        const mode = state.coloring.mode === 'draw' ? 'draw' : 'fill';
        const brushSize = state.coloring.brushSize || 6;
        const canUndo = mode === 'draw' ? pageDrawings.length > 0 : coloringController.canUndo(activePage.id);
        return `
          <div class="coloring-layout">
            <div class="coloring-controls">
              <button type="button" class="action-btn secondary coloring-tools-toggle" data-action="toggle-coloring-tools" aria-expanded="${coloringToolsOpen}">
                ${coloringToolsOpen ? '▲ Hide Pages & Tools' : `🎨 Pages & Tools (${escapeHtml(activePage.title)} · ${mode === 'draw' ? 'Free Draw' : 'Tap to Fill'})`}
              </button>
              <div class="coloring-collapsible-tools ${coloringToolsOpen ? 'is-open' : ''}">
                <div class="panel-section">
                  <h3 class="section-title">Choose a Page</h3>
                  <div class="option-grid">
                    ${coloringData.pages
                      .map(
                        (pg) =>
                          `<button type="button" class="option-btn ${pg.id === activePage.id ? 'is-active' : ''}" data-coloring-page="${pg.id}">${escapeHtml(pg.title)}</button>`
                      )
                      .join('')}
                  </div>
                </div>
                <div class="panel-section">
                  <h3 class="section-title">Mode</h3>
                  <div class="option-grid">
                    <button type="button" class="option-btn ${mode === 'fill' ? 'is-active' : ''}" data-coloring-mode="fill">🪣 Tap to Fill</button>
                    <button type="button" class="option-btn ${mode === 'draw' ? 'is-active' : ''}" data-coloring-mode="draw">✏️ Free Draw</button>
                  </div>
                </div>
              </div>
              ${
                mode === 'draw'
                  ? `<div class="panel-section">
                <h3 class="section-title">Brush Size</h3>
                <div class="option-grid brush-size-grid">
                  <button type="button" class="option-btn ${brushSize === 3 ? 'is-active' : ''}" data-brush-size="3">Small</button>
                  <button type="button" class="option-btn ${brushSize === 6 ? 'is-active' : ''}" data-brush-size="6">Medium</button>
                  <button type="button" class="option-btn ${brushSize === 12 ? 'is-active' : ''}" data-brush-size="12">Large</button>
                </div>
              </div>`
                  : ''
              }
              <div class="panel-section">
                <h3 class="section-title">Color Palette</h3>
                <div class="swatch-grid">
                  ${coloringData.coloringPalette
                    .map(
                      (c) =>
                        `<button type="button" class="swatch-btn ${c.hex === state.coloring.selectedColor ? 'is-active' : ''}" data-coloring-color="${c.hex}" title="${escapeHtml(c.label)}" aria-label="${escapeHtml(c.label)}" style="--swatch-bg: ${c.hex}"></button>`
                    )
                    .join('')}
                </div>
              </div>
              <div class="panel-section coloring-actions">
                <button type="button" class="action-btn secondary" data-action="coloring-undo" ${canUndo ? '' : 'disabled'}>↩️ Undo</button>
                <button type="button" class="action-btn secondary" data-action="coloring-clear">🧹 Clear Page</button>
              </div>
            </div>
            <div class="coloring-canvas-wrap ${mode === 'draw' ? 'is-draw-mode' : ''}">
              ${renderColoringPageSvg(activePage, pageFills, pageDrawings)}
            </div>
          </div>
        `;
      }
      case 'powers-pets': {
        const charTypes = config.characterTypes || [];
        const powers = config.powers || [];
        const pets = config.pets || [];
        return `
          <div class="panel-section">
            <h3 class="section-title">Character Type</h3>
            <div class="option-grid">
              ${charTypes
                .map(
                  (ct) =>
                    `<button type="button" class="option-btn ${ct.id === p.characterTypeId ? 'is-active' : ''}" data-princess-field="characterTypeId" data-value="${ct.id}">${ct.icon || ''} ${escapeHtml(ct.name)}</button>`
                )
                .join('')}
            </div>
          </div>
          <div class="panel-section">
            <h3 class="section-title">Magical Power</h3>
            <div class="option-grid">
              ${powers
                .map(
                  (pw) =>
                    `<button type="button" class="option-btn ${pw.id === p.powerId ? 'is-active' : ''}" data-princess-field="powerId" data-value="${pw.id}">${pw.icon || ''} ${escapeHtml(pw.name)}</button>`
                )
                .join('')}
            </div>
            <div style="margin-top: 10px;">
              <button type="button" class="action-btn primary" data-action="use-power">✨ Use Power!</button>
            </div>
          </div>
          <div class="panel-section">
            <h3 class="section-title">Companion Pet</h3>
            <div class="option-grid">
              ${pets
                .map(
                  (pet) =>
                    `<button type="button" class="option-btn ${pet.id === p.petId ? 'is-active' : ''}" data-princess-field="petId" data-value="${pet.id}">${pet.icon || ''} ${escapeHtml(pet.name)}</button>`
                )
                .join('')}
            </div>
          </div>
          <div class="panel-section">
            <label class="section-title" for="pet-name-input">Pet Name</label>
            <input id="pet-name-input" class="text-input" type="text" maxlength="24" placeholder="Name your pet..." value="${escapeHtml(p.petName || '')}" />
          </div>
          <div class="panel-section">
            <h3 class="section-title">Pet Color</h3>
            <div class="swatch-grid">
              ${(config.petColors || [])
                .map(
                  (c) =>
                    `<button type="button" class="swatch-btn ${c.id === p.petColorId ? 'is-active' : ''}" data-princess-field="petColorId" data-value="${c.id}" title="${escapeHtml(c.label)}" aria-label="${escapeHtml(c.label)}" style="--swatch-bg: ${c.hex || 'linear-gradient(135deg, #F2CC8F 50%, #F5D0C5 50%)'}"></button>`
                )
                .join('')}
            </div>
          </div>
          <div class="panel-section">
            <h3 class="section-title">Pet Accessory</h3>
            <div class="option-grid">
              ${(config.petAccessories || [])
                .map(
                  (acc) =>
                    `<button type="button" class="option-btn ${acc.id === p.petAccessoryId ? 'is-active' : ''}" data-princess-field="petAccessoryId" data-value="${acc.id}">${acc.icon || ''} ${escapeHtml(acc.label)}</button>`
                )
                .join('')}
            </div>
          </div>
        `;
      }
      case 'academy':
        return renderAcademyTab(state);
      case 'episodes':
        return renderEpisodesTab(state);
      case 'pals': {
        const unlockedPals = Object.values(state.pals || {}).filter((pal) => pal && pal.unlocked);
        const activeId = state.activeCharacterId || 'main';
        return `
          <div class="control-group">
            <div class="group-title">👭 Princess Pals</div>
            <p class="group-hint">Choose which princess you want to dress up and customize!</p>
            <div class="pals-list" style="display:flex;flex-direction:column;gap:10px;margin-top:8px;">
              <div class="pal-card" style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,0.75);border:2px solid ${activeId === 'main' ? '#ff70a6' : 'rgba(255,112,166,0.2)'};">
                <div>
                  <div style="font-weight:700;">👑 ${escapeHtml(state.princess.name)}</div>
                  <div style="font-size:0.82rem;opacity:0.75;">My Princess</div>
                </div>
                <button type="button" class="${activeId === 'main' ? 'primary-btn' : 'pill-btn'}" data-select-character="main">
                  ${activeId === 'main' ? '✨ Customizing' : 'Customize'}
                </button>
              </div>
              ${unlockedPals.map((pal) => `
                <div class="pal-card" style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,0.75);border:2px solid ${activeId === pal.id ? '#ff70a6' : 'rgba(255,112,166,0.2)'};">
                  <div>
                    <div style="font-weight:700;">🌸 ${escapeHtml(pal.name)}</div>
                    <div style="font-size:0.82rem;opacity:0.75;">Princess Pal</div>
                  </div>
                  <button type="button" class="${activeId === pal.id ? 'primary-btn' : 'pill-btn'}" data-select-character="${escapeHtml(pal.id)}">
                    ${activeId === pal.id ? '✨ Customizing' : 'Customize'}
                  </button>
                </div>
              `).join('')}
            </div>
            ${unlockedPals.length === 0 ? `<p class="group-hint" style="margin-top:12px;">Complete Episode 1 with kindness to welcome Princess Maya as your first Princess Pal!</p>` : ''}
          </div>
        `;
      }
      default:
        return '';
    }
  }

  function renderPianoHtml() {
    const whiteKeys = PIANO_KEYS.filter((k) => !k.isBlack);
    const blackKeys = PIANO_KEYS.filter((k) => k.isBlack);
    return `
      <div class="royal-piano-card" aria-label="Royal Piano">
        <div class="piano-header">
          <span class="piano-title">🎹 Royal Piano</span>
          <div class="piano-songs">
            ${PRESET_SONGS.map(
              (song) =>
                `<button type="button" class="song-btn ${activeSongId === song.id ? 'is-active' : ''}" data-song-id="${song.id}">${song.icon} ${escapeHtml(song.label)}</button>`
            ).join('')}
            ${
              activeSongId
                ? `<button type="button" class="song-btn song-stop-btn" data-action="stop-song">⏹ Stop</button>`
                : ''
            }
          </div>
        </div>
        <div class="piano-keyboard" role="group" aria-label="Piano Keys C4 to C5">
          <div class="piano-whites">
            ${whiteKeys
              .map(
                (k) =>
                  `<button type="button" class="piano-key piano-key-white" data-piano-key="${k.id}" aria-label="${k.id}">
                    <span class="piano-note-label">${k.label}</span>
                    <span class="piano-key-hint">${k.keyHint}</span>
                  </button>`
              )
              .join('')}
          </div>
          <div class="piano-blacks">
            ${blackKeys
              .map((k) => {
                const leftPct = ((k.whiteIndex + 0.68) / whiteKeys.length) * 100;
                return `<button type="button" class="piano-key piano-key-black" data-piano-key="${k.id}" style="left: ${leftPct.toFixed(2)}%" aria-label="${k.id}">
                  <span class="piano-key-hint">${k.keyHint}</span>
                </button>`;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;

    if (savedFocus) {
      const restored = root.querySelector(`#${savedFocus.id}`);
      if (restored) {
        restored.focus();
        if (typeof savedFocus.start === 'number' && typeof savedFocus.end === 'number') {
          restored.setSelectionRange(savedFocus.start, savedFocus.end);
        }
      }
    }
  }

  function renderCastleHub(state, activeChar) {
    const stars = state.academy?.stars ?? 0;
    const completedLessons = state.academy?.completedLessons?.length ?? 0;
    const completedEpisodes = state.episodes?.completed?.length ?? 0;
    return `
      <section class="castle-hub" aria-label="Royal Castle Hub">
        <div class="castle-hub-hero">
          <div class="castle-hub-avatar">${renderPaperDollSvg(activeChar, config, { powerBurst: powerBurstActive })}</div>
          <div class="castle-hub-welcome">
            <div class="castle-hub-kicker">Welcome to Starlight Castle</div>
            <h2>${escapeHtml(activeChar.name)}</h2>
            <p>Choose a royal world to play, create, learn, and explore!</p>
            <div class="castle-hub-stats">
              <span class="hub-stat-pill">⭐ ${stars} Royal Stars</span>
              <span class="hub-stat-pill">🏫 ${completedLessons}/25 Lessons</span>
              <span class="hub-stat-pill">📖 ${completedEpisodes} Stories</span>
            </div>
          </div>
        </div>
        <div class="castle-world-grid">
          ${WORLDS.map(
            (w) => `
            <button type="button" class="world-card world-card--${w.id}" data-world="${w.id}">
              <span class="world-card-icon">${w.icon}</span>
              <span class="world-card-title">${w.label}</span>
              <span class="world-card-tagline">${w.tagline}</span>
              <span class="world-card-cta">Enter World →</span>
            </button>
          `
          ).join('')}
        </div>
      </section>
    `;
  }

  let lastDressingTab = 'profile';

  function render(state) {
    soundPlayer.setMuted(state.muted);
    pianoPlayer.setMuted(state.muted);
    const activeWorld = getActiveWorld(state.activeTab);
    if (activeWorld === 'dressing') {
      lastDressingTab = state.activeTab;
    }
    const isHub = activeWorld === 'hub';
    const isDressing = activeWorld === 'dressing';
    const isFullWidthWorld =
      activeWorld === 'coloring' ||
      activeWorld === 'academy' ||
      activeWorld === 'stories' ||
      activeWorld === 'castle' ||
      activeWorld === 'shop' ||
      activeWorld === 'carriage';
    const activeChar = getActiveCharacter(state);
    const isEditingPal = Boolean(state.activeCharacterId && state.activeCharacterId !== 'main' && state.pals?.[state.activeCharacterId]);
    const stageSvg = renderPaperDollSvg(activeChar, config, { powerBurst: powerBurstActive });

    const activeEl = document.activeElement;
    const savedFocus =
      activeEl && (activeEl.id === 'princess-name-input' || activeEl.id === 'pet-name-input')
        ? { id: activeEl.id, start: activeEl.selectionStart, end: activeEl.selectionEnd }
        : null;

    let mainContent = '';
    if (isHub) {
      mainContent = renderCastleHub(state, activeChar);
    } else if (isFullWidthWorld) {
      mainContent = `
        <section class="controls-card fullwidth-world-panel" aria-label="${activeWorld} World">
          <div class="tab-panel">${renderTabPanel(state)}</div>
        </section>
      `;
    } else {
      mainContent = `
        <section class="stage-card" aria-label="Princess Stage">
          <div class="princess-banner">${escapeHtml(activeChar.name)}</div>
          ${isEditingPal ? `
            <div class="editing-pal-badge" style="display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:6px;font-size:0.85rem;">
              <span style="background:rgba(255,112,166,0.18);color:#b81d65;padding:3px 10px;border-radius:999px;font-weight:700;">👭 Editing Pal: ${escapeHtml(activeChar.name)}</span>
              <button type="button" class="pill-btn" data-select-character="main" style="padding:2px 10px;font-size:0.8rem;">Back to My Princess</button>
            </div>
          ` : ''}
          <div class="doll-stage gentle-breathe">
            ${stageSvg}
            <div class="sparkle-burst-layer" aria-hidden="true">
              <span>✨</span><span>⭐</span><span>💖</span><span>✨</span>
            </div>
          </div>
        </section>

        <section class="controls-card" aria-label="Customization Studio">
          <nav class="dressing-subdock" role="tablist" aria-label="Dressing Room Categories">
            ${DRESSING_TABS.map(
              (t) => `<button type="button" role="tab" aria-selected="${state.activeTab === t.id}" class="subdock-btn ${state.activeTab === t.id ? 'is-active' : ''}" data-tab="${t.id}">
                <span class="subdock-icon">${t.icon}</span>
                <span class="subdock-label">${t.label}</span>
              </button>`
            ).join('')}
          </nav>
          <div class="tab-panel">
            ${renderTabPanel(state)}
          </div>
        </section>
      `;
    }

    root.innerHTML = `
      <div class="studio-shell">
        <header class="studio-header">
          <div class="brand">
            <button type="button" class="hub-home-btn ${isHub ? 'is-active' : ''}" data-action="go-hub" title="Royal Castle Hub">
              <span>🏰</span>
              <span class="hub-home-label">Hub</span>
            </button>
            <div class="brand-title">
              <span class="brand-crown">👑</span>
              <h1>Princess Play Time</h1>
            </div>
          </div>
          <nav class="world-hud" aria-label="Game Worlds">
            ${WORLDS.map(
              (w) => `<button type="button" class="world-hud-btn ${activeWorld === w.id ? 'is-active' : ''}" data-world="${w.id}">
                <span class="world-hud-icon">${w.icon}</span>
                <span class="world-hud-label">${w.shortLabel}</span>
              </button>`
            ).join('')}
          </nav>
          <div class="header-actions">
            ${isFullWidthWorld ? `<div class="hud-princess-pill" title="Active Princess">👑 ${escapeHtml(activeChar.name)}</div>` : ''}
            <div class="royal-stars-badge" title="Royal Stars earned in Academy">⭐ <span>${state.academy?.stars ?? 0}</span></div>
            <button type="button" class="action-btn primary" data-action="announce">Announce 🎺</button>
            <button type="button" class="icon-btn" data-action="toggle-mute" aria-label="${state.muted ? 'Unmute sound' : 'Mute sound'}" title="${state.muted ? 'Unmute' : 'Mute'}">
              ${state.muted ? '🔇' : '🔊'}
            </button>
          </div>
        </header>

        <main class="studio-main ${isDressing ? 'is-dressing-mode' : 'is-fullwidth-mode'}">
          ${mainContent}
        </main>
      </div>
    `;

    if (savedFocus) {
      const restored = root.querySelector(`#${savedFocus.id}`);
      if (restored) {
        restored.focus();
        if (typeof savedFocus.start === 'number' && typeof savedFocus.end === 'number') {
          restored.setSelectionRange(savedFocus.start, savedFocus.end);
        }
      }
    }
  }

  root.addEventListener('input', (event) => {
    const target = event.target;
    if (target && target.id === 'princess-name-input') {
      store.update((s) => {
        updateActiveCharacter(s, { name: target.value });
        return s;
      });
    } else if (target && target.id === 'pet-name-input') {
      store.update((s) => {
        updateActiveCharacter(s, { petName: target.value });
        return s;
      });
    }
  });

  root.addEventListener('click', (event) => {
    const btn = event.target.closest('button, .coloring-region');
    if (!btn) return;

    if (btn.dataset.episodeRead !== undefined) {
      speakText(btn.dataset.episodeRead, { muted: store.getState().muted });
      return;
    }

    if (btn.dataset.episodeChoice) {
      selectEpisodeChoice(btn.dataset.episodeChoice);
      return;
    }

    if (btn.dataset.episodeContinue) {
      const sceneEl = root.querySelector('.episode-scene-svg');
      if (sceneEl) {
        sceneEl.classList.add('is-transitioning');
        btn.disabled = true;
        setTimeout(advanceEpisodeBeat, 300);
      } else {
        advanceEpisodeBeat();
      }
      return;
    }

    if (btn.dataset.selectCharacter) {
      const charId = btn.dataset.selectCharacter;
      store.update((s) => {
        s.activeCharacterId = charId;
        return s;
      });
      soundPlayer.playCue('sparkle-select');
      return;
    }

    if (btn.dataset.academySubject) {
      academySubjectFilter = btn.dataset.academySubject;
      soundPlayer.playCue('ui-click');
      render(store.getState());
      return;
    }

    if (btn.dataset.episodeStart) {
      startEpisode(btn.dataset.episodeStart);
      return;
    }

    if (btn.dataset.episodeBack) {
      episodeSession.active = false;
      soundPlayer.playCue('ui-click');
      render(store.getState());
      return;
    }

    if (btn.dataset.episodeReplay) {
      episodeSession = {
        active: true,
        episodeId: episodeSession.episodeId,
        beatIndex: 0,
        kindnessCount: 0,
        selectedChoice: null,
        completed: false,
        justEarnedStars: 0,
        mayaPrincess: null
      };
      soundPlayer.playCue('ui-click');
      render(store.getState());
      return;
    }

    if (btn.dataset.academyLesson) {
      const lesson = getLessonById(lessonsConfig, btn.dataset.academyLesson);
      if (lesson) {
        soundPlayer.playCue('ui-click');
        clearAcademyAdvanceTimer();
        academySession = {
          lessonId: lesson.id,
          stepIndex: 0,
          feedback: null,
          pendingAdvance: null,
          completed: false,
          newlyAwarded: false,
          spellingTiles: lesson.type === 'spelling' && lesson.words?.[0] ? shuffleLetters(lesson.words[0].word) : [],
          enteredLetters: [],
          usedTileIds: [],
          playedNotes: []
        };
        render(store.getState());
      }
      return;
    }

    if (btn.dataset.academyBack) {
      soundPlayer.playCue('ui-click');
      clearAcademyAdvanceTimer();
      academySession.lessonId = null;
      academySession.feedback = null;
      render(store.getState());
      return;
    }

    if (btn.dataset.academyAnswer !== undefined) {
      if (academySession.pendingAdvance) return;
      const lesson = getLessonById(lessonsConfig, academySession.lessonId);
      const questions = lesson?.questions || [];
      const q = questions[academySession.stepIndex];
      if (!q) return;
      const selectedAnswer = btn.dataset.academyAnswer;
      const isCorrect = checkQuizAnswer(q, selectedAnswer);
      soundPlayer.playCue(isCorrect ? 'sparkle-magic' : 'ui-click');
      academySession.pendingAdvance = { selectedAnswer, isCorrect };
      academySession.feedback = {
        ok: isCorrect,
        text: isCorrect ? '✅ Correct!' : '❌ Try again next time!'
      };
      render(store.getState());
      academyAdvanceTimer = setTimeout(() => {
        academyAdvanceTimer = null;
        if (academySession.lessonId !== lesson.id) return;
        academySession.pendingAdvance = null;
        academySession.feedback = null;
        if (isCorrect) {
          if (academySession.stepIndex + 1 < questions.length) {
            academySession.stepIndex += 1;
          } else {
            finishAcademyLesson(lesson);
          }
        }
        render(store.getState());
      }, 1000);
      return;
    }

    if (btn.dataset.academyHearWord) {
      speakWord(btn.dataset.academyHearWord);
      return;
    }

    if (btn.dataset.academyClearSpell) {
      if (academySession.pendingAdvance) return;
      soundPlayer.playCue('ui-click');
      academySession.enteredLetters = [];
      academySession.usedTileIds = [];
      academySession.feedback = null;
      render(store.getState());
      return;
    }

    if (btn.dataset.academyTileId) {
      if (academySession.pendingAdvance) return;
      const lesson = getLessonById(lessonsConfig, academySession.lessonId);
      const words = lesson?.words || [];
      const entry = words[academySession.stepIndex];
      if (!entry) return;
      soundPlayer.playCue('ui-click');
      academySession.enteredLetters.push(btn.dataset.academyTileLetter);
      academySession.usedTileIds.push(btn.dataset.academyTileId);

      if (academySession.enteredLetters.length === entry.word.length) {
        const isCorrect = checkSpellingWord(entry.word, academySession.enteredLetters);
        if (isCorrect) soundPlayer.playCue('sparkle-magic');
        academySession.pendingAdvance = { isCorrect };
        academySession.feedback = {
          ok: isCorrect,
          text: isCorrect ? '✅ Correct!' : '❌ Try again next time!'
        };
        render(store.getState());
        academyAdvanceTimer = setTimeout(() => {
          academyAdvanceTimer = null;
          if (academySession.lessonId !== lesson.id) return;
          academySession.pendingAdvance = null;
          academySession.feedback = null;
          if (isCorrect) {
            if (academySession.stepIndex + 1 < words.length) {
              academySession.stepIndex += 1;
              academySession.enteredLetters = [];
              academySession.usedTileIds = [];
              academySession.spellingTiles = shuffleLetters(words[academySession.stepIndex].word);
            } else {
              finishAcademyLesson(lesson);
            }
          }
          render(store.getState());
        }, 1000);
      } else {
        academySession.feedback = null;
        render(store.getState());
      }
      return;
    }

    if (btn.dataset.academyPlayMelody) {
      const lesson = getLessonById(lessonsConfig, academySession.lessonId);
      const mel = lesson?.melodies?.[academySession.stepIndex];
      if (mel && Array.isArray(mel.notes)) {
        mel.notes.forEach((noteId, idx) => {
          setTimeout(() => {
            pianoPlayer.playNote(noteId, 0.35);
          }, idx * 420);
        });
      }
      return;
    }

    if (btn.dataset.academyClearMelody) {
      if (academySession.pendingAdvance) return;
      soundPlayer.playCue('ui-click');
      academySession.playedNotes = [];
      academySession.feedback = null;
      render(store.getState());
      return;
    }

    if (btn.dataset.academyNote) {
      if (academySession.pendingAdvance) return;
      const lesson = getLessonById(lessonsConfig, academySession.lessonId);
      const melodies = lesson?.melodies || [];
      const mel = melodies[academySession.stepIndex];
      if (!mel) return;
      const noteId = btn.dataset.academyNote;
      pianoPlayer.playNote(noteId, 0.35);
      academySession.playedNotes.push(noteId);

      if (academySession.playedNotes.length === mel.notes.length) {
        const isCorrect = checkMelodyEcho(mel.notes, academySession.playedNotes);
        if (isCorrect) soundPlayer.playCue('sparkle-magic');
        academySession.pendingAdvance = { isCorrect };
        academySession.feedback = {
          ok: isCorrect,
          text: isCorrect ? '✅ Correct!' : '❌ Try again next time!'
        };
        render(store.getState());
        academyAdvanceTimer = setTimeout(() => {
          academyAdvanceTimer = null;
          if (academySession.lessonId !== lesson.id) return;
          academySession.pendingAdvance = null;
          academySession.feedback = null;
          if (isCorrect) {
            if (academySession.stepIndex + 1 < melodies.length) {
              academySession.stepIndex += 1;
              academySession.playedNotes = [];
            } else {
              finishAcademyLesson(lesson);
            }
          }
          render(store.getState());
        }, 1000);
      } else {
        academySession.feedback = null;
        render(store.getState());
      }
      return;
    }

    if (btn.dataset.action === 'use-power') {
      soundPlayer.playCue('power-cast');
      powerBurstActive = true;
      render(store.getState());
      if (powerBurstTimer) clearTimeout(powerBurstTimer);
      powerBurstTimer = setTimeout(() => {
        powerBurstActive = false;
        powerBurstTimer = null;
        render(store.getState());
      }, 2600);
      return;
    }

    if (btn.dataset.gownMode) {
      const mode = btn.dataset.gownMode === 'custom' ? 'custom' : 'preset';
      soundPlayer.playCue('ui-click');
      store.update((s) => {
        updateActiveCharacter(s, { gownMode: mode });
        return s;
      });
      return;
    }

    if (btn.dataset.customGownField && btn.dataset.value) {
      const field = btn.dataset.customGownField;
      const value = btn.dataset.value;
      soundPlayer.playCue('dress-change');
      store.update((s) => {
        updateActiveCharacter(s, (c) => ({
          customGown: { ...c.customGown, [field]: value }
        }));
        return s;
      });
      return;
    }

    if (btn.dataset.customGownColor && btn.dataset.colorHex) {
      const field = btn.dataset.customGownColor;
      const hex = btn.dataset.colorHex;
      soundPlayer.playCue('dress-change');
      store.update((s) => {
        updateActiveCharacter(s, (c) => ({
          customGown: { ...c.customGown, [field]: hex }
        }));
        return s;
      });
      return;
    }

    if (btn.dataset.princessField && btn.dataset.value) {
      const field = btn.dataset.princessField;
      const value = btn.dataset.value;
      soundPlayer.playCue('dress-change');
      store.update((s) => {
        updateActiveCharacter(s, { [field]: value });
        return s;
      });
      return;
    }

    if (btn.classList.contains('coloring-region')) {
      const state = store.getState();
      if (state.coloring.mode === 'draw') return;
      const regionId = btn.dataset.regionId;
      const page = coloringController.getPage(state.coloring.activePageId);
      const { fillsByPage, changed } = coloringController.fillRegion(
        state.coloring.fillsByPage,
        page.id,
        regionId,
        state.coloring.selectedColor
      );
      if (changed) {
        soundPlayer.playCue('color-fill');
        store.update((s) => {
          s.coloring.fillsByPage = fillsByPage;
          return s;
        });
      }
      return;
    }

    if (btn.dataset.world) {
      const world = WORLDS.find((w) => w.id === btn.dataset.world);
      if (world) {
        soundPlayer.playCue(world.id === 'ballroom' ? 'ballroom-enter' : 'ui-click');
        store.update((s) => {
          s.activeTab = world.id === 'dressing' ? lastDressingTab : world.defaultTab;
          return s;
        });
      }
      return;
    }

    if (btn.dataset.tab) {
      soundPlayer.playCue(btn.dataset.tab === 'ballroom' ? 'ballroom-enter' : 'ui-click');
      store.update((s) => {
        s.activeTab = btn.dataset.tab;
        return s;
      });
      return;
    }

    if (btn.dataset.carriageRide) {
      if (carriageTravelTimer) {
        clearTimeout(carriageTravelTimer);
        carriageTravelTimer = null;
      }
      carriageTravelPhase = carriageTravelPhase === 'riding' ? 'idle' : 'riding';
      soundPlayer.playCue(carriageTravelPhase === 'riding' ? 'ballroom-enter' : 'ui-click');
      render(store.getState());
      return;
    }

    if (btn.dataset.carriageDest) {
      const nextDest = btn.dataset.carriageDest;
      const currentDest = store.getState()?.carriage?.destination;
      if (nextDest === currentDest && carriageTravelPhase === 'idle') {
        soundPlayer.playCue('sparkle-twinkle');
        return;
      }
      if (carriageTravelTimer) {
        clearTimeout(carriageTravelTimer);
        carriageTravelTimer = null;
      }
      carriageTravelPhase = 'departing';
      soundPlayer.playCue('ballroom-enter');
      render(store.getState());

      carriageTravelTimer = setTimeout(() => {
        carriageTravelPhase = 'arriving';
        store.update((s) => {
          s.carriage.destination = nextDest;
          return s;
        });
        carriageTravelTimer = setTimeout(() => {
          carriageTravelPhase = 'idle';
          carriageTravelTimer = null;
          soundPlayer.playCue('sparkle-twinkle');
          render(store.getState());
        }, 1700);
      }, 1500);
      return;
    }

    if (btn.dataset.carriageFriend) {
      soundPlayer.playCue('ui-click');
      const friendId = btn.dataset.carriageFriend;
      store.update((s) => {
        const list = Array.isArray(s.carriage.invitedFriends) ? s.carriage.invitedFriends : [];
        s.carriage.invitedFriends = list.includes(friendId)
          ? list.filter((id) => id !== friendId)
          : [...list, friendId];
        return s;
      });
      return;
    }

    if (btn.dataset.carriageItem) {
      const cat = btn.dataset.carriageCat;
      const itemId = btn.dataset.carriageItem;
      const owned = btn.dataset.carriageOwned === '1';
      if (!owned) {
        soundPlayer.playCue('ui-click');
        store.update((s) => {
          s.activeTab = 'shop';
          return s;
        });
        return;
      }
      soundPlayer.playCue('sparkle-twinkle');
      store.update((s) => {
        s.carriage[cat] = itemId;
        return s;
      });
      return;
    }

    if (btn.dataset.castleView) {
      const nextView = ['exterior', 'throne', 'bedroom', 'kitchen', 'ballroom'].includes(btn.dataset.castleView)
        ? btn.dataset.castleView
        : 'exterior';
      soundPlayer.playCue(nextView === 'ballroom' ? 'ballroom-enter' : 'ui-click');
      store.update((s) => {
        s.castle.activeView = nextView;
        return s;
      });
      return;
    }

    if (btn.dataset.bedroomToggle) {
      const field = btn.dataset.bedroomToggle;
      soundPlayer.playCue('ui-click');
      store.update((s) => {
        if (field === 'sleeping') s.castle.bedroom.sleeping = !s.castle.bedroom.sleeping;
        if (field === 'lampOn') s.castle.bedroom.lampOn = s.castle.bedroom.lampOn === false;
        return s;
      });
      return;
    }

    if (btn.dataset.kitchenCook) {
      soundPlayer.playCue('sparkle-twinkle');
      store.update((s) => {
        const idx = ROYAL_DISHES.findIndex((d) => d.id === s.castle.kitchen.currentDish);
        const next = ROYAL_DISHES[(idx + 1) % ROYAL_DISHES.length];
        s.castle.kitchen.currentDish = next.id;
        return s;
      });
      return;
    }

    if (btn.dataset.kitchenEat) {
      soundPlayer.playCue('sparkle-twinkle');
      store.update((s) => {
        s.castle.kitchen.dining = !s.castle.kitchen.dining;
        return s;
      });
      return;
    }

    if (btn.dataset.castleItem && btn.dataset.castleCat) {
      if (btn.dataset.castleOwned === '0') {
        soundPlayer.playCue('ui-click');
        shopNotice = { ok: false, text: 'Unlock this special item in the Royal Shop using ⭐ Royal Stars!' };
        store.update((s) => {
          s.activeTab = 'shop';
          return s;
        });
        return;
      }
      soundPlayer.playCue('sparkle');
      const viewTarget = ['exterior', 'throne', 'bedroom', 'kitchen'].includes(btn.dataset.castleViewTarget)
        ? btn.dataset.castleViewTarget
        : 'exterior';
      const cat = btn.dataset.castleCat;
      const itemId = btn.dataset.castleItem;
      store.update((s) => {
        if (s.castle && s.castle[viewTarget]) {
          s.castle[viewTarget][cat] = itemId;
        }
        return s;
      });
      return;
    }

    if (btn.dataset.gotoShop) {
      soundPlayer.playCue('ui-click');
      shopNotice = null;
      store.update((s) => {
        s.activeTab = 'shop';
        return s;
      });
      return;
    }

    if (btn.dataset.gotoCastle) {
      soundPlayer.playCue('ui-click');
      shopNotice = null;
      store.update((s) => {
        s.activeTab = 'castle';
        return s;
      });
      return;
    }

    if (btn.dataset.shopFilter) {
      soundPlayer.playCue('ui-click');
      shopFilter = btn.dataset.shopFilter;
      render(store.getState());
      return;
    }

    if (btn.dataset.shopBuy) {
      const allShopItems = getShopItems(castleConfig);
      const targetItem = allShopItems.find((i) => i.id === btn.dataset.shopBuy);
      const result = purchaseCastleItem(store.getState(), targetItem);
      if (result.ok) {
        soundPlayer.playCue('magic-wand');
        shopNotice = { ok: true, text: `🎉 Purchased "${targetItem.label}"! You can now use it in My Castle.` };
        store.update(() => result.nextState);
      } else {
        soundPlayer.playCue('ui-click');
        shopNotice = {
          ok: false,
          text:
            result.reason === 'insufficient-stars'
              ? 'Not enough Royal Stars ⭐ yet! Complete Academy lessons to earn more.'
              : 'Item is already owned.'
        };
        render(store.getState());
      }
      return;
    }

    if (btn.dataset.ballroomField && btn.dataset.ballroomValue) {
      const field = btn.dataset.ballroomField;
      const value = btn.dataset.ballroomValue;
      soundPlayer.playCue('sparkle-chime');
      store.update((s) => {
        s.ballroom[field] = value;
        return s;
      });
      return;
    }

    const action = btn.dataset.action;
    if (action === 'go-hub') {
      soundPlayer.playCue('ui-click');
      store.update((s) => {
        s.activeTab = 'hub';
        return s;
      });
      return;
    }
    if (action === 'toggle-mute') {
      const next = store.update((s) => {
        s.muted = !s.muted;
        return s;
      });
      syncBallroomDanceMusic(next);
      return;
    }

    if (action === 'announce') {
      const state = store.getState();
      soundPlayer.playCue('royal-fanfare');
      announcePrincess(getActiveCharacter(store.getState()).name, { muted: state.muted });
      triggerSparkle();
      return;
    }

    if (action === 'random-name') {
      soundPlayer.playCue('sparkle-chime');
      const nextName = generateRoyalName(config.royalNames);
      store.update((s) => {
        updateActiveCharacter(s, { name: nextName });
        return s;
      });
      triggerSparkle();
      return;
    }

    if (action === 'clear-makeup') {
      soundPlayer.playCue('makeup-clear');
      store.update((s) => {
        updateActiveCharacter(s, {
          makeup: {
            lipstick: 'none',
            blush: 'none',
            eyeshadow: 'none',
            faceGems: 'none'
          }
        });
        return s;
      });
      return;
    }

    if (action === 'toggle-coloring-tools') {
      coloringToolsOpen = !coloringToolsOpen;
      soundPlayer.playCue('ui-click');
      render(store.getState());
      return;
    }

    if (action === 'coloring-undo') {
      const state = store.getState();
      const page = coloringController.getPage(state.coloring.activePageId);
      if (state.coloring.mode === 'draw') {
        const { drawingsByPage, undone } = undoStroke(state.coloring.drawingsByPage, page.id);
        if (undone) {
          soundPlayer.playCue('color-undo');
          store.update((s) => {
            s.coloring.drawingsByPage = drawingsByPage;
            return s;
          });
        }
        return;
      }
      const { fillsByPage, undone } = coloringController.undo(state.coloring.fillsByPage, page.id);
      if (undone) {
        soundPlayer.playCue('color-undo');
        store.update((s) => {
          s.coloring.fillsByPage = fillsByPage;
          return s;
        });
      }
      return;
    }

    if (action === 'coloring-clear') {
      const state = store.getState();
      const page = coloringController.getPage(state.coloring.activePageId);
      soundPlayer.playCue('makeup-clear');
      if (state.coloring.mode === 'draw') {
        store.update((s) => {
          s.coloring.drawingsByPage = clearDrawings(s.coloring.drawingsByPage, page.id);
          return s;
        });
        return;
      }
      store.update((s) => {
        s.coloring.fillsByPage = coloringController.clearPage(s.coloring.fillsByPage, page.id);
        return s;
      });
      return;
    }

    if (btn.dataset.coloringMode) {
      soundPlayer.playCue('ui-click');
      store.update((s) => {
        s.coloring.mode = btn.dataset.coloringMode === 'draw' ? 'draw' : 'fill';
        return s;
      });
      return;
    }

    if (btn.dataset.brushSize) {
      soundPlayer.playCue('ui-click');
      const size = Number(btn.dataset.brushSize);
      if (Number.isFinite(size) && size > 0) {
        store.update((s) => {
          s.coloring.brushSize = size;
          return s;
        });
      }
      return;
    }

    if (btn.dataset.coloringPage) {
      soundPlayer.playCue('ui-click');
      store.update((s) => {
        s.coloring.activePageId = btn.dataset.coloringPage;
        return s;
      });
      return;
    }

    if (btn.dataset.coloringColor) {
      soundPlayer.playCue('ui-click');
      store.update((s) => {
        s.coloring.selectedColor = btn.dataset.coloringColor;
        return s;
      });
      return;
    }

    const princessUpdates = [
      ['skinTone', 'skinTone', 'dress-change'],
      ['hairstyle', 'hairstyle', 'dress-change'],
      ['hairColor', 'hairColor', 'dress-change'],
      ['gown', 'gown', 'dress-change'],
      ['gownColor', 'gownColor', 'dress-change'],
      ['tiara', 'tiara', 'sparkle-chime'],
      ['tiaraMetal', 'tiaraMetal', 'sparkle-chime'],
      ['tiaraGem', 'tiaraGem', 'sparkle-chime'],
      ['tiarasizeid', 'tiaraSizeId', 'sparkle-chime'],
      ['tiaraeffectid', 'tiaraEffectId', 'sparkle-chime'],
      ['necklace', 'necklace', 'sparkle-chime'],
      ['handheld', 'handheld', 'sparkle-chime'],
      ['wings', 'wings', 'sparkle-chime'],
      ['shoesid', 'shoesId', 'dress-change'],
      ['shoecolorid', 'shoeColorId', 'dress-change']
    ];

    for (const [dataKey, stateKey, cue] of princessUpdates) {
      if (btn.dataset[dataKey]) {
        soundPlayer.playCue(cue);
        store.update((s) => {
          updateActiveCharacter(s, { [stateKey]: btn.dataset[dataKey] });
          return s;
        });
        triggerSparkle();
        return;
      }
    }

    if (btn.dataset.action === 'toggle-dance') {
      soundPlayer.playCue('sparkle-chime');
      const next = store.update((s) => {
        s.ballroom.dancing = !s.ballroom.dancing;
        return s;
      });
      syncBallroomDanceMusic(next);
      triggerSparkle();
      return;
    }

    if (btn.dataset.action === 'toggle-guest' && btn.dataset.guestId) {
      const guestId = btn.dataset.guestId;
      soundPlayer.playCue('ui-click');
      store.update((s) => {
        const list = Array.isArray(s.ballroom.invitedGuests) ? s.ballroom.invitedGuests : [];
        if (list.includes(guestId)) {
          s.ballroom.invitedGuests = list.filter((id) => id !== guestId);
        } else {
          s.ballroom.invitedGuests = [...list, guestId];
        }
        return s;
      });
      return;
    }

    if (btn.dataset.action === 'invite-all-guests') {
      soundPlayer.playCue('sparkle-chime');
      const allIds = (ballroomConfig?.guests || []).map((g) => g.id);
      store.update((s) => {
        s.ballroom.invitedGuests = allIds;
        return s;
      });
      triggerSparkle();
      return;
    }

    if (btn.dataset.action === 'clear-guests') {
      soundPlayer.playCue('ui-click');
      store.update((s) => {
        s.ballroom.invitedGuests = [];
        return s;
      });
      return;
    }

    if (btn.dataset.songId) {
      const songId = btn.dataset.songId;
      activeSongId = songId;
      render(store.getState());
      pianoPlayer.playSong(songId, {
        onNote: (keyId, durationMs) => {
          flashPianoKey(keyId, durationMs);
        },
        onDone: () => {
          activeSongId = null;
          render(store.getState());
        }
      });
      return;
    }

    if (btn.dataset.action === 'stop-song') {
      pianoPlayer.stopSong();
      activeSongId = null;
      render(store.getState());
      return;
    }

    const makeupUpdates = [
      ['makeupLipstick', 'lipstick'],
      ['makeupBlush', 'blush'],
      ['makeupEyeshadow', 'eyeshadow'],
      ['makeupFacegems', 'faceGems']
    ];

    for (const [dataKey, makeupKey] of makeupUpdates) {
      if (btn.dataset[dataKey]) {
        soundPlayer.playCue('makeup-apply');
        store.update((s) => {
          updateActiveCharacter(s, (c) => ({
            makeup: { ...c.makeup, [makeupKey]: btn.dataset[dataKey] }
          }));
          return s;
        });
        triggerSparkle();
        return;
      }
    }
  });

  root.addEventListener('pointerdown', (e) => {
    const keyBtn = e.target.closest('[data-piano-key]');
    if (keyBtn) {
      const keyId = keyBtn.dataset.pianoKey;
      pianoPlayer.playNote(keyId, 360);
      flashPianoKey(keyId, 260);
      return;
    }

    const svg = e.target.closest('.coloring-svg');
    if (!svg) return;
    const state = store.getState();
    if (state.activeTab !== 'coloring' || state.coloring.mode !== 'draw') return;

    e.preventDefault();
    const pt = mapClientToSvg(svg, e.clientX, e.clientY);
    const layer = svg.querySelector('#layer-free-draw');
    if (!layer) return;

    const pathEl = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    pathEl.setAttribute('class', 'free-draw-stroke');
    pathEl.setAttribute('fill', 'none');
    pathEl.setAttribute('stroke', state.coloring.selectedColor);
    pathEl.setAttribute('stroke-width', String(state.coloring.brushSize || 6));
    pathEl.setAttribute('stroke-linecap', 'round');
    pathEl.setAttribute('stroke-linejoin', 'round');
    const d = `M ${pt.x} ${pt.y}`;
    pathEl.setAttribute('d', d);
    layer.appendChild(pathEl);

    activeDraw = {
      pointerId: e.pointerId,
      svg,
      pathEl,
      points: [pt],
      color: state.coloring.selectedColor,
      width: state.coloring.brushSize || 6,
      pageId: coloringController.getPage(state.coloring.activePageId).id
    };

    if (typeof svg.setPointerCapture === 'function') {
      try {
        svg.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors in synthetic events
      }
    }
  });

  let activeDraw = null;

  function mapClientToSvg(svg, clientX, clientY) {
    const ctm = typeof svg.getScreenCTM === 'function' ? svg.getScreenCTM() : null;
    if (ctm && typeof ctm.inverse === 'function') {
      const inv = ctm.inverse();
      const x = inv.a * clientX + inv.c * clientY + inv.e;
      const y = inv.b * clientX + inv.d * clientY + inv.f;
      return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
    }
    const rect = svg.getBoundingClientRect();
    const vb = svg.viewBox?.baseVal;
    const vbW = vb && vb.width ? vb.width : 500;
    const vbH = vb && vb.height ? vb.height : 600;
    const vbX = vb ? vb.x : 0;
    const vbY = vb ? vb.y : 0;
    const x = vbX + ((clientX - rect.left) / (rect.width || 1)) * vbW;
    const y = vbY + ((clientY - rect.top) / (rect.height || 1)) * vbH;
    return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
  }

  function buildStrokePath(points) {
    if (points.length === 0) return '';
    if (points.length === 1) return `M ${points[0].x} ${points[0].y} L ${points[0].x} ${points[0].y}`;
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i += 1) {
      d += ` L ${points[i].x} ${points[i].y}`;
    }
    return d;
  }

  root.addEventListener('pointermove', (e) => {
    if (!activeDraw || e.pointerId !== activeDraw.pointerId) return;
    const pt = mapClientToSvg(activeDraw.svg, e.clientX, e.clientY);
    const last = activeDraw.points[activeDraw.points.length - 1];
    if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < 1.5) return;
    activeDraw.points.push(pt);
    activeDraw.pathEl.setAttribute('d', buildStrokePath(activeDraw.points));
  });

  function finishDraw(e) {
    if (!activeDraw || e.pointerId !== activeDraw.pointerId) return;
    const { points, color, width, pageId } = activeDraw;
    activeDraw = null;
    const d = buildStrokePath(points);
    if (!d) return;
    soundPlayer.playCue('color-fill');
    store.update((s) => {
      s.coloring.drawingsByPage = addStroke(s.coloring.drawingsByPage, pageId, { color, width, d });
      return s;
    });
  }

  root.addEventListener('pointerup', finishDraw);
  root.addEventListener('pointercancel', finishDraw);

  if (typeof globalThis.addEventListener === 'function') {
    globalThis.addEventListener('keydown', (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (store.getState().activeTab !== 'ballroom') return;
      const keyObj = getKeyByKeyboard(e.key);
      if (!keyObj) return;
      pianoPlayer.playNote(keyObj.id, 360);
      flashPianoKey(keyObj.id, 260);
    });
  }

  function interruptTour(event) {
    if (event?.isTrusted && tourController.isActive()) {
      tourController.stop('user-input');
    }
  }
  globalThis.addEventListener('keydown', interruptTour, true);
  globalThis.addEventListener('pointerdown', interruptTour, true);
  root.addEventListener('input', interruptTour, true);

  const control = {
    getState() {
      // JSON round-trip guarantees callers never receive live state or DOM.
      return JSON.parse(JSON.stringify(getControlState()));
    },
    startTour() {
      return tourController.start();
    },
    stopTour() {
      return tourController.stop('api');
    },
    restart() {
      tourController.stop('restart');
      return tourController.start();
    }
  };

  globalThis.princess = {
    version: 1,
    control
  };

  store.subscribe(render);
  render(store.getState());
}
