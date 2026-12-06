import { useEffect, useState } from "react";

export const OTP_EXPIRY_SECONDS = 120;

export const formatCountdown = (totalSeconds = 0) => {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = String(Math.floor(safe / 60)).padStart(2, "0");
  const secs = String(safe % 60).padStart(2, "0");
  return `${mins}:${secs}`;
};

export function useOtpTimer(defaultSeconds = OTP_EXPIRY_SECONDS) {
  const [expiresAt, setExpiresAt] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (!expiresAt) return undefined;
    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining <= 0) {
        clearInterval(interval);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [expiresAt]);

  const startTimer = (seconds = defaultSeconds) => {
    const duration = Math.max(1, Number(seconds) || defaultSeconds);
    setExpiresAt(Date.now() + duration * 1000);
    setSecondsLeft(duration);
  };

  const forceExpire = () => {
    setExpiresAt(Date.now() - 1000);
    setSecondsLeft(0);
  };

  const resetTimer = () => {
    setExpiresAt(null);
    setSecondsLeft(0);
  };

  const isExpired = Boolean(expiresAt) && secondsLeft <= 0;

  return { secondsLeft, isExpired, startTimer, forceExpire, resetTimer };
}
