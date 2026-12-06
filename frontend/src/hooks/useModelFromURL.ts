/**
 * On load, opens the model or example named in the query string, and keeps the model id in the URL.
 * AppShell calls this once. Legacy diagramtype and readOnly parameters are honored here too.
 */

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { useSessionStore } from "../stores/sessionStore";
import { useCollabStore } from "../stores/collabStore";
import { useEphemeralStore } from "../stores/ephemeralStore";
import { getOrCreateHistoryId } from '../stores/versionHistoryStore'
import { usePreferencesStore } from '../stores/preferencesStore'
import { isTemporaryModel } from "../lib/modelId";
import { getViewForLegacyDiagramType } from "../constants/diagram";
import { getGenerateTarget, getGenerateTargetIdForView } from "../generation/targets";
import { api } from "../api/client";

const initialParams = new URLSearchParams(window.location.search);

/** The URL model param read once at module load — before any React effect. */
const initialUrlModelId = initialParams.get("model");
const initialUrlExample = initialParams.get("example");
const initialUrlText = initialParams.get("text");
const initialUrlModelId = initialParams.get("model") || null;
// Match legacy source precedence; a saved bookmark always wins.
const initialUrlExample = initialUrlModelId
  ? null
  : initialParams.get("example") || null;
// The legacy manual's Documenter_Code.ump double-encodes plus signs. Decode
// that known escape only; decoding the whole source again would corrupt % text.
const initialText = initialUrlModelId || initialUrlExample
  ? null
  : initialParams.get("text")?.replace(/%2B/gi, "+") ?? null;
const initialFilename = initialUrlModelId || initialUrlExample || initialText !== null
  ? null
  : initialParams.get("filename");
const hasExplicitSource = !!initialUrlModelId || !!initialUrlExample
  || initialText !== null || initialFilename !== null;

/** Legacy ?diagramtype= param (GvClass, state, etc.). */
const initialDiagramType = initialParams.get("diagramtype");

/** ?readOnly flag. */
const initialReadOnly = initialParams.has("readOnly");

/** ?generateDefault= param. */
const initialGenerateDefault = initialParams.get("generateDefault");

/**
 * Resolves ?generateDefault= to a known generate target ID, case-insensitively:
 * exact match first, then a capitalized match for IDs like "Java", "Python".
 * Returns null when the param is absent or names no known target.
 */
function resolveInitialGenerateTargetId(): string | null {
  if (!initialGenerateDefault) return null;
  if (getGenerateTarget(initialGenerateDefault)) return initialGenerateDefault;
  const lower = initialGenerateDefault.toLowerCase();
  const capitalized = lower.charAt(0).toUpperCase() + lower.slice(1);
  return getGenerateTarget(capitalized) ? capitalized : null;
}

/** The explicitly requested generate target, or null when absent/invalid. */
const initialGenerateTargetId = resolveInitialGenerateTargetId();

/**
 * Read the persisted modelId from sessionStorage (Zustand hydrates async, so
 * we read the raw storage to get the value synchronously at module load).
 */
function readStoredModelId(): string | null {
  try {
    const raw = sessionStorage.getItem("umple-session-v1");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.state?.modelId ?? null;
  } catch {
    return null;
  }
}

const initialStoreModelId = hasExplicitSource ? null : readStoredModelId();

/** The model ID to restore on mount — URL takes priority over sessionStorage. */
const initialModelId = initialUrlModelId ?? initialStoreModelId;

/** True when a startup source needs to resolve before compilation. */
const needsResolve = hasExplicitSource || !!initialModelId;

/**
 * True once the initial model (from URL or sessionStorage) has been
 * resolved. Exported so useCompiler can defer compilation until the server
 * state is known, preventing stale/empty code from overwriting the server model.
 */
export let urlModelResolved = !needsResolve;

/**
 * On mount, reads URL params and applies them:
 * - `?model=<id>` loads a saved model
 * - `?example=<name>`, `?text=<source>`, or `?filename=<url>` loads fresh source
 * - `?diagramtype=<type>` sets the diagram view mode
 * - `?readOnly` enables read-only mode
 * - `?generateDefault=<lang>` sets the default generate target
 *
 * After compilation assigns a modelId, syncs permanent IDs back to the URL.
 */
