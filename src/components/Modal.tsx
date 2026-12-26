"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";

interface ModalProps {
  title: string;
  onClose: () => void;
  canClose?: boolean;
  maxWidth?: string;
  maxHeight?: string;
  onBackdropClick?: () => void;
  onPanelClick?: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export default function Modal({
  title,
  onClose,
  canClose = true,
  maxWidth = "max-w-md",
  maxHeight,
  onBackdropClick,
  onPanelClick,
  children,
  footer,
}: ModalProps) {
  useEffect(() => {
    if (!canClose) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose, canClose]);

  const handleBackdropClick = canClose
    ? onBackdropClick ?? onClose
    : onBackdropClick;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={handleBackdropClick}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ type: "spring", stiffness: 400, damping: 30 }}
        onClick={(e) => {
          e.stopPropagation();
          onPanelClick?.();
        }}
        className={`w-full ${maxWidth} ${maxHeight ?? ""} bg-surface border border-edge rounded-2xl shadow-xl flex flex-col overflow-hidden`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-edge-light">
          <h2 className="text-lg font-hand text-ink">{title}</h2>
          {canClose && (
            <button
              onClick={onClose}
              className="text-ink-muted/50 hover:text-ink-muted transition-colors cursor-pointer p-1"
              aria-label="Close"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  d="M6 18L18 6M6 6l12 12"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          )}
        </div>

        {children}

        {footer && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-edge-light">
            {footer}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
