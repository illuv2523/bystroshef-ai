'use client';

import { create } from 'zustand';
import {
  DEMO_RECIPES,
  DietTagId,
  EquipmentId,
  Recipe,
} from '@/lib/data/demoRecipes';
import {
  GeminiModelId,
  ModelSelectionMode,
  ThinkingLevel,
  normalizeThinkingLevel,
} from '@/lib/gemini/models';
import {
  KeyPersistenceMode,
  forgetKeyFromVault,
  loadKeyFromVault,
  saveKeyToVault,
} from '@/lib/security/keyVault';

export interface UploadedImageState {
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  base64Data: string;
  previewDataUrl: string;
}

export interface ChatToolEvent {
  callId: string;
  name: string;
  status: 'executed' | 'server_result';
  summary: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  imagePreview?: string;
  resolvedModel?: GeminiModelId;
  thinkingLevel?: ThinkingLevel;
  fallbackApplied?: boolean;
  toolEvents?: ChatToolEvent[];
  error?: {
    code: string;
    message: string;
    suggestedModel?: GeminiModelId;
  };
  createdAt: number;
}

export interface SupportTicketDraft {
  category: 'key_issue' | 'recipe_bug' | 'ui_bug' | 'other';
  summary: string;
  errorCode?: string;
  createdAt: string;
}

export interface RecipeFilters {
  ingredients: string[];
  maxTimeMinutes: number;
  servings: number;
  dietTags: DietTagId[];
  equipment: EquipmentId[];
  allergies: string[];
}

export interface AppState {
  // Авторизация BYOK
  apiKey: string | null;
  keyStatus: 'disconnected' | 'verifying' | 'connected' | 'error';
  keyPersistence: KeyPersistenceMode;
  keyLatencyMs: number | null;
  isKeyModalOpen: boolean;

  // Настройки ИИ
  modelMode: ModelSelectionMode;
  thinkingLevel: ThinkingLevel;
  lastResolvedModel: GeminiModelId | null;
  sessionTokenUsage: { input: number; output: number };

  // Лендинг и рецепты
  filters: RecipeFilters;
  heroImage: UploadedImageState | null;
  detectedPhotoIngredients: string[];
  recipes: Recipe[];
  isDemoData: boolean;
  isGeneratingRecipes: boolean;
  recipeError: {
    code: string;
    message: string;
    suggestedModel?: GeminiModelId;
    retryAfterSeconds?: number;
  } | null;
  lastRecipeMeta: {
    resolvedModel: GeminiModelId;
    thinkingLevel: ThinkingLevel;
    fallbackApplied: boolean;
  } | null;
  selectedRecipeId: string | null;
  pendingGenerateAfterKey: boolean;

  // AI Support Agent
  isAgentOpen: boolean;
  messages: ChatMessage[];
  isAgentStreaming: boolean;
  agentDraftPrompt: string;
  supportTicket: SupportTicketDraft | null;

  // Actions — Auth Vault
  hydrateKeyFromVault: () => Promise<void>;
  openKeyModal: () => void;
  closeKeyModal: () => void;
  setKeyConnected: (
    apiKey: string,
    persistence: KeyPersistenceMode,
    latencyMs: number
  ) => Promise<void>;
  setKeyStatus: (status: AppState['keyStatus']) => void;
  forgetKey: () => Promise<void>;

  // Actions — AI Settings
  setModelMode: (mode: ModelSelectionMode) => void;
  setThinkingLevel: (level: ThinkingLevel) => void;
  addTokenUsage: (input: number, output: number) => void;

