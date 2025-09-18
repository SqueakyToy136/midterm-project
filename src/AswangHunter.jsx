import React, { useEffect, useState } from 'react';

const STARTING_HP = 100;
const STORAGE_KEY = 'aswangHunterSave';

    // Main game component
function AswangHunter() {
  const [story, setStory] = useState(null);
  const [currentNodeKey, setCurrentNodeKey] = useState('start');
  const [inventory, setInventory] = useState([]);
  const [hp, setHp] = useState(STARTING_HP);
  const [message, setMessage] = useState('');
  const [gameOver, setGameOver] = useState(false);
  const [playerName, setPlayerName] = useState('');
  const [hasStarted, setHasStarted] = useState(false);

  // Load story.json
  useEffect(() => {
    fetch('/story.json')
      .then((res) => res.json())
      .then(setStory)
      .catch(() => setMessage('Failed to load story data.'));
  }, []);

  // Load saved game state
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed) {
          setCurrentNodeKey(parsed.currentNodeKey || 'start');
          setInventory(parsed.inventory || []);
          setHp(typeof parsed.hp === 'number' ? parsed.hp : STARTING_HP);
          setPlayerName(parsed.playerName || '');
          setHasStarted(parsed.hasStarted || false);
          setGameOver(parsed.gameOver || false);
          setMessage(parsed.message || '');
        }
      } catch {
        // Ignore JSON parse errors, fail silently
      }
    }
  }, []);

  // Save game state whenever relevant state changes
  useEffect(() => {
    // Only save if the game/story has loaded
    if (!story) return;

    const stateToSave = {
      currentNodeKey,
      inventory,
      hp,
      message,
      gameOver,
      playerName,
      hasStarted,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
  }, [currentNodeKey, inventory, hp, message, gameOver, playerName, hasStarted, story]);

  useEffect(() => {
    if (!story) return;
    if (!hasStarted) return; // Only process story logic after start

    const node = story[currentNodeKey];
    if (!node) {
      setMessage('Unknown node.');
      return;
    }

    // Process onArrive effects
    if (node.onArrive) {
      if (node.onArrive.addItem) {
        const item = node.onArrive.addItem;
        setInventory((inv) => (inv.includes(item) ? inv : [...inv, item]));
        setMessage(`You gained item: ${item}`);
      }
      if (node.onArrive.takeDamage) {
        setHp((oldHp) => {
          const newHp = oldHp - node.onArrive.takeDamage;
          if (newHp <= 0) {
            setCurrentNodeKey('gameOver_hp');
            setGameOver(true);
            return 0;
          }
          return newHp;
        });
        setMessage(`You took ${node.onArrive.takeDamage} damage!`);
      }
    }
    // Check for game over
    if (node.isEnding) {
      setGameOver(true);
      setMessage('');
    }
  }, [currentNodeKey, story, hasStarted]);

  if (!story) {
    return <div>Loading story...</div>;
  }

  // START SCREEN
  if (!hasStarted) {
    return (
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100vh',
          backgroundColor: '#222',
          color: 'white',
          fontFamily: 'Chiller, sans-serif',
          flexDirection: 'column',
        }}
      >
        <h1>Welcome to ASWANG HUNTER</h1>
        <label htmlFor="nameInput" style={{ fontSize: 20, marginBottom: 10 }}>
          Enter your name to begin:
        </label>
        <input
          id="nameInput"
          type="text"
          value={playerName}
          onChange={(e) => setPlayerName(e.target.value)}
          placeholder="..."
          style={{
            fontSize: 18,
            padding: '8px 12px',
            borderRadius: 4,
            border: 'none',
            marginBottom: 20,
            width: 250,
            textAlign: 'center',
          }}
        />
        <button
          onClick={() => {
            if (playerName.trim() === '') {
              alert('... we demand a name...');
              return;
            }
            setHasStarted(true);
            setMessage('');
            setCurrentNodeKey('start');
            setGameOver(false);
            setInventory([]);
            setHp(STARTING_HP);
          }}
          style={{
            padding: '12px 30px',
            fontSize: 22,
            borderRadius: 6,
            cursor: 'pointer',
            fontFamily: 'Chiller, sans-serif',
          }}
        >
          Start Game
        </button>
      </div>
    );
  }

  const node = story[currentNodeKey];
  if (!node) {
    return <div>Story node "{currentNodeKey}" not found</div>;
  }

  const canChoose = (choice) => {
    if (choice.requires && !inventory.includes(choice.requires)) return false;
    if (choice.hideIf && inventory.includes(choice.hideIf)) return false;
    return true;
  };

  // Clear save and restart game function
  const restartGame = () => {
    localStorage.removeItem(STORAGE_KEY);
    setInventory([]);
    setHp(STARTING_HP);
    setCurrentNodeKey('start');
    setGameOver(false);
    setMessage('');
    setPlayerName('');
    setHasStarted(false);
  };
  // Game UI
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        backgroundColor: '#222',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          width: 600,
          padding: 20,
          backgroundColor: '#333',
          borderRadius: 8,
          color: 'white',
          fontFamily: 'Chiller, sans-serif',
          boxShadow: '0 0 10px rgba(0,0,0,0.7)',
          textAlign: 'center',
        }}
      >
        <h1>ASWANG HUNTER</h1>
        <div style={{ marginBottom: 10, fontSize: 25 }}>
          <strong>Player:</strong> {playerName}
        </div>
        <div style={{ fontSize: 25 }}>
          <strong>HP:</strong> {hp} &nbsp;|&nbsp; <strong>Inventory:</strong>{' '}
          {inventory.length ? inventory.join(', ') : 'None'}
        </div>
        <hr />

        <p style={{ fontSize: 35 }}>{node.text}</p>

        {message && <p style={{ fontStyle: 'italic' }}>{message}</p>}

        <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {node.choices
            ?.filter(canChoose)
            .map((choice, i) => (
              <button
                key={i}
                onClick={() => {
                  setMessage('');
                  setCurrentNodeKey(choice.to);
                }}
                style={{ cursor: 'pointer', padding: 12, fontSize: 32 }}
              >
                {choice.text}
              </button>
            ))}

          {node.isEnding && (
            <>
              <hr />
              <p style={{ fontSize: 24 }}>
                The End, {playerName}...
              </p>
              <button onClick={restartGame}>Play again...?</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default AswangHunter;