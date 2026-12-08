"use client";

import { useCallback, useReducer } from "react";
import type { MappingRule } from "excel-mapping";

export interface RulesSnapshot {
  readonly rules: MappingRule[];
  readonly selectedRuleIndex: number | null;
}

interface RulesHistoryState {
  readonly rules: MappingRule[];
  readonly selectedRuleIndex: number | null;
  readonly undoStack: readonly RulesSnapshot[];
  readonly redoStack: readonly RulesSnapshot[];
  readonly lastCoalesceKey: string | null;
  readonly lastCoalesceAt: number;
}

type RulesHistoryAction =
  | {
      type: "commit";
      nextRules: MappingRule[];
      nextSelectedIndex: number | null;
      coalesceKey?: string;
      now: number;
    }
  | {
      type: "replaceAll";
      nextRules: MappingRule[];
      nextSelectedIndex: number | null;
    }
  | {
      type: "select";
      selectedRuleIndex: number | null;
    }
  | { type: "undo" }
  | { type: "redo" };

const MAX_HISTORY = 50;
const COALESCE_WINDOW_MS = 650;

function reducer(state: RulesHistoryState, action: RulesHistoryAction): RulesHistoryState {
  switch (action.type) {
    case "commit": {
      const shouldCoalesce =
        action.coalesceKey !== undefined &&
        state.lastCoalesceKey === action.coalesceKey &&
        action.now - state.lastCoalesceAt < COALESCE_WINDOW_MS &&
        state.undoStack.length > 0;

      const nextUndoStack = shouldCoalesce
        ? state.undoStack
        : [
            ...state.undoStack.slice(-(MAX_HISTORY - 1)),
            { rules: state.rules, selectedRuleIndex: state.selectedRuleIndex },
          ];

      return {
        rules: action.nextRules,
        selectedRuleIndex: action.nextSelectedIndex,
        undoStack: nextUndoStack,
        redoStack: [],
        lastCoalesceKey: action.coalesceKey ?? null,
        lastCoalesceAt: action.coalesceKey ? action.now : 0,
      };
    }

    case "replaceAll": {
      return {
        rules: action.nextRules,
        selectedRuleIndex: action.nextSelectedIndex,
        undoStack: [],
        redoStack: [],
        lastCoalesceKey: null,
        lastCoalesceAt: 0,
      };
    }

    case "select": {
      if (state.selectedRuleIndex === action.selectedRuleIndex) return state;
      return {
        ...state,
        selectedRuleIndex: action.selectedRuleIndex,
        lastCoalesceKey: null,
        lastCoalesceAt: 0,
      };
    }

    case "undo": {
      if (state.undoStack.length === 0) return state;
      const previous = state.undoStack[state.undoStack.length - 1]!;
      return {
        rules: previous.rules,
        selectedRuleIndex: previous.selectedRuleIndex,
        undoStack: state.undoStack.slice(0, -1),
        redoStack: [
          ...state.redoStack.slice(-(MAX_HISTORY - 1)),
          { rules: state.rules, selectedRuleIndex: state.selectedRuleIndex },
        ],
        lastCoalesceKey: null,
        lastCoalesceAt: 0,
      };
    }

    case "redo": {
      if (state.redoStack.length === 0) return state;
      const next = state.redoStack[state.redoStack.length - 1]!;
      return {
        rules: next.rules,
        selectedRuleIndex: next.selectedRuleIndex,
        undoStack: [
          ...state.undoStack.slice(-(MAX_HISTORY - 1)),
          { rules: state.rules, selectedRuleIndex: state.selectedRuleIndex },
        ],
        redoStack: state.redoStack.slice(0, -1),
        lastCoalesceKey: null,
        lastCoalesceAt: 0,
      };
    }
  }
}

export function useRulesHistory(
  initialRules: MappingRule[],
  initialSelectedRuleIndex: number | null,
) {
  const [state, dispatch] = useReducer(reducer, {
    rules: initialRules,
    selectedRuleIndex: initialSelectedRuleIndex,
    undoStack: [],
    redoStack: [],
    lastCoalesceKey: null,
    lastCoalesceAt: 0,
  });

  const commit = useCallback(
    (nextRules: MappingRule[], nextSelectedIndex: number | null, coalesceKey?: string) => {
      dispatch({
        type: "commit",
        nextRules,
        nextSelectedIndex,
        coalesceKey,
        now: Date.now(),
      });
    },
    [],
  );

  const replaceAll = useCallback(
    (nextRules: MappingRule[], nextSelectedIndex: number | null) => {
      dispatch({ type: "replaceAll", nextRules, nextSelectedIndex });
    },
    [],
  );

  const selectRule = useCallback((selectedRuleIndex: number | null) => {
    dispatch({ type: "select", selectedRuleIndex });
  }, []);

  const undo = useCallback(() => {
    dispatch({ type: "undo" });
  }, []);

  const redo = useCallback(() => {
    dispatch({ type: "redo" });
  }, []);

  return {
    rules: state.rules,
    selectedRuleIndex: state.selectedRuleIndex,
    canUndo: state.undoStack.length > 0,
    canRedo: state.redoStack.length > 0,
    commit,
    replaceAll,
    selectRule,
    undo,
    redo,
  };
}