  // Actions — Filters & Recipes
  setFilters: (patch: Partial<RecipeFilters>) => void;
  addIngredient: (item: string) => void;
  removeIngredient: (item: string) => void;
  toggleDietTag: (tag: DietTagId) => void;
  toggleEquipment: (eq: EquipmentId) => void;
  addAllergy: (allergy: string) => void;
  removeAllergy: (allergy: string) => void;
  setHeroImage: (img: UploadedImageState | null) => void;
  setSelectedRecipeId: (id: string | null) => void;
  scaleRecipeServings: (recipeId: string, targetServings: number) => void;
  applyIngredientSubstitution: (
    recipeId: string,
    originalIngredient: string,
    replacement: string,
    ratioNote: string
  ) => void;
  generateRecipes: () => Promise<void>;

  // Actions — Agent
  openAgent: (prefillPrompt?: string) => void;
  closeAgent: () => void;
  setAgentDraftPrompt: (prompt: string) => void;
  appendMessage: (msg: ChatMessage) => void;
  updateMessage: (id: string, updater: (prev: ChatMessage) => ChatMessage) => void;
  setAgentStreaming: (streaming: boolean) => void;
  clearMessages: () => void;
  setSupportTicket: (ticket: SupportTicketDraft | null) => void;
}

const DEFAULT_FILTERS: RecipeFilters = {
  ingredients: [],
  maxTimeMinutes: 15,
  servings: 2,
  dietTags: [],
  equipment: [],
  allergies: [],
};

const WELCOME_MESSAGE: ChatMessage = {
  id: 'msg_welcome',
  role: 'model',
  text: 'Привет! Я **AI Support Agent «БыстроШеф AI»**. Помогу быстро создать и подключить новый `AQ.`-ключ Google AI Studio, выбрать между Gemini 3.5 / 3.6 / 3.8 Flash или адаптировать любой рецепт на вашей кухне. О чём поговорим?',
  createdAt: Date.now(),
};