export function useModelFromURL() {
  const setModelId = useSessionStore((s) => s.setModelId);
  const restoreTabs = useSessionStore((s) => s.restoreTabs);
  const loadExample = useSessionStore((s) => s.loadExample);
  const modelId = useSessionStore((s) => s.modelId);

  const resolvedRef = useRef(!needsResolve);

  // Apply simple URL options synchronously on first mount.
  useEffect(() => {
    // ?diagramtype=. Like classic UmpleOnline, an ?example= without one opens
    // the class diagram, whatever the example's menu category or the view the
    // previous session left selected.
    const urlView = initialDiagramType
      ? getViewForLegacyDiagramType(initialDiagramType)
      : initialUrlExample
        ? "class"
        : null;
    if (urlView) {
      const targetId = getGenerateTargetIdForView(urlView);
      useSessionStore.getState().setViewMode(urlView);
      if (targetId) useSessionStore.getState().setGenerateTargetId(targetId);
    }

    // Class diagram types carry the Traits option, as in legacy UmpleOnline.
    if (initialDiagramType && urlView === "class") {
      const showTraits = initialDiagramType === "GvClassTrait";
      if (usePreferencesStore.getState().showTraits !== showTraits) {
        usePreferencesStore.getState().toggleDisplayPref("showTraits");
      }
    }

    // ?readOnly
    if (initialReadOnly) {
      useEphemeralStore.getState().setReadOnly(true);
    }

    // ?generateDefault= — applied last so it outranks ?diagramtype='s target.
    if (initialGenerateTargetId) {
      useSessionStore.getState().setGenerateTargetId(initialGenerateTargetId);
    }
  }, []);

  useEffect(() => {
    if (initialUrlText === null || initialUrlExample || initialUrlModelId) {
      return;
    }

    setCode(initialUrlText);
    urlModelResolved = true;
    resolvedRef.current = true;

    useSessionStore.setState((s) => ({
      tabsVersion: s.tabsVersion + 1,
    }));
  }, [setCode]);

  useEffect(() => {
    if (!initialUrlExample) return;

    let cancelled = false;

    api
      .resolveExample(initialUrlExample)
      .then((res) => {
        if (cancelled) return;
        loadExample(res.id, res.name, res.code, res.modelId, res.setId ?? null);

        if (!initialDiagramType && res.defaultCategoryId) {
          const nextView = getDefaultViewForExampleCategory(
            res.defaultCategoryId,
          );
          if (nextView) setViewMode(nextView);
        }
      })
      .catch(() => {
        if (cancelled) return;
        const url = new URL(window.location.href);
        url.searchParams.delete("example");
        window.history.replaceState({}, "", url.toString());
      })
      .finally(() => {
        if (cancelled) return;
        urlModelResolved = true;
        resolvedRef.current = true;
        useSessionStore.setState((s) => ({ tabsVersion: s.tabsVersion + 1 }));
      });

    return () => {
      cancelled = true;
    };
  }, [loadExample, setViewMode]);

  // Load model from ?model= or sessionStorage on mount.
  useEffect(() => {
    if (initialUrlExample) return;
    if (!initialModelId) return;

    if (!needsResolve) return;
    const abort = new AbortController();

    // Preserve the startup model identity before an explicit URL resets the editor.
    // This allows a reload of the same temporary model to reuse its history.
    const startupState = useSessionStore.getState();

    // Detach persisted tabs and model identity before resolving an explicit link.
    // Compilation stays gated until the entire source has been installed.
    if (hasExplicitSource) {
      useSessionStore.setState({ modelId: null });
      restoreTabs([{ id: "main", name: "Model.ump", code: "" }], "main");
    }

    async function resolve() {
      try {
        if (initialModelId) {
          const res = await api.getModel(initialModelId, abort.signal);
          if (abort.signal.aborted) return;

          // Associate the loaded model with its local version history before
          // installing its tabs. Reuse history for the same temporary model.
          const nextHistoryId = isTemporaryModel(res.modelId)
            ? startupState.modelId === res.modelId
              ? startupState.historyId
              : crypto.randomUUID()
            : getOrCreateHistoryId(res.modelId);
          if (useSessionStore.getState().historyId !== nextHistoryId) {
            useSessionStore.setState({ historyId: nextHistoryId });
          }

          const tabs = res.tabs?.length
            ? res.tabs
            : [{ id: "main", name: "Model.ump", code: res.code }];
          restoreTabs(tabs, res.activeTabId ?? tabs[0].id);
          setModelId(res.modelId);
          if (initialUrlModelId && !isTemporaryModel(res.modelId)) {
            useCollabStore.getState().startCollab(res.modelId);
          }
        } else if (initialUrlExample) {
          const res = await api.resolveExample(initialUrlExample, abort.signal);
          if (abort.signal.aborted) return;
          // The view was chosen from the URL on mount; an example's menu
          // category only applies when the example is picked from a menu.
          loadExample(res.id, res.name, res.code, res.modelId, res.setId ?? null);
        } else if (initialText !== null || initialFilename !== null) {
          const code = initialText
            ?? (await api.loadSource(initialFilename!, abort.signal)).code;
          if (abort.signal.aborted) return;
          restoreTabs([{ id: "main", name: "Model.ump", code }], "main");
        }
      } catch (err) {
        if (abort.signal.aborted) return;
        useSessionStore.setState({ modelId: null });
        toast.error("Could not load model", {
          description: err instanceof Error ? err.message : "Please check the link and try again.",
        });
      } finally {
        if (!abort.signal.aborted) {
          urlModelResolved = true;
          resolvedRef.current = true;
          useSessionStore.setState((s) => ({ tabsVersion: s.tabsVersion + 1 }));
        }
      }
    }
    void resolve();
    return () => abort.abort();
  }, [loadExample, restoreTabs, setModelId]);

  // Sync modelId to URL whenever it changes — only for permanent IDs.
  useEffect(() => {
    if (!resolvedRef.current || modelId !== useSessionStore.getState().modelId) return;

    const url = new URL(window.location.href);
    if (modelId && !isTemporaryModel(modelId)) {
      url.searchParams.set("model", modelId);
      for (const key of ["example", "text", "filename"]) url.searchParams.delete(key);
    } else {
      url.searchParams.delete("model");
    }
    window.history.replaceState({}, "", url.toString());
  }, [modelId]);
}
