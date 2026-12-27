"use client";

import { useCallback, useRef, useState } from "react";

interface UseSwipeIndentOptions {
  canIndent: boolean;
  isIndented: boolean;
  disabled?: boolean;
  onChangeIndent: (indent: 0 | 1) => void;
}

export function useSwipeIndent({
  canIndent,
  isIndented,
  disabled = false,
  onChangeIndent,
}: UseSwipeIndentOptions) {
  const [offsetX, setOffsetX] = useState(0);
  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const trackingRef = useRef(false);
  const didSwipeRef = useRef(false);

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (disabled) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      startXRef.current = e.clientX;
      startYRef.current = e.clientY;
      trackingRef.current = true;
      didSwipeRef.current = false;
    },
    [disabled]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!trackingRef.current || disabled) return;
      const dx = e.clientX - startXRef.current;
      const dy = e.clientY - startYRef.current;

      // Cancel horizontal swipe if user is scrolling vertically
      if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx) * 1.1) {
        trackingRef.current = false;
        setOffsetX(0);
        return;
      }

      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.15) {
        didSwipeRef.current = true;
        if (dx > 0 && canIndent && !isIndented) {
          setOffsetX(Math.min(34, dx));
        } else if (dx < 0 && isIndented) {
          setOffsetX(Math.max(-34, dx));
        }
      }
    },
    [canIndent, disabled, isIndented]
  );

  const finishSwipe = useCallback(
    (clientX?: number) => {
      if (!trackingRef.current) {
        setOffsetX(0);
        return;
      }
      trackingRef.current = false;
      if (typeof clientX === "number" && didSwipeRef.current) {
        const dx = clientX - startXRef.current;
        if (dx >= 28 && canIndent && !isIndented) {
          onChangeIndent(1);
        } else if (dx <= -28 && isIndented) {
          onChangeIndent(0);
        }
      }
      setOffsetX(0);
      if (didSwipeRef.current) {
        setTimeout(() => {
          didSwipeRef.current = false;
        }, 80);
      }
    },
    [canIndent, isIndented, onChangeIndent]
  );

  const onPointerUp = useCallback(
    (e: React.PointerEvent) => finishSwipe(e.clientX),
    [finishSwipe]
  );

  const onPointerCancel = useCallback(() => finishSwipe(), [finishSwipe]);

  const wasRecentSwipe = useCallback(() => didSwipeRef.current, []);

  return {
    offsetX,
    wasRecentSwipe,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
    },
  };
}