export const useAppStore = create<AppState>((set, get) => ({
  apiKey: null,
  keyStatus: 'disconnected',
  keyPersistence: 'session',
  keyLatencyMs: null,
  isKeyModalOpen: false,

  modelMode: 'auto',
  thinkingLevel: 'medium',
  lastResolvedModel: null,
  sessionTokenUsage: { input: 0, output: 0 },

  filters: DEFAULT_FILTERS,
  heroImage: null,
  detectedPhotoIngredients: [],
  recipes: DEMO_RECIPES,
  isDemoData: true,
  isGeneratingRecipes: false,
  recipeError: null,
  lastRecipeMeta: null,
  selectedRecipeId: null,
  pendingGenerateAfterKey: false,

  isAgentOpen: false,
  messages: [WELCOME_MESSAGE],
  isAgentStreaming: false,
  agentDraftPrompt: '',
  supportTicket: null,

  hydrateKeyFromVault: async () => {
    const stored = await loadKeyFromVault();
    if (stored?.key) {
      set({
        apiKey: stored.key,
        keyStatus: 'connected',
        keyPersistence: stored.persistence,
      });
    }
  },

  openKeyModal: () => set({ isKeyModalOpen: true }),
  closeKeyModal: () => set({ isKeyModalOpen: false, pendingGenerateAfterKey: false }),

  setKeyConnected: async (apiKey, persistence, latencyMs) => {
    await saveKeyToVault(apiKey, persistence);
    const shouldGenerate = get().pendingGenerateAfterKey;
    set({
      apiKey: apiKey.trim(),
      keyStatus: 'connected',
      keyPersistence: persistence,
      keyLatencyMs: latencyMs,
      isKeyModalOpen: false,
      pendingGenerateAfterKey: false,
      recipeError: null,
    });
    if (shouldGenerate) {
      await get().generateRecipes();
    }
  },

  setKeyStatus: (status) => set({ keyStatus: status }),

  forgetKey: async () => {
    await forgetKeyFromVault();
    set({
      apiKey: null,
      keyStatus: 'disconnected',
      keyPersistence: 'session',
      keyLatencyMs: null,
      pendingGenerateAfterKey: false,
    });
  },

  setModelMode: (mode) => {
    const currentThinking = get().thinkingLevel;
    const syncedThinking =
      mode === 'auto'
        ? currentThinking
        : normalizeThinkingLevel(mode, currentThinking);
    set({
      modelMode: mode,
      thinkingLevel: syncedThinking,
    });
  },

  setThinkingLevel: (level) => {
    const mode = get().modelMode;
    const normalized = mode === 'auto' ? level : normalizeThinkingLevel(mode, level);
    set({ thinkingLevel: normalized });
  },

  addTokenUsage: (input, output) =>
    set((state) => ({
      sessionTokenUsage: {
        input: state.sessionTokenUsage.input + Math.max(0, input),
        output: state.sessionTokenUsage.output + Math.max(0, output),
      },
    })),

  setFilters: (patch) =>
    set((state) => ({
      filters: { ...state.filters, ...patch },
    })),

  addIngredient: (raw) => {
    const cleaned = raw.trim();
    if (!cleaned) return;
    set((state) => {
      if (
        state.filters.ingredients.some(
          (i) => i.toLowerCase() === cleaned.toLowerCase()
        )
      ) {
        return state;
      }
      return {
        filters: {
          ...state.filters,
          ingredients: [...state.filters.ingredients, cleaned].slice(0, 30),
        },
      };
    });
  },

  removeIngredient: (item) =>
    set((state) => ({
      filters: {
        ...state.filters,
        ingredients: state.filters.ingredients.filter((i) => i !== item),
      },
    })),

  toggleDietTag: (tag) =>
    set((state) => {
      const exists = state.filters.dietTags.includes(tag);
      return {
        filters: {
          ...state.filters,
          dietTags: exists
            ? state.filters.dietTags.filter((t) => t !== tag)
            : [...state.filters.dietTags, tag],
        },
      };
    }),

  toggleEquipment: (eq) =>
    set((state) => {
      const exists = state.filters.equipment.includes(eq);
      return {
        filters: {
          ...state.filters,
          equipment: exists
            ? state.filters.equipment.filter((e) => e !== eq)
            : [...state.filters.equipment, eq],
        },
      };
    }),

  addAllergy: (raw) => {
    const cleaned = raw.trim();
    if (!cleaned) return;
    set((state) => {
      if (state.filters.allergies.some((a) => a.toLowerCase() === cleaned.toLowerCase())) {
        return state;
      }
      return {
        filters: {
          ...state.filters,
          allergies: [...state.filters.allergies, cleaned].slice(0, 10),
        },
      };
    });
  },

  removeAllergy: (item) =>
    set((state) => ({
      filters: {
        ...state.filters,
        allergies: state.filters.allergies.filter((a) => a !== item),
      },
    })),

  setHeroImage: (img) => set({ heroImage: img }),

  setSelectedRecipeId: (id) => set({ selectedRecipeId: id }),

  scaleRecipeServings: (recipeId, targetServings) => {
    const clamped = Math.max(1, Math.min(12, Math.round(targetServings)));
    set((state) => ({
      recipes: state.recipes.map((recipe) => {
        if (recipe.id !== recipeId) return recipe;
        return {
          ...recipe,
          servings: clamped,
        };
      }),
    }));
  },

  applyIngredientSubstitution: (recipeId, originalIngredient, replacement, ratioNote) => {
    set((state) => ({
      recipes: state.recipes.map((recipe) => {
        if (recipe.id !== recipeId) return recipe;
        const lowerOrig = originalIngredient.toLowerCase();
        return {
          ...recipe,
          ingredients: recipe.ingredients.map((ing) => {
            if (
              ing.name.toLowerCase().includes(lowerOrig) ||
              lowerOrig.includes(ing.name.toLowerCase())
            ) {
              return {
                ...ing,
                substitutedNote: `Замена: ${replacement} (${ratioNote})`,
              };
            }
            return ing;
          }),
        };
      }),
    }));
  },

  generateRecipes: async () => {
    const state = get();
    const { filters, heroImage, apiKey, modelMode, thinkingLevel } = state;

    if (filters.ingredients.length === 0 && !heroImage) {
      set({
        recipeError: {
          code: 'VALIDATION_ERROR',
          message: 'Добавьте хотя бы один продукт или загрузите фото холодильника.',
        },
      });
      return;
    }

    // Если гость пытается сгенерировать кастомный рецепт без ключа — открываем модалку и запоминаем запрос
    if (!apiKey) {
      set({
        isKeyModalOpen: true,
        pendingGenerateAfterKey: true,
        recipeError: null,
      });
      return;
    }

    set({
      isGeneratingRecipes: true,
      recipeError: null,
    });

    try {
      const response = await fetch('/api/recipes/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Gemini-Key': apiKey,
          'X-Request-Id': crypto.randomUUID(),
        },
        body: JSON.stringify({
          ingredients: filters.ingredients,
          image: heroImage
            ? {
                mimeType: heroImage.mimeType,
                base64Data: heroImage.base64Data,
              }
            : undefined,
          maxTimeMinutes: filters.maxTimeMinutes,
          servings: filters.servings,
          equipment: filters.equipment,
          dietTags: filters.dietTags,
          allergies: filters.allergies,
          modelMode,
          thinkingLevel,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const err = data?.error ?? {};
        if (err.code === 'GEMINI_KEY_INVALID_OR_REVOKED') {
          set({ keyStatus: 'error' });
        }
        set({
          isGeneratingRecipes: false,
          recipeError: {
            code: err.code || 'UNKNOWN_ERROR',
            message: err.message || 'Не удалось сгенерировать рецепты.',
            suggestedModel: err.suggestedModel,
            retryAfterSeconds: err.retryAfterSeconds,
          },
        });
        return;
      }

      const usage = data.meta?.usage;
      if (usage) {
        get().addTokenUsage(usage.inputTokens ?? 0, usage.outputTokens ?? 0);
      }

      set({
        recipes: (data.recipes as Recipe[]).map((r) => ({ ...r, isDemo: false })),
        isDemoData: false,
        isGeneratingRecipes: false,
        detectedPhotoIngredients: data.meta?.detectedIngredientsFromPhoto ?? [],
        lastResolvedModel: data.meta?.resolvedModel ?? null,
        lastRecipeMeta: data.meta
          ? {
              resolvedModel: data.meta.resolvedModel,
              thinkingLevel: data.meta.thinkingLevel,
              fallbackApplied: Boolean(data.meta.fallbackApplied),
            }
          : null,
        recipeError: null,
      });

      // Прокрутка к зоне выдачи
      if (typeof document !== 'undefined') {
        document
          .getElementById('recipes-section')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } catch {
      set({
        isGeneratingRecipes: false,
        recipeError: {
          code: 'NETWORK_ERROR',
          message: 'Ошибка сети при обращении к серверу. Проверьте подключение и повторите.',
        },
      });
    }
  },

  openAgent: (prefillPrompt) =>
    set((state) => ({
      isAgentOpen: true,
      agentDraftPrompt: prefillPrompt !== undefined ? prefillPrompt : state.agentDraftPrompt,
    })),

  closeAgent: () => set({ isAgentOpen: false }),

  setAgentDraftPrompt: (prompt) => set({ agentDraftPrompt: prompt }),

  appendMessage: (msg) =>
    set((state) => ({
      messages: [...state.messages, msg],
    })),

  updateMessage: (id, updater) =>
    set((state) => ({
      messages: state.messages.map((m) => (m.id === id ? updater(m) : m)),
    })),

  setAgentStreaming: (streaming) => set({ isAgentStreaming: streaming }),

  clearMessages: () => set({ messages: [WELCOME_MESSAGE] }),

  setSupportTicket: (ticket) => set({ supportTicket: ticket }),
}));
