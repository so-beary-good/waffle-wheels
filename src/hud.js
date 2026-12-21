// HUD: speed, level, current lap time, best lap and boost/slow status.

function formatTime(seconds) {
  if (seconds == null) return '--:--.--';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

export function createHud() {
  const speed = document.getElementById('hud-speed');
  const level = document.getElementById('hud-lap');
  const time = document.getElementById('hud-time');
  const best = document.getElementById('hud-best');
  const status = document.getElementById('hud-status');

  return {
    update({ speedKmh, level: levelNumber, lapTime, bestTime, status: text }) {
      speed.textContent = `${Math.round(speedKmh)} km/h`;
      level.textContent = `Level ${levelNumber}`;
      time.textContent = formatTime(lapTime);
      best.textContent = `Best: ${formatTime(bestTime)}`;
      status.textContent = text || '';
    },
  };
}
