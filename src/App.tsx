import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PLAYER_COLORS, TOKEN_OPTIONS } from './game/boardData';
import { soundEngine } from './game/audio';
import * as engine from './game/engine';
import { clearSavedGame, loadSavedGame, saveGameState } from './game/storage';
import { GameSettings, GameSnapshot, PlayerSetupConfig, TurnPhase } from './game/types';
import { Board } from './components/Board';
import { HudPanel } from './components/HudPanel';
import { SetupModal } from './components/SetupModal';
import { TitleDeedModal } from './components/TitleDeedModal';
import {
  AuctionModal,
  BuyPropertyModal,
  CardRevealModal,
  DebtModal,
  VictoryModal,
} from './components/ActionModals';
import { ManageModal } from './components/ManageModal';
import { TradeModal } from './components/TradeModal';
import { GlossaryModal } from './components/GlossaryModal';
import { QuizModal } from './components/QuizModal';

engine.setSoundPlayer((name) => soundEngine[`play${name}`]());

const STEP_MS = 95;
/** Pausas de la CPU; la carta dura más para que dé tiempo a leer la lección */
const BOT_DELAY_MS: Partial<Record<TurnPhase, number>> = { auction: 420, card_reveal: 3200 };

/** Fondo de la pantalla de inicio: un tablero vacío */
function createPreviewGame(): GameSnapshot {
  const names = ['Ana', 'Carlos', 'Elena', 'Marcos'];
  return engine.createGame(
    names.map((name, i) => ({
      id: `p${i + 1}`,
      name,
      isBot: i > 0,
      token: TOKEN_OPTIONS[i].id,
      color: PLAYER_COLORS[i],
    })),
    { freeParkingPool: true, quizEnabled: true, educationDifficulty: 'basico', roundLimit: 0 },
    'title'
  );
}

type Panel = 'manage' | 'trade' | 'glossary' | null;

export default function App() {
  const [game, setGame] = useState<GameSnapshot>(createPreviewGame);
  const gameRef = useRef(game);
  const [diceRolling, setDiceRolling] = useState(false);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());
  const [inspectTileId, setInspectTileId] = useState<number | null>(null);
  const [panel, setPanel] = useState<Panel>(null);

  /** Aplica una acción del motor exactamente una vez sobre el último estado */
  const act = useCallback((action: (snap: GameSnapshot) => GameSnapshot) => {
    const next = action(gameRef.current);
    if (next === gameRef.current) return;
    gameRef.current = next;
    setGame(next);
  }, []);

  const currentPlayer = game.players[game.currentPlayerIndex];
  const playing = game.screen === 'playing';
  const activeIsHuman = playing && !currentPlayer.isBot;
  const reading = panel === 'glossary' || inspectTileId !== null;

  useEffect(() => {
    document.body.dataset.state = game.screen;
    if (game.screen === 'playing') saveGameState(game);
    else if (game.screen === 'gameover') clearSavedGame();
  }, [game]);

  // Avance de la ficha y decisiones de la CPU. Dependen solo del estado guardado,
  // así que la partida se retoma igual después de recargar.
  useEffect(() => {
    if (game.screen !== 'playing') return;
    let timer: number | undefined;
    if (game.phase === 'moving') {
      timer = window.setTimeout(() => act(engine.stepMove), STEP_MS);
    } else if (!reading && engine.getActingBot(game)) {
      timer = window.setTimeout(() => act(engine.botStep), BOT_DELAY_MS[game.phase] ?? 650);
    }
    return () => window.clearTimeout(timer);
  }, [game, reading, act]);

  // Cada tirada crea un par de dados nuevo: eso dispara la animación
  const lastDice = useRef(game.dice);
  useEffect(() => {
    if (lastDice.current === game.dice) return;
    lastDice.current = game.dice;
    setDiceRolling(true);
    const timer = window.setTimeout(() => setDiceRolling(false), 430);
    return () => window.clearTimeout(timer);
  }, [game.dice]);

  // Los paneles del jugador se cierran al cambiar de turno
  useEffect(() => {
    setPanel((p) => (p === 'glossary' ? p : null));
  }, [game.currentPlayerIndex]);

  const toggleMute = useCallback(() => setMuted(soundEngine.toggleMute()), []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement | null)?.tagName === 'INPUT';
      if (e.key === 'Escape') {
        setInspectTileId(null);
        setPanel(null);
      } else if (!typing && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'm') {
        toggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleMute]);

  const show = (snap: GameSnapshot) => {
    setInspectTileId(null);
    setPanel(null);
    lastDice.current = snap.dice;
    act(() => snap);
  };

  const savedGame = useMemo(
    () => (game.screen === 'title' ? loadSavedGame() : null),
    [game.screen]
  );

  const startNewGame = (configs: PlayerSetupConfig[], settings: GameSettings) => {
    if (savedGame && !window.confirm('Hay una partida guardada y se borrará. ¿Empezar una nueva?')) return;
    show(engine.createGame(configs, settings));
  };

  const decide = playing && !game.quiz && panel !== 'manage';
  const winner = game.players.find((p) => p.id === game.winnerId);

  return (
    <main className="min-h-screen w-full bg-[#070b14] text-slate-100 flex items-center justify-center p-2 sm:p-3.5">
      <div className="w-full max-w-[1320px] flex flex-col lg:flex-row items-center lg:items-start justify-center gap-3.5">
        <div className="w-full flex-1 min-w-0">
          <Board
            players={game.players}
            properties={game.properties}
            currentPlayerId={currentPlayer.id}
            dice={game.dice}
            diceRolling={diceRolling}
            hasRolled={game.hasRolledThisTurn}
            poolMoney={game.poolMoney}
            freeParkingPool={game.settings.freeParkingPool}
            logs={game.logs}
            onTileClick={setInspectTileId}
            highlightedTileId={inspectTileId}
          />
        </div>

        <HudPanel
          players={game.players}
          properties={game.properties}
          currentPlayer={currentPlayer}
          turnNumber={game.turnNumber}
          round={game.round}
          roundLimit={game.settings.roundLimit}
          phase={game.phase}
          hasRolledThisTurn={game.hasRolledThisTurn}
          doublesCount={game.doublesCount}
          muted={muted}
          onRollDice={() => act(engine.rollRandomDice)}
          onPayJailBail={() => act(engine.payJailBail)}
          onUseJailCard={() => act(engine.useJailCard)}
          onOpenManage={() => setPanel('manage')}
          onOpenTrade={() => setPanel('trade')}
          onEndTurn={() => act(engine.endTurn)}
          onToggleMute={toggleMute}
          onNewGame={() => show({ ...gameRef.current, screen: 'title' })}
          onOpenGlossary={() => setPanel('glossary')}
          onInspectTile={setInspectTileId}
        />
      </div>

      {game.screen === 'title' && (
        <SetupModal
          savedSummary={
            savedGame
              ? `Ronda ${savedGame.round} · turno de ${savedGame.players[savedGame.currentPlayerIndex].name} · ${
                  savedGame.players.filter((p) => !p.bankrupt).length
                } jugadores activos`
              : undefined
          }
          onStartGame={startNewGame}
          onContinueGame={() => savedGame && show(savedGame)}
        />
      )}

      {decide && game.phase === 'buy_decision' && game.pendingTileId !== null && activeIsHuman && (
        <BuyPropertyModal
          tileId={game.pendingTileId}
          player={currentPlayer}
          discount={game.buyQuizDiscount}
          quizAvailable={game.settings.quizEnabled && !game.quizAttemptedForPhase}
          onStartQuiz={() => act((s) => engine.startQuiz(s, 'buy'))}
          onBuy={() => act(engine.buyProperty)}
          onAuction={() => act(engine.startAuction)}
          onOpenManage={() => setPanel('manage')}
        />
      )}

      {playing && game.phase === 'auction' && game.auction && (
        <AuctionModal
          key={`${game.auction.highestBid}-${game.auction.currentBidderIndex}`}
          auction={game.auction}
          players={game.players}
          onBid={(amount) => act((s) => engine.auctionBid(s, amount))}
          onPass={() => act(engine.auctionPass)}
        />
      )}

      {playing && game.phase === 'card_reveal' && game.drawnCard && (
        <CardRevealModal
          card={game.drawnCard.card}
          player={game.players.find((p) => p.id === game.drawnCard!.playerId) ?? currentPlayer}
          onConfirm={() => act(engine.confirmCard)}
        />
      )}

      {decide && game.phase === 'debt' && game.debt && activeIsHuman && (
        <DebtModal
          debt={game.debt}
          debtor={currentPlayer}
          creditor={game.players.find((p) => p.id === game.debt!.creditorId)}
          quizAvailable={game.settings.quizEnabled && !game.quizAttemptedForPhase}
          onStartQuiz={() => act((s) => engine.startQuiz(s, 'debt'))}
          onPay={() => act(engine.payDebt)}
          onOpenManage={() => setPanel('manage')}
          onBankrupt={() => {
            if (window.confirm(`¿Seguro que ${currentPlayer.name} se retira en bancarrota?`)) act(engine.goBankrupt);
          }}
        />
      )}

      {panel === 'manage' && activeIsHuman && (
        <ManageModal
          player={currentPlayer}
          properties={game.properties}
          onBuild={(id) => act((s) => engine.buildHouse(s, id))}
          onSellHouse={(id) => act((s) => engine.sellHouse(s, id))}
          onMortgage={(id) => act((s) => engine.mortgage(s, id))}
          onUnmortgage={(id) => act((s) => engine.unmortgage(s, id))}
          onClose={() => setPanel(null)}
        />
      )}

      {panel === 'trade' && activeIsHuman && (
        <TradeModal
          currentPlayer={currentPlayer}
          players={game.players}
          properties={game.properties}
          onExecuteTrade={(offer) => act((s) => engine.executeTrade(s, offer))}
          onClose={() => setPanel(null)}
        />
      )}

      {inspectTileId !== null && (
        <TitleDeedModal
          tileId={inspectTileId}
          properties={game.properties}
          players={game.players}
          onClose={() => setInspectTileId(null)}
        />
      )}

      {panel === 'glossary' && <GlossaryModal onClose={() => setPanel(null)} />}

      {playing && game.quiz && (
        <QuizModal
          quiz={game.quiz}
          onAnswer={(index) => act((s) => engine.answerQuiz(s, index))}
          onClose={() => act(engine.closeQuiz)}
        />
      )}

      {game.screen === 'gameover' && winner && (
        <VictoryModal
          winner={winner}
          players={game.players}
          properties={game.properties}
          round={game.round}
          quizStats={game.quizStats}
          educationDifficulty={game.settings.educationDifficulty}
          onNewGame={() => show({ ...gameRef.current, screen: 'title' })}
        />
      )}
    </main>
  );
}
