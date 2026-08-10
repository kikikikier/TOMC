const sampleSource = `---
tomc: 0.1
kind: board
title: "Main board"
createdWith: TOMC
sourceEncoding: utf-8
board: 0.1
assets: ./assets
origin: center
---

:::origin #center at(0,0)
:::

:::note #idea at(-340,-180) size(300,300) color=#F2D98A
## Relative note
This sticky note is free-positioned on the board.

Double-click to edit the text.
:::

:::shape #accent at(30,-174) size(140,88) kind=ellipse fill=#DCE3EA stroke=#2F3542 strokeWidth=3 fillOpacity=0.95 strokeOpacity=1
:::

:::media #asset src="./assets/loop.svg" at(-220,65) size(360,220)
:::

:::note #detail at(105,95) size(310,auto)
## Local media
The media node points to a file near the board source.

It will not move just because another node moved.
:::

:::arrow #a1 from(idea.bottom) to(asset.top) label="depends on"
:::

:::arrow #a2 from(asset.right) to(detail.left) label="computed"
:::
`;

const APP_BUILD = "20260801-player-controls-1";
const PDFJS_LIBRARY_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.0.227/build/pdf.mjs";
const PDFJS_WORKER_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.0.227/build/pdf.worker.mjs";
const PDFJS_CMAP_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.0.227/cmaps/";
const PDFJS_STANDARD_FONT_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.0.227/standard_fonts/";
const MEDIA_CHROME_MODULE_URL = "https://cdn.jsdelivr.net/npm/media-chrome@4.19.2/+esm";
const KATEX_CSS_URL = "https://cdn.jsdelivr.net/npm/katex@0.17.0/dist/katex-swap.min.css";
const KATEX_SCRIPT_URL = "https://cdn.jsdelivr.net/npm/katex@0.17.0/dist/katex.min.js";
const MATH_NODE_DEFAULT_WIDTH = 360;
const MATH_NODE_DEFAULT_HEIGHT = 128;
const LATEX_BOARD_COMMIT_DELAY_MS = 1100;
const LATEX_BOARD_RECOGNIZING_FEEDBACK_MS = 180;
const TABLE_CELL_DWELL_EDIT_MS = 650;
const TABLE_COMPACT_TRIGGER_ROWS = 8;
const TABLE_COMPACT_TRIGGER_COLS = 6;
const TABLE_COMPACT_MAX_VISIBLE_ROWS = 8;
const TABLE_COMPACT_MAX_VISIBLE_COLS = 6;
const TABLE_COMPACT_MAX_WIDTH = 860;
const TABLE_COMPACT_MAX_HEIGHT = 520;
const TABLE_NATURAL_COL_WIDTH = 140;
const TABLE_NATURAL_ROW_HEIGHT = 46;
const TABLE_DRAW_PREVIEW_MAX_COLS = 12;
const TABLE_DRAW_PREVIEW_MAX_ROWS = 12;
const TABLE_MAX_ROWS = 200;
const TABLE_MAX_COLS = 60;
const NOTE_BASE_SIZE = 240;
const EDITORIAL_GRID_CHUNK_CACHE_LIMIT = 160;
const BoardDocumentModule = globalThis.TOMCBoardDocument;
if (!BoardDocumentModule) throw new Error("TOMC board-document.js must load before app.js");
const TomcFileFormatModule = globalThis.TOMCFileFormat;
if (!TomcFileFormatModule) throw new Error("TOMC tomc-file-format.js must load before app.js");
const TableDataModule = globalThis.TOMCTableData;
if (!TableDataModule) throw new Error("TOMC table-data.js must load before app.js");
const TableClipboardModule = globalThis.TOMCTableClipboard;
if (!TableClipboardModule) throw new Error("TOMC table-clipboard.js must load before app.js");
const ExternalClipboardImporterModule = globalThis.TOMCExternalClipboardImporter;
if (!ExternalClipboardImporterModule) throw new Error("TOMC external-clipboard-importer.js must load before app.js");
const TableFillModule = globalThis.TOMCTableFill;
if (!TableFillModule) throw new Error("TOMC table-fill.js must load before app.js");
const TableFillDragStateModule = globalThis.TOMCTableFillDragState;
if (!TableFillDragStateModule) throw new Error("TOMC table-fill-drag-state.js must load before app.js");
const TableRendererModule = globalThis.TOMCTableRenderer;
if (!TableRendererModule) throw new Error("TOMC table-renderer.js must load before app.js");
const TableLayoutModule = globalThis.TOMCTableLayout;
if (!TableLayoutModule) throw new Error("TOMC table-layout.js must load before app.js");
const TableStructureCommandsModule = globalThis.TOMCTableStructureCommands;
if (!TableStructureCommandsModule) throw new Error("TOMC table-structure-commands.js must load before app.js");
const TablePasteModule = globalThis.TOMCTablePaste;
if (!TablePasteModule) throw new Error("TOMC table-paste.js must load before app.js");
const TableSelectionModule = globalThis.TOMCTableSelection;
if (!TableSelectionModule) throw new Error("TOMC table-selection.js must load before app.js");
const FormulaVariableBindingStateModule = globalThis.TOMCFormulaVariableBindingState;
if (!FormulaVariableBindingStateModule) throw new Error("TOMC formula-variable-binding-state.js must load before app.js");
const TableEditingModule = globalThis.TOMCTableEditing;
if (!TableEditingModule) throw new Error("TOMC table-editing.js must load before app.js");
const TableCellEditSessionModule = globalThis.TOMCTableCellEditSession;
if (!TableCellEditSessionModule) throw new Error("TOMC table-cell-edit-session.js must load before app.js");
const TableDwellModule = globalThis.TOMCTableDwell;
if (!TableDwellModule) throw new Error("TOMC table-dwell.js must load before app.js");
const TableMeasurementModule = globalThis.TOMCTableMeasurement;
if (!TableMeasurementModule) throw new Error("TOMC table-measurement.js must load before app.js");
const FormulaLinkStateModule = globalThis.TOMCFormulaLinkState;
if (!FormulaLinkStateModule) throw new Error("TOMC formula-link-state.js must load before app.js");
const FormulaReferenceHighlightStateModule = globalThis.TOMCFormulaReferenceHighlightState;
if (!FormulaReferenceHighlightStateModule) throw new Error("TOMC formula-reference-highlight-state.js must load before app.js");
const FormulaFunctionCatalogModule = globalThis.TOMCFormulaFunctionCatalog;
if (!FormulaFunctionCatalogModule) throw new Error("TOMC formula-function-catalog.js must load before app.js");
const RangeValueStateModule = globalThis.TOMCRangeValueState;
if (!RangeValueStateModule) throw new Error("TOMC range-value-state.js must load before app.js");
const BoardLinkStateModule = globalThis.TOMCBoardLinkState;
if (!BoardLinkStateModule) throw new Error("TOMC board-link-state.js must load before app.js");
const LiveVisualizationSourceModule = globalThis.TOMCLiveVisualizationSource;
if (!LiveVisualizationSourceModule) throw new Error("TOMC live-visualization-source.js must load before app.js");
const BoardOperationsModule = globalThis.TOMCBoardOperations;
if (!BoardOperationsModule) throw new Error("TOMC board-operations.js must load before app.js");
const BoardOperationMetadataModule = globalThis.TOMCBoardOperationMetadata;
if (!BoardOperationMetadataModule) throw new Error("TOMC board-operation-metadata.js must load before app.js");
const BoardOperationEnvelopeModule = globalThis.TOMCBoardOperationEnvelope;
if (!BoardOperationEnvelopeModule) throw new Error("TOMC board-operation-envelope.js must load before app.js");
const BoardOperationApplyPolicyModule = globalThis.TOMCBoardOperationApplyPolicy;
if (!BoardOperationApplyPolicyModule) throw new Error("TOMC board-operation-apply-policy.js must load before app.js");
const BoardOperationCommitPolicyModule = globalThis.TOMCBoardOperationCommitPolicy;
if (!BoardOperationCommitPolicyModule) throw new Error("TOMC board-operation-commit-policy.js must load before app.js");
const PostOperationRenderPolicyModule = globalThis.TOMCPostOperationRenderPolicy;
if (!PostOperationRenderPolicyModule) throw new Error("TOMC post-operation-render-policy.js must load before app.js");
const OperationHistoryStateModule = globalThis.TOMCOperationHistoryState;
if (!OperationHistoryStateModule) throw new Error("TOMC operation-history-state.js must load before app.js");
const OperationLogPresenterModule = globalThis.TOMCOperationLogPresenter;
if (!OperationLogPresenterModule) throw new Error("TOMC operation-log-presenter.js must load before app.js");
const OperationLogStateModule = globalThis.TOMCOperationLogState;
if (!OperationLogStateModule) throw new Error("TOMC operation-log-state.js must load before app.js");
const OperationSyncStateModule = globalThis.TOMCOperationSyncState;
if (!OperationSyncStateModule) throw new Error("TOMC operation-sync-state.js must load before app.js");
const RealtimeOperationSyncPolicyModule = globalThis.TOMCRealtimeOperationSyncPolicy;
if (!RealtimeOperationSyncPolicyModule) throw new Error("TOMC realtime-operation-sync-policy.js must load before app.js");
const RealtimeOperationTransportPolicyModule = globalThis.TOMCRealtimeOperationTransportPolicy;
if (!RealtimeOperationTransportPolicyModule) throw new Error("TOMC realtime-operation-transport-policy.js must load before app.js");
const RealtimeOperationReceivePolicyModule = globalThis.TOMCRealtimeOperationReceivePolicy;
if (!RealtimeOperationReceivePolicyModule) throw new Error("TOMC realtime-operation-receive-policy.js must load before app.js");
const RealtimeProjectUpdatePolicyModule = globalThis.TOMCRealtimeProjectUpdatePolicy;
if (!RealtimeProjectUpdatePolicyModule) throw new Error("TOMC realtime-project-update-policy.js must load before app.js");
const RealtimeConnectionPolicyModule = globalThis.TOMCRealtimeConnectionPolicy;
if (!RealtimeConnectionPolicyModule) throw new Error("TOMC realtime-connection-policy.js must load before app.js");
const RealtimeConnectionStateModule = globalThis.TOMCRealtimeConnectionState;
if (!RealtimeConnectionStateModule) throw new Error("TOMC realtime-connection-state.js must load before app.js");
const ProjectLoadPolicyModule = globalThis.TOMCProjectLoadPolicy;
if (!ProjectLoadPolicyModule) throw new Error("TOMC project-load-policy.js must load before app.js");
const ShareDialogPolicyModule = globalThis.TOMCShareDialogPolicy;
if (!ShareDialogPolicyModule) throw new Error("TOMC share-dialog-policy.js must load before app.js");
const ShareDialogStateModule = globalThis.TOMCShareDialogState;
if (!ShareDialogStateModule) throw new Error("TOMC share-dialog-state.js must load before app.js");
const ObjectDialogStateModule = globalThis.TOMCObjectDialogState;
if (!ObjectDialogStateModule) throw new Error("TOMC object-dialog-state.js must load before app.js");
const ProjectBrowserPolicyModule = globalThis.TOMCProjectBrowserPolicy;
if (!ProjectBrowserPolicyModule) throw new Error("TOMC project-browser-policy.js must load before app.js");
const ProjectBrowserStateModule = globalThis.TOMCProjectBrowserState;
if (!ProjectBrowserStateModule) throw new Error("TOMC project-browser-state.js must load before app.js");
const ProjectAvailabilityStateModule = globalThis.TOMCProjectAvailabilityState;
if (!ProjectAvailabilityStateModule) throw new Error("TOMC project-availability-state.js must load before app.js");
const AccessSessionStateModule = globalThis.TOMCAccessSessionState;
if (!AccessSessionStateModule) throw new Error("TOMC access-session-state.js must load before app.js");
const BoardSessionStateModule = globalThis.TOMCBoardSessionState;
if (!BoardSessionStateModule) throw new Error("TOMC board-session-state.js must load before app.js");
const ProjectPollUpdatePolicyModule = globalThis.TOMCProjectPollUpdatePolicy;
if (!ProjectPollUpdatePolicyModule) throw new Error("TOMC project-poll-update-policy.js must load before app.js");
const ProjectPollingStateModule = globalThis.TOMCProjectPollingState;
if (!ProjectPollingStateModule) throw new Error("TOMC project-polling-state.js must load before app.js");
const ProjectRefreshPolicyModule = globalThis.TOMCProjectRefreshPolicy;
if (!ProjectRefreshPolicyModule) throw new Error("TOMC project-refresh-policy.js must load before app.js");
const ProjectSavePolicyModule = globalThis.TOMCProjectSavePolicy;
if (!ProjectSavePolicyModule) throw new Error("TOMC project-save-policy.js must load before app.js");
const ProjectSaveStateModule = globalThis.TOMCProjectSaveState;
if (!ProjectSaveStateModule) throw new Error("TOMC project-save-state.js must load before app.js");
const ProjectMutationStateModule = globalThis.TOMCProjectMutationState;
if (!ProjectMutationStateModule) throw new Error("TOMC project-mutation-state.js must load before app.js");
const ProjectAutosaveStateModule = globalThis.TOMCProjectAutosaveState;
if (!ProjectAutosaveStateModule) throw new Error("TOMC project-autosave-state.js must load before app.js");
const SourceHistoryStateModule = globalThis.TOMCSourceHistoryState;
if (!SourceHistoryStateModule) throw new Error("TOMC source-history-state.js must load before app.js");
const SourceEditorStateModule = globalThis.TOMCSourceEditorState;
if (!SourceEditorStateModule) throw new Error("TOMC source-editor-state.js must load before app.js");
const BoardSelectionStateModule = globalThis.TOMCBoardSelectionState;
if (!BoardSelectionStateModule) throw new Error("TOMC board-selection-state.js must load before app.js");
const MarqueeSelectionStateModule = globalThis.TOMCMarqueeSelectionState;
if (!MarqueeSelectionStateModule) throw new Error("TOMC marquee-selection-state.js must load before app.js");
const NoteContentStreamStateModule = globalThis.TOMCNoteContentStreamState;
if (!NoteContentStreamStateModule) throw new Error("TOMC note-content-stream-state.js must load before app.js");
const ClientDiagnosticsStateModule = globalThis.TOMCClientDiagnosticsState;
if (!ClientDiagnosticsStateModule) throw new Error("TOMC client-diagnostics-state.js must load before app.js");
const PdfRenderStateModule = globalThis.TOMCPdfRenderState;
if (!PdfRenderStateModule) throw new Error("TOMC pdf-render-state.js must load before app.js");
const LinkPreviewStateModule = globalThis.TOMCLinkPreviewState;
if (!LinkPreviewStateModule) throw new Error("TOMC link-preview-state.js must load before app.js");
const PerfAuditStateModule = globalThis.TOMCPerfAuditState;
if (!PerfAuditStateModule) throw new Error("TOMC perf-audit-state.js must load before app.js");
const RuntimePerformanceStateModule = globalThis.TOMCRuntimePerformanceState;
if (!RuntimePerformanceStateModule) throw new Error("TOMC runtime-performance-state.js must load before app.js");
const BoardPasteFallbackStateModule = globalThis.TOMCBoardPasteFallbackState;
if (!BoardPasteFallbackStateModule) throw new Error("TOMC board-paste-fallback-state.js must load before app.js");
const BoardClipboardStateModule = globalThis.TOMCBoardClipboardState;
if (!BoardClipboardStateModule) throw new Error("TOMC board-clipboard-state.js must load before app.js");
const DroppedAssetStateModule = globalThis.TOMCDroppedAssetState;
if (!DroppedAssetStateModule) throw new Error("TOMC dropped-asset-state.js must load before app.js");
const ViewportStateModule = globalThis.TOMCViewportState;
if (!ViewportStateModule) throw new Error("TOMC viewport-state.js must load before app.js");
const ViewportPanStateModule = globalThis.TOMCViewportPanState;
if (!ViewportPanStateModule) throw new Error("TOMC viewport-pan-state.js must load before app.js");
const OverlayRefreshStateModule = globalThis.TOMCOverlayRefreshState;
if (!OverlayRefreshStateModule) throw new Error("TOMC overlay-refresh-state.js must load before app.js");
const ConnectorPreviewStateModule = globalThis.TOMCConnectorPreviewState;
if (!ConnectorPreviewStateModule) throw new Error("TOMC connector-preview-state.js must load before app.js");
function createEditorialGridStateFallbackModule() {
  function createEditorialGridState() {
    let renderKey = "";
    return {
      cachedPattern: () => null,
      clearRenderKey: () => {
        const changed = renderKey !== "";
        renderKey = "";
        return { renderKey, changed };
      },
      markRendered: (key) => {
        const nextKey = String(key || "");
        const changed = nextKey !== renderKey;
        renderKey = nextKey;
        return { renderKey, changed };
      },
      pattern: (key, createPattern) => (typeof createPattern === "function" ? createPattern(String(key || "")) : null),
      shouldRender: (key) => String(key || "") !== renderKey,
      snapshot: () => ({ patternCacheKeys: [], patternCacheSize: 0, renderKey }),
    };
  }
  return { createEditorialGridState };
}
const EditorialGridStateModule = globalThis.TOMCEditorialGridState || createEditorialGridStateFallbackModule();
if (!globalThis.TOMCEditorialGridState) {
  console.warn("TOMC editorial-grid-state.js did not initialize; using startup fallback.");
}
const BoardLoaderStateModule = globalThis.TOMCBoardLoaderState;
if (!BoardLoaderStateModule) throw new Error("TOMC board-loader-state.js must load before app.js");
const LazyFeaturePackStateModule = globalThis.TOMCLazyFeaturePackState;
if (!LazyFeaturePackStateModule) throw new Error("TOMC lazy-feature-pack-state.js must load before app.js");
const AssetLoadStateModule = globalThis.TOMCAssetLoadState;
if (!AssetLoadStateModule) throw new Error("TOMC asset-load-state.js must load before app.js");
const LottieAssetStateModule = globalThis.TOMCLottieAssetState;
if (!LottieAssetStateModule) throw new Error("TOMC lottie-asset-state.js must load before app.js");
const LottieAnimationStateModule = globalThis.TOMCLottieAnimationState;
if (!LottieAnimationStateModule) throw new Error("TOMC lottie-animation-state.js must load before app.js");
const ClientIdentityStateModule = globalThis.TOMCClientIdentityState;
if (!ClientIdentityStateModule) throw new Error("TOMC client-identity-state.js must load before app.js");
const DeckDealStateModule = globalThis.TOMCDeckDealState;
if (!DeckDealStateModule) throw new Error("TOMC deck-deal-state.js must load before app.js");
const PlayingCardCatalogModule = globalThis.TOMCPlayingCardCatalog;
if (!PlayingCardCatalogModule) throw new Error("TOMC playing-card-catalog.js must load before app.js");
function createSelfHostPluginFallbackModules() {
  const normalizePluginCode = (value) => String(value || "").replace(/[^0-9a-z]/gi, "").toLowerCase().slice(0, 5);
  const normalizePluginObjectDefinition = (definition = {}) => {
    const type = String(definition.type || definition.objectType || "plugin-object").trim() || "plugin-object";
    const width = Number(definition.width || definition.defaultWidth || definition.defaultSize?.[0]) || 240;
    const height = Number(definition.height || definition.defaultHeight || definition.defaultSize?.[1]) || 140;
    return { ...definition, type, defaultSize: [width, height] };
  };
  const pluginObjectFromNode = (node = {}) => {
    const rawType = String(node.type || "");
    const explicitCode = normalizePluginCode(node.pluginCode || node.plugin || node.code);
    const ampCode = rawType.match(/^&([0-9a-z]{5})&$/i)?.[1] || "";
    const code = explicitCode || normalizePluginCode(ampCode);
    const isAmpType = Boolean(ampCode);
    if (!code && !isAmpType) return null;
    return {
      code,
      localType: rawType || "plugin-object",
      typeKey: rawType || "plugin-object",
      missing: true,
      definition: { label: "Missing plugin object" },
      node,
    };
  };
  const renderMissingPlugin = (element, pluginObject = {}) => {
    if (!element) return { handled: false, adapterId: "plugin-missing" };
    element.textContent = "";
    const shell = document.createElement("section");
    shell.className = "plugin-missing-render checker-missing-plugin";
    const badge = document.createElement("strong");
    badge.textContent = "Missing plugin";
    const caption = document.createElement("span");
    const code = normalizePluginCode(pluginObject.code || pluginObject.node?.pluginCode || "");
    caption.textContent = code ? `Plugin &${code}& is not bundled in this TOMC build.` : "This object needs a plugin that is not bundled in this TOMC build.";
    shell.append(badge, caption);
    element.append(shell);
    return { handled: true, adapterId: "plugin-missing" };
  };
  const emptyState = () => ({
    install: () => false,
    uninstall: () => false,
    enable: () => false,
    disable: () => false,
    installedPluginCodes: () => [],
    isInstalled: () => false,
    isEnabled: () => false,
    viewForPlugin: (plugin = {}) => ({
      ...plugin,
      installed: false,
      enabled: false,
      statusLabel: "Unavailable",
      actions: { install: false, uninstall: false, enable: false, disable: false },
    }),
    toStorage: () => ({ installedCodes: [], disabledCodes: [] }),
  });
  const emptyPermissionPolicy = () => ({
    supportedPermissions: [],
    isAllowed: () => false,
    setReview: () => false,
    toStorage: () => ({ permissions: {} }),
  });
  return {
    sdk: { normalizePluginCode, normalizePluginObjectDefinition },
    smartPanel: { createSmartPanelPlugin: () => ({ code: "", render: () => "" }) },
    entityRegistry: {
      normalizePluginCode,
      officialPluginEntities: () => [],
      pluginEntityById: () => ({}),
      pluginEntityByCode: () => null,
      pluginObjectDefinition: () => null,
      sourceBlockTypeForObjectType: (type) => type,
    },
    manifestLoader: { createPluginManifestLoader: () => ({ officialPlugins: () => [], pluginByCode: () => null }) },
    objectRuntime: { createPluginObjectRuntime: () => ({ pluginObjectFromNode }) },
    outputRegistry: { createPluginOutputRegistry: () => ({ rebuild: () => {}, resolve: () => null, addresses: () => [] }) },
    permissionPolicy: { createPluginPermissionPolicy: emptyPermissionPolicy },
    permissionReviewState: { createPluginPermissionReviewState: () => ({ reviewForPlugin: () => ({ hasPermissions: false, rows: [] }) }) },
    sandboxPolicy: { createPluginSandboxPolicy: () => ({ allowed: () => false }) },
    sandboxHost: { createPluginSandboxHost: () => ({ render: () => ({ handled: false }) }) },
    runtimePolicy: { createPluginRuntimePolicy: () => ({ canExecute: () => false, runtimeMode: () => "unavailable" }) },
    installPlan: {
      createPluginInstallPlan: () => ({
        planForPlugin: () => ({
          blockedReasons: ["Plugins are not bundled in this self-host build."],
          runtimeMode: "unavailable",
          trust: { badge: "Self-host", executable: false, warnings: ["Plugins are not bundled in this self-host build."] },
        }),
      }),
    },
    operationBridge: { createPluginOperationBridge: () => ({ execute: () => ({ ok: false, error: "plugins_unavailable" }) }) },
    missingRenderer: { renderMissingPlugin },
    installState: { createPluginInstallState: emptyState },
    runtimeRenderer: { createPluginRuntimeRenderer: () => ({ render: renderMissingPlugin }) },
    catalogState: {
      createPluginCatalogState: () => ({
        officialPlugins: () => [],
        customPlugin: (plugin) => plugin,
        pluginByCode: () => null,
        nextCode: () => "",
      }),
    },
    pokerEngine: { createPokerEngine: () => ({}) },
    pokerPlugin: {
      POKER_PLUGIN_ID: "tomc.poker",
      POKER_PLUGIN_CODE: "00000",
      createPokerPlugin: () => ({
        id: "tomc.poker",
        code: "00000",
        renderPokerTableHtml: () => "",
        renderChipStackHtml: () => "",
        tableStateFromScene: () => ({ players: [], pot: 0 }),
      }),
    },
  };
}
const SelfHostPluginFallbackModules = createSelfHostPluginFallbackModules();
const PluginSdkContractModule = globalThis.TOMCPluginSdkContract || SelfHostPluginFallbackModules.sdk;
const SmartPanelPluginModule = globalThis.TOMCSmartPanelPlugin || SelfHostPluginFallbackModules.smartPanel;
const PluginEntityRegistryModule = globalThis.TOMCPluginEntityRegistry || SelfHostPluginFallbackModules.entityRegistry;
const PluginManifestLoaderModule = globalThis.TOMCPluginManifestLoader || SelfHostPluginFallbackModules.manifestLoader;
const PluginObjectRuntimeModule = globalThis.TOMCPluginObjectRuntime || SelfHostPluginFallbackModules.objectRuntime;
const PluginOutputRegistryModule = globalThis.TOMCPluginOutputRegistry || SelfHostPluginFallbackModules.outputRegistry;
const PluginPermissionPolicyModule = globalThis.TOMCPluginPermissionPolicy || SelfHostPluginFallbackModules.permissionPolicy;
const PluginPermissionReviewStateModule = globalThis.TOMCPluginPermissionReviewState || SelfHostPluginFallbackModules.permissionReviewState;
const PluginSandboxPolicyModule = globalThis.TOMCPluginSandboxPolicy || SelfHostPluginFallbackModules.sandboxPolicy;
const PluginSandboxHostModule = globalThis.TOMCPluginSandboxHost || SelfHostPluginFallbackModules.sandboxHost;
const PluginRuntimePolicyModule = globalThis.TOMCPluginRuntimePolicy || SelfHostPluginFallbackModules.runtimePolicy;
const PluginInstallPlanModule = globalThis.TOMCPluginInstallPlan || SelfHostPluginFallbackModules.installPlan;
const PluginOperationBridgeModule = globalThis.TOMCPluginOperationBridge || SelfHostPluginFallbackModules.operationBridge;
const PluginMissingRendererModule = globalThis.TOMCPluginMissingRenderer || SelfHostPluginFallbackModules.missingRenderer;
const PluginInstallStateModule = globalThis.TOMCPluginInstallState || SelfHostPluginFallbackModules.installState;
const PluginRuntimeRendererModule = globalThis.TOMCPluginRuntimeRenderer || SelfHostPluginFallbackModules.runtimeRenderer;
const PluginCatalogStateModule = globalThis.TOMCPluginCatalogState || SelfHostPluginFallbackModules.catalogState;
const PokerEngineModule = globalThis.TOMCPokerEngine || SelfHostPluginFallbackModules.pokerEngine;
const PokerPluginModule = globalThis.TOMCPokerPlugin || SelfHostPluginFallbackModules.pokerPlugin;
const TableFormulaEngineModule = globalThis.TOMCTableFormulaEngine;
if (!TableFormulaEngineModule) throw new Error("TOMC table-formula-engine.js must load before app.js");
const FormulaContextStateModule = globalThis.TOMCFormulaContextState;
if (!FormulaContextStateModule) throw new Error("TOMC formula-context-state.js must load before app.js");
const ToolModeStateModule = globalThis.TOMCToolModeState;
if (!ToolModeStateModule) throw new Error("TOMC tool-mode-state.js must load before app.js");
const TextLatexInputModule = globalThis.TOMCTextLatexInput;
if (!TextLatexInputModule) throw new Error("TOMC text-latex-input-state.js must load before app.js");
const ShortcutFocusPolicyModule = globalThis.TOMCShortcutFocusPolicy;
if (!ShortcutFocusPolicyModule) throw new Error("TOMC shortcut-focus-policy.js must load before app.js");
const DrawSessionStateModule = globalThis.TOMCDrawSessionState;
if (!DrawSessionStateModule) throw new Error("TOMC draw-session-state.js must load before app.js");
const CreateWheelStateModule = globalThis.TOMCCreateWheelState;
if (!CreateWheelStateModule) throw new Error("TOMC create-wheel-state.js must load before app.js");
const FacilitationTimerStateModule = globalThis.TOMCFacilitationTimerState;
if (!FacilitationTimerStateModule) throw new Error("TOMC facilitation-timer-state.js must load before app.js");
const VoteStateModule = globalThis.TOMCVoteState;
if (!VoteStateModule) throw new Error("TOMC vote-state.js must load before app.js");
const LatexDrawStateModule = globalThis.TOMCLatexDrawState;
if (!LatexDrawStateModule) throw new Error("TOMC latex-draw-state.js must load before app.js");
const HandwritingVariableRecognitionStateModule = globalThis.TOMCHandwritingVariableRecognitionState;
if (!HandwritingVariableRecognitionStateModule) throw new Error("TOMC handwriting-variable-recognition-state.js must load before app.js");
const NumberScrubStateModule = globalThis.TOMCNumberScrubState;
if (!NumberScrubStateModule) throw new Error("TOMC number-scrub-state.js must load before app.js");
const InkBrushStateModule = globalThis.TOMCInkBrushState;
if (!InkBrushStateModule) throw new Error("TOMC ink-brush-state.js must load before app.js");
const InkStrokeStateModule = globalThis.TOMCInkStrokeState;
if (!InkStrokeStateModule) throw new Error("TOMC ink-stroke-state.js must load before app.js");
const BoardInteractionRoutingPolicyModule = globalThis.TOMCBoardInteractionRoutingPolicy;
if (!BoardInteractionRoutingPolicyModule) throw new Error("TOMC board-interaction-routing-policy.js must load before app.js");
const ViewportWheelRoutingPolicyModule = globalThis.TOMCViewportWheelRoutingPolicy;
if (!ViewportWheelRoutingPolicyModule) throw new Error("TOMC viewport-wheel-routing-policy.js must load before app.js");
const BoardPointerStateModule = globalThis.TOMCBoardPointerState;
if (!BoardPointerStateModule) throw new Error("TOMC board-pointer-state.js must load before app.js");
const ClickSuppressionStateModule = globalThis.TOMCClickSuppressionState;
if (!ClickSuppressionStateModule) throw new Error("TOMC click-suppression-state.js must load before app.js");
const DuplicateOffsetStateModule = globalThis.TOMCDuplicateOffsetState;
if (!DuplicateOffsetStateModule) throw new Error("TOMC duplicate-offset-state.js must load before app.js");
const ObjectSnappingStateModule = globalThis.TOMCObjectSnappingState;
if (!ObjectSnappingStateModule) throw new Error("TOMC object-snapping-state.js must load before app.js");
const ObjectRotateStateModule = globalThis.TOMCObjectRotateState;
if (!ObjectRotateStateModule) throw new Error("TOMC object-rotate-state.js must load before app.js");
const AssignmentWheelStateModule = globalThis.TOMCAssignmentWheelState;
if (!AssignmentWheelStateModule) throw new Error("TOMC assignment-wheel-state.js must load before app.js");
const InlineAssignDragStateModule = globalThis.TOMCInlineAssignDragState;
if (!InlineAssignDragStateModule) throw new Error("TOMC inline-assign-drag-state.js must load before app.js");
const NodeDragStateModule = globalThis.TOMCNodeDragState;
if (!NodeDragStateModule) throw new Error("TOMC node-drag-state.js must load before app.js");
const ShapeResizeStateModule = globalThis.TOMCShapeResizeState;
if (!ShapeResizeStateModule) throw new Error("TOMC shape-resize-state.js must load before app.js");
const TableTrackResizeStateModule = globalThis.TOMCTableTrackResizeState;
if (!TableTrackResizeStateModule) throw new Error("TOMC table-track-resize-state.js must load before app.js");
const ConnectorDragStateModule = globalThis.TOMCConnectorDragState;
if (!ConnectorDragStateModule) throw new Error("TOMC connector-drag-state.js must load before app.js");
const BoardContextMenuStateModule = globalThis.TOMCBoardContextMenuState;
if (!BoardContextMenuStateModule) throw new Error("TOMC board-context-menu-state.js must load before app.js");
const InspectorStateModule = globalThis.TOMCInspectorState;
if (!InspectorStateModule) throw new Error("TOMC inspector-state.js must load before app.js");
const InteractionControllerModule = globalThis.TOMCInteractionController;
if (!InteractionControllerModule) throw new Error("TOMC interaction-controller.js must load before app.js");
const RenderAdapterRegistryModule = globalThis.TOMCRenderAdapterRegistry;
if (!RenderAdapterRegistryModule) throw new Error("TOMC render-adapter-registry.js must load before app.js");
const SceneIndexModule = globalThis.TOMCSceneIndex;
if (!SceneIndexModule) throw new Error("TOMC scene-index.js must load before app.js");
const TextMeasurementModule = globalThis.TOMCTextMeasurement;
if (!TextMeasurementModule) throw new Error("TOMC text-measurement.js must load before app.js");
const NoteMeasurementModule = globalThis.TOMCNoteMeasurement;
if (!NoteMeasurementModule) throw new Error("TOMC note-measurement.js must load before app.js");
const ConnectorRenderSchedulerModule = globalThis.TOMCConnectorRenderScheduler;
if (!ConnectorRenderSchedulerModule) throw new Error("TOMC connector-render-scheduler.js must load before app.js");
const ConnectorRouteCacheStateModule = globalThis.TOMCConnectorRouteCacheState;
if (!ConnectorRouteCacheStateModule) throw new Error("TOMC connector-route-cache-state.js must load before app.js");
const ConnectorLayerAdapterModule = globalThis.TOMCConnectorLayerAdapter;
if (!ConnectorLayerAdapterModule) throw new Error("TOMC connector-layer-adapter.js must load before app.js");
const ConnectorLayerRendererModule = globalThis.TOMCConnectorLayerRenderer;
if (!ConnectorLayerRendererModule) throw new Error("TOMC connector-layer-renderer.js must load before app.js");
const ConnectorInteractionAdapterModule = globalThis.TOMCConnectorInteractionAdapter;
if (!ConnectorInteractionAdapterModule) throw new Error("TOMC connector-interaction-adapter.js must load before app.js");
const MediaCropStateModule = globalThis.TOMCMediaCropState;
if (!MediaCropStateModule) throw new Error("TOMC media-crop-state.js must load before app.js");
const MediaFileInspectorModule = globalThis.TOMCMediaFileInspector;
if (!MediaFileInspectorModule) throw new Error("TOMC media-file-inspector.js must load before app.js");
const MediaPlaybackStateModule = globalThis.TOMCMediaPlaybackState;
if (!MediaPlaybackStateModule) throw new Error("TOMC media-playback-state.js must load before app.js");
const MediaCropOverlayAdapterModule = globalThis.TOMCMediaCropOverlayAdapter;
if (!MediaCropOverlayAdapterModule) throw new Error("TOMC media-crop-overlay-adapter.js must load before app.js");
const MediaCropCommandAdapterModule = globalThis.TOMCMediaCropCommandAdapter;
if (!MediaCropCommandAdapterModule) throw new Error("TOMC media-crop-command-adapter.js must load before app.js");
const ContentRendererModule = globalThis.TOMCContentRenderer;
if (!ContentRendererModule) throw new Error("TOMC content-renderer.js must load before app.js");
let VisualizationRenderer = globalThis.TomcVisualizationRenderer || createVisualizationRendererFallback();
const AwarenessCursorModule = globalThis.TOMCAwarenessCursor;
if (!AwarenessCursorModule) throw new Error("TOMC awareness-cursor.js must load before app.js");
const CollaboratorRosterStateModule = globalThis.TOMCCollaboratorRosterState;
if (!CollaboratorRosterStateModule) throw new Error("TOMC collaborator-roster-state.js must load before app.js");
const RemoteCursorRenderStateModule = globalThis.TOMCRemoteCursorRenderState;
if (!RemoteCursorRenderStateModule) throw new Error("TOMC remote-cursor-render-state.js must load before app.js");
const AttentionPingStateModule = globalThis.TOMCAttentionPingState;
if (!AttentionPingStateModule) throw new Error("TOMC attention-ping-state.js must load before app.js");
const PresencePublishStateModule = globalThis.TOMCPresencePublishState;
if (!PresencePublishStateModule) throw new Error("TOMC presence-publish-state.js must load before app.js");
const PresencePayloadPolicyModule = globalThis.TOMCPresencePayloadPolicy;
if (!PresencePayloadPolicyModule) throw new Error("TOMC presence-payload-policy.js must load before app.js");
const PresenceLifecycleStateModule = globalThis.TOMCPresenceLifecycleState;
if (!PresenceLifecycleStateModule) throw new Error("TOMC presence-lifecycle-state.js must load before app.js");
const EditLockStateModule = globalThis.TOMCEditLockState;
if (!EditLockStateModule) throw new Error("TOMC edit-lock-state.js must load before app.js");
const EditLockLocalStateModule = globalThis.TOMCEditLockLocalState;
if (!EditLockLocalStateModule) throw new Error("TOMC edit-lock-local-state.js must load before app.js");
const EditLockHeartbeatStateModule = globalThis.TOMCEditLockHeartbeatState;
if (!EditLockHeartbeatStateModule) throw new Error("TOMC edit-lock-heartbeat-state.js must load before app.js");
const EditLockTransportPolicyModule = globalThis.TOMCEditLockTransportPolicy;
if (!EditLockTransportPolicyModule) throw new Error("TOMC edit-lock-transport-policy.js must load before app.js");
const contentRenderer = ContentRendererModule.createContentRenderer({
  contentMath: globalThis.TOMCContentMath,
  boardLinkState: BoardLinkStateModule,
  boardLinkCatalog: () => ({ projects, folders }),
  escapeHtml,
  escapeAttr,
  safeLinkUrl,
});
const assignContentRenderer = ContentRendererModule.createContentRenderer({
  contentMath: globalThis.TOMCContentMath,
  boardLinkState: BoardLinkStateModule,
  boardLinkCatalog: () => ({ projects, folders }),
  escapeHtml,
  escapeAttr,
  safeLinkUrl,
  taskActions: false,
});
const textMeasurement = TextMeasurementModule.createTextMeasurement({
  roundCoord,
  markdownFromElement: textElementToMarkdown,
});
const {
  estimateTextSize,
  applyMeasuredBounds: applyMeasuredTextBounds,
} = textMeasurement;
const noteMeasurement = NoteMeasurementModule.createNoteMeasurement({
  baseSize: NOTE_BASE_SIZE,
  roundCoord,
  roundFloat,
  clampValue,
});
const applyNoteTextFit = (node, nodeElement, contentElement, options = {}) => {
  const fit = noteMeasurement.applyTextFit(node, nodeElement, contentElement, options);
  if (fit?.resized) {
    updateShapeOverlay();
    updateConnectorOverlay();
    refreshRenderedConnectorsForNodeIds([node.id]);
  }
  return fit;
};
const {
  tableDataForNode,
  parseTableData,
  normalizeTableData,
  tableColumnCount,
  cellAddress,
  columnName,
  parseCellAddress,
  defaultTableData,
  defaultTableDataForSize,
  serializeTableData,
  escapeTableCell,
} = TableDataModule;
const {
  parseClipboardTable,
  parseClipboardTablePayload,
  tableMatrixToTsv,
  tableMatrixToHtml,
} = TableClipboardModule;
const tableFill = TableFillModule.createTableFill({
  parseCellAddress,
  columnName,
  roundCoord,
});
const {
  tableFillRange,
  applyFill: applyTableFill,
} = tableFill;
const tableFillDragState = TableFillDragStateModule.createTableFillDragState();
const tableRenderer = TableRendererModule.createTableRenderer({
  tableDataForNode,
  tableColumnCount,
  cellAddress,
  evaluateCellDisplay,
  isFormulaCell,
  displayMarkdownToHtml,
  escapeHtml,
  escapeAttr,
  roundCoord,
});
const {
  renderTableHtml,
  tableScrollIndicatorHtml,
  tableViewMode,
  tableDisplayMode,
  tableColumnWidths,
  tableRowHeights,
  tableGridHeight,
  compactTableViewportWidth,
  compactTableNodeHeight,
  parseTrackSizes,
  distributeTrackSizes,
  gridTemplatePx,
  formatTrackSizes,
} = tableRenderer;
const tableMeasurement = TableMeasurementModule.createTableMeasurement({
  tableDataForNode,
  tableColumnCount,
  tableColumnWidths,
  tableRowHeights,
  tableViewMode,
  roundFloat,
});
const formulaLinkState = FormulaLinkStateModule.createFormulaLinkState({
  visible: localStorage.getItem("board-markdown-formula-links") !== "hidden",
  requestFrame: (callback) => requestAnimationFrame(callback),
  cancelFrame: (frame) => cancelAnimationFrame(frame),
});
const formulaReferenceHighlightState = FormulaReferenceHighlightStateModule.createFormulaReferenceHighlightState({
  setTimeout: (callback, delay) => window.setTimeout(callback, delay),
  clearTimeout: (timer) => window.clearTimeout(timer),
});
const formulaFunctionCatalog = FormulaFunctionCatalogModule.createFormulaFunctionCatalog();
let formulaHelpActiveIndex = 0;
let boardLinkSuggestionState = {
  root: null,
  trigger: null,
  groups: [],
  items: [],
  activeIndex: 0,
};
const tableLayout = TableLayoutModule.createTableLayout({
  tableDataForNode,
  normalizeTableData,
  serializeTableData,
  tableColumnCount,
  tableViewMode,
  tableDisplayMode,
  tableColumnWidths,
  tableRowHeights,
  tableGridHeight,
  compactTableViewportWidth,
  compactTableNodeHeight,
  parseTrackSizes,
  distributeTrackSizes,
  formatTrackSizes,
  roundCoord,
  constants: {
    compactTriggerRows: TABLE_COMPACT_TRIGGER_ROWS,
    compactTriggerCols: TABLE_COMPACT_TRIGGER_COLS,
    compactMaxWidth: TABLE_COMPACT_MAX_WIDTH,
    compactMaxHeight: TABLE_COMPACT_MAX_HEIGHT,
    naturalColWidth: TABLE_NATURAL_COL_WIDTH,
    naturalRowHeight: TABLE_NATURAL_ROW_HEIGHT,
    drawPreviewMaxCols: TABLE_DRAW_PREVIEW_MAX_COLS,
    drawPreviewMaxRows: TABLE_DRAW_PREVIEW_MAX_ROWS,
    maxRows: TABLE_MAX_ROWS,
    maxCols: TABLE_MAX_COLS,
  },
});
const {
  planStructureUpdate,
  planDisplayUpdate,
  tableResizePreviewLayout,
  tableSizingFromRect,
  tablePreviewStructureLabel,
  initialTableLayout,
  shouldCreateCompactTable,
  scaleTrackSizes,
  tableAppendColumnWidth,
  tableAppendRowHeight,
  canAddTableRows,
  canAddTableColumns,
  tableLimit,
} = tableLayout;
const tableStructureCommands = TableStructureCommandsModule.createTableStructureCommands({
  tableColumnCount,
  tableViewMode,
  canAddTableRows,
  canAddTableColumns,
  tableAppendColumnWidth,
  tableAppendRowHeight,
  tableLimit,
});
const tablePaste = TablePasteModule.createTablePaste({
  maxRows: TABLE_MAX_ROWS,
  maxCols: TABLE_MAX_COLS,
  limitStatus: (kind) => tableStructureCommands.limitStatus(kind),
});
const tableSelection = TableSelectionModule.createTableSelection({
  cellAddress,
  tableSelectionReference: (selection) => globalThis.TomcMathVariableLinks?.tableSelectionReference?.(selection) || "",
});
const tableCellSelectionState = tableSelection.createSelectionState();
const {
  tableCellKey,
  tableCellCoordsFromKey,
  tableCellRectKeys,
  tableSelectionCellKeys,
  tableSelectionCellKeySet,
  tableSelectionRange,
  nextTableCellSelectionState,
  updateTableCellSelectionDrag,
  finishTableCellSelectionDrag,
  selectionMatrix: tableSelectionMatrix,
  selectionReference: tableSelectionReference,
  selectionLabel: tableSelectionLabel,
  selectionSingleAddress,
  selectionMetrics: tableSelectionMetrics,
  selectionClassState: tableSelectionClassState,
  pasteTarget: tableSelectionPasteTarget,
} = tableSelection;
const formulaVariableBindingState = FormulaVariableBindingStateModule.createFormulaVariableBindingState();
const tableEditing = TableEditingModule.createTableEditing({
  inlineHtmlToMarkdown,
  cellAddress,
  tableDataForNode,
});
const {
  tableCellElementToMarkdown,
  tableCellEditPlan,
  tableTitleRenamePlan,
  tableTitleRenameSourcePatch,
  tableTitleEditStartPlan,
  tableTitleEditFinishPlan,
  tableTitleEditCancelPlan,
} = tableEditing;
const tableCellEditSession = TableCellEditSessionModule.createTableCellEditSession();
const tableDwell = TableDwellModule.createTableDwell({
  delayMs: TABLE_CELL_DWELL_EDIT_MS,
});
const boardOperationRunner = BoardOperationsModule.createBoardOperations({
  boardDocument: BoardDocumentModule,
  roundCoord,
  parseCellAddress,
  tableDataForNode,
  normalizeTableData,
  serializeTableData,
  tableColumnCount,
  formatTrackSizes,
});
const boardOperationMetadata = BoardOperationMetadataModule.createBoardOperationMetadata({
  blockIdFromSource: BoardDocumentModule.blockIdFromSource,
});
const boardOperationEnvelope = BoardOperationEnvelopeModule.createBoardOperationEnvelope();
const boardOperationApplyPolicy = BoardOperationApplyPolicyModule.createBoardOperationApplyPolicy();
const boardOperationCommitPolicy = BoardOperationCommitPolicyModule.createBoardOperationCommitPolicy({
  applyPolicy: boardOperationApplyPolicy,
  operationEnvelope: boardOperationEnvelope,
  operationMetadata: boardOperationMetadata,
});
const postOperationRenderPolicy = PostOperationRenderPolicyModule.createPostOperationRenderPolicy({
  dirtyHandlers: [
    { id: "assign", render: dirtyRenderAssignUpdate },
    { id: "table-layout", render: dirtyRenderTableLayoutUpdate },
    { id: "table-content", render: dirtyRenderTableContentUpdate },
    { id: "object-create", render: dirtyRenderObjectCreateUpdate },
    { id: "static-node", render: dirtyRenderStaticNodeUpdate },
    { id: "text-style", render: dirtyRenderTextStyleUpdate },
    { id: "rich-content", render: dirtyRenderRichContentUpdate },
    { id: "comment", render: dirtyRenderCommentUpdate },
    { id: "media-playback", render: dirtyRenderMediaPlaybackUpdate },
    { id: "media-crop", render: dirtyRenderMediaCropUpdate },
    { id: "arrow-update", render: dirtyRenderArrowUpdate },
    { id: "arrow-create", render: dirtyRenderArrowCreateUpdate },
    { id: "delete", render: dirtyRenderDeleteUpdate },
    { id: "node-shell", render: dirtyRenderNodeShellUpdate },
  ],
  renderFull(options = {}) {
    render({ fit: Boolean(options.fit) });
  },
});
const operationHistoryState = OperationHistoryStateModule.createOperationHistoryState({
  maxUndo: 100,
  maxLog: 200,
});
const operationLogPresenter = OperationLogPresenterModule.createOperationLogPresenter({
  operationMetadata: boardOperationMetadata,
});
const operationLogState = OperationLogStateModule.createOperationLogState();
const operationSyncState = OperationSyncStateModule.createOperationSyncState();
const realtimeOperationSyncPolicy = RealtimeOperationSyncPolicyModule.createRealtimeOperationSyncPolicy();
const realtimeOperationTransportPolicy = RealtimeOperationTransportPolicyModule.createRealtimeOperationTransportPolicy();
const realtimeOperationReceivePolicy = RealtimeOperationReceivePolicyModule.createRealtimeOperationReceivePolicy();
const realtimeProjectUpdatePolicy = RealtimeProjectUpdatePolicyModule.createRealtimeProjectUpdatePolicy();
const realtimeConnectionPolicy = RealtimeConnectionPolicyModule.createRealtimeConnectionPolicy();
const realtimeConnectionState = RealtimeConnectionStateModule.createRealtimeConnectionState();
const projectLoadPolicy = ProjectLoadPolicyModule.createProjectLoadPolicy();
const shareDialogPolicy = ShareDialogPolicyModule.createShareDialogPolicy();
const shareDialogState = ShareDialogStateModule.createShareDialogState();
const objectDialogState = ObjectDialogStateModule.createObjectDialogState();
const projectBrowserPolicy = ProjectBrowserPolicyModule.createProjectBrowserPolicy({ sharePolicy: shareDialogPolicy });
const projectBrowserState = ProjectBrowserStateModule.createProjectBrowserState();
const projectAvailabilityState = ProjectAvailabilityStateModule.createProjectAvailabilityState();
const accessSessionState = AccessSessionStateModule.createAccessSessionState();
const boardSessionState = BoardSessionStateModule.createBoardSessionState();
const projectPollUpdatePolicy = ProjectPollUpdatePolicyModule.createProjectPollUpdatePolicy();
const projectPollingState = ProjectPollingStateModule.createProjectPollingState({
  setInterval: (callback, intervalMs) => setInterval(callback, intervalMs),
  clearInterval: (timer) => clearInterval(timer),
});
const projectRefreshPolicy = ProjectRefreshPolicyModule.createProjectRefreshPolicy();
const projectSavePolicy = ProjectSavePolicyModule.createProjectSavePolicy({ saveDelayMs: 650 });
const projectSaveState = ProjectSaveStateModule.createProjectSaveState();
const projectMutationState = ProjectMutationStateModule.createProjectMutationState();
const projectAutosaveState = ProjectAutosaveStateModule.createProjectAutosaveState({
  setTimer: (callback, delay) => setTimeout(callback, delay),
  clearTimer: (timer) => clearTimeout(timer),
});
const sourceHistoryState = SourceHistoryStateModule.createSourceHistoryState({ maxEntries: 100 });
const sourceEditorState = SourceEditorStateModule.createSourceEditorState({ initialValue: sampleSource });
const boardSelectionState = BoardSelectionStateModule.createBoardSelectionState();
const marqueeSelectionState = MarqueeSelectionStateModule.createMarqueeSelectionState({
  startSession: (point) => interactionController.startMarqueeSelectionSession(point),
  updateSession: (session, point) => interactionController.updateMarqueeSelectionSession(session, point),
  previewSpec: (session) => interactionController.marqueeSelectionPreviewSpec(session),
  finishSession: (session, input) => interactionController.finishMarqueeSelectionSession(session, input),
});
const clientDiagnosticsState = ClientDiagnosticsStateModule.createClientDiagnosticsState({
  maxReports: 41,
  dedupeMs: 10000,
  maxLogEntries: 120,
});
const pdfRenderState = PdfRenderStateModule.createPdfRenderState({
  minOutputScale: 1,
  maxOutputScale: 5,
  scaleDelta: 0.05,
});
const linkPreviewState = LinkPreviewStateModule.createLinkPreviewState({
  maxCacheEntries: 120,
});
const perfAuditState = PerfAuditStateModule.createPerfAuditState();
const RUNTIME_PERFORMANCE_BUDGETS = RuntimePerformanceStateModule.DEFAULT_RUNTIME_PERFORMANCE_BUDGETS;
const runtimePerformanceState = RuntimePerformanceStateModule.createRuntimePerformanceState({
  build: APP_BUILD,
  budgets: RUNTIME_PERFORMANCE_BUDGETS,
  reportCooldownMs: 15000,
  now: () => performance.now(),
});
const pluginManifestLoader = PluginManifestLoaderModule.createPluginManifestLoader();
const pluginCatalogState = PluginCatalogStateModule.createPluginCatalogState({ manifestLoader: pluginManifestLoader });
const pluginInstallState = PluginInstallStateModule.createPluginInstallState({
  officialCodes: pluginCatalogState.officialPlugins().map((plugin) => plugin.code),
  storage: readPluginInstallStorage(),
});
const pluginObjectRuntime = PluginObjectRuntimeModule.createPluginObjectRuntime({ manifestLoader: pluginManifestLoader });
const pluginOutputRegistry = PluginOutputRegistryModule.createPluginOutputRegistry({ runtime: pluginObjectRuntime });
const PLUGIN_SUPPORTED_HOST_PERMISSIONS = Object.freeze([
  "assets:read",
  "assets:write",
  "clipboard:write",
  "pluginStorage:read",
  "pluginStorage:write",
]);
const pluginPermissionPolicy = PluginPermissionPolicyModule.createPluginPermissionPolicy({
  supportedPermissions: PLUGIN_SUPPORTED_HOST_PERMISSIONS,
  ...readPluginPermissionStorage(),
});
const pluginPermissionReviewState = PluginPermissionReviewStateModule.createPluginPermissionReviewState({
  permissionPolicy: pluginPermissionPolicy,
});
const pluginSandboxPolicy = PluginSandboxPolicyModule.createPluginSandboxPolicy({ permissionPolicy: pluginPermissionPolicy });
const pluginSandboxHost = PluginSandboxHostModule.createPluginSandboxHost({ policy: pluginSandboxPolicy });
const pluginRuntimePolicy = PluginRuntimePolicyModule.createPluginRuntimePolicy({
  permissionPolicy: pluginPermissionPolicy,
  sandboxPolicy: pluginSandboxPolicy,
});
const pluginInstallPlan = PluginInstallPlanModule.createPluginInstallPlan({ runtimePolicy: pluginRuntimePolicy });
const pluginOperationBridge = PluginOperationBridgeModule.createPluginOperationBridge({ runtime: pluginObjectRuntime, policy: pluginRuntimePolicy });
const boardPasteFallbackState = BoardPasteFallbackStateModule.createBoardPasteFallbackState({
  delayMs: 120,
  now: () => performance.now(),
  setTimer: (callback, delay) => window.setTimeout(callback, delay),
  clearTimer: (timer) => window.clearTimeout(timer),
});
const boardClipboardState = BoardClipboardStateModule.createBoardClipboardState();
const droppedAssetState = DroppedAssetStateModule.createDroppedAssetState();
const viewportState = ViewportStateModule.createViewportState({
  initialView: { x: 0, y: 0, scale: 1 },
  minScale: 0.18,
  maxScale: 3,
  fitMaxScale: 1.15,
  pdfPageWheelCooldownMs: 180,
  pdfPageWheelMinDeltaPx: 2,
  now: () => performance.now(),
});
const viewportPanState = ViewportPanStateModule.createViewportPanState({
  startSession: (input) => interactionController.startViewportPanSession(input),
  updateSession: (session, input) => interactionController.updateViewportPanSession(session, input),
  finishSession: (session) => interactionController.finishViewportPanSession(session),
});
const overlayRefreshState = OverlayRefreshStateModule.createOverlayRefreshState({
  requestFrame: (callback) => requestAnimationFrame(callback),
  cancelFrame: (frame) => cancelAnimationFrame(frame),
});
const connectorPreviewState = ConnectorPreviewStateModule.createConnectorPreviewState({
  requestFrame: (callback) => requestAnimationFrame(callback),
  cancelFrame: (frame) => cancelAnimationFrame(frame),
});
const editorialGridState = EditorialGridStateModule.createEditorialGridState({
  maxPatternCacheEntries: EDITORIAL_GRID_CHUNK_CACHE_LIMIT,
});
const boardLoaderState = BoardLoaderStateModule.createBoardLoaderState({
  setTimer: (callback, delay) => window.setTimeout(callback, delay),
  clearTimer: (timer) => window.clearTimeout(timer),
});
const lazyFeaturePackState = LazyFeaturePackStateModule.createLazyFeaturePackState({
  createScript: (src) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    return script;
  },
  appendScript: (script) => document.head.appendChild(script),
  requestIdle: typeof window.requestIdleCallback === "function"
    ? (callback, options) => window.requestIdleCallback(callback, options)
    : null,
  cancelIdle: typeof window.cancelIdleCallback === "function"
    ? (handle) => window.cancelIdleCallback(handle)
    : null,
  setTimer: (callback, delay) => window.setTimeout(callback, delay),
  clearTimer: (timer) => window.clearTimeout(timer),
});
const assetLoadState = AssetLoadStateModule.createAssetLoadState({
  build: APP_BUILD,
  slowAssetMs: 250,
});
const lottieAssetState = LottieAssetStateModule.createLottieAssetState({
  AbortController,
  random: () => Math.random(),
  setTimeout: (callback, delay) => window.setTimeout(callback, delay),
  clearTimeout: (timer) => window.clearTimeout(timer),
});
const lottieAnimationState = LottieAnimationStateModule.createLottieAnimationState();
const pokerEngine = PokerEngineModule.createPokerEngine();
const pokerPlugin = PokerPluginModule.createPokerPlugin({ engine: pokerEngine });
const smartPanelPlugin = SmartPanelPluginModule.createSmartPanelPlugin();
const POKER_PLUGIN_ENTITY = PluginEntityRegistryModule.pluginEntityById(PokerPluginModule.POKER_PLUGIN_ID || pokerPlugin.id || "tomc.poker");
const POKER_PLUGIN_CODE = POKER_PLUGIN_ENTITY.code || pokerPlugin.code || PokerPluginModule.POKER_PLUGIN_CODE;
const pluginRenderers = new Map([[smartPanelPlugin.code, smartPanelPlugin]]);
const pluginRuntimeRenderer = PluginRuntimeRendererModule.createPluginRuntimeRenderer({
  installPlan: pluginInstallPlan,
  installState: pluginInstallState,
  pluginObjectRuntime,
  renderers: pluginRenderers,
  sandboxHost: pluginSandboxHost,
});
const tableFormulaEngine = TableFormulaEngineModule.createTableFormulaEngine({
  roundCoord,
  parseCellAddress,
  cellAddress,
  tableDataForNode,
  tableColumnCount,
  pluginOutputRegistry,
});
const formulaContextState = FormulaContextStateModule.createFormulaContextState({
  createContext: (layout) => tableFormulaEngine.createFormulaContext(layout),
});
const toolModeState = ToolModeStateModule.createToolModeState();
const createWheelState = CreateWheelStateModule.createCreateWheelState();
const latexDrawState = LatexDrawStateModule.createLatexDrawState({
  minPointDistance: 1.5,
  commitDelayMs: LATEX_BOARD_COMMIT_DELAY_MS,
  setTimeout: (callback, delay) => window.setTimeout(callback, delay),
  clearTimeout: (timer) => window.clearTimeout(timer),
});
const numberScrubState = NumberScrubStateModule.createNumberScrubState();
const inkBrushState = InkBrushStateModule.createInkBrushState({
  initialWidth: 5,
  initialColor: "#1f2937",
  minWidth: 1,
  maxWidth: 32,
  draftMinIntervalMs: 70,
  now: () => Date.now(),
});
const boardPointerState = BoardPointerStateModule.createBoardPointerState();
const clickSuppressionState = ClickSuppressionStateModule.createClickSuppressionState();
const duplicateOffsetState = DuplicateOffsetStateModule.createDuplicateOffsetState();
const boardContextMenuState = BoardContextMenuStateModule.createBoardContextMenuState();
const inspectorState = InspectorStateModule.createInspectorState({
  initialCollapsed: localStorage.getItem("board-markdown-inspector-collapsed") !== "false",
});
const interactionController = InteractionControllerModule.createInteractionController();
const modifierKeyState = interactionController.createModifierKeyState();
const renderAdapterRegistry = RenderAdapterRegistryModule.createRenderAdapterRegistry();
const TIMER_DONE_SOUND_SRC = "./assets/audio/timer-complete.wav";
const currentUrlParams = new URLSearchParams(window.location.search);
const PERF_AUDIT_ENABLED = currentUrlParams.has("perfAudit");
const isHomeTutorialMode = false;
if (isHomeTutorialMode) document.body.classList.add("home-tutorial");
let legacyMojibakeByteMap = null;

function getLegacyMojibakeByteMap() {
  if (legacyMojibakeByteMap) return legacyMojibakeByteMap;
  legacyMojibakeByteMap = new Map();
  for (let byte = 0; byte < 128; byte += 1) {
    legacyMojibakeByteMap.set(String.fromCharCode(byte), byte);
  }
  if (typeof TextDecoder === "undefined") return legacyMojibakeByteMap;
  const highBytes = Uint8Array.from({ length: 128 }, (_, index) => index + 128);
  Array.from(new TextDecoder("windows-1251").decode(highBytes)).forEach((character, index) => {
    if (!legacyMojibakeByteMap.has(character)) {
      legacyMojibakeByteMap.set(character, index + 128);
    }
  });
  return legacyMojibakeByteMap;
}

function legacyMojibakeScore(text) {
  const source = String(text || "");
  return (
    (source.match(/[\uFFFD\u00C0-\u00FF]/g) || []).length * 2 +
    (source.match(/\u0420[\u0400-\u04ff]|\u0421[\u0400-\u04ff]|\u0432[\u0400-\u04ff\u2018-\u201E]/g) || []).length * 8
  );
}

function cyrillicCharacterCount(text) {
  return (String(text || "").match(/[\u0400-\u04ff]/g) || []).length;
}

function decodeLegacyMojibakeCandidate(text) {
  if (typeof TextDecoder === "undefined") return "";
  const byteMap = getLegacyMojibakeByteMap();
  const bytes = [];
  for (const character of String(text || "")) {
    const byte = byteMap.get(character);
    if (byte === undefined) return "";
    bytes.push(byte);
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(new Uint8Array(bytes));
}

function repairLegacyMojibakeText(value) {
  let text = String(value ?? "");
  for (let pass = 0; pass < 4; pass += 1) {
    const originalScore = legacyMojibakeScore(text);
    if (!originalScore) return text;
    try {
      const decoded = decodeLegacyMojibakeCandidate(text);
      if (!decoded || legacyMojibakeScore(decoded) >= originalScore || cyrillicCharacterCount(decoded) < 2) return text;
      text = decoded;
    } catch {
      return text;
    }
  }
  return text;
}

function createVisualizationRendererFallback() {
  const palette = ["#5B7CFA", "#16A085", "#F59E0B", "#E85D75", "#7C3AED", "#0EA5E9"];
  const schedule = () => scheduleVisualizationRendererLoad();
  return {
    VIZ_PALETTE: palette,
    recommendVisualizations() {
      schedule();
      return [];
    },
    renderVisualizationHtml(node = {}) {
      schedule();
      const title = escapeHtml(node.title || "Visualization");
      return `<div class="viz-card viz-loading" data-viz-kind="loading">
        <div class="viz-title">${title}</div>
        <div class="viz-empty">Loading visualization...</div>
      </div>`;
    },
    parseColorOverrides() {
      schedule();
      return {};
    },
    serializeColorOverrides() {
      schedule();
      return "";
    },
  };
}

function scheduleVisualizationRendererLoad() {
  if (globalThis.TomcVisualizationRenderer) {
    VisualizationRenderer = globalThis.TomcVisualizationRenderer;
    return Promise.resolve(VisualizationRenderer);
  }
  return lazyFeaturePackState.loadScriptOnce("visualization-renderer", {
    src: `./visualization-renderer.js?v=${APP_BUILD}`,
    getLoaded: () => globalThis.TomcVisualizationRenderer || null,
    onLoaded(renderer) {
      VisualizationRenderer = renderer || VisualizationRenderer;
      if (typeof render === "function") render({ fit: false });
    },
    errorMessage: "Could not load TOMC visualization renderer",
  }).then((renderer) => {
    VisualizationRenderer = renderer || VisualizationRenderer;
    return VisualizationRenderer;
  });
}

const el = {
  source: document.querySelector("#source"),
  sourceBlockHighlight: document.querySelector("#sourceBlockHighlight"),
  boardLoader: document.querySelector("#boardLoader"),
  boardLoaderAnimation: document.querySelector("#boardLoaderAnimation"),
  mobileBoardPlaceholder: document.querySelector("#mobileBoardPlaceholder"),
  mobilePlaceholderTomi: document.querySelector("#mobilePlaceholderTomi"),
  editorPane: document.querySelector("#editorPane"),
  sourceToggleBtn: document.querySelector("#sourceToggleBtn"),
  closeSourceBtn: document.querySelector("#closeSourceBtn"),
  projectBrowserBtn: document.querySelector("#projectBrowserBtn"),
  projectBrowserCurrentName: document.querySelector("#projectBrowserCurrentName"),
  projectBrowserCurrentFolder: document.querySelector("#projectBrowserCurrentFolder"),
  projectBrowser: document.querySelector("#projectBrowser"),
  closeProjectBrowserBtn: document.querySelector("#closeProjectBrowserBtn"),
  projectSearchInput: document.querySelector("#projectSearchInput"),
  projectFolderList: document.querySelector("#projectFolderList"),
  projectBrowserList: document.querySelector("#projectBrowserList"),
  projectBrowserForm: document.querySelector("#projectBrowserForm"),
  projectBrowserFormTitle: document.querySelector("#projectBrowserFormTitle"),
  projectBrowserNameField: document.querySelector("#projectBrowserNameField"),
  projectBrowserNameInput: document.querySelector("#projectBrowserNameInput"),
  projectBrowserFolderField: document.querySelector("#projectBrowserFolderField"),
  projectBrowserFolderInput: document.querySelector("#projectBrowserFolderInput"),
  projectBrowserFormMessage: document.querySelector("#projectBrowserFormMessage"),
  projectBrowserCancelBtn: document.querySelector("#projectBrowserCancelBtn"),
  projectBrowserSubmitBtn: document.querySelector("#projectBrowserSubmitBtn"),
  browserNewProjectBtn: document.querySelector("#browserNewProjectBtn"),
  browserNewFolderBtn: document.querySelector("#browserNewFolderBtn"),
  browserRenameProjectBtn: document.querySelector("#browserRenameProjectBtn"),
  browserMoveProjectBtn: document.querySelector("#browserMoveProjectBtn"),
  browserDuplicateProjectBtn: document.querySelector("#browserDuplicateProjectBtn"),
  browserDeleteProjectBtn: document.querySelector("#browserDeleteProjectBtn"),
  browserCopyViewLinkBtn: document.querySelector("#browserCopyViewLinkBtn"),
  browserCopyEditLinkBtn: document.querySelector("#browserCopyEditLinkBtn"),
  shareInviteBtn: document.querySelector("#shareInviteBtn"),
  shareDialog: document.querySelector("#shareDialog"),
  closeShareDialogBtn: document.querySelector("#closeShareDialogBtn"),
  shareBoardName: document.querySelector("#shareBoardName"),
  shareCanViewBtn: document.querySelector("#shareCanViewBtn"),
  shareCanEditBtn: document.querySelector("#shareCanEditBtn"),
  shareLinkInput: document.querySelector("#shareLinkInput"),
  copyShareLinkBtn: document.querySelector("#copyShareLinkBtn"),
  shareDialogMessage: document.querySelector("#shareDialogMessage"),
  saveStatus: document.querySelector("#saveStatus"),
  introduceBtn: document.querySelector("#introduceBtn"),
  identityAvatar: document.querySelector("#identityAvatar"),
  identityName: document.querySelector("#identityName"),
  identityModal: document.querySelector("#identityModal"),
  identityNameInput: document.querySelector("#identityNameInput"),
  avatarChoices: document.querySelector("#avatarChoices"),
  randomAvatarBtn: document.querySelector("#randomAvatarBtn"),
  saveIdentityBtn: document.querySelector("#saveIdentityBtn"),
  presenceBar: document.querySelector("#presenceBar"),
  collabLayer: document.querySelector("#collabLayer"),
  world: document.querySelector("#world"),
  viewport: document.querySelector("#viewport"),
  brandLogoBtn: document.querySelector("#brandLogoBtn"),
  brandLogoAnimation: document.querySelector("#brandLogoAnimation"),
  tomcMenu: document.querySelector("#tomcMenu"),
  tomcSourceBtn: document.querySelector("#tomcSourceBtn"),
  tomcExportBtn: document.querySelector("#tomcExportBtn"),
  tomcBasicGridBtn: document.querySelector("#tomcBasicGridBtn"),
  tomcEditorialGridBtn: document.querySelector("#tomcEditorialGridBtn"),
  tomcSnapBtn: document.querySelector("#tomcSnapBtn"),
  tomcShowLinksBtn: document.querySelector("#tomcShowLinksBtn"),
  tomcHideLinksBtn: document.querySelector("#tomcHideLinksBtn"),
  uploadQuotaMeter: document.querySelector("#uploadQuotaMeter"),
  uploadQuotaLabel: document.querySelector("#uploadQuotaLabel"),
  uploadQuotaBar: document.querySelector("#uploadQuotaBar"),
  uploadQuotaHint: document.querySelector("#uploadQuotaHint"),
  tomiStage: document.querySelector("#tomiStage"),
  tomiAnimation: document.querySelector("#tomiAnimation"),
  closeTomiStageBtn: document.querySelector("#closeTomiStageBtn"),
  status: document.querySelector("#status"),
  renderBtn: document.querySelector("#renderBtn"),
  resetBtn: document.querySelector("#resetBtn"),
  copySceneBtn: document.querySelector("#copySceneBtn"),
  selectToolBtn: document.querySelector("#selectToolBtn"),
  addNoteBtn: document.querySelector("#addNoteBtn"),
  addTextBtn: document.querySelector("#addTextBtn"),
  addShapeBtn: document.querySelector("#addShapeBtn"),
  addInkBtn: document.querySelector("#addInkBtn"),
  addTableBtn: document.querySelector("#addTableBtn"),
  addVizBtn: document.querySelector("#addVizBtn"),
  addFrameBtn: document.querySelector("#addFrameBtn"),
  addMediaBtn: document.querySelector("#addMediaBtn"),
  toggleFormulaLinksBtn: document.querySelector("#toggleFormulaLinksBtn"),
  addAssignBtn: document.querySelector("#addAssignBtn"),
  addCommentBtn: document.querySelector("#addCommentBtn"),
  themeMenuBtn: document.querySelector("#themeMenuBtn"),
  editorialGridBtn: document.querySelector("#editorialGridBtn"),
  gameMenuBtn: document.querySelector("#gameMenuBtn"),
  opLogBtn: document.querySelector("#opLogBtn"),
  gameMenu: document.querySelector("#gameMenu"),
  openPluginBrowserBtn: document.querySelector("#openPluginBrowserBtn"),
  pokerPluginMenuBtn: document.querySelector("#pokerPluginMenuBtn"),
  pokerPluginSubmenu: document.querySelector("#pokerPluginSubmenu"),
  addDeckBtn: document.querySelector("#addDeckBtn"),
  addPokerTableBtn: document.querySelector("#addPokerTableBtn"),
  addChipStackBtn: document.querySelector("#addChipStackBtn"),
  pluginBrowser: document.querySelector("#pluginBrowser"),
  closePluginBrowserBtn: document.querySelector("#closePluginBrowserBtn"),
  pluginSearchInput: document.querySelector("#pluginSearchInput"),
  pluginBrowserDetail: document.querySelector("#pluginBrowserDetail"),
  pluginCreateBtn: document.querySelector("#pluginCreateBtn"),
  pluginCreateForm: document.querySelector("#pluginBrowserDeveloperForm"),
  pluginNameInput: document.querySelector("#pluginNameInput"),
  pluginDescriptionInput: document.querySelector("#pluginDescriptionInput"),
  pluginGithubInput: document.querySelector("#pluginGithubInput"),
  pluginMediaInput: document.querySelector("#pluginMediaInput"),
  pluginCreateMessage: document.querySelector("#pluginCreateMessage"),
  pluginCreateCancelBtn: document.querySelector("#pluginCreateCancelBtn"),
  pluginCreateSubmitBtn: document.querySelector("#pluginCreateSubmitBtn"),
  officialPluginList: document.querySelector("#officialPluginList"),
  customPluginList: document.querySelector("#customPluginList"),
  pluginApplyChipStackBtn: document.querySelector("#pluginApplyChipStackBtn"),
  chipStackAmountInput: document.querySelector("#chipStackAmountInput"),
  chipStackOwnerSelect: document.querySelector("#chipStackOwnerSelect"),
  timerMenuBtn: document.querySelector("#timerMenuBtn"),
  latexDrawBtn: document.querySelector("#latexDrawBtn"),
  latexDrawPanel: document.querySelector("#latexDrawPanel"),
  closeLatexDrawBtn: document.querySelector("#closeLatexDrawBtn"),
  latexDrawCanvas: document.querySelector("#latexDrawCanvas"),
  latexDrawOutput: document.querySelector("#latexDrawOutput"),
  recognizeLatexDrawBtn: document.querySelector("#recognizeLatexDrawBtn"),
  clearLatexDrawBtn: document.querySelector("#clearLatexDrawBtn"),
  insertLatexDrawBtn: document.querySelector("#insertLatexDrawBtn"),
  voteModeBtn: document.querySelector("#voteModeBtn"),
  timerPanel: document.querySelector("#timerPanel"),
  pinTimerBtn: document.querySelector("#pinTimerBtn"),
  closeTimerBtn: document.querySelector("#closeTimerBtn"),
  timerDisplay: document.querySelector("#timerDisplay"),
  timerMinutesInput: document.querySelector("#timerMinutesInput"),
  startTimerBtn: document.querySelector("#startTimerBtn"),
  stopTimerBtn: document.querySelector("#stopTimerBtn"),
  shapeMenu: document.querySelector("#shapeMenu"),
  inkOptions: document.querySelector("#inkOptions"),
  inkColorInput: document.querySelector("#inkColorInput"),
  inkWidthInput: document.querySelector("#inkWidthInput"),
  inkBrushPreview: document.querySelector("#inkBrushPreview"),
  inkWidthValue: document.querySelector("#inkWidthValue"),
  formulaHelp: document.querySelector("#formulaHelp"),
  formulaArgHelp: document.querySelector("#formulaArgHelp"),
  contextMenu: document.querySelector("#contextMenu"),
  editorialGridLayer: document.querySelector("#editorialGridLayer"),
  linkDialog: document.querySelector("#linkDialog"),
  linkDialogTitle: document.querySelector("#linkDialogTitle"),
  linkTextField: document.querySelector("#linkTextField"),
  linkTextInput: document.querySelector("#linkTextInput"),
  linkUrlInput: document.querySelector("#linkUrlInput"),
  linkBoardSuggestions: document.querySelector("#linkBoardSuggestions"),
  linkPreview: document.querySelector("#linkPreview"),
  linkHoverPreview: document.querySelector("#linkHoverPreview"),
  closeLinkDialogBtn: document.querySelector("#closeLinkDialogBtn"),
  cancelLinkBtn: document.querySelector("#cancelLinkBtn"),
  saveLinkBtn: document.querySelector("#saveLinkBtn"),
  removeLinkBtn: document.querySelector("#removeLinkBtn"),
  assignDialog: document.querySelector("#assignDialog"),
  assignNameInput: document.querySelector("#assignNameInput"),
  assignNameSuggestions: document.querySelector("#assignNameSuggestions"),
  closeAssignDialogBtn: document.querySelector("#closeAssignDialogBtn"),
  cancelAssignBtn: document.querySelector("#cancelAssignBtn"),
  saveAssignBtn: document.querySelector("#saveAssignBtn"),
  themeMenu: document.querySelector("#themeMenu"),
  deckMenu: document.querySelector("#deckMenu"),
  opLogPanel: document.querySelector("#opLogPanel"),
  opLogList: document.querySelector("#opLogList"),
  opLogOpsBtn: document.querySelector("#opLogOpsBtn"),
  opLogErrorsBtn: document.querySelector("#opLogErrorsBtn"),
  opLogFilterInput: document.querySelector("#opLogFilterInput"),
  copyOpLogBtn: document.querySelector("#copyOpLogBtn"),
  clearOpLogBtn: document.querySelector("#clearOpLogBtn"),
  closeOpLogBtn: document.querySelector("#closeOpLogBtn"),
  mediaFileInput: document.querySelector("#mediaFileInput"),
  inspector: document.querySelector("#inspector"),
  inspectorTitle: document.querySelector("#inspectorTitle"),
  closeInspectorBtn: document.querySelector("#closeInspectorBtn"),
  inspectorPropertiesTab: document.querySelector("#inspectorPropertiesTab"),
  inspectorChatTab: document.querySelector("#inspectorChatTab"),
  propertiesPanel: document.querySelector("#propertiesPanel"),
  communicationPanel: document.querySelector("#communicationPanel"),
  communicationChatTab: document.querySelector("#communicationChatTab"),
  communicationCommentsTab: document.querySelector("#communicationCommentsTab"),
  communicationChatCount: document.querySelector("#communicationChatCount"),
  communicationCommentsCount: document.querySelector("#communicationCommentsCount"),
  communicationChatView: document.querySelector("#communicationChatView"),
  communicationCommentsView: document.querySelector("#communicationCommentsView"),
  communicationChatList: document.querySelector("#communicationChatList"),
  communicationCommentsList: document.querySelector("#communicationCommentsList"),
  communicationTargetPill: document.querySelector("#communicationTargetPill"),
  communicationTargetBtn: document.querySelector("#communicationTargetBtn"),
  communicationPickTargetBtn: document.querySelector("#communicationPickTargetBtn"),
  communicationClearTargetBtn: document.querySelector("#communicationClearTargetBtn"),
  communicationInput: document.querySelector("#communicationInput"),
  communicationSendBtn: document.querySelector("#communicationSendBtn"),
  communicationCommentSearch: document.querySelector("#communicationCommentSearch"),
  posXInput: document.querySelector("#posXInput"),
  posYInput: document.querySelector("#posYInput"),
  widthInput: document.querySelector("#widthInput"),
  heightInput: document.querySelector("#heightInput"),
  rotateInput: document.querySelector("#rotateInput"),
  placementInput: document.querySelector("#placementInput"),
  contentEditor: document.querySelector("#contentEditor"),
  contentInput: document.querySelector("#contentInput"),
  mediaEditor: document.querySelector("#mediaEditor"),
  srcInput: document.querySelector("#srcInput"),
  shapeEditor: document.querySelector("#shapeEditor"),
  shapeLabelInput: document.querySelector("#shapeLabelInput"),
  shapeKindInput: document.querySelector("#shapeKindInput"),
  fillInput: document.querySelector("#fillInput"),
  strokeInput: document.querySelector("#strokeInput"),
  shapeColorModeInput: document.querySelector("#shapeColorModeInput"),
  fillColorValueInput: document.querySelector("#fillColorValueInput"),
  strokeColorValueInput: document.querySelector("#strokeColorValueInput"),
  fillOpacityInput: document.querySelector("#fillOpacityInput"),
  radiusInput: document.querySelector("#radiusInput"),
  strokeWidthInput: document.querySelector("#strokeWidthInput"),
  strokeOpacityInput: document.querySelector("#strokeOpacityInput"),
  textEditor: document.querySelector("#textEditor"),
  textFontInput: document.querySelector("#textFontInput"),
  textSizeInput: document.querySelector("#textSizeInput"),
  textColorInput: document.querySelector("#textColorInput"),
  textWeightInput: document.querySelector("#textWeightInput"),
  textAlignInput: document.querySelector("#textAlignInput"),
  shapeOverlay: document.querySelector("#shapeOverlay"),
  shapeOverlayFill: document.querySelector("#shapeOverlayFill"),
  shapeOverlayStroke: document.querySelector("#shapeOverlayStroke"),
  shapeOverlayStrokeWidth: document.querySelector("#shapeOverlayStrokeWidth"),
  shapeOverlayOpacity: document.querySelector("#shapeOverlayOpacity"),
  shapeOverlayStrokeOpacity: document.querySelector("#shapeOverlayStrokeOpacity"),
  noteMiniToolbar: document.querySelector("#noteMiniToolbar"),
  cropOverlay: document.querySelector("#cropOverlay"),
  cropResetBtn: document.querySelector("#cropResetBtn"),
  connectorOverlay: document.querySelector("#connectorOverlay"),
  tempConnector: document.querySelector("#tempConnector"),
  marquee: document.querySelector("#marquee"),
  zoomInBtn: document.querySelector("#zoomInBtn"),
  zoomOutBtn: document.querySelector("#zoomOutBtn"),
  fitBtn: document.querySelector("#fitBtn"),
  zoomValue: document.querySelector("#zoomValue"),
};

let perfAuditOverlay = null;

function perfAuditStart(label) {
  if (!PERF_AUDIT_ENABLED && !runtimePerformanceState.tracks(label)) return () => {};
  const start = performance.now();
  return (extra = null) => {
    perfAuditRecord(label, performance.now() - start, extra);
  };
}

function perfAuditRecord(label, duration, extra = null) {
  runtimePerformanceState.recordDuration(label, duration, extra);
  const runtimePerformancePayload = runtimePerformanceState.claimTelemetryPayload("budget");
  if (runtimePerformancePayload) logToolUsage("performance", "budget", runtimePerformancePayload);
  if (!PERF_AUDIT_ENABLED) return;
  perfAuditState.recordDuration(label, duration, extra);
  schedulePerfAuditOverlay();
}

function perfAuditCount(label, extra = null) {
  if (!PERF_AUDIT_ENABLED) return;
  perfAuditState.recordCount(label, extra);
  schedulePerfAuditOverlay();
}

function schedulePerfAuditOverlay() {
  if (!perfAuditState.claimRenderFrame()) return;
  requestAnimationFrame(renderPerfAuditOverlay);
}

function ensurePerfAuditOverlay() {
  if (perfAuditOverlay) return perfAuditOverlay;
  const overlay = document.createElement("aside");
  overlay.setAttribute("aria-label", "Performance audit");
  overlay.style.cssText = [
    "position:fixed",
    "right:12px",
    "bottom:12px",
    "z-index:99999",
    "width:310px",
    "max-height:42vh",
    "overflow:auto",
    "padding:10px 12px",
    "border-radius:8px",
    "background:rgba(18,24,31,0.86)",
    "color:#fff",
    "font:12px/1.35 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    "box-shadow:0 10px 28px rgba(0,0,0,0.25)",
    "pointer-events:none",
  ].join(";");
  document.body.appendChild(overlay);
  perfAuditOverlay = overlay;
  return overlay;
}

function renderPerfAuditOverlay() {
  perfAuditState.finishRenderFrame();
  if (!PERF_AUDIT_ENABLED) return;
  const overlay = ensurePerfAuditOverlay();
  const rows = perfAuditState.rowsByMax()
    .map((row) => {
      const extra = row.extra ? ` ${perfAuditExtra(row.extra)}` : "";
      return `<div><b>${perfAuditEscape(row.label)}</b> c:${row.count} last:${row.last.toFixed(1)} max:${row.max.toFixed(1)} avg:${row.avg.toFixed(1)}${extra}</div>`;
    })
    .join("");
  overlay.innerHTML = `<div style="margin-bottom:6px;font-weight:700">Perf audit</div>${rows || "<div>No samples yet</div>"}`;
}

function perfAuditExtra(extra) {
  if (!extra || typeof extra !== "object") return "";
  return Object.entries(extra)
    .map(([key, value]) => `${key}:${value}`)
    .join(" ");
}

function perfAuditEscape(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);
}

let scene = null;
let view = viewportState.current();
let axisLockGuide = null;
let selectedId = null;
let selectedArrowId = null;
const selectedArrowIds = new Set();
const selectedIds = new Set();
let inspectorPanelMode = "properties";
let communicationPanelMode = "chat";
let communicationDraftTarget = null;
let communicationPickMode = false;
let communicationInputReferenceCapture = false;
let communicationInputReferenceCaptureTimer = null;
let communicationMessageCounter = 1;
const communicationChatMessages = [];
const legacyVisualizationSourceTableOverrides = new Map();
function syncBoardSelectionGlobals(snapshot = boardSelectionState.snapshot()) {
  selectedId = snapshot.selectedId;
  selectedArrowId = snapshot.selectedArrowId;
  selectedIds.clear();
  snapshot.selectedIds.forEach((id) => selectedIds.add(id));
  selectedArrowIds.clear();
  snapshot.selectedArrowIds.forEach((id) => selectedArrowIds.add(id));
  return snapshot;
}
let latexBoardPreview = null;
let toolUsageLogger = null;
let mathInkBoardAdapter = null;
let handwritingVariableRecognitionState = null;
let numberScrubInput = null;
let activeVizPart = null;
let vizPartPopover = null;
let inkBrushHud = null;
let objectSnapGuideElements = [];
let initialSource = sampleSource;
let folders = [];
let projects = [];
const recentProjectsStorageKey = "board-markdown-recent-projects";
const voteStorageKey = "board-markdown-object-votes";
const timerPinnedStorageKey = "board-markdown-timer-pinned";
const voteState = VoteStateModule.createVoteState({ initialVotes: loadVoteState() });
let timerDoneAudio = null;
const objectSnappingStorageKey = "board-markdown-object-snapping";
const objectSnappingState = ObjectSnappingStateModule.createObjectSnappingState({
  initialEnabled: localStorage.getItem(objectSnappingStorageKey),
});
const objectRotateState = ObjectRotateStateModule.createObjectRotateState({
  startSession: (input) => interactionController.startObjectRotateSession(input),
  updateSession: (session, input) => interactionController.updateObjectRotateSession(session, input),
  finishSession: (session, input) => interactionController.finishObjectRotateSession(session, input),
});
const inkStrokeState = InkStrokeStateModule.createInkStrokeState({
  controller: interactionController,
});
const assignmentWheelState = AssignmentWheelStateModule.createAssignmentWheelState({
  controller: interactionController,
});
const inlineAssignDragState = InlineAssignDragStateModule.createInlineAssignDragState({ moveThreshold: 6 });
const nodeDragState = NodeDragStateModule.createNodeDragState({
  startSession: (input) => interactionController.startNodeDragSession(input),
  updateDeltaSession: (session, input) => interactionController.updateNodeDragDeltaSession(session, input),
  finishSession: (session, input) => interactionController.finishNodeDragSession(session, input),
  startBounds: (session) => interactionController.nodeDragStartBounds(session),
});
const shapeResizeState = ShapeResizeStateModule.createShapeResizeState({
  startSession: (input) => interactionController.startShapeResizeSession(input),
  updateSession: (session, input) => interactionController.updateShapeResizeSession(session, input),
  finishSession: (session, input) => interactionController.finishShapeResizeSession(session, input),
});
const tableTrackResizeState = TableTrackResizeStateModule.createTableTrackResizeState({
  startSession: (input) => interactionController.startTableTrackResizeSession(input),
  updateSession: (session, input) => interactionController.updateTableTrackResizeSession(session, input),
  finishSession: (session, input) => interactionController.finishTableTrackResizeSession(session, input),
});
const connectorDragState = ConnectorDragStateModule.createConnectorDragState({
  startSession: (input) => interactionController.startConnectorDragSession(input),
  updateSession: (session, target) => interactionController.updateConnectorDragSession(session, target),
  finishSession: (session, target) => interactionController.finishConnectorDragSession(session, target),
});
const drawSessionState = DrawSessionStateModule.createDrawSessionState({
  startSession: (input) => interactionController.startDrawSession(input),
  updateSession: (session, point) => interactionController.updateDrawSession(session, point),
});
const defaultMediaBox = { width: 420, height: 360 };
const defaultPdfBox = { width: 560, height: 720 };
const ATTENTION_PING_TTL_MS = 2800;
const PRESENCE_SEMANTIC_MIN_INTERVAL_MS = 140;
const PRESENCE_MIN_INTERVAL_MS = PRESENCE_SEMANTIC_MIN_INTERVAL_MS;
const PRESENCE_CURSOR_MIN_INTERVAL_MS = 120;
const PRESENCE_HEARTBEAT_MS = 12000;
const PRESENCE_CURSOR_MIN_DELTA_PX = 4;
const CURSOR_PRESENCE_DELAY_MS = 40;
const REMOTE_CURSOR_INTERPOLATION_DELAY_MS = 90;
const REMOTE_CURSOR_MAX_EXTRAPOLATION_MS = 0;
const REMOTE_CURSOR_SAMPLE_TTL_MS = 900;
const REMOTE_CURSOR_STALE_MS = PRESENCE_HEARTBEAT_MS * 2;
const AWARENESS_CURSOR_OPTIONS = {
  semanticMinIntervalMs: PRESENCE_SEMANTIC_MIN_INTERVAL_MS,
  cursorMinIntervalMs: PRESENCE_CURSOR_MIN_INTERVAL_MS,
  heartbeatMs: PRESENCE_HEARTBEAT_MS,
  cursorMinDeltaPx: PRESENCE_CURSOR_MIN_DELTA_PX,
  interpolationDelayMs: REMOTE_CURSOR_INTERPOLATION_DELAY_MS,
  maxExtrapolationMs: REMOTE_CURSOR_MAX_EXTRAPOLATION_MS,
  sampleTtlMs: REMOTE_CURSOR_SAMPLE_TTL_MS,
  staleMs: REMOTE_CURSOR_STALE_MS,
};
const awarenessCursor = AwarenessCursorModule.createAwarenessCursorController(AWARENESS_CURSOR_OPTIONS);
const collaboratorRosterState = CollaboratorRosterStateModule.createCollaboratorRosterState();
const editLockLocalState = EditLockLocalStateModule.createEditLockLocalState();
const remoteCursorRenderState = RemoteCursorRenderStateModule.createRemoteCursorRenderState({
  now: () => performance.now(),
  requestFrame: (callback) => requestAnimationFrame(callback),
  cancelFrame: (frame) => cancelAnimationFrame(frame),
  createState: (cursor, timestamp) => AwarenessCursorModule.createRemoteCursorState(cursor, timestamp),
  appendSample: (record, cursor, timestamp) => (
    AwarenessCursorModule.appendRemoteCursorSample(record, cursor, timestamp, AWARENESS_CURSOR_OPTIONS)
  ),
  remoteView: (record, timestamp) => AwarenessCursorModule.remoteCursorView(record, timestamp, AWARENESS_CURSOR_OPTIONS),
  animationActive: (record, timestamp) => (
    AwarenessCursorModule.remoteCursorAnimationActive(record, timestamp, AWARENESS_CURSOR_OPTIONS)
  ),
});
const attentionPingState = AttentionPingStateModule.createAttentionPingState({
  now: () => Date.now(),
  ttlMs: ATTENTION_PING_TTL_MS,
  requestFrame: (callback) => requestAnimationFrame(callback),
  cancelFrame: (frame) => cancelAnimationFrame(frame),
});
const facilitationTimerState = FacilitationTimerStateModule.createFacilitationTimerState({
  initialPinned: localStorage.getItem(timerPinnedStorageKey) === "true",
  now: () => Date.now(),
  setInterval: (callback, delay) => window.setInterval(callback, delay),
  clearInterval: (timer) => window.clearInterval(timer),
});
const presencePublishState = PresencePublishStateModule.createPresencePublishState({
  cursorMovedEnough: (current, previous) => awarenessCursor.cursorMovedEnough(current, previous),
  shouldPublishPresence: (input) => awarenessCursor.shouldPublishPresence(input),
});
const presencePayloadPolicy = PresencePayloadPolicyModule.createPresencePayloadPolicy();
const presenceLifecycleState = PresenceLifecycleStateModule.createPresenceLifecycleState({
  setInterval: (callback, delay) => setInterval(callback, delay),
  clearInterval: (timer) => clearInterval(timer),
  setTimeout: (callback, delay) => setTimeout(callback, delay),
  clearTimeout: (timer) => clearTimeout(timer),
});
const editLockHeartbeatState = EditLockHeartbeatStateModule.createEditLockHeartbeatState({
  setInterval: (callback, delay) => setInterval(callback, delay),
  clearInterval: (timer) => clearInterval(timer),
});
const editLockTransportPolicy = EditLockTransportPolicyModule.createEditLockTransportPolicy();
const EDIT_LOCK_STALE_MS = 125000;
const EDIT_LOCK_HEARTBEAT_MS = 45000;
const NOTE_CONTENT_STREAM_DELAY_MS = 180;
const noteContentStreamState = NoteContentStreamStateModule.createNoteContentStreamState({
  delayMs: NOTE_CONTENT_STREAM_DELAY_MS,
  setTimer: (callback, delay) => setTimeout(callback, delay),
  clearTimer: (timer) => clearTimeout(timer),
  onOperation: (operation) => queueRealtimeOperationSync(operation),
});

Object.defineProperties(globalThis, {
  currentProjectId: {
    configurable: true,
    get: () => boardSessionState.currentProjectId() || null,
    set: (value) => boardSessionState.setCurrentProjectId(value),
  },
  currentShareId: {
    configurable: true,
    get: () => boardSessionState.currentShareId(),
    set: (value) => boardSessionState.setCurrentShareId(value),
  },
  boardReadOnly: {
    configurable: true,
    get: () => boardSessionState.isReadOnly(),
    set: (value) => boardSessionState.setReadOnly(value),
  },
});

const WHEEL_ZOOM_SENSITIVITY = 0.0015;
const TOUCHPAD_PINCH_ZOOM_SENSITIVITY = 0.0075;
const WHEEL_ZOOM_MAX_STEP = 0.5;
const TOUCHPAD_PINCH_ZOOM_MAX_STEP = 0.42;
const GRID_TARGET_SCREEN_STEP = 32;
const GRID_MAJOR_EVERY = 5;
const GRID_MINOR_FADE_IN_PX = 20;
const GRID_MINOR_FULL_PX = 44;
const GRID_MINOR_MIN_OPACITY = 0.08;
const GRID_MINOR_MAX_OPACITY = 0.55;
const GRID_MAJOR_MIN_OPACITY = 0.38;
const GRID_MAJOR_MAX_OPACITY = 0.68;
const EDITORIAL_GRID_WORLD_CELL = 50;
const EDITORIAL_GRID_TILE_CELLS = 16;
const EDITORIAL_GRID_VIEW_PADDING_CELLS = 4;
const EDITORIAL_GRID_MAX_DEPTH = 9;
const EDITORIAL_GRID_MIN_TILE_LINES = 24;
const EDITORIAL_GRID_DUPLICATE_TOLERANCE_PX = 4.5;
const EDITORIAL_GRID_BASE_SNAP_TOLERANCE_PX = 6;
const CREATE_WHEEL_INNER_RADIUS = 66;
const CREATE_WHEEL_OUTER_RADIUS = 134;
const CREATE_WHEEL_ICON_RADIUS = 98;
const CREATE_WHEEL_HUB_RADIUS = 58;
const CREATE_WHEEL_NOTE_MAGNET_RADIUS = 88;
const CREATE_WHEEL_SECONDARY_RADIUS = 184;
const CREATE_WHEEL_SECONDARY_HIT_RADIUS = 48;
const OBJECT_SNAP_THRESHOLD_PX = 8;
const OBJECT_SNAP_QUERY_PAD = 420;
const ARROW_ROUTE_OBSTACLE_PAD = 24;
const ARROW_ROUTE_CLEARANCE = 30;
const ARROW_ROUTE_CORNER_RADIUS = 18;
const ARROW_ROUTE_INTERSECTION_PENALTY = 100000;
const ARROW_ROUTE_QUERY_PAD = 320;
const ARROW_ROUTE_CACHE_LIMIT = 2400;
const ARROW_ROUTE_SCORE_OBSTACLE_LIMIT = 10;
const ARROW_ROUTE_SCORE_HIT_CAP = 3;
const ARROW_LIVE_PREVIEW_MAX_ROUTES = 4;
const ARROW_LIVE_PREVIEW_BUDGET_MS = 6;
const ARROW_COMMIT_UPDATE_MAX_ROUTES = 2;
const ARROW_COMMIT_UPDATE_BUDGET_MS = 8;
const SCENE_INDEX_CELL_SIZE = 640;
const sceneIndex = SceneIndexModule.createSceneIndexController({
  cellSize: SCENE_INDEX_CELL_SIZE,
  nodeRect,
  buildArrowNodeIndex,
  arrowRouteQueryRect,
  rectsOverlap,
  expandRect,
});
const connectorRenderScheduler = ConnectorRenderSchedulerModule.createConnectorRenderScheduler({
  requestFrame: (callback) => requestAnimationFrame(callback),
  cancelFrame: (frame) => cancelAnimationFrame(frame),
  now: () => performance.now(),
  defaults: {
    commitMaxRoutes: ARROW_COMMIT_UPDATE_MAX_ROUTES,
    commitRouteBudgetMs: ARROW_COMMIT_UPDATE_BUDGET_MS,
  },
});
const connectorRouteCacheState = ConnectorRouteCacheStateModule.createConnectorRouteCacheState({
  maxEntries: ARROW_ROUTE_CACHE_LIMIT,
});
const connectorLayerAdapter = ConnectorLayerAdapterModule.createConnectorLayerAdapter({
  cssEscape: (value) => CSS.escape(value),
  offsetRoutePoints,
  buildArrowPathD,
  routePointsBounds,
});
const connectorLayerRenderer = ConnectorLayerRendererModule.createConnectorLayerRenderer({
  document,
  layerAdapter: connectorLayerAdapter,
});
const connectorInteractionAdapter = ConnectorInteractionAdapterModule.createConnectorInteractionAdapter({
  isShiftSelectModifier,
  selectArrow,
  toggleArrowSelection,
  editArrowLabel,
});
const mediaCropState = MediaCropStateModule.createMediaCropState();
const mediaFileInspector = MediaFileInspectorModule.createMediaFileInspector();
const mediaPlaybackState = MediaPlaybackStateModule.createMediaPlaybackState({
  now: () => Date.now(),
});
const mediaCropOverlayAdapter = MediaCropOverlayAdapterModule.createMediaCropOverlayAdapter({
  document,
  overlay: el.cropOverlay,
  resetButton: el.cropResetBtn,
  viewportRectFromWorldRect,
  normalizeCrop,
  formatCrop,
  cropToMediaStyle,
  cropVisualRectFromOriginal,
  resolveMediaSrc,
  escapeAttr,
  queryNodeElement: (nodeId) => document.querySelector(`[data-node-id="${CSS.escape(nodeId)}"]`),
  queryMediaElement: (nodeId) => document.querySelector(`[data-node-id="${CSS.escape(nodeId)}"] .media-crop-render > img, [data-node-id="${CSS.escape(nodeId)}"] .media-crop-render > video`),
  queryEditingNodes: () => [...document.querySelectorAll(".media-node.crop-editing")],
});
const mediaCropCommandAdapter = MediaCropCommandAdapterModule.createMediaCropCommandAdapter({
  window,
  overlay: el.cropOverlay,
  resetButton: el.cropResetBtn,
  escapeCss: (nodeId) => CSS.escape(nodeId),
});
const notePalette = [
  { name: "Idea", color: "#F2D98A" },
  { name: "Observation", color: "#AECBE6" },
  { name: "Decision", color: "#B7D59B" },
  { name: "Problem", color: "#E79A89" },
  { name: "System", color: "#C7ACE6" },
  { name: "Future", color: "#E8B1C6" },
  { name: "Neutral", color: "#D8DAD6" },
];

const clientIdentityState = ClientIdentityStateModule.createClientIdentityState({
  storage: localStorage,
  build: APP_BUILD,
});
const deckDealState = DeckDealStateModule.createDeckDealState();
const playingCardCatalog = PlayingCardCatalogModule.createPlayingCardCatalog();
const avatarOptions = clientIdentityState.avatarOptions();

function clientColorFor(id) {
  return clientIdentityState.clientColorFor(id);
}

function normalizeAvatarIcon(icon) {
  return clientIdentityState.normalizeAvatarIcon(icon);
}

function avatarOption(icon) {
  return clientIdentityState.avatarOption(icon);
}

function avatarUrl(icon) {
  return clientIdentityState.avatarUrl(icon);
}

function avatarHtml(icon, className = "avatar-icon") {
  return clientIdentityState.avatarHtml(icon, { className, escapeHtml, escapeAttr });
}

function avatarMark(icon) {
  return clientIdentityState.avatarMark(icon);
}

function handleAvatarImageError(event) {
  clientIdentityState.handleAvatarImageError(event);
}

document.addEventListener("error", handleAvatarImageError, true);

const client = clientIdentityState.client();
const editLockState = EditLockStateModule.createEditLockState({
  clientId: client.id,
  staleMs: EDIT_LOCK_STALE_MS,
});

toolUsageLogger = globalThis.TomcToolUsageLogger?.createToolUsageLogger?.({
  getContext: () => ({
    projectId: currentProjectId || "local",
    clientId: client.id,
    activeTool: activeToolName(),
    build: APP_BUILD,
    selectedCount: selectedIds.size + selectedArrowIds.size,
    viewport: {
      width: window.innerWidth || 0,
      height: window.innerHeight || 0,
      scale: view?.scale || 1,
    },
  }),
});

handwritingVariableRecognitionState = HandwritingVariableRecognitionStateModule.createHandwritingVariableRecognitionState({
  navigator: globalThis.navigator,
});

mathInkBoardAdapter = globalThis.TomcMathInkBoardAdapter?.createMathInkBoardAdapter?.({
  engine: globalThis.MathInkEngine,
  contentMath: globalThis.TOMCContentMath,
  logger: toolUsageLogger,
  handwritingVariableState: handwritingVariableRecognitionState,
  templateUrl: `./ink-latex-lab/mathwriting-templates.generated.json?v=${APP_BUILD}`,
  detexifyUrl: `./ink-latex-lab/detexify-symbols.generated.json?v=${APP_BUILD}`,
});

function syncMathInkEngineAdapter() {
  if (mathInkBoardAdapter && globalThis.MathInkEngine) {
    mathInkBoardAdapter.engine = globalThis.MathInkEngine;
  }
  return globalThis.MathInkEngine || null;
}

function scheduleMathInkEngineLoad() {
  const existing = syncMathInkEngineAdapter();
  if (existing) return Promise.resolve(existing);
  return lazyFeaturePackState.loadScriptOnce("math-ink-engine", {
    src: `./ink-latex-lab/math-ink-engine.js?v=${APP_BUILD}`,
    getLoaded: () => syncMathInkEngineAdapter(),
    onLoaded(engine) {
      lazyFeaturePackState.reset("math-ink-templates");
      if (engine) preloadMathInkTemplates();
    },
    errorMessage: "Could not load TOMC math ink engine",
  });
}

function prepareMathInkRecognizer() {
  scheduleMathInkEngineLoad();
  return preloadMathInkTemplates();
}

function preloadMathInkTemplates() {
  syncMathInkEngineAdapter();
  if (!globalThis.MathInkEngine) {
    scheduleMathInkEngineLoad();
    return Promise.resolve({ loaded: false, templateCount: 0 });
  }
  if (!mathInkBoardAdapter?.loadTemplates) return Promise.resolve({ loaded: false, templateCount: 0 });
  return lazyFeaturePackState.runOnce(
    "math-ink-templates",
    () => mathInkBoardAdapter.loadTemplates(),
    { onError: () => ({ loaded: false, templateCount: 0 }) },
  );
}

function scheduleMathInkTemplatePreload() {
  if (!mathInkBoardAdapter?.loadTemplates) return;
  lazyFeaturePackState.scheduleIdle(
    "math-ink-templates-preload",
    () => preloadMathInkTemplates(),
    { timeoutMs: 4500, fallbackDelayMs: 1800 },
  );
}

function boardIsVisiblyReadyForLazyPreload() {
  if (!el.boardLoader) return true;
  return el.boardLoader.hidden || !el.boardLoader.classList.contains("active");
}

function schedulePostReadyLazyPreloads(delayMs = 1400) {
  window.setTimeout(() => {
    if (!boardIsVisiblyReadyForLazyPreload()) {
      schedulePostReadyLazyPreloads(500);
      return;
    }
    scheduleKatexLoad();
    scheduleMathInkTemplatePreload();
  }, delayMs);
}

let katexLoadPromise = null;

function scheduleKatexLoad() {
  if (window.katex) {
    window.dispatchEvent(new CustomEvent("tomc:katex-ready"));
    return Promise.resolve(window.katex);
  }
  if (katexLoadPromise) return katexLoadPromise;
  const run = () => ensureKatexLoaded().catch((error) => {
    console.warn("TOMC KaTeX lazy load failed", error);
    return null;
  });
  window.setTimeout(() => {
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(run, { timeout: 2500 });
      return;
    }
    run();
  }, 350);
  return katexLoadPromise || Promise.resolve(null);
}

function ensureKatexLoaded() {
  if (window.katex) return Promise.resolve(window.katex);
  if (katexLoadPromise) return katexLoadPromise;
  katexLoadPromise = Promise.all([
    loadKatexStylesheetOnce(),
    lazyFeaturePackState.loadScriptOnce("katex", {
      src: KATEX_SCRIPT_URL,
      getLoaded: () => window.katex || null,
      onLoaded() {
        window.dispatchEvent(new CustomEvent("tomc:katex-ready"));
      },
      errorMessage: "Could not load KaTeX renderer",
    }),
  ]).then(() => {
    if (window.katex) window.dispatchEvent(new CustomEvent("tomc:katex-ready"));
    return window.katex || null;
  });
  return katexLoadPromise;
}

function loadKatexStylesheetOnce() {
  const existing = document.querySelector(`link[data-tomc-lazy-css="katex"], link[href="${KATEX_CSS_URL}"]`);
  if (existing) return Promise.resolve(existing);
  return new Promise((resolve) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = KATEX_CSS_URL;
    link.crossOrigin = "anonymous";
    link.dataset.tomcLazyCss = "katex";
    link.addEventListener("load", () => resolve(link), { once: true });
    link.addEventListener("error", () => resolve(link), { once: true });
    document.head.appendChild(link);
  });
}

function logToolUsage(tool, action, payload = {}) {
  return toolUsageLogger?.log?.(tool, action, payload) || null;
}

function scheduleStartupAssetLoadReport() {
  if (!assetLoadState.claimReport("startup")) return;
  const run = () => reportStartupAssetLoad();
  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(run, { timeout: 3000 });
    return;
  }
  window.setTimeout(run, 1200);
}

async function reportStartupAssetLoad() {
  try {
    const response = await fetch("./build-manifest.json", { cache: "no-store" });
    if (!response.ok) return;
    const manifest = await response.json();
    const report = assetLoadState.capture({
      manifest,
      resourceEntries: performance.getEntriesByType("resource"),
      navigationEntries: performance.getEntriesByType("navigation"),
      baseUrl: window.location.href,
      capturedAtMs: performance.now(),
    });
    const payload = assetLoadState.telemetryPayload(report);
    perfAuditCount("assetLoad", payload.metrics);
    logToolUsage("delivery", "asset-load", payload);
  } catch {
    // Delivery diagnostics must never interrupt board startup.
  }
}

function installClientErrorLogging() {
  window.addEventListener("error", (event) => {
    reportClientError({
      kind: "runtime",
      message: event.message || event.error?.message || "Runtime error",
      stack: event.error?.stack || "",
      source: event.filename || "",
      line: event.lineno || 0,
      column: event.colno || 0,
    });
  });
  window.addEventListener("unhandledrejection", (event) => {
    const reason = event.reason || {};
    reportClientError({
      kind: "promise",
      message: reason.message || String(reason || "Unhandled rejection"),
      stack: reason.stack || "",
      source: "unhandledrejection",
    });
  });
}

function currentToolModeState() {
  return toolModeState.snapshot();
}

function currentInteractionToolState() {
  return {
    ...currentToolModeState(),
    votingMode: voteState.isVotingMode(),
    createWheel: createWheelState.current(),
  };
}

function applyToolModeState(nextState = {}) {
  return toolModeState.replace(nextState);
}

function setToolMode(mode, options = {}) {
  return toolModeState.select(mode, {
    ...options,
    from: currentInteractionToolState(),
  });
}

function deactivateToolMode(toolName) {
  return toolModeState.deactivate(toolName);
}

function activeToolName() {
  return interactionController.activeToolName(currentInteractionToolState());
}

function hasActivePlacementTool() {
  return toolModeState.isAnyActive();
}

function currentBoardInteractionRoutingFacts() {
  return {
    placementToolActive: hasActivePlacementTool(),
    drawActive: drawSessionState.hasActive(),
    shapeDrawActive: Boolean(drawSessionState.current("shape")),
    objectDrawActive: Boolean(drawSessionState.current("object")),
    inkStrokeActive: inkStrokeState.hasActive(),
    inkBrushSizeDragActive: inkBrushState.hasBrushSizeDrag(),
    marqueeActive: Boolean(marqueeSelectionState.snapshot().active),
    latexBoardActive: Boolean(latexDrawState.snapshot().board.active),
  };
}

function clientErrorPayload(input = {}) {
  const now = Date.now();
  const selected = [...selectedIds].slice(0, 20);
  return {
    id: `cerr-${now.toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    occurredAt: now,
    level: input.level || "error",
    kind: input.kind || "runtime",
    message: String(input.message || "Client error").slice(0, 600),
    stack: String(input.stack || "").slice(0, 1400),
    source: String(input.source || "").slice(0, 260),
    line: Number(input.line || 0) || 0,
    column: Number(input.column || 0) || 0,
    projectId: currentProjectId || "local",
    clientId: client.id,
    clientName: client.name || "Guest",
    selectedId: selectedId || "",
    selectedIds: selected,
    activeTool: activeToolName(),
    path: `${window.location.pathname || "/"}${window.location.search || ""}`.slice(0, 240),
    build: APP_BUILD,
    userAgent: navigator.userAgent || "",
    viewport: {
      width: window.innerWidth || 0,
      height: window.innerHeight || 0,
      scale: view?.scale || 1,
    },
  };
}

function reportClientError(input = {}, options = {}) {
  const payload = clientErrorPayload(input);
  const result = clientDiagnosticsState.recordError(payload, {
    appendToLog: operationLogState.read().isErrors,
  });
  if (!result.shouldSend) return;
  if (result.appended) {
    renderOperationLog();
  }
  const body = JSON.stringify(payload);
  if (options.beacon && navigator.sendBeacon) {
    navigator.sendBeacon("/api/client-errors", new Blob([body], { type: "application/json" }));
    return;
  }
  fetch("/api/client-errors", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => {});
}

const logoLottiePaths = [
  `./assets/logo/logo-1.json?v=${APP_BUILD}`,
  `./assets/logo/logo-2.json?v=${APP_BUILD}`,
  `./assets/logo/logo-3.json?v=${APP_BUILD}`,
];
const tomiLottieAnimations = {};
const logoLottieLibraryUrl = "https://cdnjs.cloudflare.com/ajax/libs/lottie-web/5.12.2/lottie.min.js";

const boardThemeStorageKey = "board-markdown-theme";
const boardThemeLabels = {
  architect: "Architect",
  dark: "Dark",
  bimbo: "Bimbo",
};

function storedBoardTheme() {
  const raw = localStorage.getItem(boardThemeStorageKey);
  return Object.prototype.hasOwnProperty.call(boardThemeLabels, raw) ? raw : "architect";
}

function applyBoardTheme(theme, options = {}) {
  const next = Object.prototype.hasOwnProperty.call(boardThemeLabels, theme) ? theme : "architect";
  document.documentElement.dataset.boardTheme = next;
  if (options.persist !== false) localStorage.setItem(boardThemeStorageKey, next);
  syncThemeMenu(next);
  syncTomcMenu();
  refreshLogoLottieTheme();
}

function syncThemeMenu(theme = document.documentElement.dataset.boardTheme || "architect") {
  if (!el.themeMenuBtn) return;
  const label = boardThemeLabels[theme] || boardThemeLabels.architect;
  el.themeMenuBtn.title = `Theme: ${label}`;
  el.themeMenuBtn.setAttribute("aria-label", `Theme: ${label}`);
  el.themeMenuBtn.dataset.theme = theme;
  el.themeMenu?.querySelectorAll("[data-theme-choice]").forEach((button) => {
    const active = button.dataset.themeChoice === theme;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", active ? "true" : "false");
  });
}

function toggleThemeMenu(event) {
  event.preventDefault();
  event.stopPropagation();
  if (!el.themeMenu) return;
  el.themeMenu.hidden = !el.themeMenu.hidden;
}

function initLogoLottie() {
  if (!el.brandLogoAnimation) return;
  restoreLogoFallback();
  if (!window.lottie) {
    loadLogoLottieLibrary();
    return;
  }
  scheduleLogoLottie(true);
}

function loadLogoLottieLibrary() {
  if (!lottieAssetState.beginLibraryLoad({ hasLibrary: Boolean(window.lottie) })) return;
  if (window.TOMC_BOOT_LOTTIE_READY && !window.lottie) {
    window.TOMC_BOOT_LOTTIE_READY
      .then(() => {
        lottieAssetState.finishLibraryLoad();
        scheduleLogoLottie(true);
        startBoardLoaderLottie();
      })
      .catch(() => {
        lottieAssetState.finishLibraryLoad();
        restoreLogoFallback();
      });
    return;
  }
  const script = document.createElement("script");
  script.src = logoLottieLibraryUrl;
  script.async = true;
  script.crossOrigin = "anonymous";
  script.referrerPolicy = "no-referrer";
  script.addEventListener("load", () => {
    lottieAssetState.finishLibraryLoad();
    scheduleLogoLottie(true);
    startBoardLoaderLottie();
  });
  script.addEventListener("error", () => {
    lottieAssetState.finishLibraryLoad();
    restoreLogoFallback();
  });
  document.head.appendChild(script);
}

function scheduleLogoLottie(initial = false) {
  if (!el.brandLogoAnimation || !window.lottie) return;
  lottieAssetState.scheduleLogo({ initial, callback: playRandomLogoLottie });
}

async function playRandomLogoLottie() {
  if (!el.brandLogoAnimation || !window.lottie) return;
  if (document.hidden) {
    scheduleLogoLottie(false);
    return;
  }
  const path = lottieAssetState.pickRandom(logoLottiePaths);
  try {
    const data = await loadLogoLottieData(path);
    startLogoLottie(themedLogoLottieData(data));
  } catch {
    restoreLogoFallback();
    scheduleLogoLottie(false);
  }
}

async function loadLogoLottieData(path) {
  const cached = lottieAssetState.cachedData("logo", path);
  if (cached) return cached;
  const request = lottieAssetState.beginRequest("logo");
  try {
    const response = await fetch(path, { cache: "force-cache", signal: request.signal });
    if (!response.ok) throw new Error(`Could not load ${path}`);
    const data = await response.json();
    return lottieAssetState.storeData("logo", path, data);
  } finally {
    lottieAssetState.finishRequest("logo", request.controller);
  }
}

function startLogoLottie(animationData) {
  lottieAnimationState.clear("logo");
  el.brandLogoAnimation.innerHTML = "";
  el.brandLogoBtn?.classList.add("logo-playing");
  const animation = window.lottie.loadAnimation({
    container: el.brandLogoAnimation,
    renderer: "svg",
    loop: false,
    autoplay: false,
    animationData,
  });
  lottieAnimationState.set("logo", animation);
  const finish = () => {
    if (lottieAnimationState.current("logo") !== animation) return;
    lottieAnimationState.clear("logo");
    el.brandLogoBtn?.classList.remove("logo-playing");
    restoreLogoFallback();
    scheduleLogoLottie(false);
  };
  animation.addEventListener("DOMLoaded", () => animation.goToAndPlay(0, true));
  animation.addEventListener("complete", finish);
  animation.addEventListener("data_failed", finish);
}

function toggleTomcMenu(event) {
  event?.preventDefault?.();
  event?.stopPropagation?.();
  if (!el.tomcMenu) return;
  el.tomcMenu.hidden = !el.tomcMenu.hidden;
  syncTomcMenu();
  if (!el.tomcMenu.hidden) refreshUploadQuota({ silent: true });
}

function closeTomcMenu() {
  if (el.tomcMenu) el.tomcMenu.hidden = true;
}

function syncTomcMenu() {
  const theme = document.documentElement.dataset.boardTheme || "architect";
  el.tomcMenu?.querySelectorAll("[data-tomc-theme]").forEach((button) => {
    const active = button.dataset.tomcTheme === theme;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", active ? "true" : "false");
  });
  const editorial = editorialGridEnabled();
  el.tomcBasicGridBtn?.classList.toggle("active", !editorial);
  el.tomcBasicGridBtn?.setAttribute("aria-pressed", editorial ? "false" : "true");
  el.tomcEditorialGridBtn?.classList.toggle("active", editorial);
  el.tomcEditorialGridBtn?.setAttribute("aria-pressed", editorial ? "true" : "false");
  syncSnappingUi();
  const formulaLinkSnapshot = formulaLinkState.snapshot();
  el.tomcShowLinksBtn?.classList.toggle("active", formulaLinkSnapshot.visible);
  el.tomcHideLinksBtn?.classList.toggle("active", !formulaLinkSnapshot.visible);
}

function syncSnappingUi() {
  const enabled = objectSnappingState.isEnabled();
  el.tomcSnapBtn?.classList.toggle("active", enabled);
  el.tomcSnapBtn?.setAttribute("aria-pressed", enabled ? "true" : "false");
  if (el.tomcSnapBtn) {
    el.tomcSnapBtn.title = enabled ? "Snapping is on" : "Snapping is off";
  }
}

function setObjectSnappingEnabled(enabled) {
  const snapPlan = objectSnappingState.setEnabled(enabled);
  localStorage.setItem(objectSnappingStorageKey, snapPlan.enabled ? "on" : "off");
  syncSnappingUi();
  if (!snapPlan.enabled) clearObjectSnapGuides();
  el.status.textContent = snapPlan.enabled ? "Snapping on" : "Snapping off";
  focusViewportForShortcuts();
}

function toggleObjectSnapping() {
  const snapPlan = objectSnappingState.toggle();
  localStorage.setItem(objectSnappingStorageKey, snapPlan.enabled ? "on" : "off");
  syncSnappingUi();
  if (!snapPlan.enabled) clearObjectSnapGuides();
  el.status.textContent = snapPlan.enabled ? "Snapping on" : "Snapping off";
  focusViewportForShortcuts();
}

async function loadTomiLottieData(name) {
  const path = tomiLottieAnimations[name] || tomiLottieAnimations.idle;
  if (!path) throw new Error("TOMI animations are not bundled in the self-host build");
  const cached = lottieAssetState.cachedData("tomi", path);
  if (cached) return cached;
  const request = lottieAssetState.beginRequest("tomi");
  try {
    const response = await fetch(path, { cache: "force-cache", signal: request.signal });
    if (!response.ok) throw new Error(`Could not load ${path}`);
    const data = await response.json();
    return lottieAssetState.storeData("tomi", path, data);
  } finally {
    lottieAssetState.finishRequest("tomi", request.controller);
  }
}

async function playTomiAnimation(name = "idle") {
  if (!el.tomiStage || !el.tomiAnimation) return;
  el.tomiStage.hidden = false;
  el.tomiStage.dataset.animation = name;
  if (!window.lottie) {
    loadLogoLottieLibrary();
    el.tomiAnimation.textContent = "Loading...";
    window.setTimeout(() => playTomiAnimation(name), 260);
    return;
  }
  try {
    const data = await loadTomiLottieData(name);
    lottieAnimationState.clear("tomi");
    el.tomiAnimation.replaceChildren();
    lottieAnimationState.set("tomi", window.lottie.loadAnimation({
      container: el.tomiAnimation,
      renderer: "svg",
      loop: false,
      autoplay: true,
      animationData: data,
    }));
    el.status.textContent = `TOMI: ${name.replace(/-/g, " ")}`;
  } catch {
    el.tomiAnimation.textContent = "TOMI";
    el.status.textContent = "Could not load TOMI animation";
  }
}

function initMobileBoardPlaceholder() {
  if (!el.mobileBoardPlaceholder || !el.mobilePlaceholderTomi) return;
  if (!Object.keys(tomiLottieAnimations).length) {
    el.mobilePlaceholderTomi.textContent = "";
    return;
  }
  const query = window.matchMedia?.("(max-width: 760px)");
  const sync = () => {
    if (!query?.matches) return;
    playMobilePlaceholderTomi("welcomeing", { next: "idle" });
  };
  sync();
  query?.addEventListener?.("change", sync);
}

async function playMobilePlaceholderTomi(name = "welcomeing", options = {}) {
  if (!el.mobilePlaceholderTomi) return;
  if (!Object.keys(tomiLottieAnimations).length) {
    el.mobilePlaceholderTomi.textContent = "";
    return;
  }
  if (!window.lottie) {
    loadLogoLottieLibrary();
    el.mobilePlaceholderTomi.textContent = "TOMI";
    window.setTimeout(() => playMobilePlaceholderTomi(name, options), 260);
    return;
  }
  try {
    const data = await loadTomiLottieData(name);
    lottieAnimationState.clear("mobile-placeholder-tomi");
    el.mobilePlaceholderTomi.replaceChildren();
    const animation = window.lottie.loadAnimation({
      container: el.mobilePlaceholderTomi,
      renderer: "svg",
      loop: name === "idle" || Boolean(options.loop),
      autoplay: true,
      animationData: data,
    });
    lottieAnimationState.set("mobile-placeholder-tomi", animation);
    if (options.next) {
      const finish = () => {
        if (lottieAnimationState.current("mobile-placeholder-tomi") !== animation) return;
        playMobilePlaceholderTomi(options.next, { loop: true });
      };
      animation.addEventListener("complete", finish);
      animation.addEventListener("data_failed", finish);
    }
  } catch {
    el.mobilePlaceholderTomi.textContent = "TOMI";
  }
}

function closeTomiStage() {
  lottieAnimationState.clear("tomi");
  if (el.tomiAnimation) el.tomiAnimation.replaceChildren();
  if (el.tomiStage) el.tomiStage.hidden = true;
}

function showBoardLoader() {
  if (!el.boardLoader) return;
  boardLoaderState.show(forceHideBoardLoader);
  el.boardLoader.hidden = false;
  el.boardLoader.classList.add("active");
  startBoardLoaderLottie();
}

function hideBoardLoaderSoon() {
  if (!el.boardLoader) return;
  boardLoaderState.hideSoon(
    () => el.boardLoader.classList.remove("active"),
    () => {
      if (!el.boardLoader.classList.contains("active")) el.boardLoader.hidden = true;
      stopBoardLoaderLottie();
    },
  );
}

function forceHideBoardLoader() {
  if (!el.boardLoader) return;
  boardLoaderState.forceHide();
  el.boardLoader.classList.remove("active");
  el.boardLoader.hidden = true;
  stopBoardLoaderLottie();
}

async function startBoardLoaderLottie() {
  if (!boardLoaderState.beginLottieStart({
    hasAnimationElement: Boolean(el.boardLoaderAnimation),
    hasLibrary: Boolean(window.lottie),
    hasRunningAnimation: lottieAnimationState.has("board-loader"),
  })) return;
  try {
    const data = await loadLogoLottieData(logoLottiePaths[0]);
    if (!el.boardLoader?.classList.contains("active")) return;
    el.boardLoaderAnimation.replaceChildren();
    lottieAnimationState.set("board-loader", window.lottie.loadAnimation({
      container: el.boardLoaderAnimation,
      renderer: "svg",
      loop: true,
      autoplay: true,
      animationData: loaderLogoLottieData(data),
    }));
  } catch {
    el.boardLoaderAnimation.innerHTML = brandLogoFallbackSvg();
  } finally {
    boardLoaderState.finishLottieStart();
  }
}

function stopBoardLoaderLottie() {
  boardLoaderState.resetLottieStart();
  lottieAnimationState.clear("board-loader");
  if (el.boardLoaderAnimation) el.boardLoaderAnimation.innerHTML = brandLogoFallbackSvg();
}

function loaderLogoLottieData(data) {
  const next = deepClone(data);
  next.layers = (next.layers || []).filter((layer) => layer.ty !== 1);
  return next;
}

function refreshLogoLottieTheme() {
  if (!el.brandLogoAnimation) return;
  lottieAssetState.abortRequest("logo");
  if (lottieAnimationState.has("logo")) {
    lottieAnimationState.clear("logo");
    el.brandLogoBtn?.classList.remove("logo-playing");
    restoreLogoFallback();
  }
  if (window.lottie) scheduleLogoLottie(true);
}

function restoreLogoFallback() {
  if (!el.brandLogoAnimation) return;
  el.brandLogoAnimation.innerHTML = brandLogoFallbackSvg();
}

function brandLogoFallbackSvg() {
  return `
    <svg viewBox="0 0 376.5 344.25" preserveAspectRatio="xMidYMid meet" focusable="false" aria-hidden="true">
      <path class="brand-logo-mark-main" d="M322.35,32.94H54.15c-8.28,0-15,6.72-15,15v248.36c0,8.28,6.72,15,15,15h76.61c8.28,0,15-6.72,15-15v-113.31c0-8.28-6.72-15-15-15h-31.91c-8.72,0-15.79-7.07-15.79-15.79v-53.4c0-8.72,7.07-15.79,15.79-15.79h178.8c8.72,0,15.79,7.07,15.79,15.79v53.4c0,8.72-7.07,15.79-15.79,15.79h-31.91c-8.28,0-15,6.72-15,15v113.31c0,8.28,6.72,15,15,15h76.61c8.28,0,15-6.72,15-15V47.94c0-8.28-6.72-15-15-15Z"></path>
      <rect class="brand-logo-mark-detail" x="152.95" y="172.12" width="70.61" height="70.61" rx="15" ry="15"></rect>
    </svg>
  `;
}

function themedLogoLottieData(data) {
  const next = deepClone(data);
  const colors = logoThemeColors();
  next.layers = (next.layers || []).filter((layer) => layer.ty !== 1);
  next.layers.forEach((layer) => {
    recolorLogoShapeItems(layer.shapes, colors);
  });
  return next;
}

function recolorLogoShapeItems(items, colors) {
  (items || []).forEach((item) => {
    if (item.ty === "fl" && Array.isArray(item.c?.k)) {
      item.c.k = isDarkLogoFill(item.c.k) ? colors.detail : colors.main;
    }
    if (Array.isArray(item.it)) recolorLogoShapeItems(item.it, colors);
  });
}

function isDarkLogoFill(color) {
  return Number(color?.[0] || 0) < 0.08 && Number(color?.[1] || 0) < 0.08 && Number(color?.[2] || 0) < 0.08;
}

function logoThemeColors() {
  const styles = getComputedStyle(document.documentElement);
  return {
    backgroundHex: cssColorToHex(styles.getPropertyValue("--brand-logo-bg"), "#ffffff"),
    main: cssColorToLottie(styles.getPropertyValue("--brand-logo-main"), "#f4608d"),
    detail: cssColorToLottie(styles.getPropertyValue("--brand-logo-detail"), "#000000"),
  };
}

function cssColorToLottie(value, fallback) {
  const [r, g, b] = cssColorToRgb(value, fallback);
  return [r / 255, g / 255, b / 255, 1];
}

function cssColorToHex(value, fallback) {
  const [r, g, b] = cssColorToRgb(value, fallback);
  return `#${[r, g, b].map((part) => part.toString(16).padStart(2, "0")).join("")}`;
}

function cssColorToRgb(value, fallback = "#000000") {
  const raw = String(value || fallback).trim() || fallback;
  const hex = normalizeOptionalHex(raw) || normalizeOptionalHex(fallback);
  if (hex) {
    const clean = hex.slice(1);
    return [parseInt(clean.slice(0, 2), 16), parseInt(clean.slice(2, 4), 16), parseInt(clean.slice(4, 6), 16)];
  }
  const rgb = raw.match(/^rgba?\(([^)]+)\)$/i);
  if (rgb) {
    const parts = rgb[1].split(",").map((part) => Number(part.trim()));
    if (parts.length >= 3 && parts.slice(0, 3).every((part) => Number.isFinite(part))) {
      return parts.slice(0, 3).map((part) => Math.max(0, Math.min(255, Math.round(part))));
    }
  }
  return cssColorToRgb(fallback, "#000000");
}

function deepClone(value) {
  if (typeof structuredClone === "function") return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

function parseBoard(source) {
  return BoardDocumentModule.parse(source);
}

function explicitBlockIdFromHeader(header) {
  return BoardDocumentModule.explicitBlockIdFromHeader(header);
}

function blocksWithStableIds(blocks) {
  return BoardDocumentModule.blocksWithStableIds(blocks);
}

function assignStableBlockIds(blocks) {
  return BoardDocumentModule.assignStableBlockIds(blocks);
}

function advanceBlockTypeCounter(type, typeCounts) {
  const safeType = String(type || "block").replace(/[^\w-]/g, "") || "block";
  const count = (typeCounts.get(safeType) || 0) + 1;
  typeCounts.set(safeType, count);
  return { safeType, count };
}

function nextImplicitBlockId(type, typeCounts, usedIds, reservedIds = new Set()) {
  const { safeType, count } = advanceBlockTypeCounter(type, typeCounts);
  let id = `auto-${safeType}-${count}`;
  let suffix = 2;
  while (usedIds.has(id) || reservedIds.has(id)) {
    id = `auto-${safeType}-${count}-${suffix}`;
    suffix += 1;
  }
  usedIds.add(id);
  return id;
}

function nextDuplicateBlockId(baseId, count, usedIds, reservedIds = new Set()) {
  const suffixBase = Math.max(2, Number(count) || 2);
  let id = `${baseId}-${suffixBase}`;
  let suffix = 2;
  while (usedIds.has(id) || reservedIds.has(id)) {
    id = `${baseId}-${suffixBase}-${suffix}`;
    suffix += 1;
  }
  return id;
}

function rewriteHeaderPointRefs(header, aliases) {
  return BoardDocumentModule.rewriteHeaderPointRefs(header, aliases);
}

function parseBlockHeader(block, fallbackId) {
  return BoardDocumentModule.parseBlockHeader(block, fallbackId);
}

function compileScene(parsed) {
  const nodeInputs = parsed.blocks.filter((b) => b.type !== "arrow");
  const arrows = parsed.blocks.filter((b) => b.type === "arrow");
  const nodes = new Map();
  const pending = new Map();

  nodeInputs.forEach((input) => {
    const size = parseSize(input.size, input.content, input.type, input);
    pending.set(input.id, {
      ...input,
      x: null,
      y: null,
      width: size.width,
      height: size.height,
      rotation: Number(input.rotate || 0),
    });
  });

  let changed = true;
  let passes = 0;
  while (pending.size && changed && passes < 50) {
    changed = false;
    passes += 1;
    for (const [id, node] of [...pending]) {
      const position = resolvePosition(node, nodes);
      if (!position) continue;
      node.x = position.x;
      node.y = position.y;
      nodes.set(id, node);
      pending.delete(id);
      changed = true;
    }
  }

  if (pending.size) {
    const unresolved = [...pending.keys()].join(", ");
    throw new Error(`Could not resolve anchors for: ${unresolved}`);
  }

  const compiledNodes = [...nodes.values()];
  const compiledArrows = arrows.map((arrow) => ({
    ...arrow,
    fromPoint: resolvePointRef(arrow.from, nodes),
    toPoint: resolvePointRef(arrow.to, nodes),
  }));

  const bounds = computeBounds(compiledNodes, compiledArrows);
  const index = createSceneIndex(compiledNodes, compiledArrows);
  return {
    meta: parsed.meta,
    nodes: compiledNodes,
    arrows: compiledArrows,
    arrowNodeIndex: index.arrowIdsByNodeId,
    index,
    bounds,
  };
}

function parseSize(value, content, type = "", props = {}) {
  const fallback =
    type === "origin"
      ? { width: 0, height: 0 }
      : type === "table"
        ? { width: 560, height: 230 }
        : type === "pdf"
          ? defaultPdfBox
        : type === "viz"
          ? { width: 560, height: 360 }
        : type === "text"
          ? estimateTextSize(content, props)
          : type === "math"
            ? { width: MATH_NODE_DEFAULT_WIDTH, height: MATH_NODE_DEFAULT_HEIGHT }
        : type === "ink"
          ? { width: 220, height: 120 }
        : type === "deck" || type === "card"
          ? { width: 98, height: 140 }
          : type === "poker-table"
            ? { width: 760, height: 420 }
            : type === "chip-stack"
              ? { width: 140, height: 110 }
          : type === "assign"
            ? { width: 300, height: 122 }
            : { width: 260, height: 150 };
  if (type === "card" || type === "text") return fallback;
  if (!value) return fallback;
  const [rawW, rawH] = splitPair(value);
  const width = Number(rawW) || fallback.width;
  let height = Number(rawH);
  if (!height || rawH === "auto") {
    const lineCount = Math.max(3, content.split("\n").length + content.length / 48);
    height = Math.ceil(64 + lineCount * 20);
  }
  return { width, height };
}

function splitPair(value) {
  const comma = value.indexOf(",");
  if (comma < 0) return [value.trim(), ""];
  return [value.slice(0, comma).trim(), value.slice(comma + 1).trim()];
}

function resolvePosition(node, nodes) {
  if (node.at) {
    const [x, y] = splitPair(node.at).map(Number);
    if (Number.isFinite(x) && Number.isFinite(y)) return { x, y };
    throw new Error(`Bad at(...) for #${node.id}`);
  }

  if (node.anchor) {
    const anchor = parseAnchor(node.anchor);
    if (!nodes.has(anchor.ref)) return null;
    const point = pointOnNode(nodes.get(anchor.ref), anchor.point);
    return {
      x: point.x + anchor.dx - node.width / 2,
      y: point.y + anchor.dy - node.height / 2,
    };
  }

  return { x: 0, y: 0 };
}

function parseAnchor(value) {
  const [left, rawY] = splitPair(value);
  const leftMatch = left.match(/^([A-Za-z][\w-]*)\.([A-Za-z]+)(?:\s*([+-])\s*(-?\d+(?:\.\d+)?))?$/);
  if (!leftMatch) throw new Error(`Bad anchor expression: ${value}`);
  const sign = leftMatch[3] === "-" ? -1 : 1;
  return {
    ref: leftMatch[1],
    point: leftMatch[2],
    dx: leftMatch[4] ? sign * Number(leftMatch[4]) : 0,
    dy: rawY ? Number(rawY) : 0,
  };
}

function resolvePointRef(value, nodes) {
  const match = String(value || "").match(/^([A-Za-z][\w-]*)\.([A-Za-z]+)$/);
  if (!match) throw new Error(`Bad point reference: ${value}`);
  const node = nodes.get(match[1]);
  if (!node) throw new Error(`Unknown node in point reference: ${match[1]}`);
  return pointOnNode(node, match[2]);
}

function pointOnNode(node, point) {
  const anchorGap = node.type === "text" ? 14 : 0;
  const x = node.x - anchorGap;
  const y = node.y - anchorGap;
  const width = node.width + anchorGap * 2;
  const height = node.height + anchorGap * 2;
  const midX = x + width / 2;
  const midY = y + height / 2;
  const points = {
    center: [midX, midY],
    top: [midX, y],
    right: [x + width, midY],
    bottom: [midX, y + height],
    left: [x, midY],
    topleft: [x, y],
    topright: [x + width, y],
    bottomright: [x + width, y + height],
    bottomleft: [x, y + height],
  };
  const pair = points[String(point).toLowerCase()];
  if (!pair) throw new Error(`Unknown anchor point "${point}" on #${node.id}`);
  return { x: pair[0], y: pair[1] };
}

function computeBounds(nodes, arrows) {
  const xs = [];
  const ys = [];
  nodes.forEach((node) => {
    xs.push(node.x, node.x + node.width);
    ys.push(node.y, node.y + node.height);
  });
  arrows.forEach((arrow) => {
    xs.push(arrow.fromPoint.x, arrow.toPoint.x);
    ys.push(arrow.fromPoint.y, arrow.toPoint.y);
  });
  if (!xs.length) return { x: -200, y: -140, width: 400, height: 280 };
  const pad = 120;
  const minX = Math.min(...xs) - pad;
  const minY = Math.min(...ys) - pad;
  const maxX = Math.max(...xs) + pad;
  const maxY = Math.max(...ys) + pad;
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

function createSceneIndex(nodes = [], arrows = []) {
  return sceneIndex.createSceneIndex(nodes, arrows);
}

const spatialArrowRouteQuery = (index, rect) => sceneIndex.spatialArrowRouteQuery(index, rect);

function sceneNodesNearRect(compiled, rect, pad = 0, options = {}) {
  return sceneIndex.sceneNodesNearRect(compiled, rect, pad, options);
}

function render(options = {}) {
  const { fit = true } = options;
  const finishPerfAudit = perfAuditStart("render");
  try {
    connectorRenderScheduler.cancelQueue();
    scene = compileScene(parseBoard(el.source.value));
    refreshFormulaContext(scene);
    el.world.innerHTML = "";
    scene.nodes.filter((node) => node.type !== "origin").forEach(renderNode);
    syncRenderedTextNodeBounds(scene);
    recomputeSceneGeometry(scene);
    renderArrows(scene);
    renderFormulaLinks(scene);
    if (fit) fitToView();
    else applyView();
    applySelection();
    refreshInspector();
    updateShapeOverlay();
    updateConnectorOverlay();
    renderCollaborators();
    renderTableCellSelection();
    refreshCommunicationPanel();
    const visibleNodes = scene.nodes.filter((node) => node.type !== "origin").length;
    el.status.textContent = `${visibleNodes} nodes, ${scene.arrows.length} arrows`;
    if (el.boardLoader?.classList.contains("active") && boardLoaderState.shouldHideAfterRender({ loadingProject: projectIsLoading() })) {
      hideBoardLoaderSoon();
    }
  } catch (error) {
    el.world.innerHTML = `<pre class="error">${escapeHtml(error.message)}</pre>`;
    clearEditorialGridLayer();
    el.status.textContent = "Parse error";
    reportClientError({
      kind: "render",
      message: error.message || "Render failed",
      stack: error.stack || "",
      source: "render",
    });
  } finally {
    finishPerfAudit({
      nodes: scene?.nodes?.length || 0,
      arrows: scene?.arrows?.length || 0,
    });
  }
}

function recordHistory() {
  sourceHistoryState.record(el.source.value);
}

function beginHistoryBatch() {
  sourceHistoryState.beginBatch(el.source.value);
}

function endHistoryBatch() {
  sourceHistoryState.endBatch(el.source.value);
}

function beginElementHistoryBatch(element) {
  if (!element || element.dataset.historyBatchActive === "true") return;
  element.dataset.historyBatchActive = "true";
  beginHistoryBatch();
}

function endElementHistoryBatch(element) {
  if (!element || element.dataset.historyBatchActive !== "true") return;
  delete element.dataset.historyBatchActive;
  endHistoryBatch();
}

function undo() {
  const sourceUndo = sourceHistoryState.undo(el.source.value, operationHistoryState.latestUndoTimestamp());
  if (sourceUndo.kind === "operation") {
    const entry = operationHistoryState.undo();
    if (!entry) return;
    const op = applyBoardOperation(entry.inverse, { skipOperationHistory: true, historyAction: "undo" });
    renderAfterBoardOperation(op);
    dropCurrentSourceSnapshot();
    const target = operationPrimaryTarget(entry.op);
    if (target) selectNode(target, { focusBoard: false });
    el.status.textContent = `Undo ${entry.op.type}`;
    return;
  }
  if (sourceUndo.kind !== "source") return;
  setSourceValue(sourceUndo.source);
  render({ fit: false });
  el.status.textContent = "Undo";
}

function redo() {
  const sourceRedo = sourceHistoryState.redo(el.source.value, operationHistoryState.latestRedoTimestamp());
  if (sourceRedo.kind === "operation") {
    const entry = operationHistoryState.redo();
    if (!entry) return;
    const op = applyBoardOperation(entry.op, { skipOperationHistory: true, historyAction: "redo" });
    renderAfterBoardOperation(op);
    dropCurrentSourceSnapshot();
    const target = operationPrimaryTarget(entry.op);
    if (target) selectNode(target, { focusBoard: false });
    el.status.textContent = `Redo ${entry.op.type}`;
    return;
  }
  if (sourceRedo.kind !== "source") return;
  setSourceValue(sourceRedo.source);
  render({ fit: false });
  el.status.textContent = "Redo";
}

function dropCurrentSourceSnapshot() {
  sourceHistoryState.dropCurrentSnapshot(el.source.value);
}

function setSourceValue(value, options = {}) {
  sourceEditorState.setValue(value);
  el.source.value = value;
  const sourceWriteDecision = projectMutationState.sourceWriteDecision(options);
  if (sourceWriteDecision.action === "save") {
    scheduleProjectSave();
  }
}

function applyBoardOperation(operation, options = {}) {
  const isRemoteOperation = Boolean(options.remote);
  const skipOperationHistory = Boolean(options.skipOperationHistory);
  const skipRealtimeSync = Boolean(options.skipRealtime);
  const startDecision = boardOperationCommitPolicy.begin({
    operation,
    projectId: currentProjectId,
    clientId: client.id,
    historyAction: options.historyAction,
    boardReadOnly,
    remote: isRemoteOperation,
    skipOperationHistory,
  });
  if (startDecision.action === "block") {
    setSaveStatus(startDecision.status);
    return;
  }
  const op = startDecision.operation;
  if (startDecision.shouldRecordUndo) {
    const inverse = inverseOperationFor(op);
    if (inverse) {
      operationHistoryState.recordUndo(op, inverse);
    }
  }
  if (startDecision.shouldRecordLog) {
    operationHistoryState.recordLog(op);
    renderOperationLog();
  }
  if (startDecision.shouldLogTelemetry) {
    logToolUsage("board", "operation", startDecision.telemetryPayload);
  }

  sourceHistoryState.setSuppressed(startDecision.suppressSourceHistory);
  if (startDecision.suppressProjectSave) {
    projectMutationState.beginOperationProjectSaveSuppression("board-operation");
  }
  let finishDecision = boardOperationCommitPolicy.finish({
    changed: false,
    operation: op,
    remote: isRemoteOperation,
    skipRealtime: skipRealtimeSync,
  });
  try {
    const result = boardOperationRunner.apply(el.source.value, op, { scene });
    finishDecision = boardOperationCommitPolicy.finish({
      changed: result.changed,
      operation: op,
      remote: isRemoteOperation,
      skipRealtime: skipRealtimeSync,
    });
    if (result.changed) {
      setSourceValue(result.source);
      if (finishDecision.preservePositions) preserveNodePositionsAfterMove(finishDecision.preservePositions);
      if (finishDecision.renderAfterApply) renderAfterBoardOperation(op);
    }
  } finally {
    sourceHistoryState.setSuppressed(false);
    if (startDecision.suppressProjectSave) {
      projectMutationState.endOperationProjectSaveSuppression("board-operation");
    }
  }
  if (finishDecision.shouldSyncRealtime) queueRealtimeOperationSync(op);
  return op;
}

function inverseOperationFor(op) {
  return boardOperationRunner.invert(op);
}

function operationPrimaryTarget(op) {
  return boardOperationRunner.primaryTarget(op);
}

function renderOperationLog() {
  if (!el.opLogList) return;
  const logState = operationLogState.setFilter(el.opLogFilterInput?.value || "");
  syncOperationLogModeUi();
  if (logState.isErrors) {
    renderClientErrorLog();
    return;
  }
  const view = operationLogPresenter.operationView({
    entries: operationHistoryState.logEntries(),
    filter: logState.filter,
  });
  el.opLogList.innerHTML = view.rows.length
    ? view.rows.map(operationLogItemHtml).join("")
    : `<div class="op-log-empty">${escapeHtml(view.emptyLabel)}</div>`;
}

function renderClientErrorLog() {
  const logState = operationLogState.setFilter(el.opLogFilterInput?.value || "");
  const view = operationLogPresenter.clientErrorView({
    entries: clientDiagnosticsState.logEntries(),
    filter: logState.filter,
    loading: clientDiagnosticsState.isLoading(),
  });
  el.opLogList.innerHTML = view.rows.length
    ? view.rows.map(clientErrorLogItemHtml).join("")
    : `<div class="op-log-empty">${escapeHtml(view.emptyLabel)}</div>`;
}

function clientErrorLogItemHtml(item) {
  const time = new Date(item.timestamp || Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  return `
    <button type="button" class="op-log-item error" data-error-id="${escapeAttr(item.id)}">
      <span class="op-log-main"><code>${escapeHtml(item.kind)}</code><span>${escapeHtml(item.message)}</span>${item.target ? `<span>${escapeHtml(item.target)}</span>` : ""}</span>
      <span class="op-log-meta">${escapeHtml(time)}</span>
    </button>
  `;
}

function operationLogItemHtml(op) {
  const time = new Date(op.timestamp || Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  return `
    <button type="button" class="op-log-item" data-op-id="${escapeAttr(op.id)}">
      <span class="op-log-main"><code>${escapeHtml(op.code)}</code>${op.target ? `<span>${escapeHtml(op.target)}</span>` : ""}</span>
      <span class="op-log-meta">${escapeHtml(time)}</span>
    </button>
  `;
}

function toggleOperationLog() {
  if (!el.opLogPanel) return;
  el.opLogPanel.hidden = !el.opLogPanel.hidden;
  if (!el.opLogPanel.hidden) {
    renderOperationLog();
    if (operationLogState.shouldRefreshClientErrors()) refreshClientErrorLog();
  }
}

function setOperationLogMode(mode) {
  const logState = operationLogState.setMode(mode);
  if (el.opLogFilterInput) {
    el.opLogFilterInput.placeholder = logState.placeholder;
  }
  renderOperationLog();
  if (operationLogState.shouldRefreshClientErrors()) refreshClientErrorLog();
}

function syncOperationLogModeUi() {
  const logState = operationLogState.read();
  el.opLogOpsBtn?.classList.toggle("active", logState.isOps);
  el.opLogErrorsBtn?.classList.toggle("active", logState.isErrors);
  el.opLogOpsBtn?.setAttribute("aria-pressed", logState.isOps ? "true" : "false");
  el.opLogErrorsBtn?.setAttribute("aria-pressed", logState.isErrors ? "true" : "false");
}

function openTimerPanel() {
  if (!el.timerPanel) return;
  el.timerPanel.hidden = false;
  syncTimerPinUi();
  updateTimerDisplay();
}

function closeTimerPanel() {
  if (!el.timerPanel) return;
  if (facilitationTimerState.isPinned()) {
    facilitationTimerState.setPinned(false);
    localStorage.setItem(timerPinnedStorageKey, "false");
    syncTimerPinUi();
  }
  el.timerPanel.hidden = true;
  focusViewportForShortcuts();
}

function toggleTimerPinned() {
  const pinPlan = facilitationTimerState.togglePinned();
  localStorage.setItem(timerPinnedStorageKey, pinPlan.pinned ? "true" : "false");
  if (pinPlan.pinned && el.timerPanel) el.timerPanel.hidden = false;
  syncTimerPinUi();
  updateTimerDisplay();
  el.status.textContent = pinPlan.pinned ? "Timer pinned to board" : "Timer unpinned";
}

function syncTimerPinUi() {
  const pinned = facilitationTimerState.isPinned();
  el.timerPanel?.classList.toggle("pinned", pinned);
  el.pinTimerBtn?.setAttribute("aria-pressed", pinned ? "true" : "false");
  if (el.pinTimerBtn) {
    el.pinTimerBtn.textContent = pinned ? "Unpin" : "Pin";
    el.pinTimerBtn.title = pinned ? "Unpin timer from board" : "Pin timer to board";
    el.pinTimerBtn.setAttribute("aria-label", el.pinTimerBtn.title);
  }
}

function setTimerDisplayEditable(editable) {
  if (!el.timerDisplay) return;
  const active = Boolean(editable);
  el.timerDisplay.setAttribute("contenteditable", active ? "true" : "false");
  el.timerDisplay.setAttribute("aria-readonly", active ? "false" : "true");
  if (!active && document.activeElement === el.timerDisplay) el.timerDisplay.blur?.();
}

function timerDisplayPlan(options = {}) {
  return facilitationTimerState.displayPlan({
    fallbackMinutes: timerMinutesFromInput(),
    editing: isTimerDisplayEditing(),
    ...options,
  });
}

function syncTimerRunningUi(plan = timerDisplayPlan()) {
  const active = Boolean(plan.active);
  el.timerPanel?.setAttribute("data-timer-state", plan.state);
  setTimerDisplayEditable(plan.editable);
  if (!el.startTimerBtn) return;
  el.startTimerBtn.classList.toggle("running", active);
  el.startTimerBtn.setAttribute("aria-pressed", active ? "true" : "false");
  el.startTimerBtn.textContent = active ? "Running" : "Start";
  el.startTimerBtn.title = active ? "Timer is running" : "Start timer";
  el.startTimerBtn.setAttribute("aria-label", el.startTimerBtn.title);
}

function openLatexDrawPanel() {
  prepareMathInkRecognizer();
  if (!el.latexDrawPanel) return;
  el.gameMenu.hidden = true;
  el.latexDrawPanel.hidden = false;
  ensureLatexDrawState();
  redrawLatexCanvas();
  logToolUsage("latex-ocr", "panel-open", { surface: "panel" });
  el.latexDrawOutput?.focus({ preventScroll: true });
  el.status.textContent = "LaTeX draw: sketch, recognize, edit, insert";
}

function closeLatexDrawPanel() {
  if (!el.latexDrawPanel) return;
  el.latexDrawPanel.hidden = true;
  focusViewportForShortcuts();
}

function selectLatexDrawTool() {
  prepareMathInkRecognizer();
  deactivateShapeTool();
  deactivateObjectTool();
  deactivateNoteTool();
  deactivateTextTool();
  deactivateCommentTool();
  deactivateInkTool();
  clearSelection();
  setToolMode("latex");
  el.gameMenu.hidden = true;
  el.latexDrawPanel.hidden = true;
  el.viewport.classList.add("drawing-latex");
  logToolUsage("latex-ocr", "tool-select", { surface: "board" });
  updateToolButtons();
  focusViewportForShortcuts();
  el.status.textContent = "LaTeX: draw on a note, frame, text, or empty canvas";
}

function deactivateLatexDrawTool() {
  deactivateToolMode("latex");
  cancelLatexBoardDraw();
  el.viewport?.classList.remove("drawing-latex");
  updateToolButtons();
}

function ensureLatexDrawState() {
  if (!el.latexDrawCanvas) return null;
  if (latexDrawState.panelBindingNeeded()) {
    el.latexDrawCanvas.addEventListener("pointerdown", startLatexStroke);
    el.latexDrawCanvas.addEventListener("pointermove", moveLatexStroke);
    el.latexDrawCanvas.addEventListener("pointerup", endLatexStroke);
    el.latexDrawCanvas.addEventListener("pointercancel", endLatexStroke);
    el.latexDrawCanvas.addEventListener("pointerleave", endLatexStroke);
    latexDrawState.markPanelBound();
  }
  return latexDrawState;
}

function startLatexStroke(event) {
  if (!ensureLatexDrawState()) return;
  event.preventDefault();
  event.stopPropagation();
  el.latexDrawCanvas.setPointerCapture?.(event.pointerId);
  latexDrawState.startPanelStroke(latexCanvasPoint(event));
  redrawLatexCanvas();
}

function moveLatexStroke(event) {
  if (!ensureLatexDrawState()?.snapshot().panel.current.length) return;
  event.preventDefault();
  event.stopPropagation();
  const result = latexDrawState.movePanelStroke(latexCanvasPoint(event));
  if (result.changed) redrawLatexCanvas();
}

function endLatexStroke(event) {
  if (!ensureLatexDrawState()?.snapshot().panel.current.length) return;
  event.preventDefault();
  event.stopPropagation();
  latexDrawState.endPanelStroke();
  redrawLatexCanvas();
}

function latexCanvasPoint(event) {
  const rect = el.latexDrawCanvas.getBoundingClientRect();
  const scaleX = el.latexDrawCanvas.width / Math.max(1, rect.width);
  const scaleY = el.latexDrawCanvas.height / Math.max(1, rect.height);
  return {
    x: roundFloat((event.clientX - rect.left) * scaleX, 2),
    y: roundFloat((event.clientY - rect.top) * scaleY, 2),
  };
}

function redrawLatexCanvas() {
  const canvas = el.latexDrawCanvas;
  if (!canvas) return;
  const state = ensureLatexDrawState();
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawLatexGuideLines(ctx, canvas);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#17212b";
  (state?.panelStrokes() || []).forEach((stroke) => {
    if (!stroke.length) return;
    ctx.beginPath();
    ctx.moveTo(stroke[0].x, stroke[0].y);
    stroke.slice(1).forEach((point) => ctx.lineTo(point.x, point.y));
    ctx.stroke();
  });
}

function drawLatexGuideLines(ctx, canvas) {
  ctx.save();
  ctx.strokeStyle = "rgba(23, 33, 43, 0.08)";
  ctx.lineWidth = 1;
  [canvas.height * 0.38, canvas.height * 0.64].forEach((y) => {
    ctx.beginPath();
    ctx.moveTo(18, y);
    ctx.lineTo(canvas.width - 18, y);
    ctx.stroke();
  });
  ctx.restore();
}

function resetLatexDrawCanvas() {
  const state = ensureLatexDrawState();
  if (!state) return;
  state.resetPanel();
  if (el.latexDrawOutput) el.latexDrawOutput.value = "?x=?y^2";
  redrawLatexCanvas();
}

function recognizeLatexDraw() {
  const state = ensureLatexDrawState();
  const recognition = recognizeLatexStrokesForBoard(state?.panelStrokes({ includeCurrent: false }) || [], { targetKind: "math", surface: "panel" });
  const latex = latexForRecognizedBoardStrokes(recognition.latex);
  if (el.latexDrawOutput && latex) el.latexDrawOutput.value = latex;
  el.status.textContent = latex ? "Recognized LaTeX" : "Draw a formula first";
  return latex;
}

function insertLatexDrawFormula() {
  let latex = String(el.latexDrawOutput?.value || "").trim();
  if (!latex) latex = recognizeLatexDraw();
  if (!latex) return;
  addMathNode(latex);
  logToolUsage("latex-ocr", "insert", {
    targetKind: "math",
    surface: "panel",
    placement: "math-node",
    metrics: latexStrokeMetrics(ensureLatexDrawState()?.panelStrokes({ includeCurrent: false }) || []),
  });
  closeLatexDrawPanel();
}

function addMathNode(latex, options = {}) {
  if (!options.keepTools) cancelBoardTools();
  const id = uniqueId("math");
  const size = mathNodeSize(options);
  const width = size.width;
  const height = size.height;
  const point = options.point ? { x: roundCoord(options.point.x), y: roundCoord(options.point.y) } : undefined;
  const placement = placementForNewNode(width, height, point);
  const content = sanitizeBlockBody(latex || "x");
  appendBlock(`:::math #${id} ${placement} size(${width},${height})
${content}
:::`);
  selectNode(id, { focusBoard: false });
  window.requestAnimationFrame(() => {
    const element = document.querySelector(`[data-node-id="${CSS.escape(id)}"]`);
    element?.classList.add("math-node-entering");
    window.setTimeout(() => element?.classList.remove("math-node-entering"), 520);
  });
  el.status.textContent = `Added #${id}`;
}

function mathNodeSize(options = {}) {
  const fallback = mathInkBoardAdapter?.defaultNodeSize?.() || {
    width: MATH_NODE_DEFAULT_WIDTH,
    height: MATH_NODE_DEFAULT_HEIGHT,
  };
  return {
    width: Math.max(240, Math.min(640, roundCoord(options.width || fallback.width))),
    height: Math.max(96, Math.min(220, roundCoord(options.height || fallback.height))),
  };
}

function recognizeLatexStrokesForBoard(strokes = [], options = {}) {
  prepareMathInkRecognizer();
  if (mathInkBoardAdapter?.recognize) {
    return mathInkBoardAdapter.recognize(strokes, options);
  }
  const latex = window.TOMCContentMath?.recognizeLatexStrokes?.(strokes) || "";
  return {
    latex,
    result: { latex, confidence: latex ? 0.25 : 0, glyphs: [] },
    summary: { status: latex ? "ok" : "empty", metrics: latexStrokeMetrics(strokes) },
  };
}

async function recognizeLatexStrokesForBoardWithVariables(strokes = [], options = {}) {
  prepareMathInkRecognizer();
  if (mathInkBoardAdapter?.recognizeWithHandwritingVariables) {
    return mathInkBoardAdapter.recognizeWithHandwritingVariables(strokes, options);
  }
  return recognizeLatexStrokesForBoard(strokes, options);
}

function latexStrokeMetrics(strokes = []) {
  return latexDrawState.strokeMetrics(strokes);
}

function sanitizeBlockBody(value) {
  return String(value || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/^:::/gm, "\\:::");
}

function handleLatexBoardPointerDown(event) {
  if (!currentToolModeState().latexDrawTool || event.button !== 0) return false;
  if (!el.viewport.contains(event.target)) return false;
  if (event.target.closest?.("#latexDrawPanel, #gameMenu, #pluginBrowser, #shapeMenu, #tomcMenu, #contextMenu, #inspector, #linkDialog, #assignDialog")) return false;
  event.preventDefault();
  event.stopImmediatePropagation?.();
  event.stopPropagation();
  startLatexBoardStroke(event);
  return true;
}

function startLatexBoardStroke(event) {
  const point = worldPointAtClient(event.clientX, event.clientY);
  const result = latexDrawState.startBoardStroke({
    point,
    targetNodeId: latexBoardTargetNodeId(event),
  });
  if (!result.started) return;
  if (!latexBoardPreview) latexBoardPreview = createLatexBoardPreview();
  latexBoardPreview?.classList.remove("pending", "recognizing");
  updateLatexBoardPreview();
  el.status.textContent = "LaTeX: writing";
  el.viewport.setPointerCapture?.(event.pointerId);
}

function moveLatexBoardStroke(event) {
  if (!latexDrawState.snapshot().board.hasCurrent) return;
  event.preventDefault();
  event.stopPropagation();
  const result = latexDrawState.moveBoardStroke(worldPointAtClient(event.clientX, event.clientY));
  if (result.changed) updateLatexBoardPreview();
}

function endLatexBoardStroke(event) {
  if (!latexDrawState.snapshot().board.active) return;
  event?.preventDefault?.();
  const point = event && Number.isFinite(event.clientX) && Number.isFinite(event.clientY)
    ? worldPointAtClient(event.clientX, event.clientY)
    : null;
  latexDrawState.endBoardStroke(point);
  updateLatexBoardPreview();
  scheduleLatexBoardCommit();
}

function createLatexBoardPreview() {
  const preview = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  preview.classList.add("latex-draw-preview");
  el.world.appendChild(preview);
  return preview;
}

function updateLatexBoardPreview() {
  if (!latexBoardPreview) return;
  const strokes = latexBoardStrokes();
  if (!strokes.length) return;
  const points = strokes.flat();
  const bounds = pointsBounds(points, 10);
  latexBoardPreview.style.left = `${bounds.x}px`;
  latexBoardPreview.style.top = `${bounds.y}px`;
  latexBoardPreview.style.width = `${bounds.width}px`;
  latexBoardPreview.style.height = `${bounds.height}px`;
  latexBoardPreview.setAttribute("width", bounds.width);
  latexBoardPreview.setAttribute("height", bounds.height);
  latexBoardPreview.setAttribute("viewBox", `0 0 ${bounds.width} ${bounds.height}`);
  const pendingBox = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  pendingBox.classList.add("latex-draw-bounds");
  pendingBox.setAttribute("x", "3");
  pendingBox.setAttribute("y", "3");
  pendingBox.setAttribute("width", String(Math.max(0, bounds.width - 6)));
  pendingBox.setAttribute("height", String(Math.max(0, bounds.height - 6)));
  pendingBox.setAttribute("rx", "10");
  pendingBox.setAttribute("ry", "10");
  const paths = strokes.map((stroke) => {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    const local = stroke.map((point) => ({ x: point.x - bounds.x, y: point.y - bounds.y }));
    path.setAttribute("d", pointsToSvgPath(local));
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "#17212b");
    path.setAttribute("stroke-width", "4");
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("stroke-linejoin", "round");
    return path;
  });
  latexBoardPreview.replaceChildren(pendingBox, ...paths);
}

function latexBoardStrokes() {
  return latexDrawState.boardStrokes();
}

function scheduleLatexBoardCommit() {
  if (!latexDrawState.snapshot().board.active) return;
  latexBoardPreview?.classList.add("pending");
  el.status.textContent = "LaTeX: recognizing shortly";
  latexDrawState.scheduleBoardCommit(commitLatexBoardDraw);
}

function cancelPendingLatexBoardCommit() {
  latexDrawState.cancelBoardCommit();
}

function commitLatexBoardDraw() {
  const draw = latexDrawState.consumeBoardDraw();
  if (!draw) return;
  draw.preview = latexBoardPreview;
  draw.homeTutorialFormula = Boolean(isHomeTutorialMode && homeTutorialCurrentCommand?.expectedAction === "draw-formula");
  latexBoardPreview = null;
  const strokes = draw.strokes.filter((stroke) => stroke.length);
  draw.preview?.classList.remove("pending");
  draw.preview?.classList.add("recognizing");
  if (!strokes.length || pointsTotalDistance(strokes.flat()) < 4) {
    el.status.textContent = "LaTeX: draw a longer formula";
    window.setTimeout(() => draw.preview?.remove(), LATEX_BOARD_RECOGNIZING_FEEDBACK_MS);
    return;
  }
  el.status.textContent = "LaTeX: recognizing";
  window.setTimeout(() => finishLatexBoardDraw(draw, strokes), LATEX_BOARD_RECOGNIZING_FEEDBACK_MS);
}

async function finishLatexBoardDraw(draw, strokes) {
  const targetKind = draw.targetNodeId ? findNodeById(draw.targetNodeId)?.type || "object" : "math";
  const recognition = await recognizeLatexStrokesForBoardWithVariables(strokes, { targetKind, surface: "board" });
  const latex = homeTutorialFormulaLatexForDraw(draw) || latexForRecognizedBoardStrokes(recognition.latex);
  if (draw.homeTutorialFormula) draw.targetNodeId = "";
  dropLatexFormula(latex, draw, recognition);
  draw.preview?.classList.remove("recognizing");
  draw.preview?.classList.add("resolved");
  window.setTimeout(() => draw.preview?.remove(), 520);
}

function homeTutorialFormulaLatexForDraw(draw) {
  return draw?.homeTutorialFormula ? HOME_TUTORIAL_FORMULA_LATEX : "";
}

function latexForRecognizedBoardStrokes(recognized) {
  if (recognized === "?") return "?x";
  if (recognized && recognized !== "x") return recognized;
  return "?x=?y^2";
}

function cancelLatexBoardDraw() {
  latexDrawState.cancelBoardDraw();
  latexBoardPreview?.remove();
  latexBoardPreview = null;
}

function latexBoardTargetNodeId(event) {
  const nodeElement = document
    .elementsFromPoint(event.clientX, event.clientY)
    .map((item) => item.closest?.(".node"))
    .find((item) => item?.dataset?.nodeId);
  return nodeElement?.dataset?.nodeId || "";
}

function dropLatexFormula(latex, draw, recognition = null) {
  if (overwriteMathNumberWithLatexDraw(latex, draw, recognition)) return;
  const target = draw.targetNodeId ? findNodeById(draw.targetNodeId) : null;
  if (target && ["note", "frame", "text"].includes(target.type)) {
    appendLatexToNodeContent(target, latex);
    logToolUsage("latex-ocr", "commit", {
      status: "ok",
      targetId: target.id,
      targetKind: target.type,
      surface: "board",
      placement: "append",
      metrics: recognition?.summary?.metrics || latexStrokeMetrics(draw.strokes),
    });
    el.status.textContent = `Added LaTeX to #${target.id}`;
    return;
  }
  const bounds = pointsBounds(draw.strokes.flat(), 0);
  const size = mathNodeSize();
  addMathNode(latex, {
    point: {
      x: bounds.x + bounds.width / 2 - size.width / 2,
      y: bounds.y + bounds.height / 2 - size.height / 2,
    },
    width: size.width,
    height: size.height,
    keepTools: true,
  });
  logToolUsage("latex-ocr", "commit", {
    status: "ok",
    targetKind: "math",
    surface: "board",
    placement: "math-node",
    metrics: recognition?.summary?.metrics || latexStrokeMetrics(draw.strokes),
  });
  if (draw?.homeTutorialFormula) {
    window.setTimeout(() => {
      postHomeTutorialAction("draw-formula", { source: "latex-commit", latex: HOME_TUTORIAL_FORMULA_LATEX });
    }, 0);
  }
}

function overwriteMathNumberWithLatexDraw(latex, draw, recognition = null) {
  const nextNumber = normalizedEditableLatexNumber(latex);
  if (!nextNumber || !draw?.strokes?.length) return false;
  const target = mathNumberTokenForDraw(draw);
  if (!target) return false;
  const node = findNodeById(target.nodeId);
  if (!node || node.type !== "math" || isLockedByOther(node.id)) return false;
  const previousContent = node.content || "";
  const nextContent = globalThis.TOMCContentMath?.replaceEditableNumber?.(
    previousContent,
    target.numberIndex,
    nextNumber,
  ) || previousContent;
  if (!nextContent || nextContent === previousContent) return false;
  const op = applyBoardOperation({
    type: "object.content.update",
    objectId: node.id,
    previousContent,
    nextContent,
  });
  renderAfterBoardOperation(op);
  selectNode(node.id, { focusBoard: false, skipSourceSync: true });
  logToolUsage("latex-ocr", "overwrite-number", {
    status: "ok",
    targetId: node.id,
    targetKind: "math",
    surface: "board",
    placement: "math-number-token",
    metrics: recognition?.summary?.metrics || latexStrokeMetrics(draw.strokes),
  });
  el.status.textContent = `Updated number in #${node.id}`;
  return true;
}

function normalizedEditableLatexNumber(latex) {
  const value = String(latex || "").trim();
  return /^-?\d+(?:\.\d+)?$/.test(value) ? value : "";
}

function mathNumberTokenForDraw(draw) {
  const strokes = (draw?.strokes || []).filter((stroke) => stroke?.length);
  if (!strokes.length) return null;
  const drawRect = expandRect(pointsBounds(strokes.flat(), 0), 18);
  const targetNodeId = draw.targetNodeId || "";
  const candidates = [...document.querySelectorAll(".math-node .math-number-token")]
    .map((token) => mathNumberTokenCandidate(token, drawRect, targetNodeId))
    .filter(Boolean)
    .sort((a, b) => b.overlap - a.overlap || a.distance - b.distance);
  return candidates[0] || null;
}

function mathNumberTokenCandidate(token, drawRect, targetNodeId = "") {
  const nodeElement = token.closest?.(".node");
  const nodeId = nodeElement?.dataset?.nodeId || "";
  if (!nodeId || (targetNodeId && nodeId !== targetNodeId)) return null;
  const rect = clientRectToWorldRect(token.getBoundingClientRect());
  if (!rectsOverlap(drawRect, rect)) return null;
  const overlap = rectIntersectionArea(drawRect, rect);
  if (overlap <= 0) return null;
  const drawCenter = rectCenter(drawRect);
  const tokenCenter = rectCenter(rect);
  return {
    nodeId,
    numberIndex: Number(token.dataset.latexNumberIndex),
    overlap,
    distance: Math.hypot(drawCenter.x - tokenCenter.x, drawCenter.y - tokenCenter.y),
  };
}

function appendLatexToNodeContent(node, latex) {
  const formula = node.type === "text" ? `\\(${latex}\\)` : `$$\n${latex}\n$$`;
  let nextContent = "";
  if (node.type === "frame") {
    const parts = frameContentParts(node.content || "Frame");
    nextContent = frameContentWithBody(node.content || "Frame", appendMarkdownBlock(parts.body, formula));
  } else {
    nextContent = appendMarkdownBlock(node.content || "", formula);
  }
  const op = applyBoardOperation({
    type: "object.content.update",
    objectId: node.id,
    previousContent: node.content || "",
    nextContent,
  });
  renderAfterBoardOperation(op);
  selectNode(node.id, { focusBoard: false });
}

function appendMarkdownBlock(content, block) {
  const before = String(content || "").trimEnd();
  return before ? `${before}\n\n${block}` : block;
}

function timerMinutesFromInput() {
  const value = Number(el.timerMinutesInput?.value || 5);
  return Math.max(1, Math.min(180, Number.isFinite(value) ? value : 5));
}

function timerSecondsFromText(value) {
  return FacilitationTimerStateModule.secondsFromText(value);
}

function timerInputMinutesOrNull() {
  const raw = String(el.timerMinutesInput?.value || "").trim();
  if (!raw) return null;
  const value = Number(raw);
  if (!Number.isFinite(value)) return null;
  return Math.max(1, Math.min(180, value));
}

function isTimerDisplayEditing() {
  return document.activeElement === el.timerDisplay && el.timerDisplay?.getAttribute("contenteditable") !== "false";
}

function ensureTimerDoneAudio() {
  if (timerDoneAudio || typeof Audio === "undefined") return timerDoneAudio;
  timerDoneAudio = new Audio(TIMER_DONE_SOUND_SRC);
  timerDoneAudio.preload = "auto";
  return timerDoneAudio;
}

function playTimerDoneSoundOnce() {
  const audio = ensureTimerDoneAudio();
  if (!audio) return;
  try {
    audio.pause();
    audio.currentTime = 0;
    audio.play()?.catch(() => {});
  } catch {}
}

function setTimerAttention(active) {
  el.timerPanel?.classList.toggle("needs-attention", Boolean(active));
  el.stopTimerBtn?.classList.toggle("needs-attention", Boolean(active));
}

function applyTimerClearedFeedback() {
  setTimerAttention(false);
}

function handleTimerCompletedFeedback(result = null) {
  const completion = result || facilitationTimerState.complete({
    panelHidden: Boolean(el.timerPanel?.hidden),
  });
  const feedback = completion.feedback || {};
  if (feedback.revealPanel && el.timerPanel) el.timerPanel.hidden = false;
  setTimerAttention(feedback.attention);
  if (feedback.playSound) playTimerDoneSoundOnce();
}

function updateTimerMinutesInputValidity() {
  if (!el.timerMinutesInput && !el.timerDisplay) return;
  el.timerMinutesInput?.classList.toggle("invalid", timerInputMinutesOrNull() === null);
  if (el.timerDisplay) {
    el.timerDisplay.classList.toggle("invalid", timerSecondsFromText(el.timerDisplay.textContent) === null);
  }
}

function syncTimerMinutesInput(options = {}) {
  const minutes = timerInputMinutesOrNull();
  if (minutes === null) return null;
  el.timerMinutesInput?.classList.remove("invalid");
  if (options.commit && el.timerMinutesInput) el.timerMinutesInput.value = String(Math.round(minutes));
  if (facilitationTimerState.isRunning()) facilitationTimerState.rescheduleFromSeconds(Math.round(minutes * 60));
  updateTimerDisplay();
  return minutes;
}

function commitTimerDisplayInput(options = {}) {
  if (!el.timerDisplay) return timerMinutesFromInput();
  const seconds = timerSecondsFromText(el.timerDisplay.textContent);
  if (seconds === null) {
    el.timerDisplay.classList.add("invalid");
    updateTimerDisplay();
    return timerMinutesFromInput();
  }
  const minutes = Math.max(1, Math.min(180, seconds / 60));
  if (el.timerMinutesInput) {
    el.timerMinutesInput.value = String(roundFloat(minutes, 2));
    el.timerMinutesInput.classList.remove("invalid");
  }
  el.timerDisplay.classList.remove("invalid");
  el.timerDisplay.textContent = timerLabelFromSeconds(seconds);
  setEditableTextCaret(el.timerDisplay, el.timerDisplay.textContent.length);
  if (facilitationTimerState.isRunning() || options.restart) facilitationTimerState.rescheduleFromSeconds(seconds);
  updateTimerDisplay();
  return minutes;
}

function commitTimerMinutesInput() {
  if (!el.timerMinutesInput) return timerMinutesFromInput();
  const minutes = syncTimerMinutesInput({ commit: true }) ?? timerMinutesFromInput();
  el.timerMinutesInput.value = String(minutes);
  el.timerMinutesInput.classList.remove("invalid");
  return minutes;
}

function startFacilitationTimer(minutes = timerMinutesFromInput()) {
  const safeMinutes = Math.max(1, Math.min(180, Number(minutes) || 5));
  const clearFeedback = facilitationTimerState.clearCompletion();
  setTimerAttention(clearFeedback.attention);
  ensureTimerDoneAudio();
  el.timerDisplay?.blur?.();
  facilitationTimerState.start(safeMinutes, { onTick: updateTimerDisplay });
  updateTimerDisplay();
  el.status.textContent = `Timer started: ${safeMinutes} min`;
}

function stopFacilitationTimer() {
  facilitationTimerState.stop();
  applyTimerClearedFeedback();
  updateTimerDisplay();
  el.status.textContent = "Timer stopped";
}

function completeFacilitationTimer(result = null) {
  handleTimerCompletedFeedback(result);
  el.status.textContent = "Timer done";
}

function timerLabelFromSeconds(totalSeconds) {
  return FacilitationTimerStateModule.labelFromSeconds(totalSeconds);
}

function updateTimerDisplay() {
  if (!el.timerDisplay) return;
  const completion = facilitationTimerState.maybeComplete({
    panelHidden: Boolean(el.timerPanel?.hidden),
  });
  if (completion.status === "completed") completeFacilitationTimer(completion);
  const plan = timerDisplayPlan();
  if (plan.shouldWriteDisplay) el.timerDisplay.textContent = plan.label;
  syncTimerPinUi();
  el.timerPanel?.classList.toggle("running", plan.active);
  el.timerPanel?.classList.toggle("finished", plan.finished);
  syncTimerRunningUi(plan);
}

function copyOperationLog() {
  const logState = operationLogState.read();
  const text = JSON.stringify(logState.isErrors ? clientDiagnosticsState.logEntries() : operationHistoryState.logEntries(), null, 2);
  writeSystemClipboard(text);
  el.status.textContent = logState.copyStatus;
}

function clearOperationLog() {
  const logState = operationLogState.read();
  if (logState.isErrors) {
    clientDiagnosticsState.clearLog();
    renderOperationLog();
    el.status.textContent = logState.clearStatus;
    return;
  }
  operationHistoryState.clearLog();
  renderOperationLog();
  el.status.textContent = logState.clearStatus;
}

function showOperationDetails(opId) {
  const op = operationHistoryState.findLogEntry(opId);
  if (!op) return;
  writeSystemClipboard(JSON.stringify(op, null, 2));
  el.status.textContent = `Copied ${op.type}`;
}

function showClientErrorDetails(errorId) {
  const item = clientDiagnosticsState.findLogEntry(errorId);
  if (!item) return;
  writeSystemClipboard(JSON.stringify(item, null, 2));
  el.status.textContent = "Copied client error";
}

async function refreshClientErrorLog() {
  if (!projectApiIsAvailable() || !clientDiagnosticsState.beginLoad()) return;
  renderOperationLog();
  try {
    const query = new URLSearchParams({ limit: "120" });
    if (currentProjectId) query.set("projectId", currentProjectId);
    const data = await apiJson(`/api/client-errors?${query.toString()}`, { timeoutMs: 5000 });
    clientDiagnosticsState.finishLoad(Array.isArray(data.errors) ? data.errors : []);
  } catch {
    clientDiagnosticsState.failLoad();
    el.status.textContent = "Client errors unavailable";
  } finally {
    renderOperationLog();
  }
}

function clearHistory() {
  sourceHistoryState.clear();
  operationHistoryState.clearUndoRedo();
}

async function apiJson(path, options = {}) {
  const { timeoutMs = 9000, ...fetchOptions } = options;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(path, {
      ...fetchOptions,
      headers: {
        "content-type": "application/json",
        ...(fetchOptions.headers || {}),
      },
      signal: fetchOptions.signal || controller.signal,
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      const error = new Error(`${response.status} ${response.statusText}`);
      error.status = response.status;
      error.statusText = response.statusText;
      error.payload = payload;
      error.sessionExpired = Boolean(payload?.sessionExpired);
      throw error;
    }
    return payload;
  } finally {
    window.clearTimeout(timer);
  }
}

let uploadQuotaState = null;

function formatUploadQuotaBytes(bytes) {
  const mb = Math.max(0, Number(bytes) || 0) / (1024 * 1024);
  if (mb >= 10 || Number.isInteger(mb)) return `${Math.round(mb)} MB`;
  return `${mb.toFixed(1)} MB`;
}

function updateUploadQuotaUi(quota = uploadQuotaState) {
  uploadQuotaState = quota || null;
  if (el.uploadQuotaMeter) el.uploadQuotaMeter.hidden = true;
}

async function refreshUploadQuota(options = {}) {
  updateUploadQuotaUi(null);
  return null;
}

function uploadQuotaErrorMessage(error) {
  const payload = error?.payload || {};
  if (error?.status === 413 && payload.error === "asset_too_large") {
    return `Файл слишком большой. Максимум: ${formatUploadQuotaBytes(payload.maxBytes)}.`;
  }
  return "";
}

function projectApiIsAvailable() {
  return projectAvailabilityState.isProjectApiAvailable();
}

function projectIsLoading() {
  return projectAvailabilityState.isLoadingProject();
}

function currentBoardSession() {
  return boardSessionState.read();
}

function setBoardReadOnly(enabled) {
  const boardSession = boardSessionState.setReadOnly(enabled);
  document.body.classList.toggle("read-only", boardSession.readOnly);
  if (el.source) el.source.readOnly = boardSession.readOnly;
  [
    el.renderBtn,
    el.resetBtn,
    el.copySceneBtn,
    el.browserNewProjectBtn,
    el.browserNewFolderBtn,
    el.browserRenameProjectBtn,
    el.browserMoveProjectBtn,
    el.browserDuplicateProjectBtn,
    el.browserDeleteProjectBtn,
    el.browserCopyViewLinkBtn,
    el.browserCopyEditLinkBtn,
    el.shareInviteBtn,
    el.projectBrowserSubmitBtn,
  ].forEach((button) => {
    if (button) button.disabled = boardSession.readOnly;
  });
  if (boardSession.readOnly) {
    cancelBoardTools();
    releaseActiveLock();
    stopRealtime();
    setSaveStatus("View only");
  }
}

async function loadAccessSession() {
  try {
    return accessSessionState.setSession(await apiJson("/api/access/session", { timeoutMs: 5000 }));
  } catch {
    return accessSessionState.failSession();
  }
}

function handleExpiredAccessSession() {
  accessSessionState.setSession({ ok: false, authenticated: false, account: null, sessionExpired: true });
  projectAvailabilityState.markOffline();
  setBoardReadOnly(true);
  forceHideBoardLoader();
  if (window.location.pathname !== "/" || window.location.search || window.location.hash) {
    window.location.href = "/";
  }
}

async function loadProjectList() {
  const sharedId = shareIdFromUrl();
  const entryDecision = projectLoadPolicy.decideEntryRoute({ shareId: sharedId });
  if (entryDecision.action === "load-public-share") {
    const session = await loadAccessSession();
    if (session?.sessionExpired) {
      handleExpiredAccessSession();
      return;
    }
    await loadPublicSharedProject(entryDecision.shareId);
    return;
  }
  await loadAccessSession();
  const index = await apiJson(projectLoadPolicy.privateIndexPath());
  const loadDecision = projectLoadPolicy.normalizePrivateIndex({
    index,
    requestedProjectId: projectIdFromUrl(),
  });
  projectAvailabilityState.setProjectApiAvailable(true);
  boardSessionState.setPrivateProject({ projectId: loadDecision.currentProjectId });
  setBoardReadOnly(false);
  folders = loadDecision.folders;
  projects = loadDecision.projects;
  renderProjectSelect();
  startProjectPolling();
  if (currentProjectId) await loadProject(currentProjectId, { saveCurrent: false });
}

function projectIdFromUrl() {
  try {
    return new URL(window.location.href).searchParams.get("project") || "";
  } catch {
    return "";
  }
}

function shareIdFromUrl() {
  try {
    const params = new URL(window.location.href).searchParams;
    return params.get("board") || params.get("share") || "";
  } catch {
    return "";
  }
}

function projectAccessToken(project, mode = "view") {
  return shareDialogPolicy.accessToken(project, mode);
}

function projectAccessLinkUrl(projectId, mode = "view") {
  if (!projectId) return "";
  const project = projects.find((item) => item.id === projectId);
  return shareDialogPolicy.accessLinkUrl({
    project,
    projectId,
    mode,
    origin: window.location.origin,
    pathname: window.location.pathname,
  });
}

function projectLinkUrl(projectId) {
  return projectAccessLinkUrl(projectId, "view");
}

function updateProjectUrl(projectId) {
  if (!projectId || !window.history?.replaceState) return;
  const next = projectLinkUrl(projectId);
  if (next && next !== window.location.href) window.history.replaceState(null, "", next);
}

async function loadProject(id, options = {}) {
  if (!id) return;
  if (boardReadOnly) return;
  showBoardLoader();
  try {
    if (options.saveCurrent !== false) await saveProjectNow();
    projectAutosaveState.clear();
    releaseActiveLock();
    stopRealtime();
    projectAvailabilityState.beginLoading();
    const project = await apiJson(projectLoadPolicy.privateProjectPath(id));
    const loadDecision = projectLoadPolicy.normalizePrivateProject({ project, sampleSource });
    boardSessionState.setPrivateProject({ projectId: loadDecision.currentProjectId, readOnly: false });
    upsertProject(loadDecision.project);
    rememberRecentProject(loadDecision.project.id, { template: loadDecision.project.template });
    if (options.updateUrl !== false) updateProjectUrl(loadDecision.project.id);
    initialSource = loadDecision.initialSource;
    projectSaveState.markSaved(initialSource, loadDecision.remoteUpdatedAt);
    setSourceValue(initialSource, { history: false });
    clearHistory();
    syncBoardSelectionGlobals(boardSelectionState.clear());
    renderProjectSelect();
    setSaveStatus(loadDecision.saveStatus);
    render();
    if (loadDecision.shouldStartRealtime) startRealtime();
  } finally {
    projectAvailabilityState.finishLoading();
    hideBoardLoaderSoon();
  }
}

async function loadPublicSharedProject(shareId) {
  showBoardLoader();
  projectAutosaveState.clear();
  let data = null;
  try {
    data = await apiJson(projectLoadPolicy.publicProjectPath(shareId));
  } catch (error) {
    const errorDecision = projectLoadPolicy.decidePublicProjectLoadError({ error });
    if (errorDecision.action === "session-expired") {
      handleExpiredAccessSession();
      return;
    }
    throw error;
  }
  const loadDecision = projectLoadPolicy.normalizePublicProject({ data, shareId, sampleSource });
  if (loadDecision.action === "session-expired") {
    handleExpiredAccessSession();
    return;
  }
  const project = loadDecision.project;
  projectAvailabilityState.setProjectApiAvailable(true);
  boardSessionState.setPublicProject({
    projectId: loadDecision.currentProjectId,
    shareId,
    readOnly: loadDecision.readOnly,
  });
  setBoardReadOnly(loadDecision.readOnly);
  folders = loadDecision.folders;
  projects = loadDecision.projects;
  initialSource = loadDecision.initialSource;
  projectSaveState.markSaved(initialSource, loadDecision.remoteUpdatedAt);
  setSourceValue(initialSource, { history: false });
  clearHistory();
  syncBoardSelectionGlobals(boardSelectionState.clear());
  renderProjectSelect();
  setSaveStatus(loadDecision.saveStatus);
  render();
  if (loadDecision.shouldStartRealtime) startRealtime();
  hideBoardLoaderSoon();
}

function recentProjectIds() {
  try {
    const ids = JSON.parse(localStorage.getItem(recentProjectsStorageKey) || "[]");
    return Array.isArray(ids) ? ids.filter((id) => typeof id === "string" && id.trim()).slice(0, 10) : [];
  } catch {
    return [];
  }
}

function rememberRecentProject(projectId, options = {}) {
  if (!projectId || options.template) return;
  const ids = recentProjectIds().filter((id) => id !== projectId);
  ids.unshift(projectId);
  localStorage.setItem(recentProjectsStorageKey, JSON.stringify(ids.slice(0, 10)));
}

function loadVoteState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(voteStorageKey) || "{}");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function saveVoteState() {
  localStorage.setItem(voteStorageKey, JSON.stringify(voteState.readVotes()));
}

function voteProjectKey() {
  return currentProjectId || "local";
}

function projectVotes() {
  return voteState.projectVotes(voteProjectKey());
}

function votersForObject(objectId) {
  return voteState.votersForObject(voteProjectKey(), objectId);
}

function voteCountForObject(objectId) {
  return voteState.voteCountForObject(voteProjectKey(), objectId);
}

function userHasVotedForObject(objectId) {
  return voteState.userHasVotedForObject(voteProjectKey(), objectId, client.id);
}

function toggleVotingMode() {
  const mode = voteState.toggleMode();
  syncVotingModeUi();
  el.gameMenu.hidden = true;
  el.status.textContent = mode.votingMode ? "Vote mode: click objects" : "Vote mode off";
}

function syncVotingModeUi() {
  const votingMode = voteState.isVotingMode();
  document.body.classList.toggle("voting-mode", votingMode);
  el.voteModeBtn?.classList.toggle("active", votingMode);
  el.voteModeBtn?.setAttribute("aria-pressed", votingMode ? "true" : "false");
}

function toggleObjectVote(objectId) {
  if (!objectId) return false;
  const voteResult = voteState.toggleObjectVote({
    projectKey: voteProjectKey(),
    objectId,
    voterId: client.id,
  });
  if (!voteResult.changed) return false;
  saveVoteState();
  render({ fit: false });
  selectNode(objectId, { focusBoard: false, skipSourceSync: true });
  const count = voteResult.count;
  el.status.textContent = count
    ? `#${objectId}: ${count} vote${count === 1 ? "" : "s"}`
    : `Removed vote from #${objectId}`;
  return true;
}

function handleObjectVotePointer(event, objectId) {
  if (!voteState.isVotingMode() || !objectId) return false;
  if (event.target.closest?.("a, button, input, textarea, select, [contenteditable='true'], .object-link-badge, .media-link-badge, .table-fill-handle, .table-track-handle, .table-edge-tab, .table-display-toggle")) return false;
  event.preventDefault();
  event.stopPropagation();
  toggleObjectVote(objectId);
  clickSuppressionState.suppressNodeAndViewportClick();
  return true;
}

function renderVoteBadge(node) {
  if (!node?.id || node.type === "origin") return "";
  const count = voteCountForObject(node.id);
  if (!count) return "";
  const active = userHasVotedForObject(node.id) ? " active" : "";
  return `<div class="object-vote-badge${active}" title="${count} vote${count === 1 ? "" : "s"}" aria-hidden="true"><span class="vote-mark"></span><span>${count}</span></div>`;
}

function renderProjectSelect() {
  renderProjectBrowser();
}

function renderProjectBrowser() {
  const browserState = projectBrowserState.read();
  const current = currentProject();
  const currentActions = projectBrowserPolicy.currentActions({
    projectApiAvailable: projectApiIsAvailable(),
    projects,
    currentProject: current,
    boardReadOnly,
    currentShareId,
    accountAuthenticated: accessSessionState.isAuthenticated(),
  });
  if (el.projectBrowserCurrentName) el.projectBrowserCurrentName.textContent = current?.name || "Local board";
  if (el.projectBrowserCurrentFolder) el.projectBrowserCurrentFolder.textContent = current ? projectFolderName(current) : "Local";
  if (el.browserRenameProjectBtn) el.browserRenameProjectBtn.disabled = !currentActions.rename;
  if (el.browserMoveProjectBtn) el.browserMoveProjectBtn.disabled = !currentActions.move;
  if (el.browserDeleteProjectBtn) el.browserDeleteProjectBtn.disabled = !currentActions.delete;
  if (el.browserDuplicateProjectBtn) el.browserDuplicateProjectBtn.disabled = !currentActions.duplicate;
  if (el.browserCopyViewLinkBtn) el.browserCopyViewLinkBtn.disabled = !currentActions.copyViewLink;
  if (el.browserCopyEditLinkBtn) el.browserCopyEditLinkBtn.disabled = !currentActions.copyEditLink;
  if (el.browserNewProjectBtn) el.browserNewProjectBtn.disabled = !currentActions.newProject;
  if (el.browserNewFolderBtn) el.browserNewFolderBtn.disabled = !currentActions.newFolder;
  if (!el.projectBrowserList) return;
  if (!projectApiIsAvailable()) {
    if (el.projectFolderList) el.projectFolderList.innerHTML = "";
    el.projectBrowserList.innerHTML = `<div class="project-browser-empty">Local mode</div>`;
    return;
  }
  renderProjectFolderList();
  const query = browserState.query.trim();
  const groups = projectBrowserPolicy.visibleGroups({
    projects,
    folders,
    activeFolderId: browserState.activeFolderId,
    query,
    recentProjectIds: recentProjectIds(),
  });
  if (!groups.length) {
    el.projectBrowserList.innerHTML = projectBrowserEmptyHtml(query);
    return;
  }
  el.projectBrowserList.innerHTML = groups
    .map((group) => `
      <section class="project-folder-group">
        <header>
          <span>${escapeHtml(group.folder.name)}</span>
          <small>${group.projects.length}</small>
        </header>
        <div class="project-card-list">
          ${group.projects.map(projectBrowserItemHtml).join("")}
        </div>
      </section>
    `)
    .join("");
}

function projectBrowserEmptyHtml(query = "") {
  const empty = projectBrowserPolicy.emptyState({
    query,
    activeFolderId: projectBrowserState.read().activeFolderId,
    folders,
  });
  const action = empty.action === "clear-search"
    ? `<button type="button" data-project-empty-action="clear-search">Clear search</button>`
    : empty.action === "new-board"
      ? `<button type="button" data-project-empty-action="new-board">New board</button>`
      : "";
  return `
    <div class="project-browser-empty">
      <strong>${escapeHtml(empty.title)}</strong>
      <span>${escapeHtml(empty.detail)}</span>
      ${action}
    </div>
  `;
}

function renderProjectFolderList() {
  if (!el.projectFolderList) return;
  const rows = projectBrowserPolicy.folderRows({
    projects,
    folders,
    activeFolderId: projectBrowserState.read().activeFolderId,
    recentProjectIds: recentProjectIds(),
  });
  el.projectFolderList.innerHTML = rows.map(projectFolderItemHtml).join("");
}

function projectFolderItemHtml(row) {
  const folderId = row.id || "workspace";
  const filterOnly = folderId === "all" || folderId === "recent";
  return `
    <div class="project-folder-row${row.active ? " active" : ""}" data-folder-id="${escapeAttr(folderId)}"${filterOnly ? "" : ` data-folder-drop="${row.dropEnabled ? "true" : "false"}"`}>
      <button class="project-folder-filter" type="button" data-folder-action="filter">
        <span>${escapeHtml(row.name || folderId)}</span>
        <small>${row.count}</small>
      </button>
      ${filterOnly ? "" : `
        <button class="project-folder-rename" type="button" data-folder-action="rename" title="Rename folder" ${row.renameEnabled ? "" : "disabled"}>Rename</button>
        <button class="project-folder-delete" type="button" data-folder-action="delete" title="Delete folder" ${row.deleteEnabled ? "" : "disabled"}>Delete</button>
      `}
    </div>
  `;
}

function projectFolderName(project) {
  return projectBrowserPolicy.folderName({ project, folders });
}

function projectBrowserItemHtml(project) {
  const active = project.id === currentProjectId;
  const template = Boolean(project.template);
  const rowState = projectBrowserPolicy.rowState({
    projectApiAvailable: projectApiIsAvailable(),
    projects,
    project,
    boardReadOnly,
    currentShareId,
    accountAuthenticated: accessSessionState.isAuthenticated(),
  });
  const updated = formatProjectTimestamp(project.updatedAt || project.createdAt);
  const preview = projectPreviewHtml(project.preview);
  return `
    <article class="project-browser-item${active ? " active" : ""}${template ? " template" : ""}" data-project-id="${escapeAttr(project.id)}" draggable="${rowState.draggable ? "true" : "false"}">
      <button class="project-browser-open" type="button" data-project-action="open">
        ${preview}
        <span class="project-browser-item-copy">
          <span class="project-browser-item-name">${escapeHtml(project.name || project.id)}</span>
          <span class="project-browser-item-meta">${escapeHtml(projectFolderName(project))} - ${escapeHtml(updated)}${template ? " - Template" : ""}</span>
          ${projectPreviewStatsHtml(project.preview)}
        </span>
      </button>
      <div class="project-browser-item-actions">
        <button type="button" data-project-action="rename" title="Rename" ${rowState.actions.rename ? "" : "disabled"}>Rename</button>
        <button type="button" data-project-action="copy" title="Copy" ${rowState.actions.duplicate ? "" : "disabled"}>Copy</button>
        <button type="button" data-project-action="copy-view-link" title="Copy view link" ${rowState.actions.copyViewLink ? "" : "disabled"}>View link</button>
        <button type="button" data-project-action="copy-edit-link" title="Copy edit link" ${rowState.actions.copyEditLink ? "" : "disabled"}>Edit link</button>
        <button type="button" data-project-action="move" title="Move" ${rowState.actions.move ? "" : "disabled"}>Move</button>
        <button type="button" data-project-action="delete" title="Delete" ${rowState.actions.delete ? "" : "disabled"}>Delete</button>
      </div>
    </article>
  `;
}

function projectPreviewHtml(preview) {
  const items = Array.isArray(preview?.items) ? preview.items : [];
  const nodes = items.length
    ? items.map((item) => {
        const type = String(item.type || "node").replace(/[^\w-]/g, "");
        const left = clamp01(Number(item.x || 0)) * 100;
        const top = clamp01(Number(item.y || 0)) * 100;
        const width = Math.max(8, Math.min(72, clamp01(Number(item.width || 0.2)) * 100));
        const height = Math.max(7, Math.min(68, clamp01(Number(item.height || 0.14)) * 100));
        return `<span class="project-preview-node ${escapeAttr(type)}" style="left:${left}%;top:${top}%;width:${width}%;height:${height}%"></span>`;
      }).join("")
    : `<span class="project-preview-empty-mark"></span>`;
  return `<span class="project-preview" aria-hidden="true">${nodes}</span>`;
}

function projectPreviewStatsHtml(preview) {
  const counts = preview?.counts || {};
  const chips = ["note", "table", "media", "shape", "text", "frame"]
    .map((type) => {
      const count = Number(counts[type] || 0);
      return count > 0 ? `<span>${escapeHtml(type)} ${count}</span>` : "";
    })
    .filter(Boolean)
    .slice(0, 4);
  if (!chips.length) return `<span class="project-browser-item-stats">Empty board</span>`;
  return `<span class="project-browser-item-stats">${chips.join("")}</span>`;
}

function formatProjectTimestamp(value) {
  const time = Number(value || 0);
  if (!Number.isFinite(time) || time <= 0) return "No date";
  const date = new Date(time < 1000000000000 ? time * 1000 : time);
  if (Number.isNaN(date.getTime())) return "No date";
  return date.toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function openProjectBrowser() {
  if (!el.projectBrowser) return;
  renderProjectBrowser();
  el.projectBrowser.hidden = false;
  requestAnimationFrame(() => el.projectSearchInput?.focus({ preventScroll: true }));
}

function closeProjectBrowser() {
  closeProjectBrowserForm();
  if (el.projectBrowser) el.projectBrowser.hidden = true;
}

async function openProjectFromBrowser(projectId) {
  if (!projectId || projectId === currentProjectId) {
    closeProjectBrowser();
    return;
  }
  await loadProject(projectId);
  closeProjectBrowser();
}

function projectBrowserNewProjectFolderId() {
  return projectBrowserPolicy.newProjectFolderId({
    activeFolderId: projectBrowserState.read().activeFolderId,
    folders,
    fallbackFolderId: currentTargetFolderId(),
  });
}

function editableProjectFolders() {
  return projectBrowserPolicy.orderedFolders({ folders }).filter((folder) => folder.id !== "templates");
}

function openProjectBrowserForm(config) {
  if (!el.projectBrowserForm) return;
  const dialog = projectBrowserState.openDialog(config);
  const mode = dialog?.mode || "";
  const project = projects.find((item) => item.id === dialog?.projectId);
  const folder = folders.find((item) => item.id === dialog?.folderId);
  const folderProjectCount = projects.filter((item) => (item.folderId || "workspace") === dialog?.folderId).length;
  const plan = projectBrowserPolicy.formPlan({
    mode,
    project,
    projectId: dialog?.projectId,
    folder,
    folderId: dialog?.folderId,
    folderProjectCount,
    currentTargetFolderId: currentTargetFolderId(),
    defaultFolderId: defaultFolderId(),
  });
  if (el.projectBrowserFormTitle) {
    el.projectBrowserFormTitle.textContent = plan.title;
  }
  if (el.projectBrowserNameField) el.projectBrowserNameField.hidden = !plan.needsName;
  if (el.projectBrowserFolderField) el.projectBrowserFolderField.hidden = !plan.needsFolder;
  if (el.projectBrowserNameInput) {
    el.projectBrowserNameInput.value = plan.nameValue;
  }
  if (el.projectBrowserFolderInput) {
    el.projectBrowserFolderInput.innerHTML = editableProjectFolders()
      .map((item) => `<option value="${escapeAttr(item.id)}">${escapeHtml(item.name)}</option>`)
      .join("");
    el.projectBrowserFolderInput.value = plan.folderValue;
  }
  if (el.projectBrowserFormMessage) {
    el.projectBrowserFormMessage.textContent = plan.message;
  }
  if (el.projectBrowserSubmitBtn) {
    el.projectBrowserSubmitBtn.textContent = plan.submitLabel;
    el.projectBrowserSubmitBtn.classList.toggle("danger", plan.danger);
  }
  el.projectBrowserForm.hidden = false;
  requestAnimationFrame(() => {
    if (plan.focusTarget === "name") el.projectBrowserNameInput?.focus({ preventScroll: true });
    else if (plan.focusTarget === "folder") el.projectBrowserFolderInput?.focus({ preventScroll: true });
    else el.projectBrowserSubmitBtn?.focus({ preventScroll: true });
    if (plan.selectName) el.projectBrowserNameInput?.select();
  });
}

function closeProjectBrowserForm() {
  projectBrowserState.closeDialog();
  if (el.projectBrowserForm) el.projectBrowserForm.hidden = true;
}

async function submitProjectBrowserForm() {
  const dialog = projectBrowserState.read().dialog;
  if (!dialog) return;
  const name = el.projectBrowserNameInput?.value?.trim() || "";
  const folderId = el.projectBrowserFolderInput?.value || defaultFolderId();
  const mode = dialog.mode;
  const plan = projectBrowserPolicy.submitPlan({ mode, name, folderId, defaultFolderId: defaultFolderId() });
  if (!plan.ok) {
    if (el.projectBrowserFormMessage) el.projectBrowserFormMessage.textContent = plan.error;
    return;
  }
  if (mode === "new-project") await createProjectFromBrowser(name, folderId);
  else if (mode === "new-folder") await createFolderFromBrowser(name);
  else if (mode === "rename-project") await renameProjectInline(dialog.projectId, name);
  else if (mode === "rename-folder") await renameFolderInline(dialog.folderId, name);
  else if (mode === "move-project") await moveProjectToFolder(dialog.projectId, folderId);
  else if (mode === "duplicate-project") await duplicateProjectInline(dialog.projectId, name, folderId);
  else if (mode === "delete-project") await deleteProjectInline(dialog.projectId);
  else if (mode === "delete-folder") await deleteFolderInline(dialog.folderId);
  closeProjectBrowserForm();
}

async function createProjectFromBrowser(name, folderId) {
  const project = await apiJson("/api/projects", {
    method: "POST",
    body: JSON.stringify({ name, source: sampleSource, folderId }),
  });
  upsertProject(project);
  await loadProject(project.id, { saveCurrent: false });
  setSaveStatus("Created");
}

async function createFolderFromBrowser(name) {
  const folder = await apiJson("/api/folders", {
    method: "POST",
    body: JSON.stringify({ name }),
  });
  upsertFolder(folder);
  projectBrowserState.setActiveFolder(folder.id);
  renderProjectSelect();
  setSaveStatus("Folder created");
}

async function renameProjectInline(projectId, name) {
  if (!projectId) return;
  const project = await apiJson(`/api/projects/${encodeURIComponent(projectId)}`, {
    method: "PUT",
    body: JSON.stringify({ name }),
  });
  upsertProject(project);
  renderProjectSelect();
  setSaveStatus("Saved");
}

async function renameFolderInline(folderId, name) {
  if (!folderId) return;
  const folder = await apiJson(`/api/folders/${encodeURIComponent(folderId)}`, {
    method: "PUT",
    body: JSON.stringify({ name }),
  });
  upsertFolder(folder);
  renderProjectSelect();
  setSaveStatus("Folder renamed");
}

async function moveProjectToFolder(projectId, folderId) {
  if (!projectId || !folderId) return;
  if (folderId === "templates") return;
  const projectSummary = projects.find((project) => project.id === projectId);
  if (!projectSummary || projectSummary.template) return;
  const project = await apiJson(`/api/projects/${encodeURIComponent(projectId)}`, {
    method: "PUT",
    body: JSON.stringify({ folderId }),
  });
  upsertProject(project);
  renderProjectSelect();
  setSaveStatus("Moved");
}

async function copyTextToClipboard(text) {
  if (!text) return false;
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  const input = document.createElement("textarea");
  input.value = text;
  input.setAttribute("readonly", "");
  input.style.position = "fixed";
  input.style.left = "-9999px";
  document.body.appendChild(input);
  input.select();
  const copied = document.execCommand?.("copy") ?? false;
  input.remove();
  return Boolean(copied);
}

async function copyProjectAccessLink(projectId, mode = "view") {
  openShareDialog(projectId, mode);
}

function shareDialogProject() {
  const dialogState = shareDialogState.read();
  return projects.find((project) => project.id === dialogState.projectId) || currentProject();
}

function shareModeAvailable(project, mode) {
  return shareDialogPolicy.isModeAvailable({ project, mode, boardReadOnly });
}

function syncShareDialog() {
  if (!el.shareDialog || el.shareDialog.hidden) return;
  const project = shareDialogProject();
  if (!project) return;
  const state = shareDialogPolicy.describeState({
    project,
    requestedMode: shareDialogState.read().mode,
    boardReadOnly,
    origin: window.location.origin,
    pathname: window.location.pathname,
  });
  const dialogState = shareDialogState.setResolvedMode(state.mode);
  if (el.shareBoardName) el.shareBoardName.textContent = state.boardName;
  if (el.shareCanViewBtn) {
    el.shareCanViewBtn.classList.toggle("active", dialogState.mode === "view");
    el.shareCanViewBtn.setAttribute("aria-pressed", dialogState.mode === "view" ? "true" : "false");
    el.shareCanViewBtn.disabled = !state.canView;
  }
  if (el.shareCanEditBtn) {
    el.shareCanEditBtn.classList.toggle("active", dialogState.mode === "edit");
    el.shareCanEditBtn.setAttribute("aria-pressed", dialogState.mode === "edit" ? "true" : "false");
    el.shareCanEditBtn.disabled = !state.canEdit;
  }
  if (el.shareLinkInput) el.shareLinkInput.value = state.link || "";
  if (el.copyShareLinkBtn) el.copyShareLinkBtn.disabled = !state.link;
  if (el.shareDialogMessage) {
    el.shareDialogMessage.textContent = dialogState.messagePersistent ? dialogState.message : state.message;
  }
}

function openShareDialog(projectId = currentProjectId, mode = "view") {
  const project = projects.find((item) => item.id === projectId) || currentProject();
  if (!project || !el.shareDialog) return;
  const requestedMode = shareDialogPolicy.normalizeMode({ project, requestedMode: mode, boardReadOnly });
  shareDialogState.open({ projectId: project.id, mode: requestedMode });
  el.shareDialog.hidden = false;
  if (el.shareDialogMessage) el.shareDialogMessage.textContent = "";
  syncShareDialog();
  requestAnimationFrame(() => {
    el.shareLinkInput?.focus({ preventScroll: true });
    el.shareLinkInput?.select();
  });
}

function closeShareDialog() {
  if (el.shareDialog) el.shareDialog.hidden = true;
  shareDialogState.close();
  if (el.shareDialogMessage) el.shareDialogMessage.textContent = "";
}

function setShareMode(mode) {
  const resolvedMode = shareDialogPolicy.normalizeMode({
    project: shareDialogProject(),
    requestedMode: mode,
    boardReadOnly,
  });
  shareDialogState.selectMode(resolvedMode);
  if (el.shareDialogMessage) el.shareDialogMessage.textContent = "";
  syncShareDialog();
  requestAnimationFrame(() => el.shareLinkInput?.select());
}

async function copyShareDialogLink() {
  const link = el.shareLinkInput?.value || "";
  if (!link) return;
  try {
    await copyTextToClipboard(link);
    const state = shareDialogState.setMessage("Link copied", { persistent: true });
    if (el.shareDialogMessage) el.shareDialogMessage.textContent = state.message;
    setSaveStatus(shareDialogPolicy.copyStatus(state.mode));
  } catch {
    el.shareLinkInput?.focus({ preventScroll: true });
    el.shareLinkInput?.select();
    const state = shareDialogState.setMessage("Copy failed", { persistent: true });
    if (el.shareDialogMessage) el.shareDialogMessage.textContent = state.message;
    setSaveStatus("Copy failed");
  }
}

async function duplicateProjectInline(projectId, name, folderId) {
  if (!projectId) return;
  if (projectId === currentProjectId) await saveProjectNow();
  const project = await apiJson(`/api/projects/${encodeURIComponent(projectId)}/duplicate`, {
    method: "POST",
    body: JSON.stringify({ name, folderId }),
  });
  upsertProject(project);
  await loadProject(project.id, { saveCurrent: false });
  setSaveStatus("Copied");
}

async function deleteProjectInline(projectId) {
  if (!projectId) return;
  const deletingCurrent = projectId === currentProjectId;
  const index = await apiJson(`/api/projects/${encodeURIComponent(projectId)}`, { method: "DELETE" });
  folders = index.folders || folders;
  projects = index.projects || [];
  currentProjectId = index.currentId || projects[0]?.id || null;
  renderProjectSelect();
  if (deletingCurrent && currentProjectId) await loadProject(currentProjectId, { saveCurrent: false });
  else renderProjectBrowser();
  setSaveStatus("Deleted");
}

async function deleteFolderInline(folderId) {
  if (!folderId || folderId === "workspace" || folderId === "templates") return;
  const folder = folders.find((item) => item.id === folderId);
  if (!folder || folder.system) return;
  const index = await apiJson(`/api/folders/${encodeURIComponent(folderId)}`, { method: "DELETE" });
  folders = index.folders || [];
  projects = index.projects || [];
  currentProjectId = index.currentId || currentProjectId;
  projectBrowserState.clearActiveFolderIf(folderId, "workspace");
  renderProjectSelect();
  renderProjectBrowser();
  const moved = Number(index.movedProjects || 0);
  setSaveStatus(moved ? `Folder deleted, ${moved} board${moved === 1 ? "" : "s"} moved` : "Folder deleted");
}

function upsertProject(project) {
  const index = projects.findIndex((item) => item.id === project.id);
  const summary = {
    id: project.id,
    name: project.name,
    folderId: project.folderId || "workspace",
    template: Boolean(project.template),
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
    preview: project.preview,
  };
  if (index >= 0) projects[index] = { ...projects[index], ...summary };
  else projects.push(summary);
}

function upsertFolder(folder) {
  const index = folders.findIndex((item) => item.id === folder.id);
  if (index >= 0) folders[index] = { ...folders[index], ...folder };
  else folders.push(folder);
}

function currentProject() {
  return projects.find((project) => project.id === currentProjectId) || null;
}

function tomcExportFileName() {
  const project = currentProject();
  return TomcFileFormatModule.exportFileName(project?.name || project?.id || "board");
}

function downloadTextFile(fileName, text, type = TomcFileFormatModule.contentType) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function exportCurrentProjectTomc() {
  const active = document.activeElement;
  if (active?.matches?.(".note-content[contenteditable='true'], .text-content[contenteditable='true'], .shape-label[contenteditable='true'], .table-cell[contenteditable='true']")) {
    active.blur();
  }
  if (projectApiIsAvailable() && currentProjectId && !currentProject()?.template) {
    await saveProjectNow();
  }
  const project = currentProject();
  const fileName = tomcExportFileName();
  const source = TomcFileFormatModule.ensureTomcDocument(el.source.value || "", {
    title: project?.name || project?.id || "Untitled board",
  });
  downloadTextFile(fileName, source, TomcFileFormatModule.contentType);
  el.status.textContent = `Exported ${fileName}`;
}

function defaultFolderId() {
  return folders.find((folder) => folder.id === "workspace")?.id || folders[0]?.id || "workspace";
}

function currentTargetFolderId() {
  const project = currentProject();
  if (!project || project.template || project.folderId === "templates") return defaultFolderId();
  return project.folderId || defaultFolderId();
}

function scheduleProjectSave() {
  const project = currentProject();
  const boardSession = currentBoardSession();
  const decision = projectSavePolicy.decideSchedule({
    loadingProject: projectIsLoading(),
    hasSourceElement: Boolean(el.source),
    boardReadOnly: boardSession.readOnly,
    isTemplate: Boolean(project?.template),
    projectApiAvailable: projectApiIsAvailable(),
    currentProjectId: boardSession.projectId,
    isSaved: projectSaveState.isSaved(el.source?.value || ""),
  });
  if (decision.action === "ignore") return;
  if (decision.action === "status") {
    setSaveStatus(decision.status);
    return;
  }
  if (decision.action === "local-draft") {
    saveLocalDraft();
    return;
  }
  setSaveStatus(decision.status);
  projectAutosaveState.schedule(() => {
    saveProjectNow();
  }, decision.delayMs);
}

async function saveProjectNow() {
  projectAutosaveState.clear();
  const project = currentProject();
  const boardSession = currentBoardSession();
  const startDecision = projectSavePolicy.decideStart({
    boardReadOnly: boardSession.readOnly,
    loadingProject: projectIsLoading(),
    projectApiAvailable: projectApiIsAvailable(),
    currentProjectId: boardSession.projectId,
    isTemplate: Boolean(project?.template),
    operationInFlight: operationSyncState.hasInFlight(),
  });
  if (startDecision.action === "block") {
    setSaveStatus(startDecision.status);
    return;
  }
  if (startDecision.action === "ignore") return;
  if (startDecision.action === "defer") {
    projectSaveState.requestSaveAgain();
    if (startDecision.status) setSaveStatus(startDecision.status);
    return;
  }
  const beginDecision = projectSavePolicy.decideBeginResult({
    beginSaveAccepted: projectSaveState.beginSave(),
    isSaved: projectSaveState.isSaved(el.source.value),
  });
  if (beginDecision.action === "defer") {
    projectSaveState.requestSaveAgain();
    return;
  }
  if (beginDecision.action === "finish-saved") {
    setSaveStatus(beginDecision.status);
    projectSaveState.finishSave(el.source.value);
    return;
  }
  const source = el.source.value;
  try {
    const savePath = projectSavePolicy.savePath({ shareId: boardSession.shareId, currentProjectId: boardSession.projectId });
    const data = await apiJson(savePath, {
      method: "PUT",
      body: JSON.stringify({ source, clientId: client.id }),
    });
    const project = data.project || data;
    const successDecision = projectSavePolicy.decideSuccess({
      project,
      fallbackRemoteUpdatedAt: projectSaveState.remoteUpdatedAt(),
    });
    upsertProject(project);
    projectSaveState.markSaved(source, successDecision.remoteUpdatedAt);
    renderProjectSelect();
    setSaveStatus(successDecision.status);
  } catch {
    const failureDecision = projectSavePolicy.decideFailure();
    setSaveStatus(failureDecision.status);
  } finally {
    if (projectSaveState.finishSave(el.source.value)) {
      scheduleProjectSave();
    }
  }
}

function queueRealtimeOperationSync(op) {
  const project = currentProject();
  const boardSession = currentBoardSession();
  const syncDecision = realtimeOperationSyncPolicy.decideQueue({
    boardReadOnly: boardSession.readOnly,
    remoteApplying: projectMutationState.isRemoteApplying(),
    loadingProject: projectIsLoading(),
    projectApiAvailable: projectApiIsAvailable(),
    currentProjectId: boardSession.projectId,
    isTemplate: Boolean(project?.template),
  });
  if (syncDecision.action !== "enqueue") return;
  const projectId = boardSession.projectId;
  const source = el.source.value;
  setSaveStatus(syncDecision.status);
  operationSyncState.enqueue(
    () => syncRealtimeOperation(op, source, projectId),
    {
      onDrain: () => {
        if (projectSaveState.consumeDeferredSave(el.source.value)) {
          scheduleProjectSave();
        }
      },
    },
  );
}

function scheduleRealtimeNoteContentStream(objectId, nextContent) {
  const streamDecision = projectMutationState.localObjectStreamDecision({
    objectId,
    projectLoading: projectIsLoading(),
  });
  if (streamDecision.action !== "stream") return;
  noteContentStreamState.schedule(objectId, nextContent);
}

function flushRealtimeNoteContentStream(objectId) {
  noteContentStreamState.flush(objectId);
}

async function syncRealtimeOperation(op, source, projectId, retryCount = 0) {
  const boardSession = currentBoardSession();
  const liveSource = boardSession.projectId === projectId ? el.source.value : source;
  const response = await fetch("/api/realtime/operation", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(realtimeOperationTransportPolicy.buildPayload({
      projectId,
      clientId: client.id,
      operation: op,
      source: liveSource,
      baseUpdatedAt: projectSaveState.remoteUpdatedAt(),
      shareId: boardSession.shareId,
    })),
  });
  const data = await response.json().catch(() => ({}));
  const responseDecision = realtimeOperationTransportPolicy.decideResponse({
    ok: response.ok,
    status: response.status,
    statusText: response.statusText,
    data,
    retryCount,
    currentProjectId: boardSession.projectId,
    projectId,
    currentSource: el.source.value,
    liveSource,
    remoteUpdatedAt: projectSaveState.remoteUpdatedAt(),
  });
  if (responseDecision.action === "rebase") {
    await rebaseRealtimeOperation(op, responseDecision.project, projectId, responseDecision.nextRetryCount);
    return;
  }
  if (responseDecision.action === "error") {
    if (responseDecision.shouldScheduleSave) scheduleProjectSave();
    throw new Error(responseDecision.errorMessage);
  }
  if (responseDecision.action === "apply-project") {
    upsertProject(responseDecision.project);
    if (responseDecision.shouldRenderProjectSelect) {
      renderProjectSelect();
      projectSaveState.markRemoteUpdatedAt(responseDecision.remoteUpdatedAt);
      if (responseDecision.shouldMarkSaved) {
        projectSaveState.markSaved(responseDecision.savedSource, responseDecision.remoteUpdatedAt);
        if (responseDecision.status) setSaveStatus(responseDecision.status);
      }
    }
  }
}

async function rebaseRealtimeOperation(op, project, projectId, retryCount) {
  if (currentBoardSession().projectId !== projectId || typeof project.source !== "string") return;
  projectMutationState.beginRemoteApply("rebase-realtime-operation");
  try {
    upsertProject(project);
    projectSaveState.markSaved(project.source, Number(project.updatedAt || projectSaveState.remoteUpdatedAt()));
    setSourceValue(project.source, { history: false });
    render({ fit: false });
    const committedOp = applyBoardOperation(op, { skipOperationHistory: true, skipRealtime: true });
    renderAfterBoardOperation(committedOp);
  } finally {
    projectMutationState.endRemoteApply("rebase-realtime-operation");
  }
  await syncRealtimeOperation(op, el.source.value, projectId, retryCount);
}

function startProjectPolling() {
  projectPollingState.start(() => {
    pollProjectUpdates();
  }, 2000);
}

function stopProjectPolling() {
  projectPollingState.stop();
}

async function pollProjectUpdates() {
  const realtimeOpen = realtimeConnectionState.isOpen({ closedState: EventSource.CLOSED });
  const boardSession = currentBoardSession();
  const pollDecision = projectPollUpdatePolicy.decidePollRequest({
    projectApiAvailable: projectApiIsAvailable(),
    currentProjectId: boardSession.projectId,
    loadingProject: projectIsLoading(),
    saveInFlight: projectSaveState.hasSaveInFlight(),
    operationInFlight: operationSyncState.hasInFlight(),
    realtimeOpen,
    shareId: boardSession.shareId,
  });
  if (pollDecision.action !== "poll") return;
  try {
    const data = await apiJson(pollDecision.path);
    const project = data.project || data;
    upsertProject(project);
    renderProjectSelect();
    const remoteUpdatedAt = Number(project.updatedAt || 0);
    const remoteSource = project.source || "";
    const currentSource = el.source.value;
    const updateDecision = projectPollUpdatePolicy.decideProjectUpdate({
      isRemoteNewer: projectSaveState.isRemoteNewer(remoteUpdatedAt),
      remoteUpdatedAt,
      remoteSource,
      savedSource: projectSaveState.savedSource(),
      hasUnsavedSource: projectSaveState.hasUnsavedSource(currentSource),
    });
    if (updateDecision.action === "ignore") return;
    if (updateDecision.action === "mark-remote-updated") {
      projectSaveState.markRemoteUpdatedAt(updateDecision.remoteUpdatedAt);
      return;
    }
    if (updateDecision.action === "remote-changed") {
      setSaveStatus(updateDecision.status);
      return;
    }
    projectAvailabilityState.beginLoading();
    try {
      projectSaveState.markSaved(updateDecision.source, updateDecision.remoteUpdatedAt);
      setSourceValue(updateDecision.source, { history: false });
      render({ fit: false });
      setSaveStatus(updateDecision.status);
    } finally {
      projectAvailabilityState.finishLoading();
    }
  } catch {
    setSaveStatus("Offline");
  }
}

function saveLocalDraft() {
  try {
    localStorage.setItem("board-markdown-draft", el.source.value);
    setSaveStatus("Local");
  } catch {
    setSaveStatus("Local only");
  }
}

function setSaveStatus(value) {
  if (el.saveStatus) el.saveStatus.textContent = value;
}

function startRealtime() {
  const boardSession = currentBoardSession();
  const startDecision = realtimeConnectionPolicy.decideStart({
    projectApiAvailable: projectApiIsAvailable(),
    currentProjectId: boardSession.projectId,
    clientId: client.id,
    shareId: boardSession.shareId,
    isTemplate: Boolean(currentProject()?.template),
    eventSourceAvailable: Boolean(window.EventSource),
  });
  if (startDecision.action !== "connect") return;
  stopRealtime({ notify: false });
  resetPresenceSendState();
  collaboratorRosterState.clear();
  awarenessCursor.reset();
  editLockState.clear();
  const realtimeConnection = realtimeConnectionState.open(new EventSource(startDecision.url)).connection;
  realtimeConnection.addEventListener("hello", (event) => {
    applyRealtimeSnapshot(JSON.parse(event.data));
    schedulePresenceWarmup();
  });
  realtimeConnection.addEventListener("presence", (event) => {
    const data = JSON.parse(event.data);
    const update = collaboratorRosterState.upsert(data.client, { excludeClientId: client.id });
    if (update.person) {
      if (update.person.ping) showAttentionPing(update.person.ping, update.person);
      renderCollaborators();
    }
  });
  realtimeConnection.addEventListener("leave", (event) => {
    const data = JSON.parse(event.data);
    collaboratorRosterState.remove(data.clientId);
    awarenessCursor.removeRemoteCursor(data.clientId);
    editLockState.removeClientLocks(data.clientId);
    renderCollaborators();
  });
  realtimeConnection.addEventListener("locks", (event) => applyRealtimeSnapshot(JSON.parse(event.data)));
  realtimeConnection.addEventListener("operation", (event) => applyRealtimeOperation(JSON.parse(event.data)));
  realtimeConnection.addEventListener("project-update", (event) => applyRealtimeProjectUpdate(JSON.parse(event.data)));
  realtimeConnection.onerror = () => setSaveStatus(startDecision.errorStatus);
  presenceLifecycleState.startHeartbeat(() => sendPresence(), PRESENCE_HEARTBEAT_MS);
  sendPresence();
}

function stopRealtime(options = {}) {
  presenceLifecycleState.stopAll();
  stopEditLockHeartbeat();
  releaseActiveLock();
  realtimeConnectionState.closeActive();
  const boardSession = currentBoardSession();
  const stopDecision = realtimeConnectionPolicy.decideStop({
    notify: options.notify,
    projectApiAvailable: projectApiIsAvailable(),
    currentProjectId: boardSession.projectId,
    clientId: client.id,
  });
  if (stopDecision.action === "post-leave") {
    postRealtime(stopDecision.path, stopDecision.body);
  }
  collaboratorRosterState.clear();
  awarenessCursor.reset();
  editLockState.clear();
  resetPresenceSendState();
  renderCollaborators();
}

function schedulePresenceWarmup() {
  presenceLifecycleState.scheduleWarmup(() => sendPresence({ force: true }), [650, 1800]);
}

function applyRealtimeSnapshot(data) {
  collaboratorRosterState.clear();
  awarenessCursor.reset();
  const roster = collaboratorRosterState.replace(data.clients || [], { excludeClientId: client.id });
  roster.people.forEach((item) => {
    if (item.ping) showAttentionPing(item.ping, item);
  });
  editLockState.replaceRemoteLocks(data.locks || {});
  renderCollaborators();
}

function applyRealtimeProjectUpdate(data) {
  const currentSource = el.source.value;
  const boardSession = currentBoardSession();
  const decision = realtimeProjectUpdatePolicy.decide({
    data,
    currentProjectId: boardSession.projectId,
    loadingProject: projectIsLoading(),
    saveInFlight: projectSaveState.hasSaveInFlight(),
    hasUnsavedSource: projectSaveState.hasUnsavedSource(currentSource),
  });
  if (decision.action === "ignore") return;
  if (decision.action === "remote-changed") {
    setSaveStatus(decision.status);
    return;
  }
  projectMutationState.beginRemoteApply("realtime-project-update");
  try {
    upsertProject(data.project);
    projectSaveState.markSaved(data.source, Number(data.project?.updatedAt || Date.now()));
    setSourceValue(data.source, { history: false });
    clearHistory();
    render({ fit: false });
    setSaveStatus(decision.status);
  } finally {
    projectMutationState.endRemoteApply("realtime-project-update");
  }
}

function applyRealtimeOperation(data) {
  const op = data.operation;
  const boardSession = currentBoardSession();
  const decision = realtimeOperationReceivePolicy.decide({
    data,
    currentProjectId: boardSession.projectId,
    clientId: client.id,
    loadingProject: projectIsLoading(),
    saveInFlight: projectSaveState.hasSaveInFlight(),
    hasUnsavedSource: projectSaveState.hasUnsavedSource(el.source.value),
    hasLocalPending: operationSyncState.hasInFlight(),
    targetsAvailable: op ? boardOperationMetadata.targetsAvailable(op, (objectId) => Boolean(getBlockRangeById(objectId))) : false,
  });
  if (decision.action === "ignore") return;
  if (decision.action === "remote-changed") {
    setSaveStatus(decision.status);
    return;
  }
  if (decision.action === "fallback") {
    refreshProjectFromServer(decision.status);
    return;
  }
  projectMutationState.beginRemoteApply("realtime-operation");
  try {
    if (data.project) upsertProject(data.project);
    const committedOp = applyBoardOperation(op, { skipOperationHistory: true, remote: true });
    renderAfterBoardOperation(committedOp);
    dropCurrentSourceSnapshot();
    projectSaveState.markRemoteUpdatedAt(Number(data.project?.updatedAt || Date.now()));
    if (decision.markSavedAfterApply) projectSaveState.markSaved(el.source.value, projectSaveState.remoteUpdatedAt());
    renderProjectSelect();
    setSaveStatus(decision.status);
  } catch {
    refreshProjectFromServer("Live fallback");
  } finally {
    projectMutationState.endRemoteApply("realtime-operation");
  }
}

async function refreshProjectFromServer(status = "Updated") {
  const boardSession = currentBoardSession();
  const requestDecision = projectRefreshPolicy.decideRequest({
    projectApiAvailable: projectApiIsAvailable(),
    currentProjectId: boardSession.projectId,
    loadingProject: projectIsLoading(),
    shareId: boardSession.shareId,
  });
  if (requestDecision.action !== "fetch") return;
  let beganRemoteApply = false;
  let beganLoading = false;
  try {
    const data = await apiJson(requestDecision.path);
    const refreshDecision = projectRefreshPolicy.decideSuccess({ data, status });
    projectMutationState.beginRemoteApply("project-refresh");
    beganRemoteApply = true;
    projectAvailabilityState.beginLoading();
    beganLoading = true;
    upsertProject(refreshDecision.project);
    projectSaveState.markSaved(refreshDecision.source, refreshDecision.remoteUpdatedAt);
    setSourceValue(refreshDecision.source, { history: false });
    clearHistory();
    render({ fit: false });
    renderProjectSelect();
    setSaveStatus(refreshDecision.status);
  } catch {
    const failureDecision = projectRefreshPolicy.decideFailure();
    setSaveStatus(failureDecision.status);
  } finally {
    if (beganLoading) {
      projectAvailabilityState.finishLoading();
    }
    if (beganRemoteApply) {
      projectMutationState.endRemoteApply("project-refresh");
    }
  }
}

function postRealtime(path, body, options = {}) {
  return fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(realtimeRequestBody(body)),
    keepalive: Boolean(options.keepalive),
  }).catch(() => {});
}

function realtimeRequestBody(body = {}) {
  return realtimeConnectionPolicy.withShareId(body, currentBoardSession().shareId);
}

function realtimeShareQuery() {
  return realtimeConnectionPolicy.shareQuery(currentBoardSession().shareId);
}

function resetPresenceSendState() {
  presencePublishState.reset();
}

function sendPresence(extra = {}) {
  const publishDecision = presencePayloadPolicy.decidePublish({
    projectApiAvailable: projectApiIsAvailable(),
    currentProjectId,
    isTemplate: Boolean(currentProject()?.template),
  });
  if (publishDecision.action !== "publish") return;
  const now = Date.now();
  const pointer = boardPointerState.presencePointer();
  const cursor = pointer ? preciseWorldPointAtClient(pointer.x, pointer.y, { sentAt: now }) : null;
  const payload = presencePayloadPolicy.buildPayload({
    projectId: currentProjectId,
    client,
    cursor,
    selection: selectedIds,
    editing: editLockLocalState.activeId(),
    inkDraft: inkDraftPayload(),
    extra,
  });
  const publishPlan = presencePublishState.planPublish({
    force: Boolean(extra.force),
    now,
    payload,
    pointer,
  });
  if (!publishPlan.shouldSend) return;
  postRealtime(publishDecision.path, payload);
}

function inkDraftPayload(draft = inkStrokeState.current()) {
  if (!draft?.points?.length) return null;
  const points = draft.points || [];
  const step = Math.max(1, Math.ceil(points.length / 90));
  return {
    color: inkBrushState.color(),
    width: inkBrushState.width(),
    points: points.filter((_, index) => index % step === 0).map((point) => [roundCoord(point.x), roundCoord(point.y)]),
  };
}

function updatePresenceSoon() {
  presenceLifecycleState.scheduleCursor(() => sendPresence(), CURSOR_PRESENCE_DELAY_MS);
}

function isLockedByOther(objectId) {
  return editLockState.isLockedByOther(objectId);
}

function lockInfo(objectId) {
  return editLockState.lockInfo(objectId);
}

function isStaleLock(lock, now = Date.now()) {
  return editLockState.isStaleLock(lock, now);
}

function pruneStaleLocks() {
  return editLockState.pruneStaleLocks();
}

function startEditLockHeartbeat() {
  stopEditLockHeartbeat();
  const startDecision = editLockTransportPolicy.decideHeartbeatStart({
    currentProjectId,
    isTemplate: Boolean(currentProject()?.template),
    activeEditLockId: editLockLocalState.activeId(),
  });
  if (startDecision.action !== "start") return;
  editLockHeartbeatState.start(() => {
    renewActiveEditLock();
  }, EDIT_LOCK_HEARTBEAT_MS);
}

function stopEditLockHeartbeat() {
  editLockHeartbeatState.stop();
}

async function renewActiveEditLock() {
  const renewDecision = editLockTransportPolicy.decideRenew({
    activeEditLockId: editLockLocalState.activeId(),
    currentProjectId,
    isTemplate: Boolean(currentProject()?.template),
    clientId: client.id,
  });
  if (renewDecision.action !== "request") return;
  const objectId = renewDecision.objectId;
  sendPresence({ force: true, editing: objectId });
  try {
    const response = await apiJson(renewDecision.path, {
      method: "POST",
      body: JSON.stringify(realtimeRequestBody(renewDecision.body)),
    });
    if (!editLockLocalState.isActive(objectId)) return;
    applyRealtimeSnapshot(response);
    if (response.ok === false) {
      const clearDecision = editLockLocalState.clearIfActive(objectId, "server-rejected");
      if (clearDecision.action === "cleared") {
        stopEditLockHeartbeat();
        renderCollaborators();
      }
      el.status.textContent = editLockTransportPolicy.lockedStatus(response);
    }
  } catch {}
}

async function acquireEditLock(objectId) {
  const acquireDecision = editLockTransportPolicy.decideAcquire({
    objectId,
    currentProjectId,
    isTemplate: Boolean(currentProject()?.template),
    lockedByOther: isLockedByOther(objectId),
    activeEditLockId: editLockLocalState.activeId(),
    clientId: client.id,
  });
  if (acquireDecision.action === "allow-local") return true;
  if (acquireDecision.action === "blocked" || acquireDecision.action === "skip") return false;
  if (acquireDecision.shouldReleaseCurrent) releaseActiveLock();
  editLockLocalState.setActive(acquireDecision.objectId);
  sendPresence({ force: true, editing: acquireDecision.objectId });
  try {
    const response = await apiJson(acquireDecision.path, {
      method: "POST",
      body: JSON.stringify(realtimeRequestBody(acquireDecision.body)),
    });
    applyRealtimeSnapshot(response);
    if (response.ok === false) {
      const clearDecision = editLockLocalState.clearIfActive(acquireDecision.objectId, "server-rejected");
      if (clearDecision.action === "cleared") stopEditLockHeartbeat();
      return false;
    }
  } catch {}
  startEditLockHeartbeat();
  return true;
}

function releaseActiveLock() {
  const releaseDecision = editLockTransportPolicy.decideRelease({
    activeEditLockId: editLockLocalState.activeId(),
    currentProjectId,
    clientId: client.id,
  });
  if (releaseDecision.action !== "request") return;
  const localRelease = editLockLocalState.releaseIfActive(releaseDecision.objectId);
  if (localRelease.action !== "cleared") return;
  stopEditLockHeartbeat();
  postRealtime(releaseDecision.path, releaseDecision.body);
  sendPresence({ force: true, editing: null });
}

function releaseEditLock(objectId) {
  if (editLockLocalState.isActive(objectId)) releaseActiveLock();
}

function updateIdentityButton() {
  if (!el.introduceBtn) return;
  const introduced = Boolean(client.name);
  el.introduceBtn.classList.toggle("introduced", introduced);
  el.identityAvatar.innerHTML = avatarHtml(client.avatar);
  el.identityName.textContent = introduced ? client.name : "\u041f\u0440\u0435\u0434\u0441\u0442\u0430\u0432\u044c\u0442\u0435\u0441\u044c";
}

function renderAvatarChoices() {
  if (!el.avatarChoices) return;
  el.avatarChoices.innerHTML = "";
  avatarOptions.forEach((avatar) => {
    const button = document.createElement("button");
    button.type = "button";
    button.innerHTML = avatarHtml(avatar.icon);
    button.title = avatar.label;
    button.className = avatar.icon === client.avatar ? "active" : "";
    button.addEventListener("click", () => {
      client.avatar = avatar.icon;
      localStorage.setItem("board-markdown-client-avatar", client.avatar);
      renderAvatarChoices();
      updateIdentityButton();
    });
    el.avatarChoices.appendChild(button);
  });
}

function openIdentityModal() {
  if (!el.identityModal) return;
  el.identityNameInput.value = client.name || "";
  renderAvatarChoices();
  el.identityModal.hidden = false;
  el.identityNameInput.focus();
  el.identityNameInput.select();
}

function closeIdentityModal() {
  if (el.identityModal) el.identityModal.hidden = true;
}

function chooseRandomAvatar() {
  const avatar = avatarOptions[Math.floor(Math.random() * avatarOptions.length)];
  client.avatar = avatar.icon;
  localStorage.setItem("board-markdown-client-avatar", client.avatar);
  renderAvatarChoices();
  updateIdentityButton();
}

function saveIdentity() {
  const name = el.identityNameInput.value.trim();
  if (!name) {
    el.identityNameInput.focus();
    return;
  }
  client.name = name.slice(0, 40);
  localStorage.setItem("board-markdown-client-name", client.name);
  localStorage.setItem("board-markdown-client-avatar", client.avatar);
  updateIdentityButton();
  closeIdentityModal();
  sendPresence({ force: true });
}

function renderCollaborators() {
  window.__renderingCollaborators = true;
  pruneStaleLocks();
  renderPresenceBar();
  renderCollabLayer();
  applyLockStyles();
  window.__renderingCollaborators = false;
}

function renderPresenceBar() {
  if (!el.presenceBar) return;
  el.presenceBar.innerHTML = "";
  collaboratorRosterState.people().forEach((person) => {
    const item = document.createElement("span");
    item.className = "presence-pill";
    item.style.setProperty("--person-color", person.color || "#2F3542");
    item.innerHTML = `${avatarHtml(person.avatar)}${escapeHtml(person.name || "Guest")}`;
    el.presenceBar.appendChild(item);
  });
}

function renderCollabLayer() {
  if (!el.collabLayer || !scene) return;
  el.collabLayer.querySelectorAll(".remote-ink-draft, .lock-badge").forEach((item) => item.remove());
  updateRemoteCursors();
  renderAttentionPings();
  collaboratorRosterState.people().forEach((person) => {
    renderRemoteInkDraft(person);
  });

  editLockState.remoteLocks().forEach(([objectId, lock]) => {
    const node = scene.nodes.find((item) => item.id === objectId);
    if (!node) return;
    const badge = document.createElement("div");
    badge.className = "lock-badge";
    badge.style.setProperty("--person-color", lock.color || "#2F3542");
    badge.style.left = `${(node.x + node.width - 8) * view.scale + view.x}px`;
    badge.style.top = `${(node.y - 8) * view.scale + view.y}px`;
    badge.innerHTML = `${avatarHtml(lock.avatar)} ${escapeHtml(lock.name || "Guest")}`;
    el.collabLayer.appendChild(badge);
  });
}

function triggerAttentionPing(clientPoint = clientPointForInsertion()) {
  if (!scene || !clientPoint) return;
  const point = preciseWorldPointAtClient(clientPoint.x, clientPoint.y);
  const now = Date.now();
  const ping = {
    id: `ping-${client.id}-${now.toString(36)}`,
    x: point.x,
    y: point.y,
    createdAt: now,
    expiresAt: now + ATTENTION_PING_TTL_MS,
  };
  showAttentionPing(ping, client, { local: true });
  sendPresence({ force: true, ping });
  el.status.textContent = "Pinged board";
}

function showAttentionPing(rawPing, person = {}, options = {}) {
  attentionPingState.showPing(rawPing, person, options, attentionPingAdapters());
}

function renderAttentionPings() {
  if (!el.collabLayer) return;
  renderAttentionPingRecords(attentionPingState.records());
}

function attentionPingAdapters() {
  return {
    createElement() {
      const element = document.createElement("div");
      element.className = "attention-ping";
      element.innerHTML = `
        <span class="attention-ping-ring" aria-hidden="true"></span>
        <span class="attention-ping-arrow" aria-hidden="true"></span>
        <span class="attention-ping-label"></span>
      `;
      el.collabLayer?.appendChild(element);
      return element;
    },
    applyPing(record, person) {
      if (!record.element) return;
      record.color = person.color || clientColorFor(person.clientId || person.name || record.id);
      record.name = person.clientId === client.id ? "Me" : person.name || "Guest";
      record.avatar = person.avatar || "";
      record.element.style.setProperty("--person-color", record.color);
      const label = record.element.querySelector(".attention-ping-label");
      if (label) label.innerHTML = `${avatarHtml(record.avatar)}<span>${escapeHtml(record.name)}</span>`;
    },
    renderPings: renderAttentionPingRecords,
    removeElement(record) {
      record.element?.remove();
    },
  };
}

function renderAttentionPingRecords(pings = []) {
  if (!el.collabLayer || !pings.length) return;
  const rect = el.viewport.getBoundingClientRect();
  const width = Math.max(1, rect.width);
  const height = Math.max(1, rect.height);
  const padding = 28;
  pings.forEach((ping) => {
    if (!ping.element) return;
    const screenX = view.x + Number(ping.x || 0) * view.scale;
    const screenY = view.y + Number(ping.y || 0) * view.scale;
    const offscreen = screenX < padding || screenX > width - padding || screenY < padding || screenY > height - padding;
    const x = offscreen ? Math.max(padding, Math.min(width - padding, screenX)) : screenX;
    const y = offscreen ? Math.max(padding, Math.min(height - padding, screenY)) : screenY;
    const angle = Math.atan2(screenY - height / 2, screenX - width / 2);
    ping.element.classList.toggle("offscreen", offscreen);
    ping.element.style.transform = `translate3d(${roundCoord(x)}px, ${roundCoord(y)}px, 0)`;
    ping.element.style.setProperty("--ping-angle", `${angle}rad`);
  });
}

function updateRemoteCursors() {
  if (!el.collabLayer) return;
  remoteCursorRenderState.syncPeople(collaboratorRosterState.people(), {
    createCursorElement() {
      const cursor = document.createElement("div");
      cursor.className = "remote-cursor";
      el.collabLayer.appendChild(cursor);
      return cursor;
    },
    applyIdentity(record, person) {
      if (!record.element) return;
      record.element.style.setProperty("--person-color", person.color || "#2F3542");
      record.element.innerHTML = `<span class="cursor-pointer"></span><span class="cursor-label">${avatarHtml(person.avatar)} ${escapeHtml(person.name || "Guest")}</span>`;
    },
    renderCursor: renderRemoteCursorRecord,
    removeCursor(record) {
      record.element?.remove();
    },
  });
}

function renderRemoteCursorRecord(record, point) {
  if (!record?.element || !point) return;
  record.x = point.x;
  record.y = point.y;
  const screenX = point.x * view.scale + view.x;
  const screenY = point.y * view.scale + view.y;
  record.element.style.opacity = `${point.opacity}`;
  record.element.style.transform = `translate3d(${formatScreenCoord(screenX)}px, ${formatScreenCoord(screenY)}px, 0)`;
}

function renderRemoteInkDraft(person) {
  const draft = person.inkDraft;
  const points = Array.isArray(draft?.points) ? draft.points : [];
  if (points.length < 2) return;
  const screenPoints = points
    .map((point) => ({ x: Number(point[0]) * view.scale + view.x, y: Number(point[1]) * view.scale + view.y }))
    .filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
  if (screenPoints.length < 2) return;
  const padding = Math.max(8, Number(draft.width || 5) * view.scale + 4);
  const bounds = pointsBounds(screenPoints, padding);
  const local = screenPoints.map((point) => ({ x: point.x - bounds.x, y: point.y - bounds.y }));
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.classList.add("remote-ink-draft");
  svg.style.left = `${bounds.x}px`;
  svg.style.top = `${bounds.y}px`;
  svg.setAttribute("width", bounds.width);
  svg.setAttribute("height", bounds.height);
  svg.setAttribute("viewBox", `0 0 ${bounds.width} ${bounds.height}`);
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", pointsToSvgPath(local));
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", draft.color || person.color || "#1f2937");
  path.setAttribute("stroke-width", Math.max(1, Number(draft.width || 5) * view.scale));
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("stroke-linejoin", "round");
  svg.appendChild(path);
  el.collabLayer.appendChild(svg);
}

function applyLockStyles() {
  document.querySelectorAll(".node.locked-by-other").forEach((node) => {
    node.classList.remove("locked-by-other");
    node.removeAttribute("data-locked-by");
  });
  editLockState.remoteLocks().forEach(([objectId, lock]) => {
    const target = document.querySelector(`[data-node-id="${CSS.escape(objectId)}"]`);
    if (!target) return;
    target.classList.add("locked-by-other");
    target.style.setProperty("--lock-color", lock.color || "#2F3542");
    target.dataset.lockedBy = lock.name || "Guest";
  });
}

async function createProject() {
  const name = prompt("Project name", "Untitled board");
  if (name === null) return;
  const project = await apiJson("/api/projects", {
    method: "POST",
    body: JSON.stringify({ name: name.trim() || "Untitled board", source: sampleSource, folderId: currentTargetFolderId() }),
  });
  upsertProject(project);
  await loadProject(project.id, { saveCurrent: false });
}

async function createFolder() {
  const name = prompt("Folder name", "New folder");
  if (name === null || !name.trim()) return;
  const folder = await apiJson("/api/folders", {
    method: "POST",
    body: JSON.stringify({ name: name.trim() }),
  });
  upsertFolder(folder);
  renderProjectSelect();
  setSaveStatus("Folder created");
}

async function renameProject() {
  return renameProjectById(currentProjectId);
}

async function renameProjectById(projectId) {
  if (!projectId) return;
  const projectSummary = projects.find((project) => project.id === projectId);
  if (projectSummary?.template) return;
  const name = prompt("Project name", projectSummary?.name || "Board");
  if (name === null || !name.trim()) return;
  const project = await apiJson(`/api/projects/${encodeURIComponent(projectId)}`, {
    method: "PUT",
    body: JSON.stringify({ name: name.trim() }),
  });
  upsertProject(project);
  renderProjectSelect();
  setSaveStatus("Saved");
}

async function duplicateProject() {
  return duplicateProjectById(currentProjectId);
}

async function duplicateProjectById(projectId) {
  if (!projectId) return;
  if (projectId === currentProjectId) await saveProjectNow();
  const projectSummary = projects.find((project) => project.id === projectId);
  const name = prompt("Copy name", `${projectSummary?.name || "Board"} copy`);
  if (name === null) return;
  const project = await apiJson(`/api/projects/${encodeURIComponent(projectId)}/duplicate`, {
    method: "POST",
    body: JSON.stringify({ name: name.trim() || "Board copy", folderId: projectSummary?.template ? defaultFolderId() : projectSummary?.folderId || currentTargetFolderId() }),
  });
  upsertProject(project);
  await loadProject(project.id, { saveCurrent: false });
  closeProjectBrowser();
}

async function moveProject() {
  return moveProjectById(currentProjectId);
}

async function moveProjectById(projectId) {
  if (!projectId) return;
  const projectSummary = projects.find((project) => project.id === projectId);
  if (!projectSummary || projectSummary.template) return;
  const movableFolders = folders.filter((folder) => folder.id !== "templates");
  if (!movableFolders.length) return;
  const list = movableFolders.map((folder, index) => `${index + 1}. ${folder.name}`).join("\n");
  const answer = prompt(`Move "${projectSummary.name}" to folder:\n${list}`, "1");
  if (answer === null) return;
  const numeric = Number(answer.trim());
  const folder = Number.isInteger(numeric)
    ? movableFolders[numeric - 1]
    : movableFolders.find((item) => item.id === answer.trim() || item.name.toLowerCase() === answer.trim().toLowerCase());
  if (!folder) return;
  const project = await apiJson(`/api/projects/${encodeURIComponent(projectId)}`, {
    method: "PUT",
    body: JSON.stringify({ folderId: folder.id }),
  });
  upsertProject(project);
  renderProjectSelect();
  setSaveStatus("Moved");
}

async function deleteProject() {
  return deleteProjectById(currentProjectId);
}

async function deleteProjectById(projectId) {
  if (!projectId) return;
  const projectSummary = projects.find((project) => project.id === projectId);
  if (projectSummary?.template) return;
  if (!confirm(`Delete "${projectSummary?.name || projectId}"?`)) return;
  const deletingCurrent = projectId === currentProjectId;
  const index = await apiJson(`/api/projects/${encodeURIComponent(projectId)}`, { method: "DELETE" });
  folders = index.folders || folders;
  projects = index.projects || [];
  currentProjectId = index.currentId || projects[0]?.id || null;
  renderProjectSelect();
  if (deletingCurrent && currentProjectId) await loadProject(currentProjectId, { saveCurrent: false });
  else renderProjectBrowser();
}

function staticRenderContextForNode(node) {
  const tableContext = node?.type === "table" ? tableContentRenderContextForNode(node) : {};
  const pokerState = node?.type === "poker-table" ? pokerTableStateForNode(node) : null;
  return {
    notePaletteColor,
    markdownToHtml,
    textMarkdownToHtml,
    textFontStack,
    clientName: client.name,
    mathBlockHtml,
    resolveMediaSrc,
    mediaPlaybackView,
    timecodeComments: timecodeCommentsForNode(node),
    commentTimecodeLabel,
    parseCrop,
    isCroppedMediaCrop,
    cropToMediaStyle,
    assignmentTargetForNode,
    avatarHtml,
    assignMarkdownToHtml,
    selectedVisualizationPartKey: activeVizPart?.nodeId === node.id ? activeVizPart.partKey : "",
    lock: lockInfo(node.id),
    client,
    remainingCardsForDeck,
    dealTargetForDeck,
    renderPlayingCardSvg,
    canSeeCard,
    playingCardDefinition,
    pokerState,
    renderPokerTableHtml: pokerPlugin.renderPokerTableHtml,
    renderChipStackHtml: pokerPlugin.renderChipStackHtml,
    pluginObjectRuntime,
    pluginOperationBridge,
    pluginInstallState,
    pluginRuntimeRenderer,
    pluginRenderers,
    ...tableContext,
    renderVisualizationHtml(nextNode, options = {}) {
      return VisualizationRenderer.renderVisualizationHtml(resolveVisualizationNodeForRender(nextNode), {
        selectedPartKey: options.selectedPartKey || "",
      });
    },
  };
}

function staticBindContextForNode() {
  return {
    updatePdfReader,
    renderPdfReader: schedulePdfReaderRender,
    bindNoteContentInteractions,
    bindFrameContentInteractions,
    bindCommentContentInteractions,
    bindTextContentInteractions,
    startDeckDealDrag,
    bindTableContentInteractions: bindTableContentAdapterInteractions,
    bindVisualizationPartInteractions,
    bindAssignmentCardInteractions,
    bindMediaPlaybackInteractions,
    bindPokerTableControls,
    bindChipStackControls,
  };
}

function richContentRenderContextForNode() {
  return {
    markdownToHtml,
    textMarkdownToHtml,
    mathBlockHtml,
  };
}

function renderNodeDecorations(div, node) {
  const objectLinkBadge = renderObjectLinkBadge(node);
  if (objectLinkBadge) {
    div.classList.add("linked-node");
    div.insertAdjacentHTML("beforeend", objectLinkBadge);
    bindObjectLinkBadge(div.querySelector(".object-link-badge"));
  }
  const voteBadge = renderVoteBadge(node);
  if (voteBadge) div.insertAdjacentHTML("beforeend", voteBadge);
  bindMathVariableReferences(div, node);
  bindTaskInteractions(div, node);
}

function bindTableContentInteractions(node, div) {
  bindTableTitleEditing(node, div);
  div.querySelector(".table-grid")?.addEventListener("scroll", scheduleFormulaLinksRefresh, { passive: true });
  div.querySelectorAll(".table-cell").forEach((cell) => {
    cell.dataset.nodeId = node.id;
    cell.addEventListener("pointerdown", (event) => {
      if (isBoardLinkEvent(event)) return;
      if (handleFormulaReferencePointer(event, { kind: "cell", tableId: node.id, cell })) return;
      if (event.target.closest?.(".table-fill-handle")) {
        startTableFillDrag(event, node, cell);
        return;
      }
      if (openRangeValuePopoverForDisplayTarget(event)) return;
      if (!cell.isContentEditable && event.button === 0) {
        startTableCellSelection(event, node, cell);
        return;
      }
      event.stopPropagation();
      if (!cell.isContentEditable) {
        rememberPendingQuickTableCell(node.id, cell);
        selectNode(node.id, { focusBoard: false, skipSourceSync: true });
      }
    });
    cell.addEventListener("click", (event) => {
      if (isBoardLinkEvent(event)) return;
      event.stopPropagation();
      if (clickSuppressionState.consumeNodeClick()) return;
      if (!cell.isContentEditable && !currentTableCellSelection()) selectNode(node.id, { focusBoard: false, skipSourceSync: true });
    });
    cell.addEventListener("dblclick", (event) => {
      event.stopPropagation();
      cancelTableCellDwellEdit();
      editTableCell(node.id, cell);
    });
    cell.addEventListener("pointermove", (event) => updateTableCellDwellPointer(cell, event));
    cell.addEventListener("pointerleave", () => {
      if (tableDwell.isActiveCandidateCell(cell)) cancelTableCellDwellEdit();
    });
    cell.addEventListener("contextmenu", (event) => openBoardContextMenu(event, { kind: "cell", node, tableId: node.id, cell }));
  });
  div.querySelectorAll(".table-fill-handle").forEach((handle) => {
    handle.addEventListener("pointerdown", (event) => {
      const cell = handle.closest(".table-cell");
      startTableFillDrag(event, node, cell);
    });
    handle.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
    });
  });
  div.querySelectorAll(".table-track-handle").forEach((handle) => {
    handle.addEventListener("pointerdown", (event) => {
      startTableTrackResize(event, node, handle.dataset.axis, Number(handle.dataset.index));
    });
    handle.addEventListener("click", (event) => event.stopPropagation());
  });
  div.querySelectorAll(".table-edge-tab").forEach((button) => {
    let handledOnPointerDown = false;
    button.addEventListener("pointerdown", (event) => {
      handledOnPointerDown = true;
      handleTableEdgeTabClick(event, node);
    });
    button.addEventListener("click", (event) => {
      if (handledOnPointerDown) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      handleTableEdgeTabClick(event, node);
    });
  });
  div.querySelector(".table-display-toggle")?.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    event.stopPropagation();
  });
  div.querySelector(".table-display-toggle")?.addEventListener("click", (event) => handleTableDisplayToggle(event, node));
  const dragTab = div.querySelector(".table-drag-tab");
  if (dragTab) {
    dragTab.dataset.nodeId = node.id;
    dragTab.addEventListener("pointerdown", startNodeDrag);
    dragTab.addEventListener("click", (event) => event.stopPropagation());
  }
}

function bindTableContentAdapterInteractions(element, node) {
  bindTableContentInteractions(node, element);
}

function dirtyRenderObjectCreateUpdate(op) {
  if (!op || op.type !== "object.create" || op.render === false) return false;
  const objectId = boardOperationMetadata.objectIds(op)[0] || operationPrimaryTarget(op);
  if (!objectId || document.querySelector(`[data-node-id="${CSS.escape(objectId)}"]`)) return false;
  const nextScene = compileScene(parseBoard(el.source.value));
  const node = nextScene.nodes.find((item) => item.id === objectId);
  if (!node || !renderAdapterRegistry.staticNodeAdapterFor(node.type)) return false;
  scene = nextScene;
  refreshFormulaContext(scene);
  renderNode(node);
  if (!document.querySelector(`[data-node-id="${CSS.escape(node.id)}"]`)) return false;
  recomputeSceneGeometry(scene);
  refreshRenderedConnectorsForNodeIds([node.id]);
  scheduleFormulaLinksRefresh();
  applySelection();
  refreshInspector();
  updateShapeOverlay();
  updateConnectorOverlay();
  renderCollaborators();
  renderTableCellSelection();
  return true;
}

function dirtyRenderStaticNodeUpdate(op) {
  if (!op || op.type !== "object.update" || !op.objectId) return false;
  const nodeElement = document.querySelector(`[data-node-id="${CSS.escape(op.objectId)}"]`);
  if (!nodeElement || nodeElement.querySelector?.('[contenteditable="true"]')) return false;
  const nextScene = compileScene(parseBoard(el.source.value));
  const node = nextScene.nodes.find((item) => item.id === op.objectId);
  if (!node || !renderAdapterRegistry.staticNodeAdapterFor(node.type)) return false;
  scene = nextScene;
  refreshFormulaContext(scene);
  const result = renderAdapterRegistry.updateStaticNodeElement(nodeElement, node, staticRenderContextForNode(node));
  if (!result.handled) return false;
  renderAdapterRegistry.bindNodeContent(nodeElement, node, staticBindContextForNode(node));
  renderNodeDecorations(nodeElement, node);
  refreshFormulaDependentTablesForNode(op.objectId);
  applySelection();
  refreshInspector();
  updateShapeOverlay();
  updateConnectorOverlay();
  return true;
}

function explicitVisualizationSourceTableId(node = {}) {
  return LiveVisualizationSourceModule.normalizeSourceTableId(node.sourceTable || node.table || node.sourceTableId || "");
}

function visualizationSourceTableId(node = {}) {
  return explicitVisualizationSourceTableId(node)
    || LiveVisualizationSourceModule.normalizeSourceTableId(legacyVisualizationSourceTableOverrides.get(node.id)?.sourceTable || "");
}

function rememberLegacyVisualizationSourcesForTable(tableId, layout = scene) {
  const sourceTableId = LiveVisualizationSourceModule.normalizeSourceTableId(tableId);
  if (!sourceTableId || !layout) return false;
  const tableNode = (layout.nodes || []).find((node) => node?.id === sourceTableId && node.type === "table");
  if (!tableNode) return false;
  const rows = tableDisplayDataForNode(tableNode, currentFormulaContext(layout)) || tableDataForNode(tableNode);
  if (!Array.isArray(rows) || !rows.length) return false;
  let matched = false;
  (layout.nodes || [])
    .filter((node) => node?.type === "viz")
    .filter((node) => !explicitVisualizationSourceTableId(node))
    .forEach((node) => {
      if (legacyVisualizationSourceTableOverrides.has(node.id)) return;
      const inferred = LiveVisualizationSourceModule.inferSourceFromLegacyVisualizationContent(node.content || "", rows, {
        cellAddress,
      });
      if (!inferred) return;
      legacyVisualizationSourceTableOverrides.set(node.id, {
        sourceTable: sourceTableId,
        sourceRange: inferred.sourceRange || "",
      });
      matched = true;
    });
  return matched;
}

function visualizationNodeWithLegacySource(node = {}) {
  if (explicitVisualizationSourceTableId(node)) return node;
  const override = legacyVisualizationSourceTableOverrides.get(node.id);
  if (!override?.sourceTable) return node;
  return {
    ...node,
    sourceTable: override.sourceTable,
    sourceRange: node.sourceRange || override.sourceRange || "",
  };
}

function dependentVisualizationIdsForTable(tableId, nodes = scene?.nodes || []) {
  const sourceTableId = LiveVisualizationSourceModule.normalizeSourceTableId(tableId);
  if (!sourceTableId) return [];
  return (Array.isArray(nodes) ? nodes : [])
    .filter((node) => node?.type === "viz")
    .filter((node) => visualizationSourceTableId(node) === sourceTableId)
    .map((node) => node.id)
    .filter(Boolean);
}

function refreshDependentVisualizationsForTable(tableId) {
  const ids = dependentVisualizationIdsForTable(tableId);
  if (!ids.length) return false;
  const nodeById = scene?.index?.nodeById || new Map((scene?.nodes || []).map((node) => [node.id, node]));
  const renderedIds = [];
  ids.forEach((id) => {
    const node = visualizationNodeWithLegacySource(nodeById.get(id));
    const nodeElement = document.querySelector(`[data-node-id="${CSS.escape(id)}"]`);
    if (!node || !nodeElement || nodeElement.querySelector?.('[contenteditable="true"]')) return;
    const result = renderAdapterRegistry.updateStaticNodeElement(nodeElement, node, staticRenderContextForNode(node));
    if (!result.handled) return;
    renderAdapterRegistry.bindNodeContent(nodeElement, node, staticBindContextForNode(node));
    renderNodeDecorations(nodeElement, node);
    renderedIds.push(id);
  });
  if (renderedIds.length) refreshRenderedConnectorsForNodeIds(renderedIds);
  return renderedIds.length > 0;
}

function tableFormulaReferencesNode(tableNode, nodeId) {
  if (!tableNode?.id || !nodeId || tableNode.id === nodeId) return false;
  const nodePattern = new RegExp(`(^|[^#A-Za-z0-9_-])#?${escapeRegExp(nodeId)}(?![A-Za-z0-9_-])`);
  return tableDataForNode(tableNode).some((row) =>
    (Array.isArray(row) ? row : []).some((cell) => {
      const value = String(cell || "").trim();
      return isFormulaCell(value) && nodePattern.test(value);
    }),
  );
}

function refreshFormulaDependentTablesForNode(nodeId) {
  if (!nodeId || !scene) return false;
  const dependentTables = (scene.nodes || [])
    .filter((node) => node?.type === "table")
    .filter((node) => tableFormulaReferencesNode(node, nodeId));
  if (!dependentTables.length) return false;
  const refreshedIds = [];
  refreshFormulaContext(scene);
  dependentTables.forEach((node) => {
    const nodeElement = document.querySelector(`[data-node-id="${CSS.escape(node.id)}"]`);
    if (!nodeElement || nodeElement.querySelector?.('[contenteditable="true"]')) return;
    const result = renderAdapterRegistry.updateTableContentElement(nodeElement, node, tableContentRenderContextForNode(node));
    if (!result.handled) return;
    bindTableContentInteractions(node, nodeElement);
    renderNodeDecorations(nodeElement, node);
    refreshedIds.push(node.id);
    refreshDependentVisualizationsForTable(node.id);
  });
  if (!refreshedIds.length) return false;
  refreshRenderedConnectorsForNodeIds(refreshedIds);
  scheduleFormulaLinksRefresh();
  renderTableCellSelection();
  return true;
}

function dirtyRenderMediaCropUpdate(op) {
  if (!op || op.type !== "media.crop" || !op.objectId) return false;
  const nodeElement = document.querySelector(`[data-node-id="${CSS.escape(op.objectId)}"]`);
  if (!nodeElement) return false;
  const nextScene = compileScene(parseBoard(el.source.value));
  const node = nextScene.nodes.find((item) => item.id === op.objectId);
  if (!node || node.type !== "media") return false;
  scene = nextScene;
  refreshFormulaContext(scene);
  const result = renderAdapterRegistry.updateStaticNodeElement(nodeElement, node, staticRenderContextForNode(node));
  if (!result.handled) return false;
  renderAdapterRegistry.bindNodeContent(nodeElement, node, staticBindContextForNode(node));
  renderNodeDecorations(nodeElement, node);
  recomputeSceneGeometry(scene);
  refreshRenderedConnectorsForNodeIds([node.id]);
  scheduleFormulaLinksRefresh();
  applySelection();
  refreshInspector();
  updateShapeOverlay();
  updateConnectorOverlay();
  renderCollaborators();
  renderTableCellSelection();
  return true;
}

function dirtyRenderMediaPlaybackUpdate(op) {
  if (!op || op.type !== "media.playback" || !op.objectId) return false;
  const nodeElement = document.querySelector(`[data-node-id="${CSS.escape(op.objectId)}"]`);
  if (!nodeElement) return false;
  const nextScene = compileScene(parseBoard(el.source.value));
  const node = nextScene.nodes.find((item) => item.id === op.objectId);
  if (!node || node.type !== "media") return false;
  scene = nextScene;
  refreshFormulaContext(scene);
  if (!applyMediaPlaybackToExistingElement(nodeElement, node)) return false;
  applySelection();
  refreshInspector();
  return true;
}

function applyMediaPlaybackToExistingElement(nodeElement, node) {
  if (!nodeElement || !node || node.type !== "media") return false;
  const video = nodeElement.querySelector?.("[data-media-sync-video='true']");
  if (!video) return false;
  video.dataset.playback = node.playback || "";
  video.dataset.playhead = node.playhead || "";
  video.dataset.playbackAt = node.playbackAt || "";
  video.dataset.currentTime = node.currentTime || "";
  syncMediaVideoElement(video, node);
  updateMediaPlayerControls(nodeElement, video);
  return true;
}

function tableLayoutRenderContextForNode(node) {
  const data = tableDataForNode(node);
  const view = tableViewMode(node);
  const display = tableDisplayMode(node);
  const colWidths = tableColumnWidths(node, tableColumnCount(data));
  const rowHeights = tableRowHeights(node, data.length, view);
  return {
    lock: lockInfo(node.id),
    view,
    display,
    colWidths,
    rowHeights,
    scrollIndicatorHtml: display === "compact" ? tableScrollIndicatorHtml(node, data, colWidths, rowHeights, view) : "",
  };
}

function tableContentRenderContextForNode(node) {
  return {
    ...tableLayoutRenderContextForNode(node),
    html: renderTableHtml(node),
    preserveScroll: true,
  };
}

function refreshRenderedConnectorsForNodeIds(nodeIds, options = {}) {
  const compiled = options.sceneOverride || scene;
  if (!compiled || !Array.isArray(nodeIds) || !nodeIds.length) return false;
  const updateOptions = { ...options };
  delete updateOptions.sceneOverride;
  const connectorsUpdated = updateRenderedArrowsForNodeIds(compiled, nodeIds, connectorCommitUpdateOptions(updateOptions));
  if (!connectorsUpdated) rerenderConnectorLayer(compiled);
  return connectorsUpdated;
}

function sceneWithNodeLayoutForConnectorRefresh(compiled, nodeId, layout) {
  if (!compiled?.nodes?.length || !nodeId || !layout) return compiled;
  let replaced = false;
  const nodes = compiled.nodes.map((node) => {
    if (node?.id !== nodeId) return node;
    replaced = true;
    return {
      ...node,
      x: layout.x,
      y: layout.y,
      width: layout.width,
      height: layout.height,
    };
  });
  return replaced ? { ...compiled, nodes } : compiled;
}

function dirtyRenderTableLayoutUpdate(op) {
  if (!op || !op.objectId || (op.type !== "object.resize" && op.type !== "table.layout.update")) return false;
  const nodeElement = document.querySelector(`[data-node-id="${CSS.escape(op.objectId)}"]`);
  if (!nodeElement || nodeElement.querySelector?.('[contenteditable="true"]')) return false;
  const nextScene = compileScene(parseBoard(el.source.value));
  const node = nextScene.nodes.find((item) => item.id === op.objectId);
  if (!node || node.type !== "table") return false;
  scene = nextScene;
  refreshFormulaContext(scene);
  const result = renderAdapterRegistry.updateTableLayoutElement(nodeElement, node, tableLayoutRenderContextForNode(node));
  if (!result.handled) return false;
  const objectLinkBadge = nodeElement.querySelector?.(".object-link-badge");
  if (objectLinkBadge) {
    nodeElement.classList.add("linked-node");
    bindObjectLinkBadge(objectLinkBadge);
  }
  recomputeSceneGeometry(scene);
  refreshRenderedConnectorsForNodeIds([node.id]);
  scheduleFormulaLinksRefresh();
  applySelection();
  refreshInspector();
  updateShapeOverlay();
  updateConnectorOverlay();
  renderCollaborators();
  renderTableCellSelection();
  return true;
}

function dirtyRenderTableContentUpdate(op) {
  if (!op || !op.objectId) return false;
  const isTableContentOperation = op.type === "table.cell.update" || op.type === "table.structure.update";
  const isObjectUpdate = op.type === "object.update";
  if (!isTableContentOperation && !isObjectUpdate) return false;
  const nodeElement = document.querySelector(`[data-node-id="${CSS.escape(op.objectId)}"]`);
  if (!nodeElement || nodeElement.querySelector?.('[contenteditable="true"]')) return false;
  const previousScene = scene;
  rememberLegacyVisualizationSourcesForTable(op.objectId, previousScene);
  const nextScene = compileScene(parseBoard(el.source.value));
  const node = nextScene.nodes.find((item) => item.id === op.objectId);
  if (!node || node.type !== "table") return false;
  scene = nextScene;
  refreshFormulaContext(scene);
  const result = renderAdapterRegistry.updateTableContentElement(nodeElement, node, tableContentRenderContextForNode(node));
  if (!result.handled) return false;
  bindTableContentInteractions(node, nodeElement);
  renderNodeDecorations(nodeElement, node);
  recomputeSceneGeometry(scene);
  refreshRenderedConnectorsForNodeIds([node.id]);
  refreshDependentVisualizationsForTable(node.id);
  scheduleFormulaLinksRefresh();
  applySelection();
  refreshInspector();
  updateShapeOverlay();
  updateConnectorOverlay();
  renderCollaborators();
  renderTableCellSelection();
  return true;
}

function dirtyRenderTextStyleUpdate(op) {
  if (!op || op.type !== "object.update" || !op.objectId) return false;
  const props = op.props || op.patch || {};
  const textStyleKeys = new Set(["font", "fontSize", "textSize", "color", "weight", "align"]);
  if (!Object.keys(props).some((key) => textStyleKeys.has(key))) return false;
  const nodeElement = document.querySelector(`[data-node-id="${CSS.escape(op.objectId)}"]`);
  if (!nodeElement || nodeElement.querySelector?.('[contenteditable="true"]')) return false;
  const nextScene = compileScene(parseBoard(el.source.value));
  const node = nextScene.nodes.find((item) => item.id === op.objectId);
  if (!node || node.type !== "text") return false;
  scene = nextScene;
  refreshFormulaContext(scene);
  const result = renderAdapterRegistry.updateTextStyleElement(nodeElement, node, { lock: lockInfo(node.id), textFontStack });
  if (!result.handled) return false;
  const content = nodeElement.querySelector(".text-content");
  if (content) syncLiveTextNodeBounds(node, nodeElement, content);
  const objectLinkBadge = nodeElement.querySelector?.(".object-link-badge");
  if (objectLinkBadge) {
    nodeElement.classList.add("linked-node");
    bindObjectLinkBadge(objectLinkBadge);
  }
  scheduleFormulaLinksRefresh();
  applySelection();
  refreshInspector();
  updateShapeOverlay();
  updateConnectorOverlay();
  renderCollaborators();
  renderTableCellSelection();
  return true;
}

function dirtyRenderRichContentUpdate(op) {
  if (!op || op.type !== "object.content.update" || !op.objectId) return false;
  const nodeElement = document.querySelector(`[data-node-id="${CSS.escape(op.objectId)}"]`);
  if (!nodeElement) return false;
  const nextScene = compileScene(parseBoard(el.source.value));
  const node = nextScene.nodes.find((item) => item.id === op.objectId);
  if (!node || !["text", "note", "math", "frame"].includes(node.type)) return false;
  scene = nextScene;
  refreshFormulaContext(scene);
  const result = renderAdapterRegistry.updateRichContentElement(nodeElement, node, richContentRenderContextForNode(node));
  if (!result.handled) return false;
  if (node.type === "text") {
    const content = nodeElement.querySelector(".text-content");
    if (content) syncLiveTextNodeBounds(node, nodeElement, content);
  } else if (node.type === "note") {
    const content = nodeElement.querySelector(".note-content");
    if (content) applyNoteTextFit(node, nodeElement, content, { grow: true });
  }
  bindMathVariableReferences(nodeElement, node);
  bindTaskInteractions(nodeElement, node);
  const objectLinkBadge = nodeElement.querySelector?.(".object-link-badge");
  if (objectLinkBadge) {
    nodeElement.classList.add("linked-node");
    bindObjectLinkBadge(objectLinkBadge);
  }
  recomputeSceneGeometry(scene);
  refreshRenderedConnectorsForNodeIds([node.id]);
  scheduleFormulaLinksRefresh();
  applySelection();
  refreshInspector();
  updateShapeOverlay();
  updateConnectorOverlay();
  renderCollaborators();
  renderTableCellSelection();
  return true;
}

function commentRenderContextForNode(node) {
  return staticRenderContextForNode(node);
}

function dirtyRenderCommentUpdate(op) {
  if (!op || !op.objectId) return false;
  const isContentUpdate = op.type === "object.content.update";
  const isContentLayoutUpdate = op.type === "object.content.layout.update";
  const isStatusUpdate = op.type === "object.update" && Object.keys(op.props || op.patch || {})
    .some((key) => key === "status" || key === "ready");
  if (!isContentUpdate && !isContentLayoutUpdate && !isStatusUpdate) return false;
  const nodeElement = document.querySelector(`[data-node-id="${CSS.escape(op.objectId)}"]`);
  if (!nodeElement) return false;
  const nextScene = compileScene(parseBoard(el.source.value));
  const node = nextScene.nodes.find((item) => item.id === op.objectId);
  if (!node || node.type !== "comment") return false;
  scene = nextScene;
  refreshFormulaContext(scene);
  if (isContentLayoutUpdate) {
    renderAdapterRegistry.updateNodeShellElement(nodeElement, node, { lock: lockInfo(node.id) });
  }
  const result = renderAdapterRegistry.updateCommentElement(nodeElement, node, commentRenderContextForNode(node));
  if (!result.handled) return false;
  renderAdapterRegistry.bindNodeContent(nodeElement, node, staticBindContextForNode(node));
  renderNodeDecorations(nodeElement, node);
  recomputeSceneGeometry(scene);
  refreshRenderedConnectorsForNodeIds([node.id]);
  scheduleFormulaLinksRefresh();
  applySelection();
  refreshInspector();
  updateShapeOverlay();
  updateConnectorOverlay();
  renderCollaborators();
  renderTableCellSelection();
  return true;
}

function dirtyRenderAssignUpdate(op) {
  if (!op || !op.objectId) return false;
  const isContentLayoutUpdate = op.type === "object.content.layout.update";
  const isContentUpdate = op.type === "object.content.update";
  const isAssignMetadataUpdate = op.type === "object.update" && Object.keys(op.props || op.patch || {})
    .some((key) => ["to", "assigneeId", "assigneeName", "assigneeAvatar", "assigneeColor", "status", "state"].includes(key));
  if (!isContentLayoutUpdate && !isContentUpdate && !isAssignMetadataUpdate) return false;
  const nodeElement = document.querySelector(`[data-node-id="${CSS.escape(op.objectId)}"]`);
  if (!nodeElement) return false;
  const nextScene = compileScene(parseBoard(el.source.value));
  const node = nextScene.nodes.find((item) => item.id === op.objectId);
  if (!node || node.type !== "assign") return false;
  scene = nextScene;
  refreshFormulaContext(scene);
  const result = renderAdapterRegistry.updateAssignElement(nodeElement, node, staticRenderContextForNode(node));
  if (!result.handled) return false;
  renderAdapterRegistry.bindNodeContent(nodeElement, node, staticBindContextForNode(node));
  renderNodeDecorations(nodeElement, node);
  recomputeSceneGeometry(scene);
  refreshRenderedConnectorsForNodeIds([node.id]);
  scheduleFormulaLinksRefresh();
  applySelection();
  refreshInspector();
  updateShapeOverlay();
  updateConnectorOverlay();
  renderCollaborators();
  renderTableCellSelection();
  return true;
}

function dirtyRenderArrowUpdate(op) {
  if (!op || op.type !== "object.update" || !op.objectId) return false;
  const props = op.props || op.patch || {};
  if (!Object.prototype.hasOwnProperty.call(props, "label")) return false;
  const previousLabel = String(op.previous?.label || "");
  const nextLabel = String(props.label || "");
  if (!previousLabel || !nextLabel) return false;
  const nextScene = compileScene(parseBoard(el.source.value));
  const arrow = nextScene.index?.arrowById?.get(op.objectId) || nextScene.arrows.find((item) => item.id === op.objectId);
  if (!arrow) return false;
  scene = nextScene;
  refreshFormulaContext(scene);
  recomputeSceneGeometry(scene);
  const updated = updateRenderedArrowElements(scene, [op.objectId], connectorCommitUpdateOptions());
  if (!updated) return false;
  applySelection();
  refreshInspector();
  updateConnectorOverlay();
  renderCollaborators();
  return true;
}

function dirtyRenderArrowCreateUpdate(op) {
  if (!op || op.type !== "arrow.create" || !op.objectId) return false;
  const nextScene = compileScene(parseBoard(el.source.value));
  const arrow = nextScene.index?.arrowById?.get(op.objectId) || nextScene.arrows.find((item) => item.id === op.objectId);
  if (!arrow) return false;
  scene = nextScene;
  refreshFormulaContext(scene);
  rerenderConnectorLayer(scene);
  scheduleFormulaLinksRefresh();
  applySelection();
  refreshInspector();
  updateConnectorOverlay();
  renderCollaborators();
  renderTableCellSelection();
  return true;
}

function removeRenderedArrowElements(arrowIds = []) {
  const layer = el.world.querySelector(".connector-layer");
  if (!layer) return true;
  const elementMap = connectorLayerAdapter.elementMap(layer);
  arrowIds.forEach((arrowId) => {
    const elements = connectorLayerAdapter.arrowElements(layer, arrowId);
    if (elements) {
      elements.hitPath?.remove();
      elements.linePath?.remove();
      elements.label?.remove();
    } else {
      layer.querySelectorAll(`[data-arrow-id="${CSS.escape(arrowId)}"]`).forEach((item) => item.remove());
    }
    elementMap?.delete?.(arrowId);
  });
  return true;
}

function dirtyRenderDeleteUpdate(op) {
  if (!op || op.type !== "object.delete") return false;
  const ids = Array.isArray(op.ids) ? op.ids.filter(Boolean) : op.objectId ? [op.objectId] : [];
  if (!ids.length) return false;
  const nextScene = compileScene(parseBoard(el.source.value));
  ids.forEach((id) => {
    document.querySelector(`[data-node-id="${CSS.escape(id)}"]`)?.remove();
  });
  removeRenderedArrowElements(ids);
  scene = nextScene;
  refreshFormulaContext(scene);
  recomputeSceneGeometry(scene);
  scheduleFormulaLinksRefresh();
  applySelection();
  refreshInspector();
  updateShapeOverlay();
  updateConnectorOverlay();
  renderCollaborators();
  renderTableCellSelection();
  return true;
}

function dirtyNodeShellTargetIdsForOperation(op) {
  if (!op) return [];
  if (op.type === "object.move") {
    const moves = Array.isArray(op.moves) ? op.moves : op.objectId ? [op] : [];
    return [...new Set(moves.map((move) => move.objectId || move.id).filter(Boolean))];
  }
  if (op.type === "object.resize" || op.type === "object.rotate") {
    return op.objectId ? [op.objectId] : [];
  }
  return [];
}

function dirtyRenderNodeShellUpdate(op) {
  const targetIds = dirtyNodeShellTargetIdsForOperation(op);
  if (!targetIds.length) return false;
  const nextScene = compileScene(parseBoard(el.source.value));
  const nodeById = new Map(nextScene.nodes.map((node) => [node.id, node]));
  const elementById = new Map();
  for (const id of targetIds) {
    const node = nodeById.get(id);
    const nodeElement = document.querySelector(`[data-node-id="${CSS.escape(id)}"]`);
    if (!node || !nodeElement || nodeElement.querySelector?.('[contenteditable="true"]')) return false;
    if (op.type === "object.resize" && node.type === "table") return false;
    elementById.set(id, nodeElement);
  }
  scene = nextScene;
  refreshFormulaContext(scene);
  for (const id of targetIds) {
    const node = nodeById.get(id);
    const nodeElement = elementById.get(id);
    const result = renderAdapterRegistry.updateNodeShellElement(nodeElement, node, { lock: lockInfo(node.id) });
    if (!result.handled) return false;
    const objectLinkBadge = nodeElement.querySelector?.(".object-link-badge");
    if (objectLinkBadge) {
      nodeElement.classList.add("linked-node");
      bindObjectLinkBadge(objectLinkBadge);
    }
    if (node.type === "note") applyNoteTextFit(node, nodeElement, nodeElement.querySelector(".note-content"));
  }
  recomputeSceneGeometry(scene);
  refreshRenderedConnectorsForNodeIds(targetIds);
  scheduleFormulaLinksRefresh();
  applySelection();
  refreshInspector();
  updateShapeOverlay();
  updateConnectorOverlay();
  renderCollaborators();
  renderTableCellSelection();
  return true;
}

function renderAfterBoardOperation(op, options = {}) {
  const rendered = postOperationRenderPolicy.renderOne(op, options);
  refreshCommunicationPanel();
  return rendered;
}

function renderAfterBoardOperations(ops, options = {}) {
  const rendered = postOperationRenderPolicy.renderMany(ops, options);
  refreshCommunicationPanel();
  return rendered;
}

function renderAfterInlineRichContentEdit(objectId) {
  return renderAfterBoardOperation({ type: "object.content.update", objectId });
}

function bindNoteContentInteractions(div, node) {
  const content = div.querySelector(".note-content");
  if (!content) return;
  applyNoteTextFit(node, div, content);
  content.addEventListener("focus", () => {
    div.classList.add("editing");
    beginElementHistoryBatch(content);
    selectNode(node.id, { focusBoard: false, skipSourceSync: true });
    acquireEditLock(node.id).then((ok) => {
      if (!ok) {
        content.blur();
        el.status.textContent = `Locked by ${lockInfo(node.id)?.name || "someone"}`;
      }
    });
  });
  content.addEventListener("input", () => {
    applyRichMarkdownShortcut(content);
    updateBoardLinkSuggestions(content);
    const nextContent = htmlToMarkdown(content);
    replaceBlockContent(node.id, nextContent);
    scheduleRealtimeNoteContentStream(node.id, nextContent);
    applyNoteTextFit(node, div, content, { grow: true });
    el.status.textContent = `Editing #${node.id}`;
  });
  content.addEventListener("blur", (event) => {
    if (shouldKeepInlineEditForLinkDialog(event, content)) return;
    closeBoardLinkSuggestions();
    div.classList.remove("editing");
    endElementHistoryBatch(content);
    content.removeAttribute("contenteditable");
    const nextContent = htmlToMarkdown(content);
    replaceBlockContent(node.id, nextContent);
    scheduleRealtimeNoteContentStream(node.id, nextContent);
    flushRealtimeNoteContentStream(node.id);
    commitLiveNoteSizeIfNeeded(node);
    releaseEditLock(node.id);
    renderAfterInlineRichContentEdit(node.id);
    selectNode(node.id, { focusBoard: false });
  });
  content.addEventListener("pointerdown", (event) => {
    if (isBoardLinkEvent(event)) return;
    if (handleFormulaReferencePointer(event, { kind: "node", node })) return;
    if (openRangeValuePopoverForDisplayTarget(event)) return;
    event.stopPropagation();
    selectNode(node.id, { focusBoard: false, skipSourceSync: true });
  });
  content.addEventListener("keydown", (event) => {
    if (handleBoardLinkSuggestionKeydown(event)) return;
  });
}

function bindFrameContentInteractions(div, node) {
  const title = div.querySelector(".frame-title");
  const content = div.querySelector(".frame-content");
  if (!content) return;
  title?.addEventListener("pointerdown", (event) => {
    event.stopPropagation();
    selectNode(node.id, { focusBoard: false, skipSourceSync: true });
  });
  title?.addEventListener("dblclick", (event) => {
    event.preventDefault();
    event.stopPropagation();
    editFrameTitle(node.id, div);
  });
  content.addEventListener("focus", () => {
    div.classList.add("editing");
    beginElementHistoryBatch(content);
    selectNode(node.id, { focusBoard: false, skipSourceSync: true });
    acquireEditLock(node.id).then((ok) => {
      if (!ok) {
        content.blur();
        el.status.textContent = `Locked by ${lockInfo(node.id)?.name || "someone"}`;
      }
    });
  });
  content.addEventListener("input", () => {
    applyRichMarkdownShortcut(content);
    updateBoardLinkSuggestions(content);
    replaceBlockContent(node.id, frameContentWithBody(node.content, htmlToMarkdown(content)));
    el.status.textContent = `Editing #${node.id}`;
  });
  content.addEventListener("blur", (event) => {
    if (shouldKeepInlineEditForLinkDialog(event, content)) return;
    closeBoardLinkSuggestions();
    div.classList.remove("editing");
    endElementHistoryBatch(content);
    content.removeAttribute("contenteditable");
    replaceBlockContent(node.id, frameContentWithBody(node.content, htmlToMarkdown(content)));
    releaseEditLock(node.id);
    renderAfterInlineRichContentEdit(node.id);
    selectNode(node.id, { focusBoard: false });
  });
  content.addEventListener("pointerdown", (event) => {
    if (isBoardLinkEvent(event)) return;
    if (openRangeValuePopoverForDisplayTarget(event)) return;
    event.stopPropagation();
    selectNode(node.id, { focusBoard: false, skipSourceSync: true });
  });
  content.addEventListener("keydown", (event) => {
    if (handleBoardLinkSuggestionKeydown(event)) return;
  });
}

function bindCommentContentInteractions(div, node) {
  const content = div.querySelector(".comment-body");
  const commentParts = commentContentParts(node.content || "");
  content?.addEventListener("focus", () => {
    div.classList.add("editing");
    beginElementHistoryBatch(content);
    selectNode(node.id, { focusBoard: false, skipSourceSync: true });
    acquireEditLock(node.id).then((ok) => {
      if (!ok) {
        content.blur();
        el.status.textContent = `Locked by ${lockInfo(node.id)?.name || "someone"}`;
      }
    });
  });
  content?.addEventListener("input", () => {
    applyRichMarkdownShortcut(content);
    updateBoardLinkSuggestions(content);
    replaceBlockContent(node.id, commentContentWithParts(htmlToMarkdown(content), commentParts.repliesSource));
    el.status.textContent = `Editing #${node.id}`;
  });
  content?.addEventListener("blur", (event) => {
    if (shouldKeepInlineEditForLinkDialog(event, content)) return;
    closeBoardLinkSuggestions();
    div.classList.remove("editing");
    endElementHistoryBatch(content);
    content.removeAttribute("contenteditable");
    replaceBlockContent(node.id, commentContentWithParts(htmlToMarkdown(content), commentParts.repliesSource));
    releaseEditLock(node.id);
    renderAfterInlineRichContentEdit(node.id);
    selectNode(node.id, { focusBoard: false });
  });
  content?.addEventListener("pointerdown", (event) => {
    if (isBoardLinkEvent(event)) return;
    if (openRangeValuePopoverForDisplayTarget(event)) return;
    if (content.isContentEditable) {
      event.stopPropagation();
      selectNode(node.id, { focusBoard: false, skipSourceSync: true });
    }
  });
  content?.addEventListener("keydown", (event) => {
    if (handleBoardLinkSuggestionKeydown(event)) return;
  });
  bindCommentControls(div, node);
}

function bindTextContentInteractions(div, node) {
  const content = div.querySelector(".text-content");
  if (!content) return;
  content.addEventListener("focus", () => {
    div.classList.add("editing");
    beginElementHistoryBatch(content);
    selectNode(node.id, { focusBoard: false, skipSourceSync: true });
    acquireEditLock(node.id).then((ok) => {
      if (!ok) {
        content.blur();
        el.status.textContent = `Locked by ${lockInfo(node.id)?.name || "someone"}`;
      }
    });
  });
  content.addEventListener("input", () => {
    normalizeTextElementLineBreaks(content);
    updateBoardLinkSuggestions(content);
    replaceBlockContent(node.id, textElementToMarkdown(content));
    syncLiveTextNodeBounds(node, div, content);
    el.status.textContent = `Editing #${node.id}`;
  });
  content.addEventListener("keydown", (event) => {
    if (handleBoardLinkSuggestionKeydown(event)) return;
    if (event.key !== "Backspace") return;
    if (!removeTrailingEmptyTextLineAtCaret(content)) return;
    event.preventDefault();
    replaceBlockContent(node.id, textElementToMarkdown(content));
    syncLiveTextNodeBounds(node, div, content);
    el.status.textContent = `Editing #${node.id}`;
  });
  content.addEventListener("blur", (event) => {
    if (shouldKeepInlineEditForLinkDialog(event, content)) return;
    closeBoardLinkSuggestions();
    div.classList.remove("editing");
    endElementHistoryBatch(content);
    content.removeAttribute("contenteditable");
    normalizeTextElementLineBreaks(content);
    const markdown = textElementToMarkdown(content);
    const convertedToMath = replaceTextInputWithMathNodeIfBracketed(node, markdown);
    if (!convertedToMath) replaceBlockContent(node.id, markdown);
    releaseEditLock(node.id);
    renderAfterInlineRichContentEdit(node.id);
    selectNode(node.id, { focusBoard: false });
  });
  content.addEventListener("pointerdown", (event) => {
    if (isBoardLinkEvent(event)) return;
    if (handleFormulaReferencePointer(event, { kind: "node", node })) return;
    if (openRangeValuePopoverForDisplayTarget(event)) return;
    event.stopPropagation();
    selectNode(node.id, { focusBoard: false, skipSourceSync: true });
  });
}

function latexFromTextToolInput(value) {
  return TextLatexInputModule.latexFromBracketedText(value).latex;
}

function replaceTextInputWithMathNodeIfBracketed(node, markdown) {
  const latex = latexFromTextToolInput(markdown);
  if (!latex) return false;
  const size = mathNodeSize({
    width: Math.max(MATH_NODE_DEFAULT_WIDTH, Number(node.width) || 0),
    height: MATH_NODE_DEFAULT_HEIGHT,
  });
  replaceBlockHeader(node.id, () => `:::math #${node.id} at(${roundCoord(node.x)},${roundCoord(node.y)}) size(${size.width},${size.height})`);
  replaceBlockContent(node.id, latex);
  el.status.textContent = `Converted #${node.id} to LaTeX`;
  return true;
}

function bindAssignmentCardInteractions(div, node) {
  const content = div.querySelector(".assign-card-body");
  content?.addEventListener("focus", () => {
    div.classList.add("editing");
    beginElementHistoryBatch(content);
    selectNode(node.id, { focusBoard: false, skipSourceSync: true });
    acquireEditLock(node.id).then((ok) => {
      if (!ok) {
        content.blur();
        el.status.textContent = `Locked by ${lockInfo(node.id)?.name || "someone"}`;
      }
    });
  });
  content?.addEventListener("input", () => {
    applyRichMarkdownShortcut(content);
    updateBoardLinkSuggestions(content);
    const nextContent = htmlToMarkdown(content);
    replaceBlockContent(node.id, nextContent);
    syncAssignCardElementLayout(node, div, nextContent, { keepBottomEdge: true });
    el.status.textContent = `Editing #${node.id}`;
  });
  content?.addEventListener("blur", (event) => {
    if (shouldKeepInlineEditForLinkDialog(event, content)) return;
    closeBoardLinkSuggestions();
    div.classList.remove("editing");
    content.removeAttribute("contenteditable");
    const nextContent = htmlToMarkdown(content);
    replaceBlockContent(node.id, nextContent);
    commitAssignCardLayoutInSource(node, nextContent, { keepBottomEdge: true });
    endElementHistoryBatch(content);
    releaseEditLock(node.id);
    render({ fit: false });
    selectNode(node.id, { focusBoard: false });
  });
  content?.addEventListener("pointerdown", (event) => {
    if (isBoardLinkEvent(event)) return;
    if (handleFormulaReferencePointer(event, { kind: "node", node })) return;
    if (openRangeValuePopoverForDisplayTarget(event)) return;
    if (content.isContentEditable) {
      event.stopPropagation();
      selectNode(node.id, { focusBoard: false, skipSourceSync: true });
    }
  });
  content?.addEventListener("keydown", (event) => {
    if (handleBoardLinkSuggestionKeydown(event)) return;
  });
  div.querySelectorAll(".assign-edge-tab").forEach((button) => {
    let handledOnPointerDown = false;
    button.addEventListener("pointerdown", (event) => {
      handledOnPointerDown = true;
      handleAssignEdgeTabClick(event, node);
    });
    button.addEventListener("click", (event) => {
      if (handledOnPointerDown) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      handleAssignEdgeTabClick(event, node);
    });
  });
}

function shouldOpenInlineRichEditOnDoubleClick(type) {
  return ["note", "text", "frame", "assign", "comment"].includes(type);
}

function renderNode(node) {
  if (node?.type === "note") enforceNoteSquareAndColor(node);
  const lock = lockInfo(node.id);
  const div = renderAdapterRegistry.createNodeElement(node, { document, lock });
  const staticRender = renderAdapterRegistry.renderStaticNodeContent(div, node, staticRenderContextForNode(node));

  if (staticRender.handled) {
    renderAdapterRegistry.bindNodeContent(div, node, staticBindContextForNode(node));
  }

  renderNodeDecorations(div, node);

  div.addEventListener("click", (event) => {
    if (isBoardLinkEvent(event)) return;
    if (hasActivePlacementTool()) return;
    event.stopPropagation();
    if (clickSuppressionState.consumeNodeClick()) return;
    if (isShiftSelectModifier(event) && node.type !== "origin") {
      toggleNodeSelection(node.id);
      return;
    }
    if (openRangeValuePopoverForInlineNode(event, node, div)) return;
    if (node.type === "frame" && !isFrameEdgeEvent(event, div)) {
      selectNode(node.id, { focusBoard: true });
      return;
    }
    if (node.type === "deck") {
      openDeckMenu(node);
      selectNode(node.id, { focusBoard: true });
      return;
    }
    selectNode(node.id, { focusBoard: true });
  });
  div.addEventListener("dblclick", (event) => {
    if (hasActivePlacementTool()) return;
    event.stopPropagation();
    if (shouldOpenInlineRichEditOnDoubleClick(node.type)) {
      enterRichTextEdit(node.id, div);
    } else if (node.type === "media") {
      selectNode(node.id, { focusBoard: true });
      enterCropMode(node.id);
    } else if (node.type === "table") {
      const cell = event.target.closest?.(".table-cell");
      if (cell) editTableCell(node.id, cell);
      else selectNode(node.id, { focusBoard: true });
    } else if (node.type === "shape") {
      editShapeLabel(node.id, div);
    } else if (node.type === "math") {
      selectNode(node.id, { focusEditor: true });
    } else {
      selectNode(node.id, { focusEditor: true });
    }
  });
  div.addEventListener("contextmenu", (event) => {
    if (clickSuppressionState.consumeContextMenu()) {
      event.preventDefault();
      return;
    }
    openBoardContextMenu(event, { kind: node.type === "table" ? "table" : "node", node });
  });
  div.addEventListener("pointerdown", startNodeDrag);
  el.world.appendChild(div);
  if (node.type === "note") {
    const content = div.querySelector(".note-content");
    applyNoteTextFit(node, div, content);
    requestAnimationFrame(() => {
      if (div.isConnected) applyNoteTextFit(node, div, content);
    });
  }
}

function enforceNoteSquareAndColor(node) {
  const width = Math.max(40, Number(node.width) || NOTE_BASE_SIZE);
  const height = Number(node.height);
  node.width = width;
  if (!Number.isFinite(height) || height < width - 0.5) node.height = width;
  if (!normalizeOptionalHex(node.color || node.fill)) node.color = notePalette[0].color;
}

function pdfReaderMode(node) {
  return node?.mode === "page" ? "page" : "scroll";
}

function pdfReaderPage(node) {
  return Math.max(1, Math.round(Number(node?.page || 1)) || 1);
}

function loadPdfJs() {
  return pdfRenderState.loadLibrary(() => import(PDFJS_LIBRARY_URL).then((pdfjs) => {
    pdfjs.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
    return pdfjs;
  }));
}

function pdfCanvasOutputScale() {
  return pdfRenderState.outputScale({
    devicePixelRatio: window.devicePixelRatio || 1,
    boardScale: view?.scale || 1,
  });
}

function pdfReaderRenderWidth(body, node) {
  const width = Number(body?.clientWidth || 0) || Number(node?.width || 0) || 640;
  return Math.max(120, Math.floor(width - 28));
}

function pdfReaderRenderHeight(body, node) {
  const height = Number(body?.clientHeight || 0) || Math.max(240, Number(node?.height || 0) - 38) || 760;
  return Math.max(120, Math.floor(height - 28));
}

function getPdfDocument(pdfjs, src) {
  const key = String(src || "");
  return pdfRenderState.getDocument(pdfjs, key, {
    cMapUrl: PDFJS_CMAP_URL,
    cMapPacked: true,
    standardFontDataUrl: PDFJS_STANDARD_FONT_URL,
  });
}

function pdfReaderPageNumbers(pdf, mode, page) {
  const count = Math.max(1, Number(pdf?.numPages || 1));
  if (mode === "page") return [clampValue(page, 1, count)];
  return Array.from({ length: count }, (_item, index) => index + 1);
}

function pdfReaderRenderKey(reader, node, body) {
  const mode = pdfReaderMode(node);
  const page = pdfReaderPage(node);
  return pdfRenderState.renderKey({
    src: reader?.dataset?.pdfSrc || "",
    mode,
    page,
    width: pdfReaderRenderWidth(body, node),
    height: pdfReaderRenderHeight(body, node),
    outputScale: pdfCanvasOutputScale(),
  });
}

function schedulePdfReaderRender(nodeElement, node) {
  if (!nodeElement || !node || node.type !== "pdf") return;
  requestAnimationFrame(() => {
    renderPdfReaderCanvas(nodeElement, node);
  });
}

function pdfReaderPageShellIsVisible(host, shell) {
  const hostHeight = Number(host?.clientHeight || 0);
  if (!hostHeight) return true;
  const top = Number(shell.offsetTop || 0);
  const bottom = top + Number(shell.offsetHeight || 0);
  const min = Math.max(0, Number(host.scrollTop || 0) - hostHeight * 0.75);
  const max = Number(host.scrollTop || 0) + hostHeight * 1.75;
  return bottom >= min && top <= max;
}

function bindPdfReaderVisibleRender(host) {
  if (!host || host.__tomcPdfVisibleRenderBound) return;
  host.__tomcPdfVisibleRenderBound = true;
  host.addEventListener("scroll", () => schedulePdfReaderVisiblePageRender(host), { passive: true });
}

function schedulePdfReaderVisiblePageRender(host) {
  if (!host || host.__tomcPdfVisibleRenderFrame) return;
  host.__tomcPdfVisibleRenderFrame = requestAnimationFrame(() => {
    host.__tomcPdfVisibleRenderFrame = null;
    renderVisiblePdfReaderPages(host);
  });
}

async function renderPdfReaderCanvasPage(host, shell) {
  const pdf = host?.__tomcPdfDocument;
  const token = host?.dataset?.pdfRenderToken || "";
  const outputScale = Number(host?.dataset?.pdfOutputScale || 1) || 1;
  const pageNumber = Math.max(1, Math.round(Number(shell?.dataset?.pdfPage || 1)) || 1);
  const viewportScale = Number(shell?.dataset?.pdfViewportScale || 1) || 1;
  if (!pdf || !host || !shell || !token || shell.dataset.pdfRenderState === "rendered" || shell.dataset.pdfRenderState === "rendering") return false;
  shell.dataset.pdfRenderState = "rendering";
  try {
    const page = await pdf.getPage(pageNumber);
    if (host.dataset.pdfRenderToken !== token) return false;
    const viewport = page.getViewport({ scale: viewportScale });
    const canvas = document.createElement("canvas");
    canvas.className = "pdf-reader-canvas";
    canvas.dataset.pdfPage = String(pageNumber);
    canvas.width = Math.max(1, Math.floor(viewport.width * outputScale));
    canvas.height = Math.max(1, Math.floor(viewport.height * outputScale));
    canvas.style.width = `${Math.floor(viewport.width)}px`;
    canvas.style.height = `${Math.floor(viewport.height)}px`;
    const canvasContext = canvas.getContext("2d", { alpha: false });
    if (!canvasContext) return false;
    canvasContext.fillStyle = "#fff";
    canvasContext.fillRect(0, 0, canvas.width, canvas.height);
    shell.replaceChildren(canvas);
    const transform = outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : null;
    await page.render({ canvasContext, viewport, transform }).promise;
    if (host.dataset.pdfRenderToken !== token) return false;
    shell.dataset.pdfRenderState = "rendered";
    return true;
  } catch (error) {
    shell.dataset.pdfRenderState = "failed";
    throw error;
  }
}

async function renderVisiblePdfReaderPages(host) {
  const pdf = host?.__tomcPdfDocument;
  const mode = host?.dataset?.pdfMode || "scroll";
  if (!pdf || !host) return false;
  const shells = [...host.querySelectorAll(".pdf-reader-canvas-page")];
  const candidates = shells
    .filter((shell) => mode === "page" || pdfReaderPageShellIsVisible(host, shell))
    .filter((shell) => shell.dataset.pdfRenderState !== "rendered" && shell.dataset.pdfRenderState !== "rendering")
    .slice(0, mode === "page" ? 1 : 4);
  try {
    for (const shell of candidates) {
      await renderPdfReaderCanvasPage(host, shell);
    }
    return candidates.length > 0;
  } catch (error) {
    const reader = host.closest?.(".pdf-reader");
    console.warn("PDF.js page render failed, falling back to native viewer", error);
    reader?.classList.add("pdf-render-fallback");
    return false;
  }
}

async function renderPdfReaderCanvas(nodeElement, node) {
  const reader = nodeElement?.querySelector?.(".pdf-reader");
  const host = reader?.querySelector?.("[data-pdf-canvas-host]");
  const body = reader?.querySelector?.(".pdf-reader-body");
  if (!reader || !host || !body || !node || node.type !== "pdf") return false;
  const src = reader.dataset.pdfSrc || resolveMediaSrc(node.src || "").src;
  if (!src) return false;
  const width = pdfReaderRenderWidth(body, node);
  const height = pdfReaderRenderHeight(body, node);
  if (width < 20 || height < 20) {
    schedulePdfReaderRender(nodeElement, node);
    return false;
  }
  const renderKey = pdfReaderRenderKey(reader, node, body);
  if (host.dataset.pdfRenderKey === renderKey && reader.classList.contains("pdf-render-ready")) return true;
  const token = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  host.dataset.pdfRenderToken = token;
  host.dataset.pdfRenderKey = renderKey;
  reader.classList.remove("pdf-render-ready", "pdf-render-fallback");
  reader.querySelector("[data-pdf-loading]")?.removeAttribute("hidden");
  try {
    const pdfjs = await loadPdfJs();
    if (host.dataset.pdfRenderToken !== token) return false;
    const pdf = await getPdfDocument(pdfjs, src);
    if (host.dataset.pdfRenderToken !== token) return false;
    const mode = pdfReaderMode(node);
    const pageNumbers = pdfReaderPageNumbers(pdf, mode, pdfReaderPage(node));
    const outputScale = pdfCanvasOutputScale();
    host.replaceChildren();
    host.__tomcPdfDocument = pdf;
    host.dataset.pdfOutputScale = String(outputScale);
    host.dataset.pdfMode = mode;
    for (const pageNumber of pageNumbers) {
      if (host.dataset.pdfRenderToken !== token) return false;
      const page = await pdf.getPage(pageNumber);
      const baseViewport = page.getViewport({ scale: 1 });
      const fitScale = mode === "page"
        ? Math.min(width / baseViewport.width, height / baseViewport.height)
        : width / baseViewport.width;
      const viewport = page.getViewport({ scale: Math.max(0.1, fitScale) });
      const pageShell = document.createElement("div");
      pageShell.className = "pdf-reader-canvas-page";
      pageShell.dataset.pdfPage = String(pageNumber);
      pageShell.dataset.pdfViewportScale = String(Math.max(0.1, fitScale));
      pageShell.dataset.pdfRenderState = "pending";
      pageShell.style.width = `${Math.floor(viewport.width)}px`;
      pageShell.style.height = `${Math.floor(viewport.height)}px`;
      host.appendChild(pageShell);
    }
    if (host.dataset.pdfRenderToken !== token) return false;
    reader.dataset.pdfPageCount = String(pdf.numPages || "");
    reader.classList.add("pdf-render-ready");
    bindPdfReaderVisibleRender(host);
    schedulePdfReaderVisiblePageRender(host);
    return true;
  } catch (error) {
    console.warn("PDF.js render failed, falling back to native viewer", error);
    reader.classList.add("pdf-render-fallback");
    return false;
  }
}

function schedulePdfReaderRendersForScale() {
  const nextScale = pdfCanvasOutputScale();
  if (!pdfRenderState.claimScaleRenderFrame(nextScale)) return;
  requestAnimationFrame(() => {
    pdfRenderState.finishScaleRenderFrame();
    document.querySelectorAll(".pdf-node").forEach((nodeElement) => {
      const nodeId = nodeElement.dataset.nodeId;
      const node = nodeId ? scene?.nodes.find((item) => item.id === nodeId) : null;
      if (node?.type === "pdf") schedulePdfReaderRender(nodeElement, node);
    });
  });
}

let mediaChromeLoadPromise = null;

function mediaPlayerShellFor(root) {
  return root?.matches?.(".media-player-render") ? root : root?.querySelector?.(".media-player-render");
}

function setMediaChromeShellState(root, state) {
  const player = mediaPlayerShellFor(root);
  [root, player].filter(Boolean).forEach((target) => {
    target.classList.toggle("media-chrome-ready", state === "ready");
    target.classList.toggle("media-native-fallback", state === "fallback");
  });
}

function ensureMediaChromeLoaded(root, video) {
  if (!root || !video) return Promise.resolve(false);
  if (customElements?.get?.("media-controller")) {
    setMediaChromeShellState(root, "ready");
    video.controls = false;
    return Promise.resolve(true);
  }
  setMediaChromeShellState(root, "fallback");
  video.controls = true;
  if (!mediaChromeLoadPromise) {
    mediaChromeLoadPromise = import(MEDIA_CHROME_MODULE_URL)
      .then(() => Boolean(customElements?.get?.("media-controller")))
      .catch((error) => {
        reportClientError({
          kind: "media-player-shell",
          message: error?.message || "Media Chrome failed to load",
          stack: error?.stack || "",
          source: MEDIA_CHROME_MODULE_URL,
        });
        return false;
      });
  }
  return mediaChromeLoadPromise.then((loaded) => {
    if (!loaded || !root.isConnected) return false;
    setMediaChromeShellState(root, "ready");
    video.controls = false;
    return true;
  });
}

function bindMediaPlaybackInteractions(root, node) {
  const video = root.querySelector?.("[data-media-sync-video='true']");
  root.querySelectorAll?.("[data-media-player-control], [data-media-player-control] *, [data-media-timecode-action]").forEach((control) => {
    control.addEventListener("pointerdown", (event) => event.stopPropagation());
    control.addEventListener("click", (event) => event.stopPropagation());
  });
  if (video) {
    ensureMediaChromeLoaded(root, video).then(() => updateMediaPlayerControls(root, video));
    syncMediaVideoElement(video, node);
    video.addEventListener("loadedmetadata", () => updateMediaPlayerControls(root, video));
    video.addEventListener("timeupdate", () => updateMediaPlayerControls(root, video));
    video.addEventListener("play", () => {
      updateMediaPlayerControls(root, video);
      commitMediaPlaybackFromVideo(node, video, "play");
    });
    video.addEventListener("pause", () => {
      updateMediaPlayerControls(root, video);
      commitMediaPlaybackFromVideo(node, video, "pause");
    });
    video.addEventListener("seeked", () => commitMediaPlaybackFromVideo(node, video, "seek"));
    video.addEventListener("volumechange", () => {
      updateMediaPlayerControls(root, video);
      commitMediaPlaybackFromVideo(node, video, "volume");
    });
  }
  root.querySelectorAll?.("[data-media-playback-action]").forEach((control) => {
    control.addEventListener("pointerdown", (event) => {
      event.stopPropagation();
      if (control.dataset.mediaPlaybackAction === "scrub" || control.dataset.mediaPlaybackAction === "volume") return;
      event.preventDefault();
      control.dataset.mediaPointerActionHandled = "true";
      performMediaPlaybackControlAction(control, root, node, video);
    });
    control.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (control.dataset.mediaPointerActionHandled === "true") {
        delete control.dataset.mediaPointerActionHandled;
        return;
      }
      if (control.dataset.mediaPlaybackAction === "volume") return;
      performMediaPlaybackControlAction(control, root, node, video);
    });
    control.addEventListener("input", (event) => {
      const playbackAction = control.dataset.mediaPlaybackAction;
      if ((playbackAction !== "scrub" && playbackAction !== "volume") || !video) return;
      event.preventDefault();
      event.stopPropagation();
      if (playbackAction === "scrub") {
        const nextTime = Number(control.value);
        if (Number.isFinite(nextTime)) {
          video.currentTime = Math.max(0, nextTime);
          updateMediaPlayerControls(root, video);
        }
        return;
      }
      const nextVolume = normalizedMediaVolumeValue(control.value);
      if (Number.isFinite(nextVolume)) {
        video.volume = nextVolume;
        video.muted = nextVolume <= 0;
        updateMediaPlayerControls(root, video);
      }
    });
    control.addEventListener("change", (event) => {
      const playbackAction = control.dataset.mediaPlaybackAction;
      if ((playbackAction !== "scrub" && playbackAction !== "volume") || !video) return;
      event.preventDefault();
      event.stopPropagation();
      commitMediaPlaybackFromVideo(node, video, playbackAction === "volume" ? "volume" : "seek");
    });
  });
  root.querySelectorAll?.("[data-media-timecode-action]").forEach((button) => {
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      event.stopPropagation();
      button.dataset.mediaPointerActionHandled = "true";
      performMediaTimecodeAction(button, root, node, video);
    });
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (button.dataset.mediaPointerActionHandled === "true") {
        delete button.dataset.mediaPointerActionHandled;
        return;
      }
      performMediaTimecodeAction(button, root, node, video);
    });
  });
  if (video) updateMediaPlayerControls(root, video);
}

const MEDIA_PLAYBACK_EVENT_GUARD_MS = 450;

function markMediaPlaybackExpectedEvent(video, action, durationMs = MEDIA_PLAYBACK_EVENT_GUARD_MS) {
  if (!video || (action !== "play" && action !== "pause")) return;
  video.dataset.mediaPlaybackExpectedAction = action;
  video.dataset.mediaPlaybackExpectedUntil = String(Date.now() + Math.max(0, Number(durationMs) || 0));
}

function clearMediaPlaybackExpectedEvent(video) {
  if (!video) return;
  delete video.dataset.mediaPlaybackExpectedAction;
  delete video.dataset.mediaPlaybackExpectedUntil;
}

function mediaPlaybackEventMatchesExpected(video, action) {
  if (!video || (action !== "play" && action !== "pause")) return false;
  const expectedAction = video.dataset.mediaPlaybackExpectedAction || "";
  const expectedUntil = Number(video.dataset.mediaPlaybackExpectedUntil || 0);
  if (!expectedAction) return false;
  if (Date.now() > expectedUntil) {
    clearMediaPlaybackExpectedEvent(video);
    return false;
  }
  return expectedAction === action;
}

function shouldIgnoreMediaPlaybackEvent(video, action) {
  if (!video) return true;
  if (video.dataset.mediaPlaybackApplying === "true") return !mediaPlaybackEventMatchesExpected(video, action);
  if (action !== "play" && action !== "pause") return false;
  const expectedAction = video.dataset.mediaPlaybackExpectedAction || "";
  const expectedUntil = Number(video.dataset.mediaPlaybackExpectedUntil || 0);
  if (!expectedAction) return false;
  if (Date.now() > expectedUntil) {
    clearMediaPlaybackExpectedEvent(video);
    return false;
  }
  return action !== expectedAction;
}

function performMediaPlaybackControlAction(control, root, node, video) {
  const action = control?.dataset?.mediaPlaybackAction || "";
  if (!video) return false;
  if (action === "toggle") {
    if (video.paused) {
      markMediaPlaybackExpectedEvent(video, "play");
      if (video.readyState <= 0) video.load?.();
      const playPromise = video.play?.();
      if (playPromise?.then) {
        playPromise
          .then(() => commitMediaPlaybackFromVideo(node, video, "play", { force: true }))
          .catch(() => updateMediaPlayerControls(root, video));
      } else {
        commitMediaPlaybackFromVideo(node, video, "play", { force: true });
      }
    } else {
      markMediaPlaybackExpectedEvent(video, "pause");
      video.pause?.();
      commitMediaPlaybackFromVideo(node, video, "pause", { force: true });
    }
    updateMediaPlayerControls(root, video);
    return true;
  }
  if (action === "mute") {
    video.muted = !video.muted;
    updateMediaPlayerControls(root, video);
    commitMediaPlaybackFromVideo(node, video, "volume");
    return true;
  }
  return false;
}

function normalizedMediaVolumeValue(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return Number.NaN;
  return clamp01(number > 1 ? number / 100 : number);
}

function performMediaTimecodeAction(button, root, node, video) {
  const action = button?.dataset?.mediaTimecodeAction || "";
  if (action === "jump") {
    const time = Number(button.dataset.timecode);
    if (video && Number.isFinite(time)) {
      video.currentTime = Math.max(0, time);
      updateMediaPlayerControls(root, video);
      commitMediaPlaybackFromVideo(node, video, "seek");
      focusMediaTimecodeComment(button.dataset.commentId, node);
      return true;
    }
    return false;
  }
  if (action === "prev" || action === "next") {
    const marker = mediaTimecodeNeighbor(node, Number(video?.currentTime || node?.playhead || 0), action);
    return seekMediaToTimecodeMarker(root, node, video, marker);
  }
  if (action === "add") {
    return addMediaTimecodeComment(node, Number(video?.currentTime || node?.playhead || 0));
  }
  return false;
}

function mediaTimecodeNeighbor(node, currentTime = 0, direction = "next") {
  const markers = timecodeCommentsForNode(node)
    .map((marker) => ({ ...marker, time: Number(marker.time) }))
    .filter((marker) => Number.isFinite(marker.time))
    .sort((a, b) => a.time - b.time);
  if (!markers.length) return null;
  const time = Math.max(0, Number(currentTime) || 0);
  const epsilon = 0.05;
  if (direction === "prev") {
    return [...markers].reverse().find((marker) => marker.time < time - epsilon) || markers[markers.length - 1];
  }
  return markers.find((marker) => marker.time > time + epsilon) || markers[0];
}

function seekMediaToTimecodeMarker(root, node, video, marker) {
  if (!marker) return false;
  const time = Math.max(0, Number(marker.time) || 0);
  if (video) {
    video.currentTime = time;
    updateMediaPlayerControls(root, video);
    commitMediaPlaybackFromVideo(node, video, "seek");
  }
  focusMediaTimecodeComment(marker.id, node);
  return true;
}

function focusMediaTimecodeComment(commentId, mediaNode) {
  const comment = findNodeById(commentId);
  if (!comment || comment.type !== "comment") return false;
  if (mediaNode?.id && comment.target && String(comment.target) !== String(mediaNode.id)) return false;
  return focusBoardReference({ kind: "object", target: comment.id });
}

function refreshMediaTimecodeMarkers(nodeOrId) {
  const mediaId = typeof nodeOrId === "string" ? nodeOrId : nodeOrId?.id;
  if (!mediaId) return false;
  const node = findNodeById(mediaId);
  const nodeElement = document.querySelector(`[data-node-id="${CSS.escape(mediaId)}"]`);
  if (!node || node.type !== "media" || !nodeElement) return false;
  const previousVideo = nodeElement.querySelector?.("[data-media-sync-video='true']");
  const previousPlayback = previousVideo
    ? {
        currentTime: previousVideo.currentTime || 0,
        paused: previousVideo.paused,
        volume: previousVideo.volume,
        muted: previousVideo.muted,
      }
    : null;
  const result = renderAdapterRegistry.updateStaticNodeElement(nodeElement, node, staticRenderContextForNode(node));
  if (!result.handled) return false;
  renderAdapterRegistry.bindNodeContent(nodeElement, node, staticBindContextForNode(node));
  renderNodeDecorations(nodeElement, node);
  const nextVideo = nodeElement.querySelector?.("[data-media-sync-video='true']");
  if (previousPlayback && nextVideo) {
    nextVideo.volume = previousPlayback.volume;
    nextVideo.muted = previousPlayback.muted;
    const restoreTime = () => {
      if (Number.isFinite(previousPlayback.currentTime)) nextVideo.currentTime = Math.max(0, previousPlayback.currentTime);
      updateMediaPlayerControls(nodeElement, nextVideo);
      if (!previousPlayback.paused) nextVideo.play?.().catch?.(() => {});
    };
    if (nextVideo.readyState >= 1) restoreTime();
    else nextVideo.addEventListener("loadedmetadata", restoreTime, { once: true });
  }
  applySelection();
  return true;
}

function updateMediaPlayerControls(root, video) {
  if (!root || !video) return;
  const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
  const currentTime = Math.max(0, Number(video.currentTime) || 0);
  root.classList?.toggle?.("is-playing", !video.paused);
  root.classList?.toggle?.("is-muted", Boolean(video.muted));
  const play = root.querySelector?.("[data-media-playback-action='toggle']");
  if (play) {
    play.dataset.mediaState = video.paused ? "paused" : "playing";
    play.setAttribute("aria-label", video.paused ? "Play video" : "Pause video");
  }
  const mute = root.querySelector?.("[data-media-playback-action='mute']");
  if (mute) {
    mute.dataset.mediaState = video.muted ? "muted" : "volume";
    mute.setAttribute("aria-label", video.muted ? "Unmute video" : "Mute video");
  }
  const volume = root.querySelector?.("[data-media-playback-action='volume']");
  if (volume && document.activeElement !== volume) {
    const visibleVolume = video.muted ? 0 : clamp01(video.volume);
    volume.value = String(visibleVolume);
    volume.setAttribute("aria-valuenow", String(Math.round(visibleVolume * 100)));
  }
  const readout = root.querySelector?.("[data-media-time-readout]");
  if (readout) readout.textContent = `${formatMediaTimecode(currentTime)} / ${formatMediaTimecode(duration)}`;
  const scrub = root.querySelector?.("[data-media-playback-action='scrub']");
  if (scrub) {
    scrub.max = String(Math.max(0, duration));
    if (document.activeElement !== scrub) scrub.value = String(Math.min(currentTime, duration || currentTime));
    const percent = duration > 0 ? Math.max(0, Math.min(100, (currentTime / duration) * 100)) : 0;
    scrub.style.setProperty("--media-progress", `${percent}%`);
  }
  root.querySelectorAll?.(".media-timecode-marker").forEach((marker) => {
    const time = Number(marker.dataset.timecode);
    const percent = duration > 0 && Number.isFinite(time) ? Math.max(0, Math.min(100, (time / duration) * 100)) : 0;
    marker.style.setProperty("--timecode-left", `${percent}%`);
    marker.classList.toggle("is-passed", duration > 0 && time <= currentTime);
    marker.classList.toggle("is-current", duration > 0 && Number.isFinite(time) && Math.abs(time - currentTime) <= 0.75);
  });
  const hasTimecodeMarkers = Boolean(root.querySelector?.(".media-timecode-marker"));
  root.querySelectorAll?.("[data-media-timecode-action='prev'], [data-media-timecode-action='next']").forEach((button) => {
    button.disabled = !hasTimecodeMarkers;
    button.setAttribute("aria-disabled", hasTimecodeMarkers ? "false" : "true");
  });
}

function formatMediaTimecode(value) {
  const total = Math.max(0, Math.floor(Number(value) || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const pair = (number) => String(number).padStart(2, "0");
  return hours ? `${pair(hours)}:${pair(minutes)}:${pair(seconds)}` : `${pair(minutes)}:${pair(seconds)}`;
}

function syncMediaVideoElement(video, node) {
  const viewModel = mediaPlaybackState.mediaView(node);
  const mediaPlaybackAppliedKey = [
    viewModel.playback,
    Number(viewModel.playhead || 0).toFixed(3),
    Number(viewModel.playbackAt || 0),
    Number(viewModel.volume ?? 1).toFixed(3),
    viewModel.muted ? "muted" : "sound",
  ].join("|");
  if (video.dataset.mediaPlaybackAppliedKey === mediaPlaybackAppliedKey) return;
  const expectedAction = video.dataset.mediaPlaybackExpectedAction || "";
  const expectedUntil = Number(video.dataset.mediaPlaybackExpectedUntil || 0);
  const expectedStillActive = expectedAction && Date.now() <= expectedUntil;
  const shouldDeferPlaybackSync = expectedStillActive
    && ((expectedAction === "play" && viewModel.playback !== "playing")
      || (expectedAction === "pause" && viewModel.playback === "playing"));
  video.dataset.mediaPlaybackApplying = "true";
  const mediaPlaybackDeferredAppliedKey = `${mediaPlaybackAppliedKey}|deferred:${expectedAction || "none"}`;
  video.dataset.mediaPlaybackAppliedKey = shouldDeferPlaybackSync ? mediaPlaybackDeferredAppliedKey : mediaPlaybackAppliedKey;
  video.muted = Boolean(viewModel.muted);
  const rawVolume = Number(viewModel.volume);
  video.volume = Number.isFinite(rawVolume) ? Math.max(0, Math.min(1, rawVolume)) : 1;
  const applyTime = () => {
    if (Number.isFinite(viewModel.currentTime) && Math.abs((video.currentTime || 0) - viewModel.currentTime) > 0.35) {
      video.currentTime = Math.max(0, viewModel.currentTime);
    }
  };
  if (video.readyState >= 1) applyTime();
  else video.addEventListener("loadedmetadata", applyTime, { once: true });
  if (!shouldDeferPlaybackSync) {
    if (viewModel.playback === "playing") {
      video.play?.().catch?.(() => {});
    } else {
      video.pause?.();
    }
  }
  window.setTimeout(() => {
    if (video.dataset.mediaPlaybackApplying === "true") delete video.dataset.mediaPlaybackApplying;
  }, 120);
}

function commitMediaPlaybackFromVideo(node, video, action, options = {}) {
  if (!node || node.type !== "media" || !video || (!options.force && shouldIgnoreMediaPlaybackEvent(video, action))) return false;
  const playbackAction = action === "volume" ? (video.paused ? "pause" : "play") : action;
  const op = mediaPlaybackState.createPlaybackOperation({
    node,
    action: playbackAction,
    currentTime: video.currentTime || 0,
    duration: video.duration,
    volume: video.volume,
    muted: video.muted,
  });
  if (!op.objectId) return false;
  const committedOp = applyBoardOperation(op);
  renderAfterBoardOperation(committedOp);
  selectNode(node.id, { focusBoard: false, skipSourceSync: true });
  if (action === "play" || action === "pause") clearMediaPlaybackExpectedEvent(video);
  return true;
}

function addMediaTimecodeComment(node, time = 0) {
  if (!node || node.type !== "media") return false;
  const id = uniqueId("comment");
  const author = escapeHeaderValue(client.name || "Me");
  const width = 280;
  const height = 156;
  const placement = `${commentAnchorForTarget(node, width)} target=${node.id}`;
  const roundedTime = Math.max(0, Number(time) || 0).toFixed(3).replace(/\.?0+$/, "");
  const op = applyBoardOperation({
    type: "object.create",
    objectId: id,
    block: `:::comment #${id} ${placement} timecode=${roundedTime} size(${width},${height}) author="${author}" status=open ready=false
New comment
:::`,
  });
  renderAfterBoardOperation(op);
  refreshMediaTimecodeMarkers(node.id);
  selectNode(id, { focusBoard: false });
  startCommentEditing(id);
  el.status.textContent = `Added timecode comment #${id}`;
  return true;
}

function updatePdfReader(node, mode, page) {
  if (!node || node.type !== "pdf") return;
  const nextMode = mode === "page" ? "page" : "scroll";
  const nextPage = Math.max(1, Math.round(Number(page) || 1));
  if (pdfReaderMode(node) === nextMode && pdfReaderPage(node) === nextPage) return;
  const op = applyBoardOperation({
    type: "object.update",
    objectId: node.id,
    previous: { mode: node.mode || "", page: node.page || "" },
    props: { mode: nextMode, page: nextPage },
  });
  renderAfterBoardOperation(op);
  selectNode(node.id, { focusBoard: false });
}

function commentIsClosed(node) {
  return String(node?.status || "open").toLowerCase() === "closed";
}

function commentIsReady(node) {
  return String(node?.ready || "").toLowerCase() === "true";
}

function refreshTimecodeTargetForComment(node) {
  if (!node || node.type !== "comment" || !node.target || !commentTimecodeLabel(node)) return false;
  return refreshMediaTimecodeMarkers(node.target);
}

function commentTimecodeLabel(node = {}) {
  const raw = Number(node.timecode ?? node.time ?? node.atTime);
  if (!Number.isFinite(raw) || raw < 0) return "";
  return formatMediaTimecode(raw);
}

function commentContentParts(content) {
  const raw = String(content || "").replace(/\r\n/g, "\n").trim();
  const marker = raw.match(/^---\s*replies\s*$/im);
  if (!marker) return { body: raw, repliesSource: "", replies: [] };
  const body = raw.slice(0, marker.index).trim();
  const repliesSource = raw.slice(marker.index + marker[0].length).trim();
  return { body, repliesSource, replies: commentReplyItems(repliesSource) };
}

function commentContentWithParts(body, repliesSource = "") {
  const cleanBody = String(body || "").trim();
  const cleanReplies = String(repliesSource || "").trim();
  return cleanReplies ? `${cleanBody || "New comment"}\n\n--- replies\n${cleanReplies}` : cleanBody;
}

function commentReplyItems(repliesSource) {
  return String(repliesSource || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = line.match(/^-\s+\*\*([^*]+)\*\*:\s*(.*)$/);
      if (match) return { author: match[1].trim(), text: match[2].trim() };
      return { author: "", text: line.replace(/^-\s*/, "") };
    });
}

function bindCommentControls(root, node) {
  root.querySelectorAll("[data-comment-action]").forEach((control) => {
    control.addEventListener("pointerdown", (event) => {
      event.stopPropagation();
    });
    control.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const action = control.dataset.commentAction;
      if (action === "close") toggleCommentClosed(node.id);
      else if (action === "ready") toggleCommentReady(node.id);
      else if (action === "reply") {
        const input = root.querySelector("[data-comment-reply-input]");
        appendCommentReply(node.id, commentReplyInputMarkdown(input));
      }
    });
  });
  const replyInput = root.querySelector("[data-comment-reply-input]");
  replyInput?.addEventListener("pointerdown", (event) => {
    event.stopPropagation();
    selectNode(node.id, { focusBoard: false, skipSourceSync: true });
  });
  replyInput?.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.shiftKey) return;
    event.preventDefault();
    appendCommentReply(node.id, commentReplyInputMarkdown(replyInput));
  });
}

function commentReplyInputMarkdown(input) {
  if (!input) return "";
  const markdown = htmlToMarkdown(input).trim() || String(input.textContent || "").trim();
  return markdown.replace(/\s+/g, " ").trim();
}

function appendCommentReply(nodeId, replyMarkdown) {
  const node = findNodeById(nodeId);
  const reply = String(replyMarkdown || "").trim();
  if (!node || node.type !== "comment" || !reply) return false;
  const parts = commentContentParts(node.content || "");
  const author = escapeMarkdownInline(client.name || "Me");
  const nextReply = `- **${author}**: ${reply}`;
  const nextReplies = [parts.repliesSource, nextReply].filter(Boolean).join("\n");
  const nextContent = commentContentWithParts(parts.body, nextReplies);
  const nextHeight = resizeCommentForReplies(node, commentReplyItems(nextReplies));
  const op = applyBoardOperation({
    type: "object.content.layout.update",
    objectId: nodeId,
    previousContent: node.content || "",
    previous: {
      x: roundCoord(node.x),
      y: roundCoord(node.y),
      width: roundCoord(node.width),
      height: roundCoord(node.height),
    },
    nextContent,
    x: roundCoord(node.x),
    y: roundCoord(node.y),
    width: roundCoord(node.width),
    height: nextHeight,
  });
  renderAfterBoardOperation(op);
  refreshTimecodeTargetForComment(node);
  selectNode(nodeId, { focusBoard: false });
  el.status.textContent = `Replied to #${nodeId}`;
  return true;
}

function resizeCommentForReplies(node = {}, replies = []) {
  const currentHeight = Math.max(120, Number(node.height) || 156);
  const replyCount = Array.isArray(replies) ? replies.length : 0;
  const targetHeight = 156 + Math.max(0, replyCount - 1) * 38;
  return Math.max(currentHeight, Math.min(520, Math.round(targetHeight)));
}

function toggleCommentClosed(nodeId) {
  const node = findNodeById(nodeId);
  if (!node || node.type !== "comment") return false;
  const nextStatus = commentIsClosed(node) ? "open" : "closed";
  const op = applyBoardOperation({
    type: "object.update",
    objectId: nodeId,
    previous: { status: node.status || "open" },
    props: { status: nextStatus },
  });
  renderAfterBoardOperation(op);
  refreshTimecodeTargetForComment(node);
  selectNode(nodeId, { focusBoard: false });
  el.status.textContent = nextStatus === "closed" ? `Closed #${nodeId}` : `Reopened #${nodeId}`;
  return true;
}

function toggleCommentReady(nodeId) {
  const node = findNodeById(nodeId);
  if (!node || node.type !== "comment") return false;
  const nextReady = !commentIsReady(node);
  const op = applyBoardOperation({
    type: "object.update",
    objectId: nodeId,
    previous: { ready: node.ready || "false" },
    props: { ready: nextReady ? "true" : "false" },
  });
  renderAfterBoardOperation(op);
  refreshTimecodeTargetForComment(node);
  selectNode(nodeId, { focusBoard: false });
  el.status.textContent = nextReady ? `Marked #${nodeId} ready` : `Revoked readiness for #${nodeId}`;
  return true;
}

function escapeMarkdownInline(value) {
  return String(value || "")
    .replace(/[*_`[\]\\]/g, "\\$&")
    .replace(/\s+/g, " ")
    .trim();
}

function communicationNowLabel(timestamp = Date.now()) {
  return new Date(timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function communicationNodeLabel(node) {
  if (!node) return "Board";
  const title = String(node.title || node.label || node.name || "").trim();
  return title ? `${title} #${node.id}` : `${node.type || "object"} #${node.id}`;
}

function communicationTargetLabel(reference) {
  if (!reference) return "";
  if (reference.kind === "cell" || reference.kind === "range") {
    const suffix = reference.label || reference.cell || "cells";
    return `#${reference.target} ${suffix}`;
  }
  if (reference.kind === "objects") return `${reference.ids?.length || 0} объектов`;
  return repairLegacyMojibakeText(communicationNodeLabel(findNodeById(reference.target)));
}

function boardReferenceForCurrentSelection() {
  const cellSelection = currentTableCellSelection();
  if (cellSelection?.tableId) {
    const range = tableSelectionRange(cellSelection);
    const cells = tableSelectionCellKeys(cellSelection);
    const singleAddress = tableSelectionSingleAddress();
    return {
      kind: cells.length === 1 ? "cell" : "range",
      target: cellSelection.tableId,
      cell: singleAddress || tableSelectionLabel(cellSelection),
      label: tableSelectionLabel(cellSelection) || singleAddress || "Selected cells",
      anchorRow: Number(cellSelection.anchorRow),
      anchorCol: Number(cellSelection.anchorCol),
      focusRow: Number(cellSelection.focusRow),
      focusCol: Number(cellSelection.focusCol),
      minRow: Number(range?.minRow),
      minCol: Number(range?.minCol),
      maxRow: Number(range?.maxRow),
      maxCol: Number(range?.maxCol),
    };
  }
  if (selectedIds.size > 1) {
    return { kind: "objects", ids: [...selectedIds], label: `${selectedIds.size} objects` };
  }
  const targetId = selectedId || [...selectedIds][0] || "";
  if (!targetId) return null;
  const node = findNodeById(targetId);
  return { kind: "object", target: targetId, label: communicationNodeLabel(node) };
}

function communicationReferenceToken(reference) {
  if (!reference) return "";
  if (reference.kind === "cell" || reference.kind === "range") {
    const cell = String(reference.cell || reference.label || "").trim();
    return reference.target && cell ? `[[#${reference.target}!${cell}]]` : "";
  }
  if (reference.kind === "objects") {
    const ids = Array.isArray(reference.ids) ? reference.ids.filter(Boolean) : [];
    return ids.length ? `[[${ids.map((id) => `#${id}`).join(" ")}]]` : "";
  }
  return reference.target ? `[[#${reference.target}]]` : "";
}

function communicationReferenceFromToken(value) {
  const token = String(value || "").trim();
  const cellMatch = token.match(/^#([^!\s]+)!([A-Z]+\d+(?::[A-Z]+\d+)?)$/i);
  if (cellMatch) {
    const cell = cellMatch[2].toUpperCase();
    return {
      kind: cell.includes(":") ? "range" : "cell",
      target: cellMatch[1],
      cell,
      label: cell,
    };
  }
  const objectIds = token
    .split(/\s+/)
    .map((part) => part.match(/^#([A-Za-z][\w-]*)$/)?.[1])
    .filter(Boolean);
  if (objectIds.length > 1) return { kind: "objects", ids: objectIds };
  if (objectIds.length === 1) return { kind: "object", target: objectIds[0] };
  return null;
}

function communicationReferencesFromText(text) {
  const refs = [];
  String(text || "").replace(/\[\[([^\]]+)\]\]/g, (_match, token) => {
    const reference = communicationReferenceFromToken(token);
    if (reference) refs.push(reference);
    return "";
  });
  return refs;
}

function communicationInputCanReceiveReference() {
  return Boolean(el.communicationInput && (document.activeElement === el.communicationInput || communicationInputReferenceCapture));
}

function setCommunicationInputReferenceCapture(active) {
  if (communicationInputReferenceCaptureTimer) {
    window.clearTimeout(communicationInputReferenceCaptureTimer);
    communicationInputReferenceCaptureTimer = null;
  }
  communicationInputReferenceCapture = Boolean(active);
}

function scheduleCommunicationInputReferenceCaptureClear() {
  if (communicationInputReferenceCaptureTimer) window.clearTimeout(communicationInputReferenceCaptureTimer);
  communicationInputReferenceCaptureTimer = window.setTimeout(() => {
    communicationInputReferenceCapture = false;
    communicationInputReferenceCaptureTimer = null;
  }, 220);
}

function communicationTextWithInsertedToken(value, token, start, end) {
  const text = String(value || "");
  const safeStart = Math.max(0, Math.min(Number(start) || 0, text.length));
  const safeEnd = Math.max(safeStart, Math.min(Number(end) || safeStart, text.length));
  const before = text.slice(0, safeStart);
  const after = text.slice(safeEnd);
  const prefix = before && !/\s$/.test(before) ? " " : "";
  const suffix = after && !/^\s/.test(after) ? " " : "";
  return {
    text: `${before}${prefix}${token}${suffix}${after}`,
    caret: before.length + prefix.length + token.length + suffix.length,
  };
}

function insertCommunicationInlineReference(reference = boardReferenceForCurrentSelection()) {
  if (!communicationInputCanReceiveReference()) return false;
  const token = communicationReferenceToken(reference);
  if (!token || !el.communicationInput) return false;
  const input = el.communicationInput;
  const start = Number.isFinite(input.selectionStart) ? input.selectionStart : input.value.length;
  const end = Number.isFinite(input.selectionEnd) ? input.selectionEnd : start;
  const next = communicationTextWithInsertedToken(input.value, token, start, end);
  input.value = next.text;
  input.focus({ preventScroll: true });
  input.setSelectionRange(next.caret, next.caret);
  setCommunicationInputReferenceCapture(true);
  el.status.textContent = `Added ${communicationTargetLabel(reference)} to chat`;
  return true;
}

function setCommunicationDraftTarget(reference) {
  communicationDraftTarget = reference || null;
  communicationPickMode = false;
  syncCommunicationTargetUi();
}

function syncCommunicationTargetUi() {
  if (!el.communicationTargetPill) return;
  const label = communicationTargetLabel(communicationDraftTarget);
  el.communicationTargetPill.textContent = label || (communicationPickMode ? "Кликни объект на доске" : "Без объекта");
  el.communicationTargetPill.classList.toggle("empty", !communicationDraftTarget);
  el.communicationTargetPill.classList.toggle("picking", communicationPickMode);
  el.communicationPickTargetBtn?.classList.toggle("active", communicationPickMode);
  el.communicationPickTargetBtn?.setAttribute("aria-pressed", communicationPickMode ? "true" : "false");
}

function maybeCaptureCommunicationPickTarget() {
  const reference = boardReferenceForCurrentSelection();
  if (!reference) return;
  if (insertCommunicationInlineReference(reference)) return;
  if (communicationPickMode) setCommunicationDraftTarget(reference);
}

function appendBoardChatMessage() {
  const text = String(el.communicationInput?.value || "").trim();
  if (!text) return false;
  const message = {
    id: `msg-${communicationMessageCounter++}`,
    author: client.name || "Me",
    avatar: client.avatar,
    text,
    references: communicationReferencesFromText(text),
    createdAt: Date.now(),
  };
  communicationChatMessages.push(message);
  el.communicationInput.value = "";
  communicationDraftTarget = null;
  syncCommunicationTargetUi();
  renderCommunicationPanel();
  return true;
}

function communicationMessageTextHtml(text) {
  const source = repairLegacyMojibakeText(text || "");
  let cursor = 0;
  let html = "";
  source.replace(/\[\[([^\]]+)\]\]/g, (match, token, index) => {
    html += escapeHtml(source.slice(cursor, index));
    const reference = communicationReferenceFromToken(token);
    if (reference) {
      html += `<button type="button" class="communication-inline-reference" data-communication-focus='${escapeAttr(JSON.stringify(reference))}'>${escapeHtml(communicationTargetLabel(reference))}</button>`;
    } else {
      html += escapeHtml(match);
    }
    cursor = index + match.length;
    return match;
  });
  html += escapeHtml(source.slice(cursor));
  return html || "<br>";
}

function communicationMessageHtml(message) {
  const own = String(message.author || "") === String(client.name || "");
  const author = repairLegacyMojibakeText(message.author || "Я");
  return `
    <article class="communication-message" data-message-id="${escapeAttr(message.id)}" data-communication-tone="${own ? "own" : "team"}">
      <header class="communication-message-head">
        <span class="communication-avatar">${avatarHtml(message.avatar)}</span>
        <strong>${escapeHtml(author)}</strong>
        <time>${escapeHtml(communicationNowLabel(message.createdAt))}</time>
      </header>
      <div class="communication-message-body">
        <p>${communicationMessageTextHtml(message.text)}</p>
      </div>
    </article>
  `;
}

function communicationCommentItems() {
  const query = String(el.communicationCommentSearch?.value || "").trim().toLowerCase();
  return (scene?.nodes || [])
    .filter((node) => node.type === "comment")
    .map((node) => {
      const parts = commentContentParts(node.content || "");
      const body = repairLegacyMojibakeText(parts.body || "Новый комментарий").replace(/\s+/g, " ").trim();
      const author = repairLegacyMojibakeText(node.author || node.authorName || "");
      const replies = parts.replies.map((reply) => ({
        ...reply,
        author: repairLegacyMojibakeText(reply.author || ""),
        text: repairLegacyMojibakeText(reply.text || ""),
      }));
      const target = node.target ? { kind: "object", target: node.target } : null;
      return {
        node,
        body,
        author,
        replies,
        target,
        haystack: `${node.id} ${author} ${body} ${node.target || ""}`.toLowerCase(),
      };
    })
    .filter((item) => !query || item.haystack.includes(query));
}

function communicationReplyCountLabel(count) {
  const value = Math.max(0, Number(count) || 0);
  const mod10 = value % 10;
  const mod100 = value % 100;
  if (mod10 === 1 && mod100 !== 11) return `${value} ответ`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${value} ответа`;
  return `${value} ответов`;
}

function communicationCommentHtml(item) {
  const { node, body, author, replies, target } = item;
  const ready = commentIsReady(node);
  const closed = commentIsClosed(node);
  const stateLabel = closed ? "Закрыт" : ready ? "Готово" : "Открыт";
  const targetHtml = target
    ? `<button type="button" class="communication-target-link" data-communication-focus='${escapeAttr(JSON.stringify(target))}'>${escapeHtml(communicationTargetLabel(target))}</button>`
    : "";
  const timecode = commentTimecodeLabel(node);
  return `
    <article class="communication-comment-card${closed ? " is-closed" : ""}${ready ? " is-ready" : ""}" data-comment-id="${escapeAttr(node.id)}" data-communication-focus='${escapeAttr(JSON.stringify({ kind: "object", target: node.id }))}'>
      <header>
        <span class="comment-marker" aria-hidden="true"></span>
        <strong>${escapeHtml(author || "Комментарий")}</strong>
        <span class="communication-comment-state">${escapeHtml(stateLabel)}</span>
      </header>
      <p>${escapeHtml(body || "Новый комментарий")}</p>
      <div class="communication-comment-meta">
        ${targetHtml}
        ${timecode ? `<span class="communication-timecode">${escapeHtml(timecode)}</span>` : ""}
        ${replies.length ? `<span>${communicationReplyCountLabel(replies.length)}</span>` : ""}
      </div>
      <div class="communication-comment-actions">
        <button type="button" data-communication-comment-action="ready" data-comment-id="${escapeAttr(node.id)}">${ready ? "Вернуть" : "Готово"}</button>
        <button type="button" data-communication-comment-action="close" data-comment-id="${escapeAttr(node.id)}">${closed ? "Открыть" : "Закрыть"}</button>
      </div>
    </article>
  `;
}

function renderCommunicationPanel() {
  if (!el.communicationPanel) return;
  const chatActive = communicationPanelMode === "chat";
  el.communicationChatTab?.setAttribute("aria-selected", chatActive ? "true" : "false");
  el.communicationCommentsTab?.setAttribute("aria-selected", chatActive ? "false" : "true");
  if (el.communicationChatView) el.communicationChatView.hidden = !chatActive;
  if (el.communicationCommentsView) el.communicationCommentsView.hidden = chatActive;
  if (el.communicationChatCount) el.communicationChatCount.textContent = String(communicationChatMessages.length);
  const comments = el.communicationCommentsList ? communicationCommentItems() : [];
  if (el.communicationCommentsCount) el.communicationCommentsCount.textContent = String(comments.length);
  if (el.communicationChatList) {
    el.communicationChatList.innerHTML = communicationChatMessages.length
      ? communicationChatMessages.map(communicationMessageHtml).join("")
      : `<div class="communication-empty"><strong class="communication-empty-title">Здесь появится разговор по доске</strong><span>Можно писать в общий чат или привязать сообщение к объекту, ячейке или выделению.</span></div>`;
    el.communicationChatList.scrollTop = el.communicationChatList.scrollHeight;
  }
  if (el.communicationCommentsList) {
    el.communicationCommentsList.innerHTML = comments.length
      ? comments.map(communicationCommentHtml).join("")
      : `<div class="communication-empty"><strong class="communication-empty-title">Комментарии с объектов соберутся здесь</strong><span>Открывай, закрывай и отмечай готовыми без охоты по всей доске.</span></div>`;
  }
  syncCommunicationTargetUi();
}

function refreshCommunicationPanel() {
  renderCommunicationPanel();
}

function setCommunicationPanelMode(mode) {
  communicationPanelMode = mode === "comments" ? "comments" : "chat";
  renderCommunicationPanel();
}

function communicationTargetLabel(reference) {
  if (!reference) return "";
  if (reference.kind === "cell" || reference.kind === "range") {
    const suffix = reference.label || reference.cell || "cells";
    return `#${reference.target} ${suffix}`;
  }
  if (reference.kind === "objects") return `${reference.ids?.length || 0} объектов`;
  return repairLegacyMojibakeText(communicationNodeLabel(findNodeById(reference.target)));
}

function syncCommunicationTargetUi() {
  if (!el.communicationTargetPill) return;
  const label = communicationTargetLabel(communicationDraftTarget);
  el.communicationTargetPill.textContent = label || (communicationPickMode ? "Кликни объект на доске" : "Без объекта");
  el.communicationTargetPill.classList.toggle("empty", !communicationDraftTarget);
  el.communicationTargetPill.classList.toggle("picking", communicationPickMode);
  el.communicationPickTargetBtn?.classList.toggle("active", communicationPickMode);
  el.communicationPickTargetBtn?.setAttribute("aria-pressed", communicationPickMode ? "true" : "false");
}

function communicationMessageHtml(message) {
  const own = String(message.author || "") === String(client.name || "");
  const author = repairLegacyMojibakeText(message.author || "Я");
  return `
    <article class="communication-message" data-message-id="${escapeAttr(message.id)}" data-communication-tone="${own ? "own" : "team"}">
      <header class="communication-message-head">
        <span class="communication-avatar">${avatarHtml(message.avatar)}</span>
        <strong>${escapeHtml(author)}</strong>
        <time>${escapeHtml(communicationNowLabel(message.createdAt))}</time>
      </header>
      <div class="communication-message-body">
        <p>${communicationMessageTextHtml(message.text)}</p>
      </div>
    </article>
  `;
}

function communicationCommentItems() {
  const query = String(el.communicationCommentSearch?.value || "").trim().toLowerCase();
  return (scene?.nodes || [])
    .filter((node) => node.type === "comment")
    .map((node) => {
      const parts = commentContentParts(node.content || "");
      const body = repairLegacyMojibakeText(parts.body || "Новый комментарий").replace(/\s+/g, " ").trim();
      const author = repairLegacyMojibakeText(node.author || node.authorName || "");
      const replies = parts.replies.map((reply) => ({
        ...reply,
        author: repairLegacyMojibakeText(reply.author || ""),
        text: repairLegacyMojibakeText(reply.text || ""),
      }));
      const target = node.target ? { kind: "object", target: node.target } : null;
      return {
        node,
        body,
        author,
        replies,
        target,
        haystack: `${node.id} ${author} ${body} ${node.target || ""}`.toLowerCase(),
      };
    })
    .filter((item) => !query || item.haystack.includes(query));
}

function communicationReplyCountLabel(count) {
  const value = Math.max(0, Number(count) || 0);
  const mod10 = value % 10;
  const mod100 = value % 100;
  if (mod10 === 1 && mod100 !== 11) return `${value} ответ`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${value} ответа`;
  return `${value} ответов`;
}

function communicationCommentHtml(item) {
  const { node, body, author, replies, target } = item;
  const ready = commentIsReady(node);
  const closed = commentIsClosed(node);
  const stateLabel = closed ? "Закрыт" : ready ? "Готово" : "Открыт";
  const targetHtml = target
    ? `<button type="button" class="communication-target-link" data-communication-focus='${escapeAttr(JSON.stringify(target))}'>${escapeHtml(communicationTargetLabel(target))}</button>`
    : "";
  const timecode = commentTimecodeLabel(node);
  return `
    <article class="communication-comment-card${closed ? " is-closed" : ""}${ready ? " is-ready" : ""}" data-comment-id="${escapeAttr(node.id)}" data-communication-focus='${escapeAttr(JSON.stringify({ kind: "object", target: node.id }))}'>
      <header>
        <span class="comment-marker" aria-hidden="true"></span>
        <strong>${escapeHtml(author || "Комментарий")}</strong>
        <span class="communication-comment-state">${escapeHtml(stateLabel)}</span>
      </header>
      <p>${escapeHtml(body || "Новый комментарий")}</p>
      <div class="communication-comment-meta">
        ${targetHtml}
        ${timecode ? `<span class="communication-timecode">${escapeHtml(timecode)}</span>` : ""}
        ${replies.length ? `<span>${communicationReplyCountLabel(replies.length)}</span>` : ""}
      </div>
      <div class="communication-comment-actions">
        <button type="button" data-communication-comment-action="ready" data-comment-id="${escapeAttr(node.id)}">${ready ? "Вернуть" : "Готово"}</button>
        <button type="button" data-communication-comment-action="close" data-comment-id="${escapeAttr(node.id)}">${closed ? "Открыть" : "Закрыть"}</button>
      </div>
    </article>
  `;
}

function renderCommunicationPanel() {
  if (!el.communicationPanel) return;
  const chatActive = communicationPanelMode === "chat";
  el.communicationChatTab?.setAttribute("aria-selected", chatActive ? "true" : "false");
  el.communicationCommentsTab?.setAttribute("aria-selected", chatActive ? "false" : "true");
  if (el.communicationChatView) el.communicationChatView.hidden = !chatActive;
  if (el.communicationCommentsView) el.communicationCommentsView.hidden = chatActive;
  if (el.communicationChatCount) el.communicationChatCount.textContent = String(communicationChatMessages.length);
  const comments = el.communicationCommentsList ? communicationCommentItems() : [];
  if (el.communicationCommentsCount) el.communicationCommentsCount.textContent = String(comments.length);
  if (el.communicationChatList) {
    el.communicationChatList.innerHTML = communicationChatMessages.length
      ? communicationChatMessages.map(communicationMessageHtml).join("")
      : `<div class="communication-empty"><strong class="communication-empty-title">Здесь появится разговор по доске</strong><span>Можно писать в общий чат или привязать сообщение к объекту, ячейке или выделению.</span></div>`;
    el.communicationChatList.scrollTop = el.communicationChatList.scrollHeight;
  }
  if (el.communicationCommentsList) {
    el.communicationCommentsList.innerHTML = comments.length
      ? comments.map(communicationCommentHtml).join("")
      : `<div class="communication-empty"><strong class="communication-empty-title">Комментарии с объектов соберутся здесь</strong><span>Открывай, закрывай и отмечай готовыми без охоты по всей доске.</span></div>`;
  }
  syncCommunicationTargetUi();
}

function parseCommunicationFocus(value) {
  try {
    const parsed = JSON.parse(String(value || ""));
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function centerBoardRect(rect) {
  if (!rect || !el.viewport) return;
  const viewportRect = el.viewport.getBoundingClientRect();
  const nextX = viewportRect.width / 2 - (rect.x + rect.width / 2) * view.scale;
  const nextY = viewportRect.height / 2 - (rect.y + rect.height / 2) * view.scale;
  view = viewportState.setView({ ...view, x: nextX, y: nextY });
  applyView();
}

function nodeWorldRect(node) {
  return node ? { x: node.x, y: node.y, width: node.width, height: node.height } : null;
}

function focusBoardReference(reference) {
  if (!reference) return false;
  if (reference.kind === "objects") {
    const ids = Array.isArray(reference.ids) ? reference.ids.filter((id) => findNodeById(id)) : [];
    if (!ids.length) return false;
    selectNodes(ids, { focusBoard: true });
    const nodes = ids.map(findNodeById).filter(Boolean);
    centerBoardRect(combinedNodeWorldRect(nodes));
    flashBoardReference(reference);
    return true;
  }
  const node = findNodeById(reference.target);
  if (!node) return false;
  selectNode(node.id, { focusBoard: true });
  if (reference.kind === "cell" || reference.kind === "range") {
    applyCommunicationCellSelection(reference);
  }
  centerBoardRect(nodeWorldRect(node));
  flashBoardReference(reference);
  return true;
}

function combinedNodeWorldRect(nodes = []) {
  const valid = nodes.filter(Boolean);
  if (!valid.length) return null;
  const minX = Math.min(...valid.map((node) => node.x));
  const minY = Math.min(...valid.map((node) => node.y));
  const maxX = Math.max(...valid.map((node) => node.x + node.width));
  const maxY = Math.max(...valid.map((node) => node.y + node.height));
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

function applyCommunicationCellSelection(reference) {
  const parsed = reference.cell && String(reference.cell).includes(":")
    ? String(reference.cell).split(":").map(parseCellAddress)
    : [];
  const anchor = parsed[0] || { row: Number(reference.anchorRow), col: Number(reference.anchorCol) };
  const focus = parsed[1] || { row: Number(reference.focusRow ?? reference.anchorRow), col: Number(reference.focusCol ?? reference.anchorCol) };
  if (!Number.isFinite(anchor.row) || !Number.isFinite(anchor.col)) return false;
  return setTableCellSelection(reference.target, anchor.row, anchor.col, focus.row, focus.col);
}

function flashBoardReference(reference) {
  const targets = [];
  if (reference.kind === "objects") {
    (reference.ids || []).forEach((id) => {
      const nodeEl = document.querySelector(`[data-node-id="${CSS.escape(id)}"]`);
      if (nodeEl) targets.push(nodeEl);
    });
  } else if (reference.target) {
    const nodeEl = document.querySelector(`[data-node-id="${CSS.escape(reference.target)}"]`);
    if (nodeEl) targets.push(nodeEl);
    if ((reference.kind === "cell" || reference.kind === "range") && reference.cell) {
      const addresses = String(reference.cell).split(":").filter(Boolean);
      addresses.forEach((address) => {
        document
          .querySelector(`[data-node-id="${CSS.escape(reference.target)}"] .table-cell[data-address="${CSS.escape(address.toUpperCase())}"]`)
          ?.classList.add("communication-focus-pulse");
      });
    }
  }
  targets.forEach((target) => target.classList.add("communication-focus-pulse"));
  window.setTimeout(() => {
    document.querySelectorAll(".communication-focus-pulse").forEach((target) => target.classList.remove("communication-focus-pulse"));
  }, 1300);
}

function assignmentTargetForNode(node) {
  const assigneeId = node.assigneeId || node.toId || node.target || "";
  const assigneeName = String(node.assigneeName || node.to || node.assignee || "").replace(/^@/, "");
  const people = dealTargets();
  const matched = people.find((person) => person.clientId === assigneeId || (assigneeName && (person.name || "").toLowerCase() === assigneeName.toLowerCase()));
  if (matched) return matched;
  return {
    clientId: assigneeId || "",
    name: assigneeName || "Unassigned",
    avatar: node.assigneeAvatar || node.avatar || client.avatar,
    color: node.assigneeColor || node.color || clientColorFor(assigneeId || assigneeName || node.id),
  };
}

function renderPlayingCardSvg(card, options = {}) {
  const plan = playingCardCatalog.renderPlan(card, options);
  const box = plan.box;
  return `
    <svg class="playing-card-svg" viewBox="${box.x} ${box.y} ${box.width} ${box.height}" preserveAspectRatio="none" role="img" aria-label="${escapeAttr(plan.label)}">
      <defs>
        <clipPath id="${plan.clipId}">
          <rect x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}"></rect>
        </clipPath>
      </defs>
      <image href="${escapeAttr(plan.assetHref)}" x="0" y="0" width="${plan.sheet.width}" height="${plan.sheet.height}" clip-path="url(#${plan.clipId})" />
    </svg>
  `;
}

function playingCardDefinition(value) {
  return playingCardCatalog.cardByCode(value);
}

function normalizeCardCode(value) {
  return playingCardCatalog.normalizeCode(value);
}

function canSeeCard(node) {
  if (node.visibility !== "private") return true;
  if (node.target) return node.target === client.id;
  return node.owner === client.id;
}

function drawnCardsForDeck(deckId) {
  return playingCardCatalog.drawnCodesForDeck(deckId, scene?.nodes || []);
}

function remainingCardsForDeck(deckId) {
  return playingCardCatalog.remainingCardsForDeck(deckId, scene?.nodes || []);
}

function pokerTableStateForNode(node) {
  return pokerPlugin.tableStateFromScene(node, scene?.nodes || []);
}

function arrowObstaclePool(compiled) {
  if (!compiled?.nodes?.length) return [];
  return compiled.nodes
    .filter(nodeIsRouteObstacle)
    .map(obstacleRectForNode)
    .filter((rect) => rect.width > 4 && rect.height > 4);
}

function arrowObstacleRects(compiled, arrow, obstaclePool = null) {
  const ignored = new Set([pointRefNodeId(arrow?.from), pointRefNodeId(arrow?.to)].filter(Boolean));
  if (obstaclePool) return obstaclePool.filter((rect) => !ignored.has(rect.nodeId));
  const queryRect = routePointsBounds([arrow?.fromPoint, arrow?.toPoint], ARROW_ROUTE_QUERY_PAD);
  return sceneNodesNearRect(compiled, queryRect, 0, { excludeIds: ignored })
    .filter(nodeIsRouteObstacle)
    .map(obstacleRectForNode)
    .filter((rect) => rect.width > 4 && rect.height > 4);
}

function nodeIsRouteObstacle(node) {
  return Boolean(node && node.type !== "origin" && node.type !== "frame" && !(node.type === "shape" && ["line", "arrow"].includes(node.kind || "")));
}

function obstacleRectForNode(node) {
  return { ...expandRect(nodeRect(node), ARROW_ROUTE_OBSTACLE_PAD), nodeId: node.id };
}

function routeKeyNumber(value) {
  return Math.round((Number(value) || 0) * 10) / 10;
}

function routePointKey(point) {
  const safe = finitePoint(point);
  return `${routeKeyNumber(safe.x)},${routeKeyNumber(safe.y)}`;
}

function routeObstacleKey(rect) {
  return [
    rect?.nodeId || "",
    routeKeyNumber(rect?.x),
    routeKeyNumber(rect?.y),
    routeKeyNumber(rect?.width),
    routeKeyNumber(rect?.height),
  ].join(":");
}

function arrowRouteCacheKey(arrow, obstacles = []) {
  return [
    arrow?.id || "",
    pointRefSide(arrow?.from),
    pointRefSide(arrow?.to),
    routePointKey(arrow?.fromPoint),
    routePointKey(arrow?.toPoint),
    (obstacles || []).map(routeObstacleKey).sort().join("|"),
  ].join(";");
}

function cachedArrowRoute(arrow, obstacles = []) {
  const key = arrowRouteCacheKey(arrow, obstacles);
  return connectorRouteCacheState.route(key, () => (
    routedArrowGeometry(arrow.fromPoint, arrow.toPoint, obstacles, {
      fromSide: pointRefSide(arrow.from),
      toSide: pointRefSide(arrow.to),
    })
  ));
}

function uncachedArrowRoute(arrow, obstacles = []) {
  return routedArrowGeometry(arrow.fromPoint, arrow.toPoint, obstacles, {
    fromSide: pointRefSide(arrow.from),
    toSide: pointRefSide(arrow.to),
  });
}

function directArrowRoute(arrow) {
  const points = [finitePoint(arrow?.fromPoint), finitePoint(arrow?.toPoint)];
  return { points, label: routeMidpoint(points) };
}

function tempConnectorObstacleRects(fromId, targetId = "", start = null, end = null) {
  if (!scene?.nodes?.length) return [];
  const ignored = new Set([fromId, targetId].filter(Boolean));
  const queryRect = start && end
    ? routePointsBounds([start, end], ARROW_ROUTE_QUERY_PAD)
    : null;
  const nodes = queryRect
    ? sceneNodesNearRect(scene, queryRect, 0, { excludeIds: ignored })
    : scene.nodes.filter((node) => !ignored.has(node.id));
  return nodes
    .filter(nodeIsRouteObstacle)
    .map((node) => expandRect(nodeRect(node), ARROW_ROUTE_OBSTACLE_PAD))
    .filter((rect) => rect.width > 4 && rect.height > 4);
}

function expandRect(rect, pad = 0) {
  const amount = Math.max(0, Number(pad) || 0);
  return {
    x: rect.x - amount,
    y: rect.y - amount,
    width: rect.width + amount * 2,
    height: rect.height + amount * 2,
  };
}

function routedArrowGeometry(start, end, obstacles = [], options = {}) {
  const cleanStart = finitePoint(start);
  const cleanEnd = finitePoint(end);
  const directPoints = [cleanStart, cleanEnd];
  const directMidpoint = routeMidpoint(directPoints);
  const directObstacles = routeRelevantObstacles(directPoints, obstacles, ARROW_ROUTE_CLEARANCE + ARROW_ROUTE_OBSTACLE_PAD)
    .sort((a, b) => distancePointToRect(directMidpoint, a) - distancePointToRect(directMidpoint, b));
  const directHits = routeObstacleHits(directPoints, directObstacles, 1);
  if (!directHits) return { points: directPoints, label: routeMidpoint(directPoints) };
  const fromSide = normalizedConnectorSide(options.fromSide) || inferredConnectorSide(cleanStart, cleanEnd);
  const toSide = normalizedConnectorSide(options.toSide) || inferredConnectorSide(cleanEnd, cleanStart);
  const routeStart = leadPointForSide(cleanStart, fromSide, ARROW_ROUTE_CLEARANCE);
  const routeEnd = leadPointForSide(cleanEnd, toSide, ARROW_ROUTE_CLEARANCE);

  const blockers = directObstacles
    .filter((rect) => lineSegmentHitsRect(cleanStart, cleanEnd, rect))
    .slice(0, 4);
  const scoreObstacles = directObstacles.slice(0, ARROW_ROUTE_SCORE_OBSTACLE_LIMIT);
  const candidates = [[cleanStart, routeStart, routeEnd, cleanEnd]];
  blockers.forEach((rect) => {
    const left = rect.x - ARROW_ROUTE_CLEARANCE;
    const right = rect.x + rect.width + ARROW_ROUTE_CLEARANCE;
    const top = rect.y - ARROW_ROUTE_CLEARANCE;
    const bottom = rect.y + rect.height + ARROW_ROUTE_CLEARANCE;
    candidates.push(
      [cleanStart, routeStart, { x: routeStart.x, y: top }, { x: routeEnd.x, y: top }, routeEnd, cleanEnd],
      [cleanStart, routeStart, { x: routeStart.x, y: bottom }, { x: routeEnd.x, y: bottom }, routeEnd, cleanEnd],
      [cleanStart, routeStart, { x: left, y: routeStart.y }, { x: left, y: routeEnd.y }, routeEnd, cleanEnd],
      [cleanStart, routeStart, { x: right, y: routeStart.y }, { x: right, y: routeEnd.y }, routeEnd, cleanEnd],
      [cleanStart, routeStart, { x: left, y: routeStart.y }, { x: left, y: top }, { x: routeEnd.x, y: top }, routeEnd, cleanEnd],
      [cleanStart, routeStart, { x: right, y: routeStart.y }, { x: right, y: top }, { x: routeEnd.x, y: top }, routeEnd, cleanEnd],
      [cleanStart, routeStart, { x: left, y: routeStart.y }, { x: left, y: bottom }, { x: routeEnd.x, y: bottom }, routeEnd, cleanEnd],
      [cleanStart, routeStart, { x: right, y: routeStart.y }, { x: right, y: bottom }, { x: routeEnd.x, y: bottom }, routeEnd, cleanEnd],
    );
  });

  const best = candidates
    .map((points) => normalizeRoutePoints(points))
    .map((points) => ({ points, score: routeScore(points, scoreObstacles) }))
    .sort((a, b) => a.score - b.score)[0]?.points || directPoints;
  return { points: best, label: routeMidpoint(best) };
}

function normalizedConnectorSide(value) {
  const side = String(value || "").toLowerCase();
  return ["top", "right", "bottom", "left"].includes(side) ? side : "";
}

function inferredConnectorSide(from, toward) {
  const dx = toward.x - from.x;
  const dy = toward.y - from.y;
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? "right" : "left";
  return dy >= 0 ? "bottom" : "top";
}

function leadPointForSide(point, side, distance) {
  const amount = Math.max(0, Number(distance) || 0);
  if (side === "left") return { x: point.x - amount, y: point.y };
  if (side === "right") return { x: point.x + amount, y: point.y };
  if (side === "top") return { x: point.x, y: point.y - amount };
  if (side === "bottom") return { x: point.x, y: point.y + amount };
  return finitePoint(point);
}

function finitePoint(point) {
  return {
    x: Number.isFinite(point?.x) ? point.x : 0,
    y: Number.isFinite(point?.y) ? point.y : 0,
  };
}

function normalizeRoutePoints(points) {
  const normalized = [];
  points.forEach((point) => {
    const next = finitePoint(point);
    const previous = normalized[normalized.length - 1];
    if (!previous || Math.hypot(previous.x - next.x, previous.y - next.y) > 1) normalized.push(next);
  });
  for (let index = normalized.length - 2; index > 0; index -= 1) {
    const previous = normalized[index - 1];
    const current = normalized[index];
    const next = normalized[index + 1];
    if (
      Math.abs(previous.x - current.x) < 0.5 && Math.abs(current.x - next.x) < 0.5 ||
      Math.abs(previous.y - current.y) < 0.5 && Math.abs(current.y - next.y) < 0.5
    ) {
      normalized.splice(index, 1);
    }
  }
  return normalized.length >= 2 ? normalized : [finitePoint(points[0]), finitePoint(points[points.length - 1])];
}

function offsetRoutePoints(points, bounds) {
  return points.map((point) => ({ x: point.x - bounds.x, y: point.y - bounds.y }));
}

function routePointsBounds(points, pad = 0) {
  const safePoints = (points || []).map(finitePoint);
  if (!safePoints.length) return { x: 0, y: 0, width: 0, height: 0 };
  const xs = safePoints.map((point) => point.x);
  const ys = safePoints.map((point) => point.y);
  const amount = Math.max(0, Number(pad) || 0);
  const minX = Math.min(...xs) - amount;
  const minY = Math.min(...ys) - amount;
  const maxX = Math.max(...xs) + amount;
  const maxY = Math.max(...ys) + amount;
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

function rectsOverlap(a, b) {
  if (!a || !b) return false;
  return (
    a.x <= b.x + b.width &&
    a.x + a.width >= b.x &&
    a.y <= b.y + b.height &&
    a.y + a.height >= b.y
  );
}

function arrowRouteQueryRect(arrow) {
  return routePointsBounds([arrow?.fromPoint, arrow?.toPoint], ARROW_ROUTE_QUERY_PAD);
}

function nodeImpactRectsForIds(compiled, nodeIds = [], options = {}) {
  const nodeMap = compiled?.index?.nodeById || new Map((compiled?.nodes || []).map((node) => [node.id, node]));
  const result = [];
  const seen = new Set();
  const activeNodeDrag = nodeDragState.current();
  const addRect = (nodeId, rect) => {
    if (!nodeId || !rect) return;
    const impact = expandRect(rect, ARROW_ROUTE_OBSTACLE_PAD);
    const key = [
      nodeId,
      routeKeyNumber(impact.x),
      routeKeyNumber(impact.y),
      routeKeyNumber(impact.width),
      routeKeyNumber(impact.height),
    ].join(":");
    if (seen.has(key)) return;
    seen.add(key);
    result.push({ ...impact, nodeId });
  };
  nodeIds.forEach((nodeId) => {
    const node = nodeMap.get(nodeId);
    if (!node || !nodeIsRouteObstacle(node)) return;
    addRect(nodeId, nodeRect(node));
    const start = options.dragStarts?.get?.(nodeId) || (options.includeDragStartRects ? activeNodeDrag?.starts?.get?.(nodeId) : null);
    if (start) {
      addRect(nodeId, {
        x: Number(start.x) || 0,
        y: Number(start.y) || 0,
        width: Math.max(1, Number(node.width) || 1),
        height: Math.max(1, Number(node.height) || 1),
      });
    }
  });
  (options.previousRects || []).forEach((rect) => {
    addRect(rect.nodeId || rect.id || "", rect);
  });
  return result;
}

function arrowIdsAffectedByNodeIds(compiled, nodeIds = [], options = {}) {
  const ids = [...new Set((nodeIds || []).filter(Boolean))];
  if (!compiled?.arrows?.length || !ids.length) return new Set();
  const result = arrowIdsTouchingNodeIds(compiled, ids);
  const movingIdSet = new Set(ids);
  const impactRects = nodeImpactRectsForIds(compiled, ids, options);
  if (!impactRects.length) return result;
  const candidateArrows = arrowRouteCandidatesForImpactRects(compiled, impactRects);
  candidateArrows.forEach((arrow) => {
    if (!arrow?.id || result.has(arrow.id)) return;
    const endpointIds = [pointRefNodeId(arrow.from), pointRefNodeId(arrow.to)].filter(Boolean);
    if (endpointIds.some((id) => movingIdSet.has(id))) {
      result.add(arrow.id);
      return;
    }
    const queryRect = arrowRouteQueryRect(arrow);
    if (impactRects.some((rect) => rectsOverlap(queryRect, rect))) result.add(arrow.id);
  });
  return result;
}

function arrowRouteCandidatesForImpactRects(compiled, impactRects = []) {
  if (!compiled?.arrows?.length || !impactRects?.length) return [];
  if (!compiled?.index?.spatialArrowRoutes) return compiled.arrows;
  const result = new Map();
  impactRects.forEach((rect) => {
    spatialArrowRouteQuery(compiled.index, rect).forEach((arrow) => {
      if (arrow?.id) result.set(arrow.id, arrow);
    });
  });
  return [...result.values()];
}

function routeRelevantObstacles(points, obstacles, pad = ARROW_ROUTE_CLEARANCE) {
  if (!obstacles?.length) return [];
  const bounds = routePointsBounds(points, pad);
  return obstacles.filter((rect) => rectsOverlap(bounds, rect));
}

function buildArrowPathD(points) {
  const route = normalizeRoutePoints(points);
  if (route.length < 2) return "M 0 0 L 0 0";
  let d = `M ${formatSvgCoord(route[0].x)} ${formatSvgCoord(route[0].y)}`;
  for (let index = 1; index < route.length - 1; index += 1) {
    const previous = route[index - 1];
    const current = route[index];
    const next = route[index + 1];
    const beforeLength = Math.hypot(current.x - previous.x, current.y - previous.y);
    const afterLength = Math.hypot(next.x - current.x, next.y - current.y);
    const radius = Math.min(ARROW_ROUTE_CORNER_RADIUS, beforeLength / 2, afterLength / 2);
    if (radius < 2) {
      d += ` L ${formatSvgCoord(current.x)} ${formatSvgCoord(current.y)}`;
      continue;
    }
    const before = pointToward(current, previous, radius);
    const after = pointToward(current, next, radius);
    d += ` L ${formatSvgCoord(before.x)} ${formatSvgCoord(before.y)} Q ${formatSvgCoord(current.x)} ${formatSvgCoord(current.y)} ${formatSvgCoord(after.x)} ${formatSvgCoord(after.y)}`;
  }
  const last = route[route.length - 1];
  d += ` L ${formatSvgCoord(last.x)} ${formatSvgCoord(last.y)}`;
  return d;
}

function pointToward(from, toward, distance) {
  const length = Math.hypot(toward.x - from.x, toward.y - from.y) || 1;
  return {
    x: from.x + (toward.x - from.x) / length * distance,
    y: from.y + (toward.y - from.y) / length * distance,
  };
}

function routeScore(points, obstacles) {
  const relevant = routeRelevantObstacles(points, obstacles, ARROW_ROUTE_CLEARANCE + ARROW_ROUTE_OBSTACLE_PAD);
  return routeObstacleHits(points, relevant, ARROW_ROUTE_SCORE_HIT_CAP) * ARROW_ROUTE_INTERSECTION_PENALTY + routeLength(points) + points.length * 12;
}

function routeObstacleHits(points, obstacles, maxHits = Infinity) {
  let hits = 0;
  for (let index = 1; index < points.length; index += 1) {
    for (const rect of obstacles) {
      if (lineSegmentHitsRect(points[index - 1], points[index], rect)) {
        hits += 1;
        if (hits >= maxHits) return hits;
      }
    }
  }
  return hits;
}

function routeLength(points) {
  let length = 0;
  for (let index = 1; index < points.length; index += 1) {
    length += Math.hypot(points[index].x - points[index - 1].x, points[index].y - points[index - 1].y);
  }
  return length;
}

function routeMidpoint(points) {
  const total = routeLength(points);
  if (!total) return finitePoint(points[0]);
  let traveled = 0;
  for (let index = 1; index < points.length; index += 1) {
    const start = points[index - 1];
    const end = points[index];
    const length = Math.hypot(end.x - start.x, end.y - start.y);
    if (traveled + length >= total / 2) {
      const ratio = (total / 2 - traveled) / Math.max(1, length);
      return {
        x: start.x + (end.x - start.x) * ratio,
        y: start.y + (end.y - start.y) * ratio,
      };
    }
    traveled += length;
  }
  return finitePoint(points[points.length - 1]);
}

function formatSvgCoord(value) {
  return String(roundFloat(Number(value) || 0, 2));
}

function lineSegmentHitsRect(start, end, rect) {
  if (pointInRect(start, rect) || pointInRect(end, rect)) return true;
  const left = rect.x;
  const right = rect.x + rect.width;
  const top = rect.y;
  const bottom = rect.y + rect.height;
  return (
    lineSegmentsIntersect(start, end, { x: left, y: top }, { x: right, y: top }) ||
    lineSegmentsIntersect(start, end, { x: right, y: top }, { x: right, y: bottom }) ||
    lineSegmentsIntersect(start, end, { x: right, y: bottom }, { x: left, y: bottom }) ||
    lineSegmentsIntersect(start, end, { x: left, y: bottom }, { x: left, y: top })
  );
}

function pointInRect(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.height;
}

function lineSegmentsIntersect(a, b, c, d) {
  const o1 = segmentOrientation(a, b, c);
  const o2 = segmentOrientation(a, b, d);
  const o3 = segmentOrientation(c, d, a);
  const o4 = segmentOrientation(c, d, b);
  if (o1 !== o2 && o3 !== o4) return true;
  if (o1 === 0 && pointOnSegment(a, c, b)) return true;
  if (o2 === 0 && pointOnSegment(a, d, b)) return true;
  if (o3 === 0 && pointOnSegment(c, a, d)) return true;
  if (o4 === 0 && pointOnSegment(c, b, d)) return true;
  return false;
}

function segmentOrientation(a, b, c) {
  const value = (b.y - a.y) * (c.x - b.x) - (b.x - a.x) * (c.y - b.y);
  if (Math.abs(value) < 0.0001) return 0;
  return value > 0 ? 1 : 2;
}

function pointOnSegment(a, b, c) {
  return (
    b.x <= Math.max(a.x, c.x) + 0.0001 &&
    b.x >= Math.min(a.x, c.x) - 0.0001 &&
    b.y <= Math.max(a.y, c.y) + 0.0001 &&
    b.y >= Math.min(a.y, c.y) - 0.0001
  );
}

function distancePointToRect(point, rect) {
  const dx = Math.max(rect.x - point.x, 0, point.x - (rect.x + rect.width));
  const dy = Math.max(rect.y - point.y, 0, point.y - (rect.y + rect.height));
  return Math.hypot(dx, dy);
}

function renderArrows(compiled, options = {}) {
  const finishPerfAudit = perfAuditStart("renderArrows");
  const connectorCallbacks = connectorInteractionAdapter.renderCallbacks();
  const dragPreviewNodeIds = options.dragPreviewNodeIds instanceof Set
    ? options.dragPreviewNodeIds
    : new Set(options.dragPreviewNodeIds || []);
  const dragPreview = Boolean(options.dragPreview && dragPreviewNodeIds.size);
  const dragPreviewArrowIds = dragPreview ? arrowIdsTouchingNodeIds(compiled, dragPreviewNodeIds) : new Set();
  const obstaclePool = compiled?.index?.spatialNodes ? null : arrowObstaclePool(compiled);
  const svg = connectorLayerRenderer.renderLayer(compiled, {
    isSelected: (arrow) => arrow.id === selectedArrowId || selectedArrowIds.has(arrow.id),
    routeForArrow: (arrow) => {
      const previewTouched = dragPreview && dragPreviewArrowIds.has(arrow.id);
      return dragPreview && !previewTouched
        ? directArrowRoute(arrow)
        : arrowRouteForRender(compiled, arrow, obstaclePool);
    },
    onPointerDown: connectorCallbacks.onPointerDown,
    onDoubleClick: connectorCallbacks.onDoubleClick,
  });

  el.world.insertBefore(svg, el.world.firstChild);
  finishPerfAudit({
    arrows: compiled?.arrows?.length || 0,
    nodes: compiled?.nodes?.length || 0,
    dragPreview,
  });
}

function recomputeSceneGeometry(compiled = scene) {
  if (!compiled?.nodes || !compiled?.arrows) return;
  const nodeMap = new Map(compiled.nodes.map((node) => [node.id, node]));
  compiled.arrows = compiled.arrows.map((arrow) => ({
    ...arrow,
    fromPoint: resolvePointRef(arrow.from, nodeMap),
    toPoint: resolvePointRef(arrow.to, nodeMap),
  }));
  compiled.index = createSceneIndex(compiled.nodes, compiled.arrows);
  compiled.arrowNodeIndex = compiled.index.arrowIdsByNodeId;
  compiled.bounds = computeBounds(compiled.nodes, compiled.arrows);
}

function arrowRouteForRender(compiled, arrow, obstaclePool = null, options = {}) {
  const obstacles = arrowObstacleRects(compiled, arrow, obstaclePool);
  return options.cache === false ? uncachedArrowRoute(arrow, obstacles) : cachedArrowRoute(arrow, obstacles);
}

function connectorArrowUpdateAdapter(compiled = scene, options = {}) {
  const layer = el.world.querySelector(".connector-layer");
  if (!layer) return null;
  const bounds = connectorLayerAdapter.layerBounds(layer, compiled.bounds);
  return (arrowId) => {
    const arrow = compiled.index?.arrowById?.get(arrowId) || (compiled.arrows || []).find((item) => item.id === arrowId);
    if (!arrow) return { updated: false };
    const route = arrowRouteForRender(compiled, arrow, null, { cache: options.cacheRoutes !== false });
    const elements = connectorLayerAdapter.arrowElements(layer, arrow.id);
    if (!elements) return false;
    connectorLayerAdapter.applyArrowRoute(elements, arrow, route, bounds);
    return true;
  };
}

function updateRenderedArrowElementBatch(compiled = scene, arrowIds = [], startIndex = 0, options = {}) {
  const ids = Array.isArray(arrowIds) ? arrowIds : [...(arrowIds || [])];
  if (!compiled || !ids.length) return { ok: true, nextIndex: ids.length, updated: 0, skipped: 0 };
  const updateOne = connectorArrowUpdateAdapter(compiled, options);
  if (!updateOne) return { ok: false, nextIndex: startIndex, updated: 0, skipped: ids.length - startIndex };
  const result = connectorRenderScheduler.runBatch(ids, startIndex, options, updateOne);
  perfAuditCount("updateRenderedArrowElements", { arrows: result.updated, skipped: result.skipped });
  return result;
}

function updateRenderedArrowElements(compiled = scene, arrowIds = new Set(), options = {}) {
  const ids = Array.isArray(arrowIds) ? arrowIds : [...(arrowIds || [])];
  if (!compiled || !ids.length) return true;
  const updateOne = connectorArrowUpdateAdapter(compiled, options);
  if (!updateOne) return false;
  return connectorRenderScheduler.update(ids, options, updateOne);
}

function connectorCommitUpdateOptions(options = {}) {
  return connectorRenderScheduler.commitUpdateOptions(options);
}

function updateRenderedArrowsForNodeIds(compiled = scene, nodeIds = [], options = {}) {
  if (!compiled || !nodeIds?.length) return true;
  recomputeSceneGeometry(compiled);
  const arrowIds = arrowIdsAffectedByNodeIds(compiled, nodeIds, options);
  if (!arrowIds.size) return true;
  return updateRenderedArrowElements(compiled, arrowIds, options);
}

function rerenderConnectorLayer(compiled = scene, options = {}) {
  if (!compiled) return;
  const finishPerfAudit = perfAuditStart("rerenderConnectorLayer");
  connectorRenderScheduler.cancelQueue();
  recomputeSceneGeometry(compiled);
  el.world.querySelectorAll(".connector-layer").forEach((layer) => layer.remove());
  renderArrows(compiled, options);
  finishPerfAudit({
    arrows: compiled?.arrows?.length || 0,
    nodes: compiled?.nodes?.length || 0,
    dragPreview: Boolean(options.dragPreview),
  });
}

function scheduleDragConnectorPreview() {
  const drag = nodeDragState.current();
  const scheduled = connectorPreviewState.schedule({
    hasScene: Boolean(scene),
    drag,
    selectedId,
  }, (preview) => {
    if ((!nodeDragState.snapshot().active && !shapeResizeState.snapshot().active) || !scene) return;
    const dragPreviewNodeIds = new Set(preview.nodeIds);
    const updated = updateRenderedArrowsForNodeIds(scene, preview.nodeIds, {
      dragStarts: preview.dragStarts,
      includeDragStartRects: true,
      cacheRoutes: false,
      maxRoutes: ARROW_LIVE_PREVIEW_MAX_ROUTES,
      routeBudgetMs: ARROW_LIVE_PREVIEW_BUDGET_MS,
    });
    if (!updated) {
      rerenderConnectorLayer(scene, {
        dragPreview: true,
        dragPreviewNodeIds,
      });
    }
  });
  if (!scheduled.scheduled) return;
  connectorRenderScheduler.cancelQueue();
  perfAuditCount("scheduleDragConnectorPreview", {
    arrows: scene?.arrows?.length || 0,
  });
}

function cancelDragConnectorPreview() {
  connectorPreviewState.cancel();
}

function frameContentParts(content) {
  const lines = String(content || "").replace(/\r\n/g, "\n").split("\n");
  const title = (lines.shift() || "Frame").trim() || "Frame";
  return {
    title,
    body: lines.join("\n").trim(),
  };
}

function frameContentWithTitle(content, title) {
  const parts = frameContentParts(content);
  const nextTitle = String(title || "").trim() || "Frame";
  return parts.body ? `${nextTitle}\n${parts.body}` : nextTitle;
}

function frameContentWithBody(content, body) {
  const parts = frameContentParts(content);
  const nextBody = String(body || "").trim();
  return nextBody ? `${parts.title}\n${nextBody}` : parts.title;
}

function restoreNodeDragScenePositions(drag) {
  const restoredIds = [];
  const previousRects = [];
  drag?.moving?.forEach((node) => {
    const start = drag.starts?.get(node.id);
    if (!start) return;
    previousRects.push({
      nodeId: node.id,
      x: node.x,
      y: node.y,
      width: node.width,
      height: node.height,
    });
    node.x = start.x;
    node.y = start.y;
    restoredIds.push(node.id);
  });
  if (restoredIds.length) refreshRenderedConnectorsForNodeIds(restoredIds, { previousRects });
}

function syncRenderedNodePositions(compiled = scene, elementById = null) {
  if (!compiled?.nodes?.length) return;
  compiled.nodes.forEach((node) => {
    if (!node || node.type === "origin") return;
    const target = elementById?.get?.(node.id) || document.querySelector(`[data-node-id="${CSS.escape(node.id)}"]`);
    if (!target) return;
    target.style.left = `${roundCoord(node.x)}px`;
    target.style.top = `${roundCoord(node.y)}px`;
  });
}

function refreshAfterObjectMoveCommit(movedIds = [], options = {}) {
  try {
    scene = compileScene(parseBoard(el.source.value));
    refreshFormulaContext(scene);
    syncRenderedNodePositions(scene, options.elementById || null);
    updateRenderedArrowsForNodeIds(scene, movedIds, connectorCommitUpdateOptions({
      dragStarts: options.dragStarts || null,
      previousRects: options.previousRects || null,
    }));
    scheduleFormulaLinksRefresh();
    applySelection();
    refreshInspector();
    updateShapeOverlay();
    updateConnectorOverlay();
    renderCollaborators();
    renderTableCellSelection();
    return true;
  } catch {
    render({ fit: false });
    return false;
  }
}

function pointRefNodeId(value) {
  return String(value || "").match(/^([A-Za-z][\w-]*)\./)?.[1] || "";
}

function pointRefSide(value) {
  return String(value || "").match(/^[A-Za-z][\w-]*\.([A-Za-z]+)$/)?.[1]?.toLowerCase() || "";
}

function buildArrowNodeIndex(arrows = []) {
  const index = new Map();
  arrows.forEach((arrow) => {
    const ids = [pointRefNodeId(arrow.from), pointRefNodeId(arrow.to)].filter(Boolean);
    ids.forEach((nodeId) => {
      if (!index.has(nodeId)) index.set(nodeId, new Set());
      index.get(nodeId).add(arrow.id);
    });
  });
  return index;
}

function arrowIdsTouchingNodeIds(compiledOrArrows, ids) {
  const arrows = Array.isArray(compiledOrArrows) ? compiledOrArrows : compiledOrArrows?.arrows;
  if (!arrows?.length || !ids?.length) return new Set();
  const index = Array.isArray(compiledOrArrows)
    ? buildArrowNodeIndex(arrows)
    : compiledOrArrows.arrowNodeIndex || compiledOrArrows.index?.arrowIdsByNodeId || buildArrowNodeIndex(arrows);
  const result = new Set();
  ids.forEach((id) => {
    index.get(id)?.forEach((arrowId) => result.add(arrowId));
  });
  return result;
}

function arrowsTouchNodeIds(compiled, ids) {
  return arrowIdsTouchingNodeIds(compiled, ids).size > 0;
}

function renderFormulaLinks(compiled) {
  const formulaLinkSnapshot = formulaLinkState.snapshot();
  if (!formulaLinkSnapshot.visible) return;
  const links = formulaDependencyLinks(compiled).filter((link) => formulaLinkMatchesFilter(link, formulaLinkSnapshot.filter));
  if (!links.length) return;
  markFormulaLinkEndpoints(links);
  const { bounds } = compiled;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.classList.add("formula-link-layer");
  if (formulaLinkSnapshot.filter) svg.classList.add("filtered");
  svg.setAttribute("width", bounds.width);
  svg.setAttribute("height", bounds.height);
  svg.style.left = `${bounds.x}px`;
  svg.style.top = `${bounds.y}px`;
  svg.setAttribute("viewBox", `0 0 ${bounds.width} ${bounds.height}`);
  links.forEach((link, index) => {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    const color = link.color || formulaLinkColor(index);
    const x1 = link.from.x - bounds.x;
    const y1 = link.from.y - bounds.y;
    const x2 = link.to.x - bounds.x;
    const y2 = link.to.y - bounds.y;
    const bend = Math.max(42, Math.abs(x2 - x1) * 0.22);
    const direction = x2 >= x1 ? 1 : -1;
    path.setAttribute("d", `M ${x1} ${y1} C ${x1 + bend * direction} ${y1}, ${x2 - bend * direction} ${y2}, ${x2} ${y2}`);
    path.setAttribute("color", color);
    path.setAttribute("stroke", color);
    path.setAttribute("data-formula-link", `${link.source}->${link.reference}`);
    if (link.sourceTableId) path.setAttribute("data-formula-source-table", link.sourceTableId);
    if (link.sourceAddress) path.setAttribute("data-formula-source-address", link.sourceAddress);
    if (link.sourceNodeId) path.setAttribute("data-formula-source-node", link.sourceNodeId);
    if (link.latexVariable) path.setAttribute("data-latex-variable", link.latexVariable);
    path.setAttribute("data-formula-reference-index", String(link.referenceIndex));
    svg.appendChild(path);
  });
  el.world.appendChild(svg);
}

function clearRenderedFormulaLinks() {
  document.querySelectorAll(".formula-link-layer").forEach((layer) => layer.remove());
  document.querySelectorAll(".formula-linked-endpoint, .formula-linked-edge-left, .formula-linked-edge-right, .formula-linked-edge-top, .formula-linked-edge-bottom, .formula-variable-bound-cell").forEach((element) => {
    element.classList.remove(
      "formula-linked-endpoint",
      "formula-linked-edge-left",
      "formula-linked-edge-right",
      "formula-linked-edge-top",
      "formula-linked-edge-bottom",
      "formula-variable-bound-cell",
    );
    delete element.dataset.formulaBindingLabel;
    if (element.dataset.formulaBindingTitle === "true") {
      element.removeAttribute("title");
      element.removeAttribute("aria-label");
      delete element.dataset.formulaBindingTitle;
    }
    if (!element.classList.contains("formula-reference-target")) {
      element.style.removeProperty("--formula-reference-color");
    }
  });
}

function scheduleFormulaLinksRefresh() {
  formulaLinkState.scheduleRefresh(() => {
    clearRenderedFormulaLinks();
    if (scene) renderFormulaLinks(scene);
    if (isFormulaEditingActive()) updateFormulaReferenceHighlights();
  }, { allowHidden: isFormulaEditingActive() });
}

function markFormulaLinkEndpoints(links) {
  links.forEach((link) => {
    const color = link.color || formulaLinkColor(0);
    const source = link.sourceTableId
      ? document
        .querySelector(`.table-node[data-node-id="${CSS.escape(link.sourceTableId)}"]`)
        ?.querySelector(`.table-cell[data-address="${CSS.escape(link.sourceAddress)}"]`)
      : link.sourceNodeId
        ? document.querySelector(`[data-node-id="${CSS.escape(link.sourceNodeId)}"]`)
        : null;
    const reference = formulaReferenceElement(link.referenceTarget, link.sourceTableId);
    [
      [source, link.from?.side],
      [reference, link.to?.side],
    ].forEach(([element, side]) => {
      if (!element) return;
      element.classList.add("formula-linked-endpoint");
      if (side) element.classList.add(`formula-linked-edge-${side}`);
      element.style.setProperty("--formula-reference-color", color);
    });
    if (link.sourceNodeId && link.latexVariable && reference?.classList?.contains("table-cell")) {
      reference.classList.add("formula-variable-bound-cell");
      reference.dataset.formulaBindingLabel = `?${link.latexVariable}`;
      reference.dataset.formulaBindingTitle = "true";
      reference.title = `Bound to ?${link.latexVariable} in #${link.sourceNodeId}`;
      reference.setAttribute("aria-label", reference.title);
    }
  });
}

function formulaDependencyLinks(compiled) {
  const links = [];
  const nodeMap = new Map((compiled?.nodes || []).map((node) => [node.id, node]));
  let linkColorIndex = 0;
  (compiled?.nodes || []).forEach((node) => {
    if (node.type !== "table") return;
    const data = tableDataForNode(node);
    data.forEach((row, rowIndex) => {
      row.forEach((raw, colIndex) => {
        if (!isFormulaCell(raw)) return;
        const fromBounds = visibleTableCellBounds(node, rowIndex, colIndex);
        if (!fromBounds) return;
        const entries = formulaReferenceEntries(raw, node.id);
        entries.forEach((entry, entryIndex) => {
          entry.references.forEach((reference) => {
            const toBounds = formulaReferenceBounds(reference, nodeMap, node.id);
            if (!toBounds) return;
            const fromCenter = rectCenter(fromBounds);
            const toCenter = rectCenter(toBounds);
            const colorIndex = linkColorIndex;
            linkColorIndex += 1;
            links.push({
              sourceTableId: node.id,
              sourceAddress: cellAddress(rowIndex, colIndex),
              source: `${node.id}!${cellAddress(rowIndex, colIndex)}`,
              reference: reference.raw,
              referenceTarget: reference,
              referenceIndex: entryIndex,
              color: formulaLinkColor(colorIndex),
              from: rectSideMiddleAttachment(fromBounds, toCenter),
              to: rectSideMiddleAttachment(toBounds, fromCenter),
            });
          });
        });
      });
    });
  });
  (compiled?.nodes || []).forEach((node) => {
    if (node.type === "table" || !node.content) return;
    const variables = node.type === "math"
      ? window.TOMCContentMath?.extractVariables?.(node.content) || []
      : window.TOMCContentMath?.extractVariablesFromMarkdown?.(node.content) || [];
    if (!variables.length) return;
    const fromBounds = nodeRect(node);
    variables.forEach((variable, variableIndex) => {
      if (!variable.reference) return;
      const references = formulaReferencesFromIdentifier(variable.reference, "");
      references.forEach((reference) => {
        if (!reference) return;
        const toBounds = formulaReferenceBounds(reference, nodeMap, "");
        if (!toBounds) return;
        const fromCenter = rectCenter(fromBounds);
        const toCenter = rectCenter(toBounds);
        const colorIndex = linkColorIndex;
        linkColorIndex += 1;
        links.push({
          sourceNodeId: node.id,
          source: `${node.id}!${variable.label || variable.reference}`,
          reference: reference.raw,
          referenceTarget: reference,
          referenceIndex: variableIndex,
          latexVariable: variable.label || variable.reference,
          color: formulaLinkColor(colorIndex),
          from: rectSideMiddleAttachment(fromBounds, toCenter),
          to: rectSideMiddleAttachment(toBounds, fromCenter),
        });
      });
    });
  });
  return links;
}

function formulaLinkMatchesFilter(link, filter) {
  if (!filter) return true;
  if (filter.type === "table") {
    return link.sourceTableId === filter.tableId || link.referenceTarget?.tableId === filter.tableId;
  }
  if (filter.type === "cell") {
    const address = String(filter.address || "").toUpperCase();
    return (
      link.sourceTableId === filter.tableId && link.sourceAddress === address ||
      link.referenceTarget?.type === "cell" && link.referenceTarget.tableId === filter.tableId && String(link.referenceTarget.address || "").toUpperCase() === address
    );
  }
  if (filter.type === "node") {
    return link.sourceNodeId === filter.nodeId || link.referenceTarget?.type === "node" && link.referenceTarget.nodeId === filter.nodeId;
  }
  return true;
}

function formulaReferences(rawFormula, currentTableId) {
  return formulaReferenceEntries(rawFormula, currentTableId).flatMap((entry) => entry.references);
}

function formulaSourceInfo(rawFormula) {
  const raw = String(rawFormula || "");
  const leading = raw.match(/^\s*/)?.[0].length || 0;
  const formulaStart = raw[leading] === "=" ? leading + 1 : leading;
  return { source: raw.slice(formulaStart), offset: formulaStart };
}

function formulaReferenceEntries(rawFormula, currentTableId) {
  const refs = [];
  const { source, offset } = formulaSourceInfo(rawFormula);
  let tokens;
  try {
    tokens = tableFormulaEngine.tokenizeFormula(source);
  } catch {
    return refs;
  }
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (token.type !== "identifier") continue;
    if (tokens[index + 1]?.type === "paren") continue;
    if (tokens[index + 1]?.type === "colon" && tokens[index + 2]?.type === "identifier") {
      const endToken = tokens[index + 2];
      refs.push({
        raw: `${token.value}:${endToken.value}`,
        references: expandFormulaRangeReferences(token.value, endToken.value, currentTableId),
        start: offset + token.start,
        end: offset + endToken.end,
      });
      index += 2;
      continue;
    }
    const raw = token.value;
    const reference = formulaReferenceFromIdentifier(raw, currentTableId);
    if (reference) {
      refs.push({
        raw,
        references: [reference],
        start: offset + token.start,
        end: offset + token.end,
      });
    }
  }
  return refs;
}

function formulaReferenceFromIdentifier(raw, currentTableId) {
  if (raw.startsWith("#")) {
    const clean = raw.slice(1);
    if (clean.includes("!")) {
      const [tableId, address] = clean.split("!");
      const parsed = parseCellAddress(address);
      return parsed ? { type: "cell", tableId, address: parsed.address, raw } : null;
    }
    return { type: "node", nodeId: clean, raw };
  }
  if (raw.startsWith("@")) return { type: "node", nodeId: raw.slice(1), raw };
  if (raw.includes("!")) {
    const [tableId, address] = raw.split("!");
    const parsed = parseCellAddress(address);
    return parsed ? { type: "cell", tableId, address: parsed.address, raw } : null;
  }
  const parsed = parseCellAddress(raw);
  return parsed ? { type: "cell", tableId: currentTableId, address: parsed.address, raw } : null;
}

function formulaReferencesFromIdentifier(raw, currentTableId) {
  const value = String(raw || "").trim();
  if (!value) return [];
  if (value.includes(":")) {
    const [startRaw, endRaw] = value.split(":", 2);
    const expanded = expandFormulaRangeReferences(startRaw, endRaw, currentTableId);
    if (expanded.length) return expanded;
  }
  const single = formulaReferenceFromIdentifier(value, currentTableId);
  return single ? [single] : [];
}

function expandFormulaRangeReferences(startRaw, endRaw, currentTableId) {
  const start = parseQualifiedCellReference(startRaw, currentTableId);
  const end = parseQualifiedCellReference(endRaw, start?.tableId || currentTableId);
  if (!start || !end || start.tableId !== end.tableId) {
    return [formulaReferenceFromIdentifier(startRaw, currentTableId), formulaReferenceFromIdentifier(endRaw, currentTableId)].filter(Boolean);
  }
  const rowMin = Math.min(start.row, end.row);
  const rowMax = Math.max(start.row, end.row);
  const colMin = Math.min(start.col, end.col);
  const colMax = Math.max(start.col, end.col);
  const prefix = startRaw.startsWith("#") ? "#" : "";
  const refs = [];
  for (let row = rowMin; row <= rowMax; row += 1) {
    for (let col = colMin; col <= colMax; col += 1) {
      const address = cellAddress(row, col);
      refs.push({ type: "cell", tableId: start.tableId, address, raw: `${prefix}${start.tableId}!${address}` });
    }
  }
  return refs;
}

function formulaReferenceBounds(reference, nodeMap, currentTableId) {
  if (reference.type === "node") {
    const node = nodeMap.get(reference.nodeId);
    return node ? nodeRect(node) : null;
  }
  const table = nodeMap.get(reference.tableId || currentTableId);
  const parsed = parseCellAddress(reference.address);
  if (!table || !parsed) return null;
  const data = tableDataForNode(table);
  if (parsed.row < 0 || parsed.row >= data.length || parsed.col < 0 || parsed.col >= tableColumnCount(data)) return null;
  return visibleTableCellBounds(table, parsed.row, parsed.col);
}

function nodeRect(node) {
  return {
    x: Number(node?.x) || 0,
    y: Number(node?.y) || 0,
    width: Math.max(1, Number(node?.width) || 1),
    height: Math.max(1, Number(node?.height) || 1),
  };
}

function rectIntersectionArea(a, b) {
  const left = Math.max(Number(a?.x) || 0, Number(b?.x) || 0);
  const top = Math.max(Number(a?.y) || 0, Number(b?.y) || 0);
  const right = Math.min((Number(a?.x) || 0) + Math.max(0, Number(a?.width) || 0), (Number(b?.x) || 0) + Math.max(0, Number(b?.width) || 0));
  const bottom = Math.min((Number(a?.y) || 0) + Math.max(0, Number(a?.height) || 0), (Number(b?.y) || 0) + Math.max(0, Number(b?.height) || 0));
  return Math.max(0, right - left) * Math.max(0, bottom - top);
}

function commentTargetId(node) {
  if (!node || node.type !== "comment") return "";
  const explicit = String(node.target || node.targetId || "").trim();
  if (/^[A-Za-z][\w-]*$/.test(explicit)) return explicit;
  const anchor = String(node.anchor || "").trim();
  const match = anchor.match(/^([A-Za-z][\w-]*)\.[A-Za-z]+/);
  return match ? match[1] : "";
}

function commentFollowerIdsForMoving(movingIds, nodes, explicitMovingIds = new Set()) {
  const moving = new Set(movingIds || []);
  const explicit = explicitMovingIds instanceof Set ? explicitMovingIds : new Set(explicitMovingIds || []);
  if (!moving.size || !Array.isArray(nodes)) return [];
  return nodes
    .filter((node) => node?.type === "comment" && !explicit.has(node.id) && moving.has(commentTargetId(node)))
    .map((node) => node.id);
}

function rectCenterInside(inner, outer) {
  const rect = {
    x: Number(inner?.x) || 0,
    y: Number(inner?.y) || 0,
    width: Math.max(1, Number(inner?.width) || 1),
    height: Math.max(1, Number(inner?.height) || 1),
  };
  const frame = {
    x: Number(outer?.x) || 0,
    y: Number(outer?.y) || 0,
    width: Math.max(1, Number(outer?.width) || 1),
    height: Math.max(1, Number(outer?.height) || 1),
  };
  const cx = rect.x + rect.width / 2;
  const cy = rect.y + rect.height / 2;
  return cx >= frame.x && cx <= frame.x + frame.width && cy >= frame.y && cy <= frame.y + frame.height;
}

function nodeIsCarriedByFrame(node, frame, overlapThreshold = 0.5) {
  if (!node || !frame || node.id === frame.id || node.type === "origin") return false;
  const nodeBox = nodeRect(node);
  const frameBox = nodeRect(frame);
  if (rectCenterInside(nodeBox, frameBox)) return true;
  const nodeArea = Math.max(1, nodeBox.width * nodeBox.height);
  return rectIntersectionArea(nodeBox, frameBox) / nodeArea >= overlapThreshold;
}

function frameMoveCompanionIds(movingFrames, nodes, explicitMovingIds = new Set()) {
  const frames = (movingFrames || []).filter((node) => node?.type === "frame");
  if (!frames.length || !Array.isArray(nodes)) return [];
  const explicit = explicitMovingIds instanceof Set ? explicitMovingIds : new Set(explicitMovingIds || []);
  const companions = new Set();
  frames.forEach((frame) => {
    nodes.forEach((candidate) => {
      if (!candidate?.id || explicit.has(candidate.id) || companions.has(candidate.id)) return;
      if (nodeIsCarriedByFrame(candidate, frame)) companions.add(candidate.id);
    });
  });
  return [...companions];
}

const visibleTableCellBounds = (table, rowIndex, colIndex) => {
  const cell = document
    .querySelector(`.table-node[data-node-id="${CSS.escape(table.id)}"]`)
    ?.querySelector(`.table-cell[data-row="${CSS.escape(String(rowIndex))}"][data-col="${CSS.escape(String(colIndex))}"]`);
  return tableMeasurement.visibleCellBounds({
    table,
    rowIndex,
    colIndex,
    cellElement: cell,
    viewportRect: el.viewport.getBoundingClientRect(),
    view,
  });
};

function clientRectToWorldRect(rect) {
  const viewportRect = el.viewport.getBoundingClientRect();
  return {
    x: roundFloat((rect.left - viewportRect.left - view.x) / view.scale, 3),
    y: roundFloat((rect.top - viewportRect.top - view.y) / view.scale, 3),
    width: Math.max(1, roundFloat(rect.width / view.scale, 3)),
    height: Math.max(1, roundFloat(rect.height / view.scale, 3)),
  };
}

function rectCenter(rect) {
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}

function clampValue(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function rectSideAttachment(rect, toward) {
  const center = rectCenter(rect);
  const useRight = toward.x >= center.x;
  const inset = Math.min(10, Math.max(0, rect.height / 2 - 1));
  return {
    x: useRight ? rect.x + rect.width : rect.x,
    y: clampValue(toward.y, rect.y + inset, rect.y + rect.height - inset),
    side: useRight ? "right" : "left",
  };
}

function rectSideMiddleAttachment(rect, toward) {
  const center = rectCenter(rect);
  const side = dominantRectSide(rect, toward);
  if (side === "top" || side === "bottom") {
    return {
      x: center.x,
      y: side === "bottom" ? rect.y + rect.height : rect.y,
      side,
    };
  }
  return {
    x: side === "right" ? rect.x + rect.width : rect.x,
    y: center.y,
    side,
  };
}

function dominantRectSide(rect, toward) {
  const center = rectCenter(rect);
  const halfWidth = Math.max(1, rect.width / 2);
  const halfHeight = Math.max(1, rect.height / 2);
  const dx = (toward.x - center.x) / halfWidth;
  const dy = (toward.y - center.y) / halfHeight;
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? "right" : "left";
  return dy >= 0 ? "bottom" : "top";
}

function formulaLinkColor(index) {
  return `var(--formula-link-${(index % 6) + 1})`;
}

function formulaHighlightName(index) {
  return `formula-reference-${(index % 6) + 1}`;
}

function parseTaskMarkdownLine(line) {
  return contentRenderer.parseTaskMarkdownLine(line);
}

function taskStateMarker(state) {
  return contentRenderer.taskStateMarker(state);
}

function taskItemHtml(task, tag = "li", index = null) {
  return contentRenderer.taskItemHtml(task, tag, index);
}

function assignMarkdownToHtml(markdown) {
  return assignContentRenderer.markdownToHtml(markdown);
}

function displayMarkdownToHtml(value) {
  return contentRenderer.displayMarkdownToHtml(value);
}

function nextTaskState(current, event) {
  if (event?.shiftKey) return current === "partial" ? "open" : "partial";
  return current === "done" ? "open" : "done";
}

function replaceTaskMarkerInLine(line, state) {
  const marker = taskStateMarker(state);
  return String(line || "").replace(/^(\s*(?:[-*]\s*)?)\[( |x|X|~|-)?\](\s*)(.*)$/, (_all, prefix, _old, gap, text) => {
    return `${prefix}[${marker}]${gap || " "}${text || ""}`.trimEnd();
  });
}

function replaceTaskTextInLine(line, text) {
  const nextText = String(text || "").replace(/\r?\n/g, " ").trim() || "Task";
  return String(line || "").replace(/^(\s*(?:[-*]\s*)?\[(?: |x|X|~|-)?\]\s*)(.*)$/, (_all, prefix) => {
    return `${prefix}${nextText}`.trimEnd();
  });
}

function normalizeTaskActionText(text) {
  return String(text || "").replace(/\r?\n/g, " ").trim() || "New task";
}

function taskLineInsertPrefix(line) {
  const match = String(line || "").match(/^(\s*(?:[-*]\s*)?)\[(?: |x|X|~|-)?\]\s*/);
  return match ? match[1] || "- " : "- ";
}

function newTaskLineAfter(referenceLine, text = "New task") {
  return `${taskLineInsertPrefix(referenceLine)}[ ] ${normalizeTaskActionText(text)}`.trimEnd();
}

function insertTaskInMarkdown(content, taskIndex, text = "New task") {
  let index = 0;
  let inserted = false;
  const lines = String(content || "").split("\n");
  const nextLines = [];
  lines.forEach((line) => {
    const task = parseTaskMarkdownLine(line);
    nextLines.push(line);
    if (task && index === taskIndex) {
      nextLines.push(newTaskLineAfter(line, text));
      inserted = true;
    }
    if (task) index += 1;
  });
  if (!inserted) nextLines.push(`- [ ] ${normalizeTaskActionText(text)}`);
  return nextLines.join("\n").trimEnd();
}

function removeTaskFromMarkdown(content, taskIndex) {
  let index = 0;
  return String(content || "")
    .split("\n")
    .filter((line) => {
      const task = parseTaskMarkdownLine(line);
      if (!task) return true;
      const keep = index !== taskIndex;
      index += 1;
      return keep;
    })
    .join("\n")
    .trimEnd();
}

const ASSIGN_CARD_MIN_HEIGHT = 122;
const ASSIGN_CARD_VERTICAL_CHROME = 76;
const ASSIGN_CARD_TASK_ROW_HEIGHT = 30;
const ASSIGN_CARD_MAX_HEIGHT = 520;

function assignCardRoundCoord(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function assignCardContentRowCount(content) {
  const lines = String(content || "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (!lines.length) return 1;
  return Math.max(1, lines.length);
}

function assignCardHeightForContent(content) {
  const rowCount = assignCardContentRowCount(content);
  const naturalHeight = ASSIGN_CARD_VERTICAL_CHROME + rowCount * ASSIGN_CARD_TASK_ROW_HEIGHT;
  return Math.max(ASSIGN_CARD_MIN_HEIGHT, Math.min(ASSIGN_CARD_MAX_HEIGHT, assignCardRoundCoord(naturalHeight)));
}

function assignCardLayoutForContent(node, nextContent, options = {}) {
  const previousX = assignCardRoundCoord(node?.x);
  const previousY = assignCardRoundCoord(node?.y);
  const previousWidth = Math.max(1, assignCardRoundCoord(node?.width || 300));
  const previousHeight = Math.max(ASSIGN_CARD_MIN_HEIGHT, assignCardRoundCoord(node?.height || ASSIGN_CARD_MIN_HEIGHT));
  const nextHeight = assignCardHeightForContent(nextContent);
  const keepBottomEdge = options.keepBottomEdge !== false;
  const nextY = keepBottomEdge ? assignCardRoundCoord(previousY + previousHeight - nextHeight) : previousY;
  const changed =
    Math.abs(previousY - nextY) > 0.5 ||
    Math.abs(previousHeight - nextHeight) > 0.5;
  return {
    x: previousX,
    y: nextY,
    width: previousWidth,
    height: nextHeight,
    previous: {
      x: previousX,
      y: previousY,
      width: previousWidth,
      height: previousHeight,
    },
    changed,
  };
}

function syncAssignCardElementLayout(node, nodeElement, nextContent, options = {}) {
  const layout = assignCardLayoutForContent(node, nextContent, options);
  if (!nodeElement) return layout;
  nodeElement.style.top = `${layout.y}px`;
  nodeElement.style.width = `${layout.width}px`;
  nodeElement.style.height = `${layout.height}px`;
  updateShapeOverlay();
  updateConnectorOverlay();
  refreshRenderedConnectorsForNodeIds([node.id], {
    sceneOverride: sceneWithNodeLayoutForConnectorRefresh(scene, node.id, layout),
  });
  return layout;
}

function commitAssignCardLayoutInSource(node, nextContent, options = {}) {
  if (!node || node.type !== "assign") return false;
  const layout = assignCardLayoutForContent(node, nextContent, options);
  if (!layout.changed) return false;
  updateNodePositionInSource(node, layout.x, layout.y);
  setHeaderCall(node.id, "size", `${layout.width},${layout.height}`);
  return true;
}

function updateAssignCardContentWithLayout(node, previousContent, nextContent, statusText = "") {
  if (!node || node.type !== "assign" || nextContent === previousContent) return false;
  const layout = assignCardLayoutForContent(node, nextContent, { keepBottomEdge: true });
  const op = applyBoardOperation({
    type: "object.content.layout.update",
    objectId: node.id,
    previousContent,
    nextContent,
    previous: layout.previous,
    x: layout.x,
    y: layout.y,
    width: layout.width,
    height: layout.height,
  });
  renderAfterBoardOperation(op);
  selectNode(node.id, { focusBoard: false, skipSourceSync: true });
  if (statusText) el.status.textContent = statusText;
  return true;
}

function assignCardTaskCount(content) {
  return String(content || "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .filter((line) => Boolean(parseTaskMarkdownLine(line)))
    .length;
}

function assignCardAppendTaskContent(content, text = "New task") {
  const previousContent = String(content || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").trimEnd();
  const taskCount = assignCardTaskCount(previousContent);
  if (taskCount > 0) return insertTaskInMarkdown(previousContent, taskCount - 1, text);
  return previousContent ? `${previousContent}\n- [ ] ${text}` : `- [ ] ${text}`;
}

function assignCardRemoveBottomContent(content) {
  const previousContent = String(content || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").trimEnd();
  if (!previousContent) return previousContent;
  const taskCount = assignCardTaskCount(previousContent);
  if (taskCount > 0) {
    const nextContent = removeTaskFromMarkdown(previousContent, taskCount - 1);
    return nextContent.trim() ? nextContent : previousContent;
  }
  const lines = previousContent.split("\n");
  if (lines.filter((line) => line.trim()).length <= 1) return previousContent;
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  lines.pop();
  return lines.join("\n").trimEnd();
}

function handleAssignEdgeTabClick(event, node) {
  event.preventDefault();
  event.stopPropagation();
  if (!node || node.type !== "assign") return;
  if (isLockedByOther(node.id)) {
    el.status.textContent = `Locked by ${lockInfo(node.id)?.name || "someone"}`;
    return;
  }
  selectNode(node.id, { focusBoard: false });
  const previousContent = node.content || "";
  const removing = event.altKey || isPressedKey("alt");
  const nextContent = removing
    ? assignCardRemoveBottomContent(previousContent)
    : assignCardAppendTaskContent(previousContent, "New task");
  if (nextContent === previousContent) {
    el.status.textContent = removing ? "Assignment needs at least one row" : "No assignment change";
    return;
  }
  updateAssignCardContentWithLayout(node, previousContent, nextContent, removing ? "Removed task" : "Added task");
}

function updateTaskStateInMarkdown(content, taskIndex, state) {
  let index = 0;
  return String(content || "")
    .split("\n")
    .map((line) => {
      if (!parseTaskMarkdownLine(line)) return line;
      if (index !== taskIndex) {
        index += 1;
        return line;
      }
      index += 1;
      return replaceTaskMarkerInLine(line, state);
    })
    .join("\n");
}

function updateTaskTextInMarkdown(content, taskIndex, text) {
  let index = 0;
  return String(content || "")
    .split("\n")
    .map((line) => {
      if (!parseTaskMarkdownLine(line)) return line;
      if (index !== taskIndex) {
        index += 1;
        return line;
      }
      index += 1;
      return replaceTaskTextInLine(line, text);
    })
    .join("\n");
}

function bindTaskInteractions(root, node) {
  root.querySelectorAll(".task-item").forEach((item) => {
    const box = item.querySelector(".task-box");
    const text = item.querySelector(".task-text");
    if (box) {
      box.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        event.stopPropagation();
      });
      box.addEventListener("click", (event) => toggleTaskItem(event, item, node));
      box.addEventListener("keydown", (event) => {
        if (event.key !== " " && event.key !== "Enter") return;
        toggleTaskItem(event, item, node);
      });
    }
    if (text) {
      text.addEventListener("pointerdown", (event) => event.stopPropagation());
      text.addEventListener("dblclick", (event) => beginTaskTextEdit(event, item, node));
      text.addEventListener("keydown", (event) => {
        if (text.isContentEditable) return;
        if (event.key !== "Enter" && event.key !== "F2") return;
        beginTaskTextEdit(event, item, node);
      });
    }
    item.querySelectorAll("[data-task-action]").forEach((button) => {
      button.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        event.stopPropagation();
      });
      button.addEventListener("click", (event) => handleTaskAction(event, item, node));
    });
  });
}

function handleTaskAction(event, item, node) {
  event.preventDefault();
  event.stopPropagation();
  if (!node || isLockedByOther(node.id)) return false;
  const action = event.currentTarget?.dataset?.taskAction;
  if (action !== "add-after" && action !== "remove") return false;
  const taskIndex = Number(item.dataset.taskIndex);
  if (node.type === "table") return handleTableCellTaskAction(action, item, node, Number.isFinite(taskIndex) ? taskIndex : 0);
  if (!Number.isFinite(taskIndex)) return false;
  const previousContent = node.content || "";
  const nextContent = action === "add-after"
    ? insertTaskInMarkdown(previousContent, taskIndex, "New task")
    : removeTaskFromMarkdown(previousContent, taskIndex);
  if (nextContent === previousContent) return false;
  if (node.type === "assign") {
    return updateAssignCardContentWithLayout(node, previousContent, nextContent, action === "add-after" ? "Added task" : "Removed task");
  }
  const op = applyBoardOperation({
    type: "object.content.update",
    objectId: node.id,
    previousContent,
    nextContent,
  });
  renderAfterBoardOperation(op);
  selectNode(node.id, { focusBoard: false, skipSourceSync: true });
  el.status.textContent = action === "add-after" ? "Added task" : "Removed task";
  return true;
}

function handleTableCellTaskAction(action, item, node, taskIndex = 0) {
  const cell = item.closest(".table-cell");
  if (!cell || isFormulaCell(cell.dataset.raw)) return false;
  const previousValue = cell.dataset.raw ?? cell.textContent ?? "";
  const nextValue = action === "add-after"
    ? insertTaskInMarkdown(previousValue, taskIndex, "New task")
    : removeTaskFromMarkdown(previousValue, taskIndex);
  if (nextValue === previousValue) return false;
  const op = applyBoardOperation({
    type: "table.cell.update",
    objectId: node.id,
    address: cell.dataset.address,
    rowIndex: Number(cell.dataset.row),
    colIndex: Number(cell.dataset.col),
    previousValue,
    nextValue,
  });
  renderAfterBoardOperation(op);
  selectNode(node.id, { focusBoard: false, skipSourceSync: true });
  el.status.textContent = action === "add-after" ? "Added task" : "Removed task";
  return true;
}

function beginTaskTextEdit(event, item, node) {
  event.preventDefault();
  event.stopPropagation();
  if (!node || isLockedByOther(node.id)) return false;
  const text = item?.querySelector?.(".task-text");
  if (!text || text.isContentEditable) return false;
  const markdown = inlineHtmlToMarkdown(text);
  item.classList.add("task-editing");
  text.dataset.originalMarkdown = markdown;
  text.textContent = markdown;
  text.setAttribute("contenteditable", "true");
  text.setAttribute("role", "textbox");
  text.focus({ preventScroll: true });
  selectElementText(text);

  const commit = () => commitTaskTextEdit(item, node);
  const keydown = (keydownEvent) => {
    if (keydownEvent.key === "Enter" && !keydownEvent.shiftKey) {
      keydownEvent.preventDefault();
      commit();
      text.blur();
    } else if (keydownEvent.key === "Escape") {
      keydownEvent.preventDefault();
      commitTaskTextEdit(item, node, { cancel: true });
      text.blur();
    }
  };
  const blur = () => commit();
  text.addEventListener("keydown", keydown);
  text.addEventListener("blur", blur, { once: true });
  text._taskEditCleanup = () => {
    text.removeEventListener("keydown", keydown);
    text.removeEventListener("blur", blur);
  };
  el.status.textContent = "Editing task";
  return true;
}

function commitTaskTextEdit(item, node, options = {}) {
  const text = item?.querySelector?.(".task-text");
  if (!text?.isContentEditable) return false;
  text._taskEditCleanup?.();
  text._taskEditCleanup = null;
  const previousText = text.dataset.originalMarkdown || "";
  const nextText = options.cancel ? previousText : String(text.textContent || "").replace(/\r?\n/g, " ").trim();
  text.removeAttribute("contenteditable");
  text.removeAttribute("role");
  item.classList.remove("task-editing");
  delete text.dataset.originalMarkdown;
  if (options.cancel) {
    render({ fit: false });
    selectNode(node.id, { focusBoard: false, skipSourceSync: true });
    return true;
  }
  if (node.type === "table") {
    const cell = item.closest(".table-cell");
    if (!cell || isFormulaCell(cell.dataset.raw)) return false;
    const previousValue = cell.dataset.raw ?? cell.textContent ?? "";
    if (!parseTaskMarkdownLine(previousValue)) return false;
    const nextValue = replaceTaskTextInLine(previousValue, nextText);
    if (nextValue === previousValue) {
      render({ fit: false });
      selectNode(node.id, { focusBoard: false, skipSourceSync: true });
      return true;
    }
    const op = applyBoardOperation({
      type: "table.cell.update",
      objectId: node.id,
      address: cell.dataset.address,
      rowIndex: Number(cell.dataset.row),
      colIndex: Number(cell.dataset.col),
      previousValue,
      nextValue,
    });
    renderAfterBoardOperation(op);
    selectNode(node.id, { focusBoard: false, skipSourceSync: true });
    return true;
  }
  const taskIndex = Number(item.dataset.taskIndex);
  if (!Number.isFinite(taskIndex)) return false;
  const previousContent = node.content || "";
  const nextContent = updateTaskTextInMarkdown(previousContent, taskIndex, nextText);
  if (nextContent === previousContent) {
    render({ fit: false });
    selectNode(node.id, { focusBoard: false, skipSourceSync: true });
    return true;
  }
  if (node.type === "assign") {
    return updateAssignCardContentWithLayout(node, previousContent, nextContent, "Updated task");
  }
  const op = applyBoardOperation({
    type: "object.content.update",
    objectId: node.id,
    previousContent,
    nextContent,
  });
  renderAfterBoardOperation(op);
  selectNode(node.id, { focusBoard: false, skipSourceSync: true });
  return true;
}

function toggleTaskItem(event, item, node) {
  event.preventDefault();
  event.stopPropagation();
  if (!node || isLockedByOther(node.id)) return;
  const nextState = nextTaskState(item.dataset.taskState, event);
  if (node.type === "table") {
    const cell = item.closest(".table-cell");
    if (!cell || isFormulaCell(cell.dataset.raw)) return;
    const previousValue = cell.dataset.raw ?? cell.textContent ?? "";
    if (!parseTaskMarkdownLine(previousValue)) return;
    const nextValue = replaceTaskMarkerInLine(previousValue, nextState);
    if (nextValue === previousValue) return;
    const op = applyBoardOperation({
      type: "table.cell.update",
      objectId: node.id,
      address: cell.dataset.address,
      rowIndex: Number(cell.dataset.row),
      colIndex: Number(cell.dataset.col),
      previousValue,
      nextValue,
    });
    renderAfterBoardOperation(op);
    selectNode(node.id, { focusBoard: false, skipSourceSync: true });
    return;
  }
  const taskIndex = Number(item.dataset.taskIndex);
  if (!Number.isFinite(taskIndex)) return;
  const previousContent = node.content || "";
  const nextContent = updateTaskStateInMarkdown(previousContent, taskIndex, nextState);
  if (nextContent === previousContent) return;
  if (node.type === "assign") {
    updateAssignCardContentWithLayout(node, previousContent, nextContent);
    return;
  }
  const op = applyBoardOperation({
    type: "object.content.update",
    objectId: node.id,
    previousContent,
    nextContent,
  });
  renderAfterBoardOperation(op);
  selectNode(node.id, { focusBoard: false, skipSourceSync: true });
}

function markdownToHtml(markdown) {
  return contentRenderer.markdownToHtml(markdown);
}

function mathBlockHtml(latex) {
  return contentRenderer.mathBlockHtml(latex);
}

function textMarkdownToHtml(markdown) {
  return contentRenderer.textMarkdownToHtml(markdown);
}

function textElementToMarkdown(root) {
  return contentRenderer.textElementToMarkdown(root);
}

function normalizeTextElementLineBreaks(root) {
  const raw = (root?.textContent || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/\u00a0/g, " ");
  if (!raw.includes("\n")) return false;
  const markdown = raw || "";
  root.innerHTML = textMarkdownToHtml(markdown);
  setEditableContentEnd(root);
  return true;
}

function removeTrailingEmptyTextLineAtCaret(root) {
  const lines = [...(root?.querySelectorAll?.(".text-line") || [])];
  if (lines.length <= 1) return false;
  const lastLine = lines[lines.length - 1];
  if ((lastLine.textContent || "").trim()) return false;
  const selection = window.getSelection();
  if (!selection?.rangeCount || !root.contains(selection.anchorNode)) return false;
  if (selection.anchorNode !== root && !lastLine.contains(selection.anchorNode)) return false;
  lastLine.remove();
  setEditableContentEnd(root);
  return true;
}

function validObjectId(value) {
  return /^[A-Za-z][\w-]*$/.test(String(value || "").trim());
}

function objectIdIsAvailable(id, previousId = "") {
  const nextId = String(id || "").trim();
  if (!nextId || nextId === previousId) return true;
  return !collectUsedIds().has(nextId);
}

function bindTableTitleEditing(node, root) {
  const title = root?.querySelector?.(".table-title-id");
  if (!title || !node?.id) return;
  title.addEventListener("pointerdown", (event) => {
    event.stopPropagation();
    clearTableCellSelection({ render: false });
    selectNode(node.id, { focusBoard: false, skipSourceSync: true });
  });
  title.addEventListener("dblclick", (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (isLockedByOther(node.id)) {
      el.status.textContent = `Locked by ${lockInfo(node.id)?.name || "someone"}`;
      return;
    }
    const startPlan = tableTitleEditStartPlan({ node, title });
    if (!startPlan.ok) return;
    const previousId = startPlan.previousId;
    title.setAttribute("contenteditable", "true");
    title.classList.add("editing");
    title.textContent = startPlan.editableText;
    acquireEditLock(startPlan.lockId);
    if (startPlan.selectAll) selectElementText(title);
    let finished = false;
    const cleanup = () => {
      title.removeEventListener("blur", commit);
      title.removeEventListener("keydown", onKeydown);
      document.removeEventListener("pointerdown", onDocumentPointerDown, true);
      title.removeAttribute("contenteditable");
      title.classList.remove("editing");
    };
    const cancel = () => {
      if (finished) return;
      const plan = tableTitleEditCancelPlan({ previousId });
      if (!plan.ok) return;
      finished = true;
      cleanup();
      title.textContent = plan.restoreText;
      if (plan.releaseLockId) releaseEditLock(plan.releaseLockId);
      if (plan.selectTableId) selectNode(plan.selectTableId, { focusBoard: false });
    };
    const commit = () => {
      if (finished) return;
      const renamePlan = tableTitleRenamePlan({
        previousId,
        nextText: title.textContent,
        validObjectId,
        objectIdIsAvailable,
      });
      const finishPlan = tableTitleEditFinishPlan({ previousId, renamePlan });
      if (!finishPlan.ok) return;
      finished = true;
      cleanup();
      if (finishPlan.releaseLockId) releaseEditLock(finishPlan.releaseLockId);
      if (!finishPlan.changed) {
        if (finishPlan.status) el.status.textContent = finishPlan.status;
        render({ fit: false });
        selectNode(finishPlan.selectTableId, { focusBoard: false });
        return;
      }
      const patch = tableTitleRenameSourcePatch({
        source: el.source.value,
        block: getBlockRangeById(renamePlan.previousId),
        plan: renamePlan,
      });
      if (patch.ok && patch.changed) {
        recordHistory();
        setSourceValue(patch.source);
        render({ fit: false });
        selectNode(finishPlan.selectTableId, { focusBoard: false });
        el.status.textContent = finishPlan.status || patch.status;
      }
    };
    const onKeydown = (keyEvent) => {
      if (keyEvent.key === "Enter") {
        keyEvent.preventDefault();
        commit();
      } else if (keyEvent.key === "Escape") {
        keyEvent.preventDefault();
        cancel();
      }
    };
    const onDocumentPointerDown = (pointerEvent) => {
      if (pointerEvent.target === title || title.contains(pointerEvent.target)) return;
      commit();
    };
    title.addEventListener("blur", commit);
    title.addEventListener("keydown", onKeydown);
    document.addEventListener("pointerdown", onDocumentPointerDown, true);
  });
}

function createFormulaContext(layout) {
  return tableFormulaEngine.createFormulaContext(layout);
}

function refreshFormulaContext(layout = scene) {
  return formulaContextState.refresh(layout);
}

function currentFormulaContext(layout = scene) {
  return formulaContextState.current() || formulaContextState.ensure(layout);
}

function extractNodeNumericValue(node) {
  return tableFormulaEngine.extractNodeNumericValue(node);
}

function isFormulaCell(value) {
  return tableFormulaEngine.isFormulaCell(value);
}

function evaluateCellDisplay(tableId, rowIndex, colIndex, rawValue, context = currentFormulaContext()) {
  return tableFormulaEngine.evaluateCellDisplay(tableId, rowIndex, colIndex, rawValue, context);
}

function tableDisplayDataForNode(node, context = currentFormulaContext()) {
  const activeContext = context || currentFormulaContext();
  return tableFormulaEngine.tableDisplayDataForNode(node, activeContext);
}

function resolveVisualizationNodeForRender(node) {
  return LiveVisualizationSourceModule.resolveVisualizationSourceNode(visualizationNodeWithLegacySource(node), scene, {
    tableDisplayDataForNode,
    tableDataForNode,
    serializeTableData,
    parseCellAddress,
    cellAddress,
  });
}

function formatFormulaValue(value) {
  return tableFormulaEngine.formatFormulaValue(value);
}

function formulaErrorLabel(error) {
  return tableFormulaEngine.formulaErrorLabel(error);
}

function evaluateFormula(rawFormula, currentTableId, context = currentFormulaContext()) {
  return tableFormulaEngine.evaluateFormula(rawFormula, currentTableId, context);
}

function cellValue(tableId, rowIndex, colIndex, context = currentFormulaContext()) {
  return tableFormulaEngine.cellValue(tableId, rowIndex, colIndex, context);
}

function resolveCellReference(reference, currentTableId, context = currentFormulaContext()) {
  return tableFormulaEngine.resolveCellReference(reference, currentTableId, context);
}

function resolveCellRange(startRef, endRef, currentTableId, context = currentFormulaContext()) {
  return tableFormulaEngine.resolveCellRange(startRef, endRef, currentTableId, context);
}

function isInlineContentEditable(element) {
  return tableCellEditSession.isInlineContentEditable(element);
}

function currentActiveTableCellEdit() {
  return tableCellEditSession.readActiveEdit();
}

function setActiveTableCellEdit(activeEdit) {
  tableCellEditSession.setActiveEdit(activeEdit);
}

function clearActiveTableCellEditForCell(cell) {
  return tableCellEditSession.clearActiveEditForCell(cell);
}

function setFormulaHelpDismissed(dismiss = true) {
  return tableCellEditSession.setFormulaHelpDismissed(dismiss);
}

function isFormulaHelpDismissed() {
  return tableCellEditSession.isFormulaHelpDismissed();
}

function isFormulaEditingActive() {
  const activeEdit = currentActiveTableCellEdit();
  return Boolean(
    isInlineContentEditable(activeEdit?.cell) &&
      String(activeEdit.cell.textContent || "").trimStart().startsWith("="),
  );
}

function handleFormulaReferencePointer(event, target) {
  if (!isFormulaEditingActive()) return false;
  const ref = formulaReferenceForTarget(target);
  if (!ref) return false;
  event.preventDefault();
  event.stopPropagation();
  insertFormulaReference(ref);
  refreshFormulaReferenceMode();
  highlightFormulaReferenceTarget(target);
  el.status.textContent = `Inserted ${ref}`;
  return true;
}

function formulaReferenceForTarget(target) {
  const activeEdit = currentActiveTableCellEdit();
  if (!target || !activeEdit) return "";
  if (target.kind === "cell") {
    const address = target.cell?.dataset?.address || cellAddress(Number(target.cell?.dataset?.row), Number(target.cell?.dataset?.col));
    if (!address || target.tableId === activeEdit.tableId && target.cell === activeEdit.cell) return "";
    return target.tableId === activeEdit.tableId ? address : `#${target.tableId}!${address}`;
  }
  if (target.kind === "node" && target.node && target.node.type !== "table" && target.node.id) {
    return target.node.id === activeEdit.tableId ? "" : `#${target.node.id}`;
  }
  return "";
}

function insertFormulaReference(ref) {
  insertFormulaText(ref);
}

function insertFormulaFunctionSnippet(syntax) {
  const name = formulaFunctionCatalog.nameFromSyntax(syntax);
  if (!name) {
    insertFormulaReference(syntax);
    return;
  }
  const text = `${name}()`;
  setFormulaHelpDismissed(true);
  insertFormulaText(text, name.length + 1, { replaceFunctionPrefix: true });
  refreshFormulaReferenceMode();
}

function insertFormulaText(text, caretOffset = String(text || "").length, options = {}) {
  const cell = currentActiveTableCellEdit()?.cell;
  if (!isInlineContentEditable(cell)) return;
  cell.focus({ preventScroll: true });
  const value = cell.textContent || "";
  const selection = editableTextSelection(cell);
  let start = selection.start;
  const end = selection.end;
  if (options.replaceFunctionPrefix) {
    const prefix = value.slice(0, start).match(/[A-Za-z_][A-Za-z0-9_]*$/)?.[0] || "";
    if (prefix && String(text).toUpperCase().startsWith(prefix.toUpperCase())) start -= prefix.length;
  }
  const next = value.slice(0, start) + text + value.slice(end);
  cell.textContent = next;
  setEditableTextCaret(cell, start + caretOffset);
  cell.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
}

function editableTextSelection(element) {
  const valueLength = (element.textContent || "").length;
  const selection = window.getSelection();
  if (!selection?.rangeCount || !element.contains(selection.anchorNode) || !element.contains(selection.focusNode)) {
    return { start: valueLength, end: valueLength };
  }
  const anchor = editableTextOffset(element, selection.anchorNode, selection.anchorOffset);
  const focus = editableTextOffset(element, selection.focusNode, selection.focusOffset);
  return { start: Math.min(anchor, focus), end: Math.max(anchor, focus) };
}

function editableTextOffset(element, node, offset) {
  const range = document.createRange();
  range.selectNodeContents(element);
  range.setEnd(node, offset);
  return range.toString().length;
}

function setEditableTextCaret(element, offset) {
  const targetOffset = Math.max(0, Math.min(offset, (element.textContent || "").length));
  element.focus({ preventScroll: true });
  let remaining = targetOffset;
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    if (remaining <= node.nodeValue.length) {
      setTextNodeCaret(node, remaining);
      return;
    }
    remaining -= node.nodeValue.length;
    node = walker.nextNode();
  }
  const textNode = document.createTextNode("");
  element.appendChild(textNode);
  setTextNodeCaret(textNode, 0);
}

function setTextNodeCaret(node, offset) {
  const range = document.createRange();
  range.setStart(node, offset);
  range.collapse(true);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

let rangeValuePopoverState = {
  target: null,
  inputValue: "",
  stepPanelOpen: false,
};

function ensureRangeValuePopover() {
  let popover = document.querySelector("#rangeValuePopover");
  if (popover) return popover;
  popover = document.createElement("div");
  popover.id = "rangeValuePopover";
  popover.className = "range-value-popover";
  popover.hidden = true;
  popover.innerHTML = `
    <div class="range-value-card" role="dialog" aria-label="Range controls">
      <div class="range-value-head">
        <span class="range-value-title">Range</span>
        <code data-range-token></code>
      </div>
      <label class="range-current-field">
        <span>Value</span>
        <output data-range-current-output></output>
        <input class="range-current-slider" type="range" min="0" max="0" step="1" value="0" data-range-current-slider aria-label="Current range value" />
      </label>
      <button class="range-step-toggle" type="button" data-range-step-toggle aria-expanded="false" aria-controls="rangeStepPanel">
        <span>Precision</span>
      </button>
      <div class="range-step-panel" id="rangeStepPanel" data-range-step-panel hidden>
        <div class="range-value-controls">
          <button class="range-step-button" type="button" data-range-step="-1" title="Coarser step" aria-label="Coarser step">-</button>
          <label class="range-step-field">
            <span>Step</span>
            <input type="text" inputmode="decimal" data-range-step-input aria-label="Range step" />
          </label>
          <button class="range-step-button" type="button" data-range-step="1" title="Finer step" aria-label="Finer step">+</button>
        </div>
      </div>
      <div class="range-value-summary" data-range-summary></div>
    </div>
  `;
  document.body.appendChild(popover);
  popover.addEventListener("pointerdown", (event) => {
    event.stopPropagation();
    if (!event.target.closest?.("[data-range-step-input], [data-range-current-slider], [data-range-step-toggle]")) event.preventDefault();
  });
  popover.addEventListener("click", (event) => {
    const toggle = event.target.closest?.("[data-range-step-toggle]");
    if (toggle) {
      event.preventDefault();
      toggleRangeStepPanel();
      return;
    }
    const button = event.target.closest?.("[data-range-step]");
    if (!button) return;
    event.preventDefault();
    applyRangePopoverStep(Number(button.dataset.rangeStep || 0));
  });
  popover.querySelector("[data-range-step-input]")?.addEventListener("input", (event) => {
    applyRangePopoverManualStep(event.target.value);
  });
  popover.querySelector("[data-range-current-slider]")?.addEventListener("input", (event) => {
    applyRangePopoverCurrentIndex(event.target.value);
  });
  popover.querySelector("[data-range-step-input]")?.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      hideRangeValuePopover();
      rangeValuePopoverState.target?.root?.focus?.({ preventScroll: true });
    }
    if (event.key === "Enter") {
      event.preventDefault();
      rangeValuePopoverState.target?.root?.focus?.({ preventScroll: true });
    }
    event.stopPropagation();
  });
  return popover;
}

function activeEditableRangeTarget() {
  const active = document.activeElement;
  const activeRoot = active?.closest?.(activeInlineRichEditSelector);
  const selection = window.getSelection();
  const anchorNode = selection?.anchorNode;
  const anchorElement = anchorNode?.nodeType === Node.ELEMENT_NODE ? anchorNode : anchorNode?.parentElement;
  const selectionRoot = anchorElement?.closest?.(activeInlineRichEditSelector);
  const root = activeRoot || selectionRoot;
  if (!root?.isContentEditable) return null;
  const nodeElement = root.closest?.("[data-node-id]");
  const nodeId = nodeElement?.dataset?.nodeId || currentActiveTableCellEdit()?.tableId || "";
  if (!nodeId) return null;
  const selectionRange = editableTextSelection(root);
  const token = RangeValueStateModule.findRangeTokenAt(root.textContent || "", selectionRange.end);
  if (!token?.range?.ok) return null;
  return { mode: "editable", root, nodeId, token, selectionRange };
}

function tableRangeDisplayTargetForCell(tableId, cell) {
  if (!tableId || !cell || cell.isContentEditable) return null;
  const raw = String(cell.dataset?.raw ?? "");
  const range = RangeValueStateModule.parseRangeToken(raw);
  if (!range?.ok) return null;
  const node = findNodeById(tableId);
  if (!node || node.type !== "table") return null;
  return {
    mode: "display",
    kind: "table-cell",
    root: cell,
    nodeId: tableId,
    tableId,
    node,
    address: cell.dataset.address || "",
    rowIndex: Number(cell.dataset.row),
    colIndex: Number(cell.dataset.col),
    token: { start: 0, end: raw.length, raw, range },
  };
}

function inlineRangeDisplayTargetForChip(chip) {
  if (!chip || chip.closest?.(activeInlineRichEditSelector)) return null;
  const root = chip.closest?.(inlineRichEditSelector);
  const nodeElement = root?.closest?.("[data-node-id]");
  const nodeId = nodeElement?.dataset?.nodeId || "";
  const node = nodeId ? findNodeById(nodeId) : null;
  if (!root || !node || node.type === "table") return null;
  const chips = [...root.querySelectorAll(".inline-range-value")];
  const tokenIndex = Math.max(0, chips.indexOf(chip));
  const tokens = RangeValueStateModule.findRangeTokens(node.content || "");
  const rawToken = chip.getAttribute("data-range-token") || "";
  const token = tokens[tokenIndex] || tokens.find((item) => item.raw === rawToken);
  if (!token?.range?.ok) return null;
  return {
    mode: "display",
    kind: "inline",
    root: chip,
    contentRoot: root,
    nodeElement,
    nodeId,
    node,
    token,
    tokenIndex,
  };
}

function inlineRangeDisplayTargetForRoot(root) {
  if (!root || root.closest?.(activeInlineRichEditSelector)) return null;
  const nodeElement = root.closest?.("[data-node-id]");
  const nodeId = nodeElement?.dataset?.nodeId || "";
  const node = nodeId ? findNodeById(nodeId) : null;
  if (!node || node.type === "table") return null;
  const tokens = RangeValueStateModule.findRangeTokens(node.content || "");
  if (tokens.length !== 1) return null;
  const chip = root.querySelector?.(".inline-range-value");
  if (chip) return inlineRangeDisplayTargetForChip(chip);
  const token = tokens[0];
  if (!token?.range?.ok) return null;
  return {
    mode: "display",
    kind: "inline",
    root,
    contentRoot: root,
    nodeElement,
    nodeId,
    node,
    token,
    tokenIndex: 0,
  };
}

function openRangeValuePopoverForInlineNode(event, node, nodeElement) {
  if (!event || event.button !== 0 || event.detail > 1) return false;
  if (!nodeElement || node?.type === "table") return false;
  if (event.target?.closest?.("[contenteditable='true'], button, input, textarea, select, .object-link-badge, .media-link-badge")) return false;
  const selector = richTextContentSelectorForNode(node);
  if (!selector) return false;
  const root = nodeElement.querySelector?.(selector);
  const target = inlineRangeDisplayTargetForRoot(root);
  if (!target) return false;
  event.preventDefault();
  event.stopPropagation();
  const active = document.activeElement;
  if (active?.matches?.(activeInlineRichEditSelector)) active.blur();
  rangeValuePopoverState.target = target;
  selectNode(target.nodeId, { focusBoard: false, skipSourceSync: true });
  renderRangeValuePopover(target);
  el.status.textContent = `Range ${RangeValueStateModule.formatDisplayValue(target.token.range)}`;
  return true;
}

function rangeDisplayTargetFromEvent(event) {
  if (!event || event.button !== 0) return null;
  if (event.target?.closest?.(activeInlineRichEditSelector)) return null;
  const chip = event.target?.closest?.(".inline-range-value");
  const inlineTarget = inlineRangeDisplayTargetForChip(chip);
  if (inlineTarget) return inlineTarget;
  const inlineRoot = event.target?.closest?.(inlineRichEditSelector);
  const inlineRootTarget = inlineRangeDisplayTargetForRoot(inlineRoot);
  if (inlineRootTarget) return inlineRootTarget;
  const cell = event.target?.closest?.(".table-cell");
  const tableElement = cell?.closest?.(".table-node");
  const tableId = tableElement?.dataset?.nodeId || cell?.dataset?.nodeId || "";
  return tableRangeDisplayTargetForCell(tableId, cell);
}

function refreshRangeDisplayTarget(target) {
  if (target?.mode !== "display") return target;
  if (target.kind === "table-cell") {
    const cell = document
      .querySelector(`.table-node[data-node-id="${CSS.escape(target.tableId)}"]`)
      ?.querySelector(`.table-cell[data-address="${CSS.escape(target.address)}"]`);
    return tableRangeDisplayTargetForCell(target.tableId, cell) || target;
  }
  if (target.kind === "inline") {
    const selector = richTextContentSelectorForNode(target.node);
    const root = document
      .querySelector(`[data-node-id="${CSS.escape(target.nodeId)}"]`)
      ?.querySelector(selector);
    const chips = [...(root?.querySelectorAll?.(".inline-range-value") || [])];
    const chip = chips[target.tokenIndex] || chips.find((item) => item.getAttribute("data-range-token") === target.token.raw);
    return inlineRangeDisplayTargetForChip(chip) || target;
  }
  return target;
}

function openRangeValuePopoverForDisplayTarget(event) {
  const target = rangeDisplayTargetFromEvent(event);
  if (!target) return false;
  event.preventDefault();
  event.stopPropagation();
  const active = document.activeElement;
  if (active?.matches?.(activeInlineRichEditSelector)) active.blur();
  rangeValuePopoverState.target = target;
  selectNode(target.nodeId, { focusBoard: false, skipSourceSync: true });
  renderRangeValuePopover(target);
  el.status.textContent = `Range ${RangeValueStateModule.formatDisplayValue(target.token.range)}`;
  return true;
}

function rangePopoverTarget() {
  const activeTarget = activeEditableRangeTarget();
  if (activeTarget) {
    rangeValuePopoverState.target = activeTarget;
    return activeTarget;
  }
  const saved = rangeValuePopoverState.target;
  if (saved?.mode === "display") {
    const refreshed = refreshRangeDisplayTarget(saved);
    if (refreshed?.root?.isConnected) {
      rangeValuePopoverState.target = refreshed;
      return refreshed;
    }
  }
  if (saved?.root?.isConnected && saved.root.isContentEditable) return saved;
  return null;
}

function syncRangeValuePopover() {
  const target = activeEditableRangeTarget();
  if (!target) {
    const popover = document.querySelector("#rangeValuePopover");
    const popoverHasFocus = popover && popover.contains(document.activeElement);
    const savedDisplayTarget = rangeValuePopoverState.target?.mode === "display" ? rangePopoverTarget() : null;
    if (savedDisplayTarget?.root?.isConnected) {
      renderRangeValuePopover(savedDisplayTarget);
      return;
    }
    if (!popoverHasFocus) hideRangeValuePopover();
    return;
  }
  rangeValuePopoverState.target = target;
  renderRangeValuePopover(target);
}

function renderRangeValuePopover(target) {
  const popover = ensureRangeValuePopover();
  const range = target.token.range;
  const tokenText = RangeValueStateModule.formatRangeToken(range);
  const input = popover.querySelector("[data-range-step-input]");
  const token = popover.querySelector("[data-range-token]");
  const summary = popover.querySelector("[data-range-summary]");
  const slider = popover.querySelector("[data-range-current-slider]");
  const currentOutput = popover.querySelector("[data-range-current-output]");
  const stepToggle = popover.querySelector("[data-range-step-toggle]");
  const stepPanel = popover.querySelector("[data-range-step-panel]");
  const values = RangeValueStateModule.rangeValues(range);
  const selectedIndex = Math.max(0, RangeValueStateModule.selectedRangeIndex(range));
  if (token) token.textContent = tokenText;
  if (summary) summary.textContent = RangeValueStateModule.rangeSummary(range);
  if (currentOutput) currentOutput.textContent = RangeValueStateModule.formatDisplayValue(range);
  if (stepToggle) stepToggle.setAttribute("aria-expanded", rangeValuePopoverState.stepPanelOpen ? "true" : "false");
  if (stepPanel) stepPanel.hidden = !rangeValuePopoverState.stepPanelOpen;
  if (slider && document.activeElement !== slider) {
    slider.min = "0";
    slider.max = String(Math.max(0, values.length - 1));
    slider.step = "1";
    slider.value = String(selectedIndex);
    slider.disabled = values.length <= 1;
  }
  if (input && document.activeElement !== input) {
    input.value = String(range.step);
    rangeValuePopoverState.inputValue = input.value;
  }
  positionRangeValuePopover(target, popover);
  popover.hidden = false;
}

function positionRangeValuePopover(target, popover = ensureRangeValuePopover()) {
  const pane = document.querySelector(".board-pane")?.getBoundingClientRect();
  const rect = target?.root?.getBoundingClientRect?.();
  if (!pane || !rect || !popover) return;
  const width = 282;
  const left = Math.max(12, Math.min(rect.left - pane.left, pane.width - width - 12));
  const topBelow = rect.bottom - pane.top + 8;
  const top = topBelow < pane.height - 150 ? topBelow : Math.max(12, rect.top - pane.top - 142);
  popover.style.left = `${Math.round(pane.left + left)}px`;
  popover.style.top = `${Math.round(pane.top + top)}px`;
}

function hideRangeValuePopover() {
  const popover = document.querySelector("#rangeValuePopover");
  if (popover) popover.hidden = true;
  rangeValuePopoverState.target = null;
  rangeValuePopoverState.stepPanelOpen = false;
}

function shouldKeepInlineEditForRangePopover(event) {
  return Boolean(event?.relatedTarget?.closest?.("#rangeValuePopover"));
}

function applyRangePopoverStep(delta) {
  const target = rangePopoverTarget();
  if (!target) return false;
  const nextRange = RangeValueStateModule.adjustRangePrecision(target.token.range, delta);
  return applyRangePopoverRange(nextRange, { target });
}

function applyRangePopoverManualStep(value) {
  const target = rangePopoverTarget();
  if (!target || String(value || "") === rangeValuePopoverState.inputValue) return false;
  rangeValuePopoverState.inputValue = String(value || "");
  const nextRange = RangeValueStateModule.updateRangeStep(target.token.range, value);
  if (!nextRange.ok) return false;
  return applyRangePopoverRange(nextRange, { restoreFocus: false, target });
}

function applyRangePopoverCurrentIndex(index) {
  const target = rangePopoverTarget();
  if (!target) return false;
  const nextRange = RangeValueStateModule.updateRangeCurrentIndex(target.token.range, index);
  if (!nextRange.ok) return false;
  return applyRangePopoverRange(nextRange, { restoreFocus: false, target });
}

function toggleRangeStepPanel() {
  const target = rangePopoverTarget();
  if (!target) return false;
  rangeValuePopoverState.stepPanelOpen = !rangeValuePopoverState.stepPanelOpen;
  renderRangeValuePopover(target);
  return true;
}

function applyRangePopoverRange(nextRange, options = {}) {
  const target = options.target || rangePopoverTarget();
  if (!target || !nextRange?.ok) return false;
  if (target.mode === "display") return applyRangeDisplayTargetRange(target, nextRange, options);
  const previousText = target.root.textContent || "";
  const nextToken = RangeValueStateModule.formatRangeToken(nextRange);
  const nextText = RangeValueStateModule.replaceRangeTokenAt(previousText, target.token, nextRange);
  target.root.textContent = nextText;
  const caret = target.token.start + nextToken.length;
  target.token = {
    start: target.token.start,
    end: caret,
    raw: nextToken,
    range: nextRange,
  };
  rangeValuePopoverState.target = target;
  if (options.restoreFocus !== false) setEditableTextCaret(target.root, caret);
  target.root.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertReplacementText", data: nextToken }));
  if (!target.root.classList.contains("table-cell")) {
    persistEditableLinkTarget({
      type: "editable",
      root: target.root,
      nodeId: target.nodeId,
      tableCell: null,
    });
  }
  if (options.restoreFocus === false) renderRangeValuePopover(target);
  else syncRangeValuePopover();
  return true;
}

function applyRangeDisplayTargetRange(target, nextRange, options = {}) {
  if (!target || target.mode !== "display" || !nextRange?.ok) return false;
  const nextToken = RangeValueStateModule.formatRangeToken(nextRange);
  if (target.kind === "table-cell") {
    const previousValue = String(target.root?.dataset?.raw ?? target.token?.raw ?? "");
    const nextValue = RangeValueStateModule.replaceRangeTokenAt(previousValue, target.token, nextRange);
    if (nextValue === previousValue) {
      renderRangeValuePopover(target);
      return true;
    }
    const op = applyBoardOperation({
      type: "table.cell.update",
      objectId: target.tableId,
      address: target.address,
      rowIndex: target.rowIndex,
      colIndex: target.colIndex,
      previousValue,
      nextValue,
    });
    renderAfterBoardOperation(op);
    selectNode(target.tableId, { focusBoard: false, skipSourceSync: true });
    const refreshed = refreshRangeDisplayTarget({
      ...target,
      token: { ...target.token, raw: nextToken, range: nextRange },
    });
    rangeValuePopoverState.target = refreshed;
    renderRangeValuePopover(refreshed);
    return true;
  }
  const node = findNodeById(target.nodeId);
  const previousContent = String(node?.content ?? target.node?.content ?? "");
  const sourceToken = RangeValueStateModule.findRangeTokens(previousContent)[target.tokenIndex] || target.token;
  const nextContent = RangeValueStateModule.replaceRangeTokenAt(previousContent, sourceToken, nextRange);
  if (nextContent === previousContent) {
    renderRangeValuePopover(target);
    return true;
  }
  const op = applyBoardOperation({
    type: "object.content.update",
    objectId: target.nodeId,
    previousContent,
    nextContent,
  });
  renderAfterBoardOperation(op);
  refreshFormulaDependentTablesForNode(target.nodeId);
  selectNode(target.nodeId, { focusBoard: false, skipSourceSync: true });
  const refreshed = refreshRangeDisplayTarget({
    ...target,
    token: { ...sourceToken, raw: nextToken, range: nextRange },
    node: findNodeById(target.nodeId) || target.node,
  });
  rangeValuePopoverState.target = refreshed;
  renderRangeValuePopover(refreshed);
  return true;
}

function activeFormulaReferenceEntries() {
  if (!isFormulaEditingActive()) return [];
  const activeEdit = currentActiveTableCellEdit();
  return formulaReferenceEntries(activeEdit.cell.textContent || "", activeEdit.tableId);
}

function formulaReferenceElement(reference, currentTableId) {
  if (!reference) return null;
  if (reference.type === "node" && reference.nodeId) {
    return document.querySelector(`[data-node-id="${CSS.escape(reference.nodeId)}"]`);
  }
  if (reference.type !== "cell") return null;
  const tableId = reference.tableId || currentTableId;
  const address = String(reference.address || "").toUpperCase();
  if (!tableId || !address) return null;
  const cell = document
    .querySelector(`.table-node[data-node-id="${CSS.escape(tableId)}"]`)
    ?.querySelector(`.table-cell[data-address="${CSS.escape(address)}"]`);
  if (!isElementVisibleInsideTableGrid(cell)) return null;
  return cell;
}

function isElementVisibleInsideTableGrid(element) {
  return tableMeasurement.isElementVisibleInsideTableGrid(element);
}

function formulaTargetElement(target) {
  if (!target) return null;
  if (target.kind === "cell") return target.cell;
  if (target.kind === "node") return document.querySelector(`[data-node-id="${CSS.escape(target.node.id)}"]`);
  return null;
}

function highlightFormulaReferenceTarget(target) {
  const element = formulaTargetElement(target);
  if (element && !element.style.getPropertyValue("--formula-reference-color")) {
    element.style.setProperty("--formula-reference-color", formulaLinkColor(Math.max(0, activeFormulaReferenceEntries().length - 1)));
  }
  element?.classList.add("formula-reference-pulse");
  if (element) {
    formulaReferenceHighlightState.schedulePulseCleanup(() => {
      element.classList.remove("formula-reference-pulse");
      if (!element.classList.contains("formula-reference-target")) element.style.removeProperty("--formula-reference-color");
    }, 900);
  }
}

function bindMathVariableReferences(root, node) {
  root.querySelectorAll?.(".math-variable").forEach((token, index) => {
    const color = formulaLinkColor(index);
    token.dataset.formulaReferenceIndex = String(index);
    token.style.setProperty("--formula-reference-color", color);
    token.setAttribute("tabindex", "0");
    token.setAttribute("role", "button");
    token.setAttribute(
      "title",
      token.dataset.formulaReference
        ? `${token.dataset.latexVariable || "variable"} -> ${token.dataset.formulaReference}`
        : formulaVariableBindingSelectionForCurrentAction()
          ? `Bind ${token.dataset.latexVariable || "variable"} to selected cells`
          : `${token.dataset.latexVariable || "variable"}`,
    );
    const activate = (event) => {
      event.stopPropagation();
      if (event.type === "click") {
        if (bindSelectedCellsToMathVariable(token, node)) {
          event.preventDefault?.();
          return;
        }
      }
      if (token.dataset.formulaReference) showMathVariableReference(token, node);
    };
    const clear = (event) => {
      event.stopPropagation();
      clearFormulaReferenceHighlights();
    };
    token.addEventListener("pointerover", activate);
    token.addEventListener("pointermove", activate);
    token.addEventListener("pointerdown", (event) => {
      event.stopPropagation();
    });
    token.addEventListener("click", activate);
    token.addEventListener("pointerout", (event) => {
      if (event.relatedTarget?.closest?.(".math-variable") === token) return;
      clear(event);
    });
    token.addEventListener("focus", activate);
    token.addEventListener("blur", clear);
  });
}

function bindSelectedCellsToMathVariable(token, node) {
  const bindingSelection = formulaVariableBindingSelectionForCurrentAction();
  if (!token || !node || !bindingSelection) return false;
  const label = token.dataset.latexVariable || "";
  const reference = selectedTableCellReference(bindingSelection);
  if (!label || !reference) return false;
  const selectedLabel = selectedTableCellLabel(bindingSelection);
  const selectedMetrics = selectedTableCellMetrics(bindingSelection);
  const selectedFilter = {
    type: tableSelectionCellKeys(bindingSelection).length === 1 ? "cell" : "table",
    tableId: bindingSelection.tableId,
    address: tableSelectionSingleAddress(bindingSelection) || "",
  };
  const previousContent = node.content || "";
  const replaced = globalThis.TomcMathVariableLinks?.replaceTomcVariableReference?.(previousContent, label, reference);
  if (!replaced?.changed) {
    el.status.textContent = `Could not bind ?${label}: variable token not found`;
    logToolUsage("latex-variable", "bind", {
      status: "not-found",
      targetId: node.id,
      targetKind: node.type,
      metrics: selectedTableCellMetrics(),
    });
    return true;
  }
  const tableUpdate = mathVariableSelectedCellsUpdate(replaced.content, label, bindingSelection);
  const ops = [
    applyBoardOperation({
      type: "object.content.update",
      objectId: node.id,
      previousContent,
      nextContent: replaced.content,
    }),
  ];
  if (tableUpdate?.changed) ops.push(applyBoardOperation(tableUpdate.operation));
  renderAfterBoardOperations(ops);
  selectNode(node.id, { focusBoard: false });
  setFormulaLinksVisible(true, selectedFilter);
  el.status.textContent = tableUpdate?.changed
    ? `Bound ?${label} and filled ${tableUpdate.count} cell${tableUpdate.count === 1 ? "" : "s"}`
    : `Bound ?${label} to ${selectedLabel}`;
  logToolUsage("latex-variable", "bind", {
    status: tableUpdate?.changed ? "ok-computed" : "ok",
    targetId: node.id,
    targetKind: node.type,
    surface: "board",
    placement: "table-selection",
    metrics: { ...selectedMetrics, computedCount: tableUpdate?.count || 0 },
  });
  return true;
}

function mathVariableSelectedCellsUpdate(mathSource, targetLabel, bindingSelection = formulaVariableBindingSelectionForCurrentAction()) {
  const selection = selectedTableCellMatrix(bindingSelection);
  if (!selection?.node || !bindingSelection) return { changed: false };
  const solver = globalThis.TomcMathVariableLinks;
  const bindings = solver?.extractTomcVariableBindings?.(mathSource) || [];
  if (!bindings.some((binding) => binding.label === targetLabel)) return { changed: false };
  const context = currentFormulaContext();
  const knownValues = new Map();
  bindings.forEach((binding) => {
    if (binding.label === targetLabel) return;
    const values = formulaReferenceValues(binding.reference, context);
    if (values.length) knownValues.set(binding.label, values);
  });
  if (!knownValues.size) return { changed: false };

  const data = tableDataForNode(selection.node);
  const previousContent = selection.node.content || "";
  const selectedCells = tableSelectionCellKeys(bindingSelection).map(tableCellCoordsFromKey);
  let changed = false;
  let count = 0;

  selectedCells.forEach((cell, index) => {
    if (!data[cell.row] || cell.col < 0 || cell.col >= data[cell.row].length) return;
    const valuesByVariable = {};
    knownValues.forEach((values, label) => {
      valuesByVariable[label] = bindingValueAt(values, index);
    });
    const solved = solver?.solveTomcVariableBinding?.(mathSource, targetLabel, valuesByVariable);
    if (!solved?.ok) return;
    const nextValue = formatFormulaValue(solved.value);
    if (String(data[cell.row][cell.col] ?? "") === nextValue) return;
    data[cell.row][cell.col] = nextValue;
    changed = true;
    count += 1;
  });

  if (!changed) return { changed: false };
  return {
    changed: true,
    count,
    operation: {
      type: "object.content.update",
      objectId: selection.node.id,
      previousContent,
      nextContent: serializeTableData(data),
    },
  };
}

function bindingValueAt(values, index) {
  if (!Array.isArray(values) || !values.length) return undefined;
  if (values.length === 1) return values[0];
  return values[Math.min(values.length - 1, Math.max(0, Number(index) || 0))];
}

function formulaReferenceValues(referenceIdentifier, context = currentFormulaContext()) {
  return formulaReferencesFromIdentifier(referenceIdentifier, "").map((reference) => {
    try {
      if (reference.type === "cell") {
        const parsed = parseCellAddress(reference.address);
        if (!parsed) return undefined;
        return cellValue(reference.tableId, parsed.row, parsed.col, context);
      }
      if (reference.type === "node" && context?.nodeValues?.has(reference.nodeId)) {
        return context.nodeValues.get(reference.nodeId);
      }
      return undefined;
    } catch {
      return undefined;
    }
  }).filter((value) => value !== undefined && value !== null && value !== "");
}

function rememberFormulaVariableBindingSelection(selection = currentTableCellSelection()) {
  return formulaVariableBindingState.remember(selection);
}

function formulaVariableBindingSelectionForCurrentAction() {
  return formulaVariableBindingState.candidate(currentTableCellSelection());
}

function selectedTableCellReference(selection = currentTableCellSelection()) {
  return tableSelectionReference(selection);
}

function selectedTableCellLabel(selection = currentTableCellSelection()) {
  return tableSelectionLabel(selection);
}

function tableSelectionSingleAddress(selection = currentTableCellSelection()) {
  return selectionSingleAddress(selection);
}

function selectedTableCellMetrics(selection = currentTableCellSelection()) {
  return tableSelectionMetrics(selection);
}

function showMathVariableReference(token, node) {
  const references = formulaReferencesFromIdentifier(token?.dataset?.formulaReference || "", "");
  if (!references.length) return;
  clearFormulaReferenceHighlights();
  const color = token.style.getPropertyValue("--formula-reference-color") || formulaLinkColor(Number(token.dataset.formulaReferenceIndex) || 0);
  token.classList.add("formula-token-reference");
  references.forEach((reference) => {
    const target = formulaReferenceElement(reference, "");
    if (target) {
      target.dataset.formulaReferenceIndex = token.dataset.formulaReferenceIndex || "0";
      target.style.setProperty("--formula-reference-color", color);
      target.classList.add("formula-reference-target", "formula-reference-pulse");
    }
  });
  const variable = token.dataset.latexVariable || "";
  if (node?.id && variable) {
    const selector = [
      ".formula-link-layer path",
      `[data-formula-source-node="${CSS.escape(node.id)}"]`,
      `[data-latex-variable="${CSS.escape(variable)}"]`,
    ].join("");
    document.querySelectorAll(selector).forEach((item) => item.classList.add("formula-reference-link-active"));
  }
}

function clearFormulaReferenceHighlights() {
  formulaReferenceHighlightState.clearAll();
  document.querySelectorAll(".math-variable.formula-token-reference").forEach((item) => item.classList.remove("formula-token-reference"));
  document.querySelectorAll(".formula-reference-target, .formula-reference-pulse").forEach((item) => {
    item.classList.remove("formula-reference-target", "formula-reference-pulse");
    item.style.removeProperty("--formula-reference-color");
    delete item.dataset.formulaReferenceIndex;
  });
  clearFormulaDependencyLinkHighlights();
  clearFormulaTokenHighlights();
}

function clearFormulaDependencyLinkHighlights() {
  document.querySelectorAll(".formula-link-layer path.formula-reference-link-active").forEach((item) => {
    item.classList.remove("formula-reference-link-active");
  });
}

function updateFormulaDependencyLinkHighlights(active, hoverIndex) {
  clearFormulaDependencyLinkHighlights();
  const activeEdit = currentActiveTableCellEdit();
  if (!active || !activeEdit || hoverIndex === null) return;
  const address = String(activeEdit.cell?.dataset?.address || "").toUpperCase();
  if (!address) return;
  const selector = [
    ".formula-link-layer path",
    `[data-formula-source-table="${CSS.escape(activeEdit.tableId)}"]`,
    `[data-formula-source-address="${CSS.escape(address)}"]`,
    `[data-formula-reference-index="${CSS.escape(String(hoverIndex))}"]`,
  ].join("");
  document.querySelectorAll(selector).forEach((item) => item.classList.add("formula-reference-link-active"));
}

function updateFormulaReferenceHighlights(active = isFormulaEditingActive(), entries = activeFormulaReferenceEntries(), hoverIndex = formulaReferenceHighlightState.read().hoverIndex) {
  const activeEdit = currentActiveTableCellEdit();
  document.querySelectorAll(".formula-reference-target").forEach((item) => {
    item.classList.remove("formula-reference-target");
    item.style.removeProperty("--formula-reference-color");
    delete item.dataset.formulaReferenceIndex;
  });
  if (!active || !activeEdit) {
    formulaReferenceHighlightState.ensureValid({ active, entries });
    clearFormulaDependencyLinkHighlights();
    clearFormulaTokenHighlights();
    return;
  }
  if (hoverIndex === null || !entries[hoverIndex]) {
    clearFormulaDependencyLinkHighlights();
    return;
  }
  entries.forEach((entry, entryIndex) => {
    if (entryIndex !== hoverIndex) return;
    entry.references.forEach((reference) => {
      const element = formulaReferenceElement(reference, activeEdit.tableId);
      if (!element || element.dataset.formulaReferenceIndex) return;
      element.dataset.formulaReferenceIndex = String(entryIndex);
      element.style.setProperty("--formula-reference-color", formulaLinkColor(entryIndex));
      element.classList.add("formula-reference-target");
    });
  });
  updateFormulaDependencyLinkHighlights(active, hoverIndex);
}

function setFormulaReferenceHoverIndex(index) {
  const result = formulaReferenceHighlightState.setHoverIndex(index);
  if (!result.changed) return;
  updateFormulaReferenceHighlights();
}

function handleFormulaTokenPointerOver(event) {
  if (!isFormulaEditingActive() || currentActiveTableCellEdit()?.cell !== event.currentTarget) return;
  const token = event.target.closest?.(".formula-token-reference[data-formula-reference-index]");
  if (!token || !event.currentTarget.contains(token)) return;
  setFormulaReferenceHoverIndex(Number(token.dataset.formulaReferenceIndex));
}

function handleFormulaTokenPointerMove(event) {
  if (!isFormulaEditingActive() || currentActiveTableCellEdit()?.cell !== event.currentTarget) return;
  const token = event.target.closest?.(".formula-token-reference[data-formula-reference-index]");
  if (!token || !event.currentTarget.contains(token)) {
    setFormulaReferenceHoverIndex(null);
    return;
  }
  setFormulaReferenceHoverIndex(Number(token.dataset.formulaReferenceIndex));
}

function handleFormulaTokenPointerOut(event) {
  if (!isFormulaEditingActive() || currentActiveTableCellEdit()?.cell !== event.currentTarget) return;
  const token = event.target.closest?.(".formula-token-reference[data-formula-reference-index]");
  if (!token || !event.currentTarget.contains(token)) return;
  const nextToken = event.relatedTarget?.closest?.(".formula-token-reference[data-formula-reference-index]");
  if (nextToken && event.currentTarget.contains(nextToken)) {
    setFormulaReferenceHoverIndex(Number(nextToken.dataset.formulaReferenceIndex));
    return;
  }
  setFormulaReferenceHoverIndex(null);
}

function clearFormulaTokenHighlights() {
  if (!CSS.highlights) return;
  for (let index = 0; index < 6; index += 1) {
    CSS.highlights.delete(formulaHighlightName(index));
  }
}

function updateFormulaTokenHighlights(active = isFormulaEditingActive(), entries = activeFormulaReferenceEntries()) {
  clearFormulaTokenHighlights();
  if (!active || !CSS.highlights || typeof Highlight === "undefined") return;
  const textNode = currentActiveTableCellEdit()?.cell?.firstChild;
  if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return;
  const rangesByName = new Map();
  entries.forEach((entry, entryIndex) => {
    if (!Number.isFinite(entry.start) || !Number.isFinite(entry.end) || entry.end <= entry.start) return;
    const range = document.createRange();
    const start = Math.max(0, Math.min(textNode.nodeValue.length, entry.start));
    const end = Math.max(start, Math.min(textNode.nodeValue.length, entry.end));
    range.setStart(textNode, start);
    range.setEnd(textNode, end);
    const name = formulaHighlightName(entryIndex);
    if (!rangesByName.has(name)) rangesByName.set(name, []);
    rangesByName.get(name).push(range);
  });
  rangesByName.forEach((ranges, name) => {
    CSS.highlights.set(name, new Highlight(...ranges));
  });
}

function formulaEditorHtml(value, entries) {
  const refs = entries
    .map((entry, entryIndex) => ({
      start: Math.max(0, Math.min(String(value).length, entry.start)),
      end: Math.max(0, Math.min(String(value).length, entry.end)),
      entryIndex,
    }))
    .filter((entry) => entry.end > entry.start)
    .sort((a, b) => a.start - b.start);
  let cursor = 0;
  let html = "";
  refs.forEach((entry) => {
    if (entry.start < cursor) return;
    html += escapeHtml(String(value).slice(cursor, entry.start));
    html += `<span class="formula-token-reference" data-formula-reference-index="${entry.entryIndex}" style="--formula-reference-color: ${escapeAttr(formulaLinkColor(entry.entryIndex))}">${escapeHtml(String(value).slice(entry.start, entry.end))}</span>`;
    cursor = entry.end;
  });
  html += escapeHtml(String(value).slice(cursor));
  return html || "<br>";
}

function updateFormulaEditorMarkup(active = isFormulaEditingActive(), entries = activeFormulaReferenceEntries()) {
  if (!active) return;
  clearFormulaTokenHighlights();
  const cell = currentActiveTableCellEdit()?.cell;
  if (!isInlineContentEditable(cell)) return;
  const value = cell.textContent || "";
  const selection = editableTextSelection(cell);
  const nextHtml = formulaEditorHtml(value, entries);
  if (cell.innerHTML === nextHtml) return;
  cell.innerHTML = nextHtml;
  setEditableTextCaret(cell, selection.end);
}

function refreshFormulaReferenceMode() {
  const active = isFormulaEditingActive();
  const entries = active ? activeFormulaReferenceEntries() : [];
  formulaReferenceHighlightState.ensureValid({ active, entries });
  document.body.classList.toggle("formula-pick-mode", active);
  if (!active) setFormulaHelpDismissed(false);
  updateFormulaReferenceHighlights(active, entries);
  updateFormulaEditorMarkup(active, entries);
  updateFormulaHelp(active);
  updateFormulaArgumentHelp(active);
}

function endActiveTableCellEdit(cell) {
  cell?.removeEventListener("pointerover", handleFormulaTokenPointerOver);
  cell?.removeEventListener("pointermove", handleFormulaTokenPointerMove);
  cell?.removeEventListener("pointerout", handleFormulaTokenPointerOut);
  cell?.removeEventListener("pointerleave", clearFormulaReferenceHighlights);
  cell?.removeEventListener("mouseover", handleFormulaTokenPointerOver);
  cell?.removeEventListener("mousemove", handleFormulaTokenPointerMove);
  cell?.removeEventListener("mouseout", handleFormulaTokenPointerOut);
  cell?.removeEventListener("mouseleave", clearFormulaReferenceHighlights);
  clearActiveTableCellEditForCell(cell);
  setFormulaHelpDismissed(false);
  clearFormulaReferenceHighlights();
  closeFormulaArgumentHelp();
  refreshFormulaReferenceMode();
}

function updateFormulaHelp(active = isFormulaEditingActive()) {
  if (!el.formulaHelp) return;
  if (isHomeTutorialMode) {
    el.formulaHelp.hidden = true;
    return;
  }
  if (!active || isFormulaHelpDismissed() || formulaArgumentContext()) {
    el.formulaHelp.hidden = true;
    return;
  }
  formulaHelpActiveIndex = normalizedFormulaHelpActiveIndex(formulaHelpActiveIndex);
  el.formulaHelp.innerHTML = formulaHelpHtml();
  const cell = currentActiveTableCellEdit().cell;
  const rect = cell.getBoundingClientRect();
  const paneRect = document.querySelector(".board-pane").getBoundingClientRect();
  el.formulaHelp.style.left = `${Math.max(14, Math.min(rect.left - paneRect.left, paneRect.width - 310))}px`;
  el.formulaHelp.style.top = `${Math.max(72, Math.min(rect.bottom - paneRect.top + 10, paneRect.height - 210))}px`;
  el.formulaHelp.hidden = false;
}

function formulaHelpItems() {
  return formulaFunctionCatalog.helpItems();
}

function normalizedFormulaHelpActiveIndex(index = formulaHelpActiveIndex, items = formulaHelpItems()) {
  const count = Math.max(1, items.length);
  const normalized = Number(index);
  if (!Number.isFinite(normalized)) return 0;
  return ((Math.trunc(normalized) % count) + count) % count;
}

function updateFormulaHelpActiveItem() {
  const buttons = [...(el.formulaHelp?.querySelectorAll?.("[data-formula-tip]") || [])];
  if (!buttons.length) return false;
  formulaHelpActiveIndex = normalizedFormulaHelpActiveIndex(formulaHelpActiveIndex, buttons);
  buttons.forEach((button, index) => {
    const active = index === formulaHelpActiveIndex;
    button.dataset.formulaActive = active ? "true" : "false";
    button.setAttribute("aria-selected", active ? "true" : "false");
    button.tabIndex = active ? 0 : -1;
    if (active) button.scrollIntoView({ block: "nearest" });
  });
  return true;
}

function formulaHelpHtml() {
  const items = formulaHelpItems();
  formulaHelpActiveIndex = normalizedFormulaHelpActiveIndex(formulaHelpActiveIndex, items);
  return `<div class="formula-help-head"><strong>Formula</strong><button class="formula-help-close" type="button" data-formula-close="true" title="Close" aria-label="Close">x</button></div>${items.map((item, index) => {
    const active = index === formulaHelpActiveIndex;
    return `<button type="button" data-formula-tip="${escapeAttr(item.syntax)}" data-formula-name="${escapeAttr(item.name || "")}" data-formula-active="${active ? "true" : "false"}" aria-selected="${active ? "true" : "false"}" tabindex="${active ? "0" : "-1"}"><code>${escapeHtml(item.syntax)}</code><span>${escapeHtml(item.label)}</span></button>`;
  }).join("")}`;
}

function closeFormulaHelp(dismiss = true) {
  setFormulaHelpDismissed(dismiss);
  if (el.formulaHelp) el.formulaHelp.hidden = true;
}

function moveFormulaHelpActiveIndex(delta) {
  if (!el.formulaHelp || el.formulaHelp.hidden) return false;
  const buttons = [...el.formulaHelp.querySelectorAll("[data-formula-tip]")];
  if (!buttons.length) return false;
  formulaHelpActiveIndex = normalizedFormulaHelpActiveIndex(formulaHelpActiveIndex + delta, buttons);
  return updateFormulaHelpActiveItem();
}

function chooseFormulaHelpButton(button) {
  if (!button?.dataset?.formulaTip) return false;
  if (button.dataset.formulaName) insertFormulaFunctionSnippet(button.dataset.formulaTip);
  else insertFormulaReference(button.dataset.formulaTip);
  return true;
}

function chooseActiveFormulaHelpItem() {
  if (!el.formulaHelp || el.formulaHelp.hidden) return false;
  const buttons = [...el.formulaHelp.querySelectorAll("[data-formula-tip]")];
  const button = buttons[normalizedFormulaHelpActiveIndex(formulaHelpActiveIndex, buttons)];
  return chooseFormulaHelpButton(button);
}

function handleFormulaHelpKeydown(event) {
  if (!isFormulaEditingActive() || !el.formulaHelp || el.formulaHelp.hidden) return false;
  if (event.key === "ArrowDown") {
    event.preventDefault();
    event.stopPropagation();
    moveFormulaHelpActiveIndex(1);
    return true;
  }
  if (event.key === "ArrowUp") {
    event.preventDefault();
    event.stopPropagation();
    moveFormulaHelpActiveIndex(-1);
    return true;
  }
  if (event.key === "Home") {
    event.preventDefault();
    event.stopPropagation();
    formulaHelpActiveIndex = 0;
    updateFormulaHelpActiveItem();
    return true;
  }
  if (event.key === "End") {
    event.preventDefault();
    event.stopPropagation();
    formulaHelpActiveIndex = Math.max(0, el.formulaHelp.querySelectorAll("[data-formula-tip]").length - 1);
    updateFormulaHelpActiveItem();
    return true;
  }
  if (event.key === "Enter") {
    event.preventDefault();
    event.stopPropagation();
    chooseActiveFormulaHelpItem();
    return true;
  }
  return false;
}

function ensureBoardLinkSuggestions() {
  let panel = document.querySelector("#boardLinkSuggestions");
  if (panel) return panel;
  panel = document.createElement("div");
  panel.id = "boardLinkSuggestions";
  panel.className = "board-link-suggestions";
  panel.hidden = true;
  panel.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    event.stopPropagation();
  });
  panel.addEventListener("click", (event) => {
    const button = event.target.closest?.("[data-board-link-project]");
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    chooseBoardLinkSuggestion(button.dataset.boardLinkProject);
  });
  document.querySelector(".board-pane")?.appendChild(panel);
  return panel;
}

function closeBoardLinkSuggestions() {
  const panel = document.querySelector("#boardLinkSuggestions");
  if (panel) panel.hidden = true;
  boardLinkSuggestionState = { root: null, trigger: null, groups: [], items: [], activeIndex: 0 };
}

function updateBoardLinkSuggestions(root) {
  const panel = ensureBoardLinkSuggestions();
  if (!panel || !root?.isContentEditable) {
    closeBoardLinkSuggestions();
    return false;
  }
  const selection = editableTextSelection(root);
  if (selection.start !== selection.end) {
    closeBoardLinkSuggestions();
    return false;
  }
  const trigger = BoardLinkStateModule.boardLinkTriggerAt(root.textContent || "", selection.end);
  if (!trigger) {
    closeBoardLinkSuggestions();
    return false;
  }
  const groups = BoardLinkStateModule.groupBoardSuggestions({ projects, folders, query: trigger.query });
  const items = groups.flatMap((group) => group.projects.map((project) => ({ project, folder: group.folder })));
  boardLinkSuggestionState = {
    root,
    trigger,
    groups,
    items,
    activeIndex: normalizedBoardLinkSuggestionIndex(boardLinkSuggestionState.activeIndex, items),
  };
  panel.innerHTML = boardLinkSuggestionsHtml(groups, items);
  positionBoardLinkSuggestions(panel, root);
  panel.hidden = false;
  updateBoardLinkSuggestionActiveItem();
  return true;
}

function boardLinkSuggestionsHtml(groups, items) {
  if (!items.length) {
    return `<div class="board-link-suggestions-empty">No matching boards in this workspace</div>`;
  }
  let itemIndex = 0;
  return groups.map((group) => `
    <section class="board-link-suggestion-group">
      <div class="board-link-suggestion-folder">${escapeHtml(group.folder?.name || "Workspace")}</div>
      ${group.projects.map((project) => {
        const index = itemIndex;
        itemIndex += 1;
        return `<button type="button" data-board-link-project="${escapeAttr(project.id)}" data-board-link-active="${index === boardLinkSuggestionState.activeIndex ? "true" : "false"}" aria-selected="${index === boardLinkSuggestionState.activeIndex ? "true" : "false"}" tabindex="${index === boardLinkSuggestionState.activeIndex ? "0" : "-1"}"><strong>${escapeHtml(project.name || project.id)}</strong><small>${escapeHtml(project.id)}</small></button>`;
      }).join("")}
    </section>
  `).join("");
}

function normalizedBoardLinkSuggestionIndex(index = boardLinkSuggestionState.activeIndex, items = boardLinkSuggestionState.items) {
  const count = Math.max(1, items?.length || 0);
  const normalized = Number(index);
  if (!Number.isFinite(normalized)) return 0;
  return ((Math.trunc(normalized) % count) + count) % count;
}

function updateBoardLinkSuggestionActiveItem() {
  const panel = document.querySelector("#boardLinkSuggestions");
  if (!panel || panel.hidden) return false;
  const buttons = [...panel.querySelectorAll("[data-board-link-project]")];
  if (!buttons.length) return false;
  boardLinkSuggestionState.activeIndex = normalizedBoardLinkSuggestionIndex(boardLinkSuggestionState.activeIndex, boardLinkSuggestionState.items);
  buttons.forEach((button, index) => {
    const active = index === boardLinkSuggestionState.activeIndex;
    button.dataset.boardLinkActive = active ? "true" : "false";
    button.setAttribute("aria-selected", active ? "true" : "false");
    button.tabIndex = active ? 0 : -1;
    if (active) button.scrollIntoView({ block: "nearest" });
  });
  return true;
}

function moveBoardLinkSuggestionActiveIndex(delta) {
  if (!boardLinkSuggestionState.items.length) return false;
  boardLinkSuggestionState.activeIndex = normalizedBoardLinkSuggestionIndex(boardLinkSuggestionState.activeIndex + delta);
  return updateBoardLinkSuggestionActiveItem();
}

function handleBoardLinkSuggestionKeydown(event) {
  const panel = document.querySelector("#boardLinkSuggestions");
  if (!panel || panel.hidden || !boardLinkSuggestionState.root) return false;
  if (event.key === "ArrowDown") {
    event.preventDefault();
    event.stopPropagation();
    moveBoardLinkSuggestionActiveIndex(1);
    return true;
  }
  if (event.key === "ArrowUp") {
    event.preventDefault();
    event.stopPropagation();
    moveBoardLinkSuggestionActiveIndex(-1);
    return true;
  }
  if (event.key === "Home") {
    event.preventDefault();
    event.stopPropagation();
    boardLinkSuggestionState.activeIndex = 0;
    updateBoardLinkSuggestionActiveItem();
    return true;
  }
  if (event.key === "End") {
    event.preventDefault();
    event.stopPropagation();
    boardLinkSuggestionState.activeIndex = Math.max(0, boardLinkSuggestionState.items.length - 1);
    updateBoardLinkSuggestionActiveItem();
    return true;
  }
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    closeBoardLinkSuggestions();
    return true;
  }
  if (event.key === "Enter") {
    if (!boardLinkSuggestionState.items.length) return false;
    event.preventDefault();
    event.stopPropagation();
    const item = boardLinkSuggestionState.items[normalizedBoardLinkSuggestionIndex()];
    chooseBoardLinkSuggestion(item?.project?.id);
    return true;
  }
  return false;
}

function chooseBoardLinkSuggestion(projectId) {
  const target = BoardLinkStateModule.resolveBoardLinkTarget(projectId, projects);
  if (!target) {
    el.status.textContent = "Board is not in this workspace";
    closeBoardLinkSuggestions();
    return false;
  }
  const root = boardLinkSuggestionState.root;
  const trigger = boardLinkSuggestionState.trigger;
  if (!root || !trigger) return false;
  const inserted = replaceEditableTextRange(root, trigger.start, trigger.end, BoardLinkStateModule.boardLinkToken(target.id));
  if (!inserted) return false;
  root.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: target.id }));
  closeBoardLinkSuggestions();
  el.status.textContent = `Linked ${target.name || target.id}`;
  return true;
}

function replaceEditableTextRange(root, start, end, value) {
  const range = editableRangeForTextOffsets(root, start, end);
  if (!range) return false;
  const textNode = document.createTextNode(value);
  range.deleteContents();
  range.insertNode(textNode);
  setTextNodeCaret(textNode, String(value || "").length);
  return true;
}

function editableRangeForTextOffsets(root, start, end) {
  if (!root) return null;
  const valueLength = (root.textContent || "").length;
  const startOffset = Math.max(0, Math.min(Number(start) || 0, valueLength));
  const endOffset = Math.max(startOffset, Math.min(Number(end) || 0, valueLength));
  const startPoint = textPointForEditableOffset(root, startOffset);
  const endPoint = textPointForEditableOffset(root, endOffset);
  if (!startPoint || !endPoint) return null;
  const range = document.createRange();
  range.setStart(startPoint.node, startPoint.offset);
  range.setEnd(endPoint.node, endPoint.offset);
  return range;
}

function textPointForEditableOffset(root, targetOffset) {
  let remaining = Math.max(0, Number(targetOffset) || 0);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    const length = node.nodeValue.length;
    if (remaining <= length) return { node, offset: remaining };
    remaining -= length;
    node = walker.nextNode();
  }
  const textNode = document.createTextNode("");
  root.appendChild(textNode);
  return { node: textNode, offset: 0 };
}

function positionBoardLinkSuggestions(panel, root) {
  const pane = document.querySelector(".board-pane");
  if (!pane || !panel || !root) return;
  const paneRect = pane.getBoundingClientRect();
  const selection = window.getSelection();
  let rect = null;
  if (selection?.rangeCount && root.contains(selection.anchorNode)) {
    const range = selection.getRangeAt(0).cloneRange();
    rect = range.getBoundingClientRect();
  }
  if (!rect || (!rect.width && !rect.height)) rect = root.getBoundingClientRect();
  const panelWidth = 320;
  panel.style.left = `${Math.max(14, Math.min(rect.left - paneRect.left, paneRect.width - panelWidth - 14))}px`;
  panel.style.top = `${Math.max(72, Math.min(rect.bottom - paneRect.top + 10, paneRect.height - 236))}px`;
}

function updateFormulaArgumentHelp(active = isFormulaEditingActive()) {
  if (!el.formulaArgHelp) return;
  if (isHomeTutorialMode) {
    el.formulaArgHelp.hidden = true;
    return;
  }
  const context = active ? formulaArgumentContext() : null;
  if (!context) {
    closeFormulaArgumentHelp();
    return;
  }
  const tip = formulaFunctionCatalog.tipByName(context.name);
  if (!tip) {
    closeFormulaArgumentHelp();
    return;
  }
  const args = tip.args || [];
  el.formulaArgHelp.innerHTML = `
    <div class="formula-arg-title"><code>${escapeHtml(context.name)}(...)</code><span>${escapeHtml(tip.details)}</span></div>
    <div class="formula-arg-list">
      ${args.map((arg, index) => `<span class="${index === Math.min(context.argIndex, args.length - 1) ? "active" : ""}">${escapeHtml(arg)}</span>`).join("")}
    </div>
    <div class="formula-arg-foot">Use comma or semicolon, click cells or notes to insert references.</div>
  `;
  positionFormulaPanel(el.formulaArgHelp, 104, 344);
  el.formulaArgHelp.hidden = false;
}

function formulaArgumentContext() {
  const cell = currentActiveTableCellEdit()?.cell;
  if (!isInlineContentEditable(cell)) return null;
  const value = cell.textContent || "";
  const caret = editableTextSelection(cell).start;
  return formulaFunctionCatalog.argumentContext(value, caret);
}

function positionFormulaPanel(panel, minTop = 72, width = 310) {
  const cell = currentActiveTableCellEdit()?.cell;
  if (!cell || !panel) return;
  const rect = cell.getBoundingClientRect();
  const paneRect = document.querySelector(".board-pane").getBoundingClientRect();
  panel.style.left = `${Math.max(14, Math.min(rect.left - paneRect.left, paneRect.width - width))}px`;
  panel.style.top = `${Math.max(minTop, Math.min(rect.bottom - paneRect.top + 10, paneRect.height - 156))}px`;
}

function closeFormulaArgumentHelp() {
  if (el.formulaArgHelp) el.formulaArgHelp.hidden = true;
}

function setFormulaLinksVisible(visible, filter = formulaLinkState.snapshot().filter) {
  const formulaLinkSnapshot = formulaLinkState.setVisibility(visible, filter);
  localStorage.setItem("board-markdown-formula-links", formulaLinkSnapshot.visible ? "visible" : "hidden");
  syncFormulaLinkButton();
  syncTomcMenu();
  render({ fit: false });
  if (selectedId) selectNode(selectedId, { focusBoard: false });
  return formulaLinkSnapshot;
}

function syncFormulaLinkButton() {
  const formulaLinkSnapshot = formulaLinkState.snapshot();
  el.toggleFormulaLinksBtn?.classList.toggle("active", formulaLinkSnapshot.visible);
  el.toggleFormulaLinksBtn?.setAttribute("aria-pressed", formulaLinkSnapshot.visible ? "true" : "false");
  if (el.toggleFormulaLinksBtn) {
    el.toggleFormulaLinksBtn.title = formulaLinkSnapshot.visible ? "Hide formula links" : "Show formula links";
  }
}

function toggleFormulaLinks() {
  const formulaLinkSnapshot = setFormulaLinksVisible(!formulaLinkState.snapshot().visible, null);
  el.status.textContent = formulaLinkSnapshot.visible ? "Formula links visible" : "Formula links hidden";
}

function showFormulaLinksForCell(tableId, address) {
  setFormulaLinksVisible(true, { type: "cell", tableId, address: String(address || "").toUpperCase() });
  el.status.textContent = `Showing links for ${tableId}!${String(address || "").toUpperCase()}`;
}

function showFormulaLinksForTable(tableId) {
  setFormulaLinksVisible(true, { type: "table", tableId });
  el.status.textContent = `Showing links for #${tableId}`;
}

function showAllFormulaLinks() {
  setFormulaLinksVisible(true, null);
  el.status.textContent = "Showing all formula links";
}

function openBoardContextMenu(event, target = {}) {
  if (!el.contextMenu) return;
  event.preventDefault();
  event.stopPropagation();
  const worldPoint = worldPointAtClient(event.clientX, event.clientY);
  boardContextMenuState.open({
    target,
    clientPoint: { x: event.clientX, y: event.clientY },
    worldPoint,
  });
  const menuTarget = boardContextMenuState.read();
  if (menuTarget?.node?.id) selectNode(menuTarget.node.id, { focusBoard: false });
  el.contextMenu.innerHTML = contextMenuHtml(menuTarget || {});
  el.contextMenu.hidden = false;
  const paneRect = document.querySelector(".board-pane").getBoundingClientRect();
  const menuRect = el.contextMenu.getBoundingClientRect();
  const left = event.clientX - paneRect.left;
  const top = event.clientY - paneRect.top;
  el.contextMenu.style.left = `${Math.max(8, Math.min(left, paneRect.width - menuRect.width - 8))}px`;
  el.contextMenu.style.top = `${Math.max(8, Math.min(top, paneRect.height - menuRect.height - 8))}px`;
}

function contextMenuHtml(target) {
  const isCell = target.kind === "cell";
  const isTable = isCell || target.kind === "table" || target.node?.type === "table";
  const visualizationDataset = isTable ? tableVisualizationDatasetForContext(target) : null;
  const canInlineAssign = isCell || ["note", "frame", "text"].includes(target.node?.type);
  const tableMode = tableViewMode(target.node);
  const address = isCell ? target.cell?.dataset?.address : "";
  const title = isCell ? `${target.node.id}!${address}` : target.node?.id ? `#${target.node.id}` : "Board";
  const parts = [`<div class="context-menu-title">${escapeHtml(title)}</div>`];
  if (boardReadOnly) {
    parts.push(`<div class="context-menu-group-title">View only</div>`);
    parts.push(`<button type="button" data-context-action="show-all-links">Show all links</button>`);
    parts.push(`<button type="button" data-context-action="hide-links">Hide links</button>`);
    return parts.join("");
  }
  if (target.kind === "viewport") {
    parts.push(`<div class="context-menu-group-title">Create here</div>`);
    parts.push(`<button type="button" data-context-action="create-wheel-here">Create...</button>`);
    parts.push(`<button type="button" data-context-action="add-note-here">Add sticky note</button>`);
    parts.push(`<button type="button" data-context-action="add-viz-here">Add visualization</button>`);
    parts.push(`<button type="button" data-context-action="add-frame-here">Add frame</button>`);
  }
  if (isCell) {
    parts.push(`<button type="button" data-context-action="edit-cell">Edit cell</button>`);
    parts.push(`<button type="button" data-context-action="insert-assignment">Insert assignment</button>`);
    parts.push(`<button type="button" data-context-action="show-cell-links">Show this cell links</button>`);
  }
  if (canInlineAssign && !isCell) {
    parts.push(`<button type="button" data-context-action="insert-assignment">Insert assignment</button>`);
  }
  if (isTable) {
    if (visualizationDataset?.recommendations?.length) {
      parts.push(`<div class="context-menu-group-title">Visualize ${escapeHtml(visualizationDataset.sourceLabel)}</div>`);
      parts.push(visualizationDataPrepGuideHtml());
      visualizationDataset.recommendations.forEach((recommendation, index) => {
        const label = visualizationKindLabel(recommendation);
        const reason = visualizationReasonLabel(recommendation);
        parts.push(`<button class="context-viz-recommendation" type="button" data-context-action="create-viz-recommendation:${index}">
          <span class="context-viz-label">${escapeHtml(label)}<small>${escapeHtml(reason)}</small></span>
          <span class="context-viz-preview" aria-hidden="true">${visualizationRecommendationPreviewHtml(recommendation, visualizationDataset.content, index)}</span>
        </button>`);
      });
    }
    parts.push(`<div class="context-menu-group-title">Display</div>`);
    parts.push(`<button type="button" data-context-action="table-titled" ${tableMode === "titled" ? "aria-pressed=\"true\"" : ""}>Table with title</button>`);
    parts.push(`<button type="button" data-context-action="table-plain" ${tableMode === "plain" ? "aria-pressed=\"true\"" : ""}>Rounded cells</button>`);
    parts.push(`<div class="context-menu-group-title">Table</div>`);
    parts.push(`<button type="button" data-context-action="add-row">Add row</button>`);
    parts.push(`<button type="button" data-context-action="add-col">Add column</button>`);
    parts.push(`<button type="button" data-context-action="remove-row">Remove row</button>`);
    parts.push(`<button type="button" data-context-action="remove-col">Remove column</button>`);
    parts.push(`<button type="button" data-context-action="show-table-links">Show table links</button>`);
  }
  if (target.node?.type === "media") {
    parts.push(`<div class="context-menu-group-title">Media</div>`);
    parts.push(`<button type="button" data-context-action="enter-crop">Crop mode</button>`);
    parts.push(`<button type="button" data-context-action="reset-crop">Reset crop</button>`);
  }
  if (target.kind === "viewport") {
    parts.push(`<div class="context-menu-group-title">View</div>`);
    parts.push(`<button class="context-check-button" type="button" data-context-action="toggle-editorial-grid" ${editorialGridEnabled() ? "aria-pressed=\"true\"" : ""}><span class="context-check" aria-hidden="true"></span><span>Procedural Grid</span></button>`);
  }
  parts.push(`<div class="context-menu-group-title">Formula links</div>`);
  parts.push(`<button type="button" data-context-action="show-all-links">Show all links</button>`);
  parts.push(`<button type="button" data-context-action="hide-links">Hide links</button>`);
  if (target.node?.id) {
    parts.push(`<div class="context-menu-group-title">Object</div>`);
    parts.push(`<button type="button" data-context-action="edit-link">Edit link</button>`);
    parts.push(`<button type="button" data-context-action="copy">Copy</button>`);
    parts.push(`<button type="button" data-context-action="duplicate">Duplicate</button>`);
    parts.push(`<button type="button" data-context-action="delete">Delete</button>`);
  }
  return parts.join("");
}

function closeContextMenu() {
  if (el.contextMenu) el.contextMenu.hidden = true;
  boardContextMenuState.close();
}

function findNodeById(id) {
  return scene?.nodes.find((item) => item.id === id) || null;
}

function normalizeLinkUrl(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  if (/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(text)) return text;
  return `https://${text}`;
}

function safeLinkUrl(value) {
  const url = normalizeLinkUrl(value);
  if (!url || /^(javascript|data|vbscript):/i.test(url)) return "";
  return url;
}

function linkPreviewParts(value) {
  const url = safeLinkUrl(value);
  if (!url) return null;
  try {
    const parsed = new URL(url, window.location.href);
    const linkedProject = projectFromLinkUrl(parsed);
    if (linkedProject) {
      return {
        url,
        title: linkedProject.name || linkedProject.id,
        detail: `Board - ${projectFolderName(linkedProject)}`,
        image: "",
        provider: "TOMC",
      };
    }
    const youtubeId = youtubeVideoIdFromUrl(url);
    return {
      url,
      title: youtubeId ? "YouTube video" : parsed.hostname || url,
      detail: youtubeId ? parsed.hostname : `${parsed.protocol.replace(":", "")}${parsed.pathname === "/" ? "" : parsed.pathname}${parsed.search || ""}`,
      image: youtubeId ? `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg` : imagePreviewUrl(url, parsed),
      provider: youtubeId ? "YouTube" : parsed.hostname || "",
    };
  } catch {
    return { url, title: url, detail: "Local link" };
  }
}

function projectFromLinkUrl(value) {
  try {
    const parsed = value instanceof URL ? value : new URL(value, window.location.href);
    const shareId = parsed.searchParams.get("board") || parsed.searchParams.get("share") || "";
    if (shareId) {
      return projects.find((project) => shareDialogPolicy.matchesToken(project, shareId)) || null;
    }
    const projectId = parsed.searchParams.get("project") || "";
    if (!projectId) return null;
    return projects.find((project) => project.id === projectId) || null;
  } catch {
    return null;
  }
}

function objectLinkLabel(value) {
  const url = safeLinkUrl(value);
  if (!url) return "";
  try {
    const parsed = new URL(url, window.location.href);
    const linkedProject = projectFromLinkUrl(parsed);
    if (linkedProject) return linkedProject.name || linkedProject.id;
    if (parsed.protocol === "mailto:") return parsed.pathname || "Email";
    if (parsed.protocol === "tel:") return parsed.pathname || "Call";
    if (parsed.hash && !parsed.hostname) return parsed.hash;
    return parsed.hostname.replace(/^www\./, "") || url;
  } catch {
    return url;
  }
}

function renderObjectLinkBadge(node) {
  const url = safeLinkUrl(node?.link || "");
  if (!url || node?.type === "origin") return "";
  const label = objectLinkLabel(url) || "Link";
  return `<a class="object-link-badge" href="${escapeAttr(url)}" target="_blank" rel="noopener noreferrer" title="${escapeAttr(url)}" aria-label="Open link: ${escapeAttr(label)}" data-link-url="${escapeAttr(url)}" data-fallback-label="${escapeAttr(label)}"><span class="object-link-mark" aria-hidden="true"></span><span class="object-link-label">${escapeHtml(label)}</span></a>`;
}

function bindObjectLinkBadge(badge) {
  if (!badge) return;
  badge.addEventListener("pointerdown", (event) => {
    event.stopPropagation();
  });
  hydrateObjectLinkBadge(badge);
}

function hydrateObjectLinkBadge(badge) {
  const url = safeLinkUrl(badge?.dataset?.linkUrl || "");
  if (!url || badge.dataset.previewState) return;
  badge.dataset.previewState = "pending";
  fetchRichLinkPreview(url).then((rich) => {
    if (!badge.isConnected) return;
    badge.dataset.previewState = rich?.ok ? "ready" : "empty";
    if (!rich?.ok) return;
    const label = String(rich.title || rich.provider || badge.dataset.fallbackLabel || "").trim();
    const labelElement = badge.querySelector(".object-link-label");
    if (label && labelElement) labelElement.textContent = label;
    const description = String(rich.description || rich.provider || rich.url || url).trim();
    badge.title = [label, description].filter(Boolean).join("\n") || url;
    badge.setAttribute("aria-label", `Open link: ${label || badge.dataset.fallbackLabel || url}`);
    if (rich.image && !badge.querySelector(".object-link-thumb")) {
      const thumb = document.createElement("img");
      thumb.className = "object-link-thumb";
      thumb.src = rich.image;
      thumb.alt = "";
      thumb.loading = "lazy";
      badge.querySelector(".object-link-mark")?.replaceWith(thumb);
      badge.classList.add("has-thumb");
    }
  });
}

function youtubeVideoIdFromUrl(value) {
  try {
    const parsed = new URL(value, window.location.href);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    if (host === "youtu.be") return cleanYoutubeId(parsed.pathname.split("/").filter(Boolean)[0]);
    if (host.endsWith("youtube.com")) {
      const fromQuery = cleanYoutubeId(parsed.searchParams.get("v"));
      if (fromQuery) return fromQuery;
      const parts = parsed.pathname.split("/").filter(Boolean);
      const markerIndex = parts.findIndex((part) => ["embed", "shorts", "live"].includes(part));
      if (markerIndex >= 0) return cleanYoutubeId(parts[markerIndex + 1]);
    }
  } catch {
    return "";
  }
  return "";
}

function cleanYoutubeId(value) {
  const id = String(value || "").trim();
  return /^[A-Za-z0-9_-]{6,32}$/.test(id) ? id : "";
}

function imagePreviewUrl(url, parsed) {
  const path = parsed?.pathname || "";
  return /\.(png|jpe?g|gif|webp|avif|svg)$/i.test(path) ? url : "";
}

function mergeLinkPreviewParts(base, rich) {
  if (!base) return null;
  if (!rich?.ok) return { ...base, rich: false };
  return {
    ...base,
    title: rich.title || base.title,
    detail: rich.description || rich.provider || base.detail,
    image: rich.image || base.image,
    provider: rich.provider || base.provider,
    url: rich.url || base.url,
    rich: true,
  };
}

function hasLinkPreviewCard(parts) {
  return Boolean(parts?.rich || parts?.image || parts?.provider === "TOMC");
}

function linkPreviewHtml(parts) {
  if (!parts) {
    return "";
  }
  if (!hasLinkPreviewCard(parts)) {
    return `<span class="link-preview-url">${escapeHtml(parts.url)}</span>`;
  }
  return `
    ${parts.image ? `<img class="link-preview-image" src="${escapeAttr(parts.image)}" alt="" loading="lazy" />` : ""}
    <span class="link-preview-title">${escapeHtml(parts.title)}</span>
    <span class="link-preview-url">${escapeHtml(parts.url)}</span>
    <span class="link-preview-detail">${escapeHtml(parts.detail)}</span>
  `;
}

function setLinkPreviewElement(element, parts) {
  if (!element) return;
  const hasCard = hasLinkPreviewCard(parts);
  element.classList.toggle("has-image", Boolean(parts?.image));
  element.classList.toggle("compact", Boolean(parts) && !hasCard);
  element.classList.toggle("rich", hasCard);
  element.innerHTML = linkPreviewHtml(parts);
}

async function fetchRichLinkPreview(value) {
  const url = safeLinkUrl(value);
  if (!url) return null;
  if (projectFromLinkUrl(url)) return { ok: false, url };
  const cached = linkPreviewState.cachedPreview(url);
  if (cached) return cached;
  try {
    const response = await fetch(`/api/link-preview?url=${encodeURIComponent(url)}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    return linkPreviewState.rememberPreview(url, data);
  } catch {
    const data = { ok: false, url };
    return linkPreviewState.rememberPreview(url, data);
  }
}

async function renderLinkPreview() {
  if (!el.linkPreview) return;
  const url = el.linkUrlInput?.value || "";
  const request = linkPreviewState.beginDialogRequest(url);
  const base = linkPreviewParts(url);
  setLinkPreviewElement(el.linkPreview, base);
  const rich = await fetchRichLinkPreview(url);
  if (!linkPreviewState.isCurrentDialogRequest(request, el.linkUrlInput?.value || "")) return;
  setLinkPreviewElement(el.linkPreview, mergeLinkPreviewParts(base, rich));
}

function positionLinkHoverPreview(event) {
  if (!el.linkHoverPreview || el.linkHoverPreview.hidden) return;
  const paneRect = document.querySelector(".board-pane").getBoundingClientRect();
  const previewRect = el.linkHoverPreview.getBoundingClientRect();
  const left = Math.max(10, Math.min(event.clientX - paneRect.left + 14, paneRect.width - previewRect.width - 10));
  const top = Math.max(10, Math.min(event.clientY - paneRect.top + 16, paneRect.height - previewRect.height - 10));
  el.linkHoverPreview.style.left = `${left}px`;
  el.linkHoverPreview.style.top = `${top}px`;
}

function showLinkHoverPreview(link, event) {
  if (!el.linkHoverPreview || link.closest?.('[contenteditable="true"]')) return;
  const url = link.getAttribute("href") || "";
  const base = linkPreviewParts(url);
  if (!base) return;
  const request = linkPreviewState.beginHoverRequest(url);
  if (hasLinkPreviewCard(base)) {
    setLinkPreviewElement(el.linkHoverPreview, base);
    el.linkHoverPreview.hidden = false;
    positionLinkHoverPreview(event);
  } else {
    el.linkHoverPreview.hidden = true;
  }
  fetchRichLinkPreview(url).then((rich) => {
    if (!linkPreviewState.isCurrentHoverRequest(request)) return;
    const merged = mergeLinkPreviewParts(base, rich);
    if (!hasLinkPreviewCard(merged)) {
      hideLinkHoverPreview();
      return;
    }
    setLinkPreviewElement(el.linkHoverPreview, merged);
    el.linkHoverPreview.hidden = false;
    positionLinkHoverPreview(event);
  });
}

function hideLinkHoverPreview() {
  if (!el.linkHoverPreview) return;
  linkPreviewState.cancelHoverRequests();
  el.linkHoverPreview.hidden = true;
  el.linkHoverPreview.classList.remove("has-image", "compact", "rich");
}

function boardLinkFromEvent(event) {
  return event.target.closest?.("[data-board-link-target], .note-content a, .frame-content a, .text-content a, .comment-body a, .assign-card-body a, .table-cell a, .object-link-badge, .media-link-badge") || null;
}

function isBoardLinkEvent(event) {
  return Boolean(boardLinkFromEvent(event));
}

function rememberLinkPointerDown(event) {
  const link = boardLinkFromEvent(event);
  if (!link) return;
  linkPreviewState.rememberPointerDown({
    link,
    clientX: event.clientX,
    clientY: event.clientY,
    button: event.button,
  });
}

function wasLinkDragged(event, link) {
  return linkPreviewState.pointerMovedBeyond(link, event);
}

function openWorkspaceBoardLink(link, event) {
  const target = BoardLinkStateModule.normalizeBoardLinkTarget(link?.dataset?.boardLinkTarget || "");
  if (!target) return false;
  event.preventDefault();
  event.stopPropagation();
  if (link.closest?.('[contenteditable="true"]')) return true;
  if (wasLinkDragged(event, link)) return true;
  const project = BoardLinkStateModule.resolveBoardLinkTarget(target, projects);
  if (!project) {
    el.status.textContent = "Board is not in this workspace";
    return true;
  }
  hideLinkHoverPreview();
  if (project.id === currentProjectId) {
    el.status.textContent = `Already on ${project.name || project.id}`;
    return true;
  }
  loadProject(project.id).catch((error) => {
    console.warn(error);
    el.status.textContent = "Could not open linked board";
  });
  return true;
}

function openBoardLink(link, event) {
  if (openWorkspaceBoardLink(link, event)) return true;
  const url = safeLinkUrl(link?.getAttribute("href") || "");
  if (!url) return false;
  if (link.closest?.('[contenteditable="true"]')) {
    event.preventDefault();
    event.stopPropagation();
    return true;
  }
  if (wasLinkDragged(event, link)) {
    event.preventDefault();
    event.stopPropagation();
    return true;
  }
  event.stopPropagation();
  hideLinkHoverPreview();
  link.setAttribute("href", url);
  link.setAttribute("target", "_blank");
  link.setAttribute("rel", "noopener noreferrer");
  return true;
}

const inlineRichEditSelector = ".note-content, .frame-content, .text-content, .comment-body, .assign-card-body, .table-cell";
const activeInlineRichEditSelector = ".note-content[contenteditable='true'], .frame-content[contenteditable='true'], .text-content[contenteditable='true'], .comment-body[contenteditable='true'], .assign-card-body[contenteditable='true'], .table-cell[contenteditable='true']";

function richMarkdownShortcutSpec(text) {
  const value = String(text || "").replace(/\u00a0/g, " ");
  const heading = value.match(/^(#{1,6})\s(.*)$/);
  if (heading) return { type: "heading", level: heading[1].length, text: heading[2] || "" };
  const quote = value.match(/^>\s(.*)$/);
  if (quote) return { type: "quote", text: quote[1] || "" };
  const bullet = value.match(/^[-*]\s(.*)$/);
  if (bullet) return { type: "bullet", text: bullet[1] || "" };
  const ordered = value.match(/^(\d+)[.)]\s(.*)$/);
  if (ordered) return { type: "ordered", start: Math.max(1, Number(ordered[1]) || 1), text: ordered[2] || "" };
  return null;
}

function applyRichMarkdownShortcut(root) {
  if (!root?.isContentEditable || root.classList?.contains("text-content")) return false;
  const selection = window.getSelection();
  if (!selection?.rangeCount || !root.contains(selection.anchorNode)) return false;
  const anchorElement = selection.anchorNode.nodeType === Node.ELEMENT_NODE
    ? selection.anchorNode
    : selection.anchorNode.parentElement;
  const block = anchorElement?.closest?.("p, div, h1, h2, h3, h4, h5, h6, blockquote, li") || root;
  if (!block || !root.contains(block) || block.closest?.("code, pre")) return false;
  const spec = richMarkdownShortcutSpec(block.textContent || "");
  if (!spec) return false;
  const replacement = richMarkdownShortcutElement(spec);
  if (!replacement) return false;
  block.replaceWith(replacement);
  setEditableContentEnd(replacement.querySelector?.("li") || replacement);
  return true;
}

function richMarkdownShortcutElement(spec) {
  const text = spec?.text || "";
  if (spec?.type === "heading") {
    const heading = document.createElement(`h${spec.level}`);
    heading.textContent = text;
    if (!text) heading.appendChild(document.createElement("br"));
    return heading;
  }
  if (spec?.type === "quote") {
    const quote = document.createElement("blockquote");
    quote.textContent = text;
    if (!text) quote.appendChild(document.createElement("br"));
    return quote;
  }
  if (spec?.type === "bullet" || spec?.type === "ordered") {
    const list = document.createElement(spec.type === "ordered" ? "ol" : "ul");
    if (spec.type === "ordered" && spec.start > 1) list.start = spec.start;
    const item = document.createElement("li");
    item.textContent = text;
    if (!text) item.appendChild(document.createElement("br"));
    list.appendChild(item);
    return list;
  }
  return null;
}

function shouldKeepInlineEditForLinkDialog(event, content) {
  if (!content) return false;
  const keepLink = !el.linkDialog?.hidden && objectDialogState.linkTarget()?.root === content && event?.relatedTarget?.closest?.("#linkDialog");
  const keepAssign = !el.assignDialog?.hidden && objectDialogState.assignTarget()?.root === content && event?.relatedTarget?.closest?.("#assignDialog");
  return Boolean(keepLink || keepAssign);
}

function richTextContentSelectorForNode(node) {
  if (node?.type === "note") return ".note-content";
  if (node?.type === "frame") return ".frame-content";
  if (node?.type === "text") return ".text-content";
  if (node?.type === "comment") return ".comment-body";
  if (node?.type === "assign") return ".assign-card-body";
  return "";
}

function enterRichTextEdit(nodeId, nodeElement = null, options = {}) {
  const node = findNodeById(nodeId);
  if (!node || !["note", "frame", "text", "comment", "assign"].includes(node.type)) return false;
  if (isLockedByOther(node.id)) {
    el.status.textContent = `Locked by ${lockInfo(node.id)?.name || "someone"}`;
    return false;
  }
  const activeEdit = currentActiveTableCellEdit();
  if (isInlineContentEditable(activeEdit?.cell)) {
    commitTableCell(activeEdit.tableId, activeEdit.cell);
  }
  const selector = options.selector || richTextContentSelectorForNode(node);
  const root = nodeElement?.isConnected
    ? nodeElement
    : document.querySelector(`[data-node-id="${CSS.escape(node.id)}"]`);
  const content = root?.querySelector?.(selector);
  if (!content) return false;
  const active = document.activeElement;
  if (active && active !== content && active.matches?.(activeInlineRichEditSelector)) active.blur();
  selectNode(node.id, { focusBoard: false, skipSourceSync: true });
  restoreInlineRangeTokensForEditing(content);
  content.setAttribute("contenteditable", "true");
  content.focus({ preventScroll: true });
  if (options.selectAll) selectElementText(content);
  else setEditableTextCaret(content, (content.textContent || "").length);
  el.status.textContent = `Editing #${node.id}`;
  return true;
}

function restoreInlineRangeTokensForEditing(root) {
  root?.querySelectorAll?.(".inline-range-value").forEach((chip) => {
    const token = chip.getAttribute("data-range-token") || String(chip.textContent || "").trim();
    chip.replaceWith(document.createTextNode(token));
  });
  root?.normalize?.();
}

function currentEditableLinkTarget() {
  const selection = window.getSelection();
  const active = document.activeElement;
  const activeRoot = active?.closest?.(inlineRichEditSelector);
  const anchorNode = selection?.anchorNode;
  const anchorElement = anchorNode?.nodeType === Node.ELEMENT_NODE ? anchorNode : anchorNode?.parentElement;
  const selectionRoot = anchorElement?.closest?.(inlineRichEditSelector);
  const root = activeRoot || selectionRoot;
  if (!root || !root.isContentEditable) return null;
  const nodeElement = root.closest?.("[data-node-id]");
  const nodeId = nodeElement?.dataset.nodeId;
  if (!nodeId) return null;
  const range = selection?.rangeCount && selection.anchorNode && root.contains(selection.anchorNode) ? selection.getRangeAt(0).cloneRange() : null;
  const link = anchorElement?.closest?.("a");
  const anchor = link && root.contains(link) ? link : null;
  return {
    type: "editable",
    root,
    nodeId,
    tableCell: root.classList.contains("table-cell")
      ? {
          address: root.dataset.address || "",
          rowIndex: Number(root.dataset.row),
          colIndex: Number(root.dataset.col),
        }
      : null,
    range,
    anchor,
    label: anchor?.textContent || range?.toString() || "",
    url: anchor?.getAttribute("href") || "",
  };
}

function objectLinkTargetForNode(nodeId) {
  const node = findNodeById(nodeId);
  if (!node || node.type === "origin") return null;
  return {
    type: "object",
    nodeId: node.id,
    label: node.id,
    url: node.link || "",
  };
}

function currentObjectLinkTarget() {
  const ids = selectedIds.size ? [...selectedIds] : selectedId ? [selectedId] : [];
  if (ids.length !== 1) return null;
  return objectLinkTargetForNode(ids[0]);
}

function editableLinkTargetHasExplicitRange(target) {
  if (!target || target.type !== "editable") return false;
  if (target.anchor) return true;
  if (!target.range || target.range.collapsed) return false;
  return Boolean(String(target.label || target.range.toString() || "").trim());
}

function currentLinkTarget() {
  const objectTarget = currentObjectLinkTarget();
  const editableTarget = currentEditableLinkTarget();
  const activeRoot = document.activeElement?.closest?.(inlineRichEditSelector);
  const activeEditable = Boolean(activeRoot?.isContentEditable);
  if (objectTarget && !activeEditable) return objectTarget;
  const editableHasExplicitTarget = editableLinkTargetHasExplicitRange(editableTarget);
  if (editableHasExplicitTarget) return editableTarget;
  return objectTarget || editableTarget;
}

function rectForLinkTarget(target) {
  if (target?.type === "editable") {
    const rangeRect = target.range?.getBoundingClientRect?.();
    if (rangeRect && (rangeRect.width || rangeRect.height)) return rangeRect;
    return target.root?.getBoundingClientRect?.() || null;
  }
  if (target?.type === "object") {
    return document.querySelector(`[data-node-id="${CSS.escape(target.nodeId)}"]`)?.getBoundingClientRect?.() || null;
  }
  return null;
}

function positionLinkDialog(target = objectDialogState.linkTarget()) {
  if (!el.linkDialog || !target) return;
  const card = el.linkDialog.querySelector(".link-dialog-card");
  const pane = document.querySelector(".board-pane")?.getBoundingClientRect();
  const targetRect = rectForLinkTarget(target);
  if (!card || !pane || !targetRect) return;
  const initialLeft = targetRect.left - pane.left;
  const initialTop = targetRect.bottom - pane.top + 8;
  card.style.setProperty("--link-popover-left", `${Math.max(10, initialLeft)}px`);
  card.style.setProperty("--link-popover-top", `${Math.max(10, initialTop)}px`);
  requestAnimationFrame(() => {
    const rect = card.getBoundingClientRect();
    const left = Math.max(10, Math.min(initialLeft, pane.width - rect.width - 10));
    let top = Math.max(10, Math.min(initialTop, pane.height - rect.height - 10));
    if (targetRect.bottom + rect.height + 16 > pane.bottom) {
      top = Math.max(10, targetRect.top - pane.top - rect.height - 8);
    }
    card.style.setProperty("--link-popover-left", `${left}px`);
    card.style.setProperty("--link-popover-top", `${top}px`);
  });
}

function openLinkDialog(target = currentLinkTarget()) {
  if (!el.linkDialog || !target) {
    if (el.status) el.status.textContent = "Select text while editing or select an object to add a link";
    return false;
  }
  objectDialogState.openLink(target);
  const objectTarget = target.type === "object";
  if (el.linkDialogTitle) el.linkDialogTitle.textContent = objectTarget ? "Object link" : "Link";
  renderLinkBoardSuggestions();
  if (el.linkTextField) el.linkTextField.hidden = objectTarget;
  if (el.linkTextInput) {
    el.linkTextInput.value = target.label || "";
    el.linkTextInput.disabled = objectTarget;
  }
  if (el.linkUrlInput) el.linkUrlInput.value = target.url || "";
  if (el.removeLinkBtn) el.removeLinkBtn.disabled = !target.url && !target.anchor;
  renderLinkPreview();
  el.linkDialog.hidden = false;
  positionLinkDialog(target);
  requestAnimationFrame(() => {
    el.linkUrlInput?.focus({ preventScroll: true });
    el.linkUrlInput?.select();
  });
  return true;
}

function renderLinkBoardSuggestions() {
  if (!el.linkBoardSuggestions) return;
  el.linkBoardSuggestions.innerHTML = projects
    .filter((project) => !project.template)
    .slice()
    .sort((a, b) => String(a.name || a.id).localeCompare(String(b.name || b.id)))
    .map((project) => `<option value="${escapeAttr(projectLinkUrl(project.id))}" label="${escapeAttr(project.name || project.id)}"></option>`)
    .join("");
}

function closeLinkDialog({ restoreFocus = false } = {}) {
  const target = objectDialogState.linkTarget();
  objectDialogState.closeLink();
  if (el.linkDialog) el.linkDialog.hidden = true;
  linkPreviewState.cancelDialogRequests();
  if (restoreFocus && target?.root) target.root.focus({ preventScroll: true });
}

function currentEditableAssignTarget() {
  const target = currentEditableLinkTarget();
  if (!target || target.type !== "editable") return null;
  const anchorNode = window.getSelection()?.anchorNode;
  const anchorElement = anchorNode?.nodeType === Node.ELEMENT_NODE ? anchorNode : anchorNode?.parentElement;
  const chip = anchorElement?.closest?.(".inline-assign-chip");
  if (chip && target.root.contains(chip)) {
    target.assignChip = chip;
    target.label = chip.dataset.assignee || chip.textContent?.replace(/^@/, "") || "";
  }
  return target;
}

function positionAssignDialog(target = objectDialogState.assignTarget()) {
  if (!el.assignDialog || !target) return;
  const card = el.assignDialog.querySelector(".assign-dialog-card");
  const pane = document.querySelector(".board-pane")?.getBoundingClientRect();
  const targetRect = rectForLinkTarget(target);
  if (!card || !pane || !targetRect) return;
  const initialLeft = targetRect.left - pane.left;
  const initialTop = targetRect.bottom - pane.top + 8;
  card.style.setProperty("--assign-popover-left", `${Math.max(10, initialLeft)}px`);
  card.style.setProperty("--assign-popover-top", `${Math.max(10, initialTop)}px`);
  requestAnimationFrame(() => {
    const rect = card.getBoundingClientRect();
    const left = Math.max(10, Math.min(initialLeft, pane.width - rect.width - 10));
    let top = Math.max(10, Math.min(initialTop, pane.height - rect.height - 10));
    if (targetRect.bottom + rect.height + 16 > pane.bottom) {
      top = Math.max(10, targetRect.top - pane.top - rect.height - 8);
    }
    card.style.setProperty("--assign-popover-left", `${left}px`);
    card.style.setProperty("--assign-popover-top", `${top}px`);
  });
}

function openAssignDialog(target = currentEditableAssignTarget()) {
  if (!el.assignDialog || !target) {
    el.status.textContent = "Edit note/text/frame text or a table cell to insert an assignment";
    return false;
  }
  objectDialogState.openAssign(target);
  renderAssignNameSuggestions();
  if (el.assignNameInput) el.assignNameInput.value = target.label || client.name || "Me";
  el.assignDialog.hidden = false;
  positionAssignDialog(target);
  requestAnimationFrame(() => {
    el.assignNameInput?.focus({ preventScroll: true });
    el.assignNameInput?.select();
  });
  return true;
}

function closeAssignDialog({ restoreFocus = false } = {}) {
  const target = objectDialogState.assignTarget();
  objectDialogState.closeAssign();
  if (el.assignDialog) el.assignDialog.hidden = true;
  if (restoreFocus && target?.root) target.root.focus({ preventScroll: true });
}

function normalizeAssigneeName(name) {
  return String(name || "")
    .trim()
    .replace(/^@+/, "")
    .replace(/[{}\r\n]+/g, " ")
    .replace(/\s+/g, " ")
    .slice(0, 80)
    .trim();
}

function renderAssignNameSuggestions() {
  if (!el.assignNameSuggestions) return;
  const seen = new Set();
  const people = activeAssignmentTargets()
    .map((person) => normalizeAssigneeName(person.name || person.clientId || ""))
    .filter((name) => {
      const key = name.toLowerCase();
      if (!name || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  el.assignNameSuggestions.innerHTML = people
    .map((name) => `<option value="${escapeAttr(name)}"></option>`)
    .join("");
}

function createAssignChipElement(name) {
  const chip = document.createElement("span");
  chip.className = "inline-assign-chip";
  chip.dataset.assignee = name;
  chip.textContent = `@${name}`;
  return chip;
}

function applyEditableAssignment(target, name) {
  const root = target?.root;
  const assignee = normalizeAssigneeName(name);
  if (!root?.isConnected || !assignee) return false;
  root.focus({ preventScroll: true });
  if (target.assignChip?.isConnected) {
    target.assignChip.dataset.assignee = assignee;
    target.assignChip.textContent = `@${assignee}`;
    persistEditableLinkTarget(target);
    return true;
  }
  const selection = window.getSelection();
  const range = target.range?.cloneRange();
  if (!range) return false;
  selection.removeAllRanges();
  selection.addRange(range);
  const chip = createAssignChipElement(assignee);
  range.deleteContents();
  range.insertNode(chip);
  const spacer = document.createTextNode(" ");
  chip.after(spacer);
  const after = document.createRange();
  after.setStartAfter(spacer);
  after.collapse(true);
  selection.removeAllRanges();
  selection.addRange(after);
  persistEditableLinkTarget(target);
  return true;
}

function saveAssignDialog() {
  const target = objectDialogState.assignTarget();
  if (!target) return;
  const name = el.assignNameInput?.value || "";
  if (!applyEditableAssignment(target, name)) {
    el.status.textContent = "Assignment was not inserted";
    return;
  }
  closeAssignDialog({ restoreFocus: true });
  el.status.textContent = "Assignment inserted";
}

function editableAssignTargetFromChip(chip) {
  const root = chip?.closest?.(inlineRichEditSelector);
  const nodeElement = root?.closest?.("[data-node-id]");
  const nodeId = nodeElement?.dataset.nodeId || "";
  if (!root || !nodeId || !root.contains(chip)) return null;
  return {
    type: "editable",
    root,
    nodeId,
    assignChip: chip,
    label: chip.dataset.assignee || chip.textContent?.replace(/^@/, "") || "",
  };
}

function assignmentTargetDisplayName(target) {
  return normalizeAssigneeName(target?.name || (target?.clientId === client.id ? client.name : "") || "Me");
}

function startInlineAssignDrag(event) {
  if (!scene || event.button !== 0 || !(event.ctrlKey || event.metaKey)) return false;
  const chip = event.target.closest?.(".inline-assign-chip");
  const target = editableAssignTargetFromChip(chip);
  if (!target) return false;
  if (isLockedByOther(target.nodeId)) {
    el.status.textContent = `Locked by ${lockInfo(target.nodeId)?.name || "someone"}`;
    return false;
  }
  event.preventDefault();
  event.stopImmediatePropagation?.();
  event.stopPropagation();
  closeAssignDialog();
  closeContextMenu();
  selectNode(target.nodeId, { focusBoard: false, skipSourceSync: true });
  const point = worldPointAtClient(event.clientX, event.clientY);
  const sourceNode = {
    id: `inline-assign:${target.nodeId}:${Date.now()}`,
    x: point.x - 0.5,
    y: point.y - 0.5,
    width: 1,
    height: 1,
  };
  const start = inlineAssignDragState.start({
    target,
    chip,
    sourceNode,
    clientX: event.clientX,
    clientY: event.clientY,
    assignmentTarget: startAssignmentSun(sourceNode, event.clientX, event.clientY),
  }, { pointerId: event.pointerId });
  if (!start.started) return false;
  chip.classList.add("assign-dragging");
  try {
    chip.setPointerCapture?.(event.pointerId);
  } catch {}
  return true;
}

function moveInlineAssignDrag(event) {
  if (!inlineAssignDragState.current() || !inlineAssignDragState.shouldHandlePointer(event.pointerId)) return;
  event.preventDefault();
  inlineAssignDragState.update({
    clientX: event.clientX,
    clientY: event.clientY,
    assignmentTarget: updateAssignmentSun(event.clientX, event.clientY),
  });
}

function endInlineAssignDrag(event) {
  const drag = inlineAssignDragState.current();
  if (!drag || (event && !inlineAssignDragState.shouldHandlePointer(event.pointerId))) return;
  event?.preventDefault?.();
  const canceled = event?.type === "pointercancel";
  drag.chip?.classList.remove("assign-dragging");
  const assignmentTarget = event && Number.isFinite(event.clientX) && Number.isFinite(event.clientY)
    ? updateAssignmentSun(event.clientX, event.clientY) || drag.assignmentTarget
    : drag.assignmentTarget;
  const finish = inlineAssignDragState.finish({ cancelled: canceled, assignmentTarget });
  removeAssignmentSun();
  if (!finish.intent.shouldAssign) {
    el.status.textContent = canceled ? "Assignment cancelled" : "Drag the assignment chip into a recipient sector";
    return;
  }
  assignInlineChipToTarget(drag.target, finish.intent.assignmentTarget);
}

function assignInlineChipToTarget(target, assignmentTarget) {
  const chip = target?.assignChip;
  const assignee = assignmentTargetDisplayName(assignmentTarget);
  if (!target?.root?.isConnected || !chip?.isConnected || !assignee) return false;
  chip.dataset.assignee = assignee;
  chip.textContent = `@${assignee}`;
  const noteContent = target.root.classList.contains("note-content") ? htmlToMarkdown(target.root) : null;
  persistEditableLinkTarget(target);
  if (noteContent !== null) {
    const node = findNodeById(target.nodeId);
    const nodeElement = target.root.closest?.("[data-node-id]");
    scheduleRealtimeNoteContentStream(target.nodeId, noteContent);
    flushRealtimeNoteContentStream(target.nodeId);
    const fit = applyNoteTextFit(node, nodeElement, target.root, { grow: true });
    if (fit?.resized) commitLiveNoteSizeIfNeeded(node);
  }
  el.status.textContent = `Assigned to ${assignee}`;
  return true;
}

function persistEditableLinkTarget(target) {
  const root = target?.root;
  const node = findNodeById(target?.nodeId);
  if (!root || !node) return;
  if (root.classList.contains("table-cell")) {
    persistEditableTableCellTarget(target);
  } else if (root.classList.contains("text-content")) {
    normalizeTextElementLineBreaks(root);
    replaceBlockContent(target.nodeId, textElementToMarkdown(root));
    const nodeElement = root.closest?.("[data-node-id]");
    syncLiveTextNodeBounds(node, nodeElement, root);
  } else if (root.classList.contains("frame-content")) {
    replaceBlockContent(target.nodeId, frameContentWithBody(node.content, htmlToMarkdown(root)));
  } else if (root.classList.contains("assign-card-body")) {
    const nextContent = htmlToMarkdown(root);
    replaceBlockContent(target.nodeId, nextContent);
    syncAssignCardElementLayout(node, root.closest?.("[data-node-id]"), nextContent, { keepBottomEdge: true });
    commitAssignCardLayoutInSource(node, nextContent, { keepBottomEdge: true });
  } else {
    replaceBlockContent(target.nodeId, htmlToMarkdown(root));
  }
}

function persistEditableTableCellTarget(target) {
  const cell = target?.root;
  const tableId = target?.nodeId;
  if (!cell || !tableId) return;
  const node = findNodeById(tableId);
  if (!node || node.type !== "table") return;
  const plan = tableCellEditPlan({ tableId, cell, node });
  if (!plan.ok) return;
  cell.dataset.raw = plan.nextValue;
  if (!plan.changed) return;
  applyBoardOperation(plan.operation);
}

function currentTableCellSelection() {
  return tableCellSelectionState.read();
}

function clearTableCellSelection(options = {}) {
  cancelTableCellDwellEdit();
  tableCellSelectionState.clear();
  if (options.render !== false) renderTableCellSelection();
}

function applyTableCellSelectionState(selection, options = {}) {
  if (!selection?.tableId) return false;
  const nextSelection = tableCellSelectionState.apply({
    ...selection,
    cells: tableSelectionCellKeys(selection),
    dragging: Boolean(selection.dragging),
  });
  if (!nextSelection) return false;
  syncBoardSelectionGlobals(boardSelectionState.selectNode(nextSelection.tableId));
  rememberFormulaVariableBindingSelection(nextSelection);
  applySelection();
  refreshInspector({ focusBoard: false });
  updateShapeOverlay();
  if (options.render !== false) renderTableCellSelection();
  if (!nextSelection.dragging) maybeCaptureCommunicationPickTarget();
  syncCommunicationTargetUi();
  return true;
}

function setTableCellSelection(tableId, anchorRow, anchorCol, focusRow = anchorRow, focusCol = anchorCol, options = {}) {
  if (!tableId) return false;
  return applyTableCellSelectionState(
    {
      tableId,
      anchorRow,
      anchorCol,
      focusRow,
      focusCol,
      cells: tableCellRectKeys(anchorRow, anchorCol, focusRow, focusCol),
      dragging: Boolean(options.dragging),
      pointerId: options.pointerId,
    },
    options,
  );
}

function cancelTableCellDwellEdit() {
  const clearPlan = tableDwell.clearActiveCandidate();
  if (clearPlan.previousCandidate?.timer) window.clearTimeout(clearPlan.previousCandidate.timer);
  clearPlan.previousCandidate?.cell?.classList?.remove(clearPlan.previousCandidate.pendingClass || "table-cell-dwell-pending");
}

function updateTableCellDwellPointer(cell, event) {
  tableDwell.updateActiveCandidatePointer(cell, event);
}

function scheduleTableCellDwellEdit(tableId, cell, event) {
  cancelTableCellDwellEdit();
  const candidate = tableDwell.startCandidate({ tableId, cell, event });
  if (!candidate) return;
  cell.classList.add(candidate.pendingClass);
  candidate.timer = window.setTimeout(() => {
    const activeCandidate = tableDwell.readActiveCandidate();
    const hoveredCell = document.elementFromPoint(activeCandidate?.clientX, activeCandidate?.clientY)?.closest?.(".table-cell");
    const selection = currentTableCellSelection();
    const valid = tableDwell.candidateStillValid(activeCandidate, {
      activeEditCell: currentActiveTableCellEdit()?.cell,
      selection,
      selectionCellKeys: tableSelectionCellKeys(selection),
      cellKey: tableCellKey(activeCandidate?.row, activeCandidate?.col),
      hoveredCell,
    });
    if (activeCandidate?.timer !== candidate.timer || !valid) {
      cancelTableCellDwellEdit();
      return;
    }
    cancelTableCellDwellEdit();
    editTableCell(activeCandidate.tableId, activeCandidate.cell, { selectAll: false });
  }, candidate.delayMs);
  tableDwell.setActiveCandidate(candidate);
}

function startTableCellSelection(event, node, cell) {
  if (!node || node.type !== "table" || !cell || event.button !== 0 || isInlineContentEditable(cell)) return false;
  const row = Number(cell.dataset.row);
  const col = Number(cell.dataset.col);
  if (!Number.isFinite(row) || !Number.isFinite(col)) return false;
  cancelTableCellDwellEdit();
  event.preventDefault();
  event.stopPropagation();
  const additive = Boolean(event.ctrlKey || event.metaKey);
  const nextSelection = tableCellSelectionState.start({
    tableId: node.id,
    row,
    col,
    shiftKey: isShiftSelectModifier(event),
    ctrlKey: event.ctrlKey,
    metaKey: event.metaKey,
    dragging: !additive,
    pointerId: event.pointerId,
  });
  if (nextSelection) applyTableCellSelectionState(nextSelection);
  else clearTableCellSelection();
  rememberPendingQuickTableCell(node.id, cell);
  clickSuppressionState.suppress({ nodeClick: true });
  if (!additive) {
    try {
      cell.setPointerCapture?.(event.pointerId);
    } catch {}
  }
  return true;
}

function moveTableCellSelection(event) {
  const selection = currentTableCellSelection();
  if (!selection?.dragging) return;
  const cell = tableCellFromPoint(event.clientX, event.clientY, selection.tableId);
  if (!cell) return;
  const row = Number(cell.dataset.row);
  const col = Number(cell.dataset.col);
  if (!Number.isFinite(row) || !Number.isFinite(col)) return;
  const nextSelection = tableCellSelectionState.updateDrag({ row, col, pointerId: event.pointerId });
  if (!nextSelection) return;
  cancelTableCellDwellEdit();
  rememberFormulaVariableBindingSelection(nextSelection);
  renderTableCellSelection();
}

function endTableCellSelection(event) {
  const selection = currentTableCellSelection();
  if (!selection?.dragging) return;
  const nextSelection = tableCellSelectionState.finishDrag({ pointerId: event?.pointerId });
  if (!nextSelection) return;
  rememberFormulaVariableBindingSelection(nextSelection);
  renderTableCellSelection();
  maybeCaptureCommunicationPickTarget();
  const cells = tableSelectionCellKeys(nextSelection);
  if (cells.length !== 1) return;
  const selected = tableCellCoordsFromKey(cells[0]);
  const cell = document.querySelector(
    `.table-cell[data-node-id="${CSS.escape(nextSelection.tableId)}"][data-row="${selected.row}"][data-col="${selected.col}"]`,
  );
  if (cell) scheduleTableCellDwellEdit(nextSelection.tableId, cell, event);
}

function renderTableCellSelection() {
  document.querySelectorAll(".table-cell.table-cell-selected, .table-cell.table-cell-anchor").forEach((cell) => {
    cell.classList.remove("table-cell-selected", "table-cell-anchor");
  });
  const selection = currentTableCellSelection();
  const range = tableSelectionRange(selection);
  if (!selection || !range) return;
  const selectedCells = tableSelectionCellKeySet(selection);
  document.querySelectorAll(`.table-cell[data-node-id="${CSS.escape(selection.tableId)}"]`).forEach((cell) => {
    const row = Number(cell.dataset.row);
    const col = Number(cell.dataset.col);
    const state = tableSelectionClassState(selection, { row, col, selectedCells });
    cell.classList.toggle("table-cell-selected", state.selected);
    cell.classList.toggle("table-cell-anchor", state.anchor);
  });
}

function selectedTableCellMatrix(selection = currentTableCellSelection()) {
  if (!selection) return null;
  const node = findNodeById(selection.tableId);
  if (!node || node.type !== "table") return null;
  const data = tableDataForNode(node);
  const displayData = tableDisplayDataForNode(node);
  return tableSelectionMatrix({ selection, node, data, displayData });
}

function visualizationKindLabel(recommendation = {}) {
  if (recommendation.kind === "chart") {
    if (recommendation.mode === "function") return "Function graph";
    if (recommendation.mode === "line") return "Line chart";
    if (recommendation.mode === "histogram") return "Histogram";
    return "Bar chart";
  }
  if (recommendation.kind === "waterfall") return "Waterfall";
  if (recommendation.kind === "sankey") return "Sankey";
  if (recommendation.kind === "treemap") return "Treemap";
  return "Chart";
}

function visualizationReasonLabel(recommendation = {}) {
  const kind = recommendation.kind || "chart";
  const mode = recommendation.mode || "";
  if (kind === "waterfall") return "плюсы и минусы сходятся в итог";
  if (kind === "sankey") return "показывает потоки: откуда, куда и сколько";
  if (kind === "treemap") return "сравнивает части внутри общего объема";
  if (kind === "chart" && mode === "line") return "показывает динамику по порядку строк";
  if (kind === "chart" && mode === "histogram") return "показывает распределение чисел";
  if (kind === "chart" && mode === "function") return "строит алгебраическую зависимость";
  return "сравнивает категории и значения";
}

function visualizationDataPrepGuideHtml() {
  return `<div class="context-viz-guide">
    <strong>Для красивого графика</strong>
    <span>Держи короткие подписи, числовые значения без единиц измерения и отдельные строки для плюсов и минусов. Для waterfall используй понятные этапы, а итог добавляй последней строкой.</span>
  </div>`;
}

function tableVisualizationDatasetForContext(target = {}) {
  const node = target.node?.type === "table" ? target.node : findNodeById(target.tableId);
  if (!node || node.type !== "table") return null;
  const selection = selectedTableCellMatrix();
  const useSelection = selection?.node?.id === node.id && selection.selectedCellCount > 1;
  const sourceRows = useSelection ? selection.rows : tableDataForNode(node);
  const rows = useSelection ? selection.displayRows : tableDisplayDataForNode(node);
  const content = serializeTableData(rows);
  if (!content.trim()) return null;
  const sourceRange = useSelection
    ? LiveVisualizationSourceModule.sourceRangeFromSelectionRange(selection.range, { cellAddress })
    : "";
  const functionGraph = useSelection ? functionGraphSelectionConfig(selection) : null;
  const recommendations = completeVisualizationRecommendations(VisualizationRenderer.recommendVisualizations(content));
  if (functionGraph) {
    recommendations.unshift({
      kind: "chart",
      mode: "function",
      score: 96,
      reason: "function expression selection",
      ...functionGraph,
    });
  }
  return {
    node,
    rows,
    sourceRows,
    content,
    dataMode: "derived-display",
    sourceLabel: useSelection ? "selection" : "table",
    sourceRange,
    recommendations: recommendations.slice(0, 6),
  };
}

function functionGraphSelectionConfig(selection = {}) {
  if (!selection || Number(selection.selectedCellCount || 0) < 2) return null;
  const rawRows = Array.isArray(selection.rows) ? selection.rows : [];
  const displayRows = Array.isArray(selection.displayRows) ? selection.displayRows : [];
  const expression = [...rawRows, ...displayRows]
    .flat()
    .map(functionGraphExpressionFromCell)
    .find(Boolean);
  if (!expression) return null;
  const domain = functionGraphLabeledPair([rawRows, displayRows], ["domain", "x", "xrange", "xaxis"]);
  const range = functionGraphLabeledPair([rawRows, displayRows], ["range", "y", "yrange", "yaxis"]);
  return {
    expr: expression,
    ...(domain ? { domain } : {}),
    ...(range ? { range } : {}),
  };
}

function functionGraphExpressionFromCell(value) {
  let text = String(value || "").trim();
  if (!text) return "";
  text = text.replace(/^(?:expr|expression|function)\s*[:=]\s*/i, "").trim();
  if (/^(?:y\s*=|f\s*\(\s*x\s*\)\s*=).+/i.test(text)) return text;
  const lower = text.toLowerCase();
  if (!/\bx\b/.test(lower)) return "";
  if (!/(?:[\^*/()+-]|\bsin\b|\bcos\b|\btan\b|\bsqrt\b|\blog\b|\bln\b|\bexp\b|\babs\b)/.test(lower)) return "";
  if (/[^0-9a-z_+\-*/^().,\s]/i.test(text)) return "";
  return text;
}

function functionGraphLabeledPair(rowGroups, labels) {
  for (const rows of rowGroups) {
    for (const row of rows) {
      const label = functionGraphLabelKey(row?.[0]);
      if (!labels.includes(label)) continue;
      const pair = functionGraphNumberPair(row.slice(1).join(","));
      if (pair) return pair;
    }
  }
  return "";
}

function functionGraphLabelKey(value) {
  return String(value || "").trim().toLowerCase().replace(/[^a-z]/g, "");
}

function functionGraphNumberPair(value) {
  const numbers = (String(value || "").match(/-?\d+(?:\.\d+)?/g) || [])
    .map((item) => Number(item))
    .filter(Number.isFinite);
  if (numbers.length < 2 || numbers[0] === numbers[1]) return "";
  return `${Math.min(numbers[0], numbers[1])},${Math.max(numbers[0], numbers[1])}`;
}

function completeVisualizationRecommendations(recommendations = []) {
  const baseline = [
    { kind: "chart", mode: "bar", score: 55, reason: "table values" },
    { kind: "chart", mode: "line", score: 44, reason: "trend candidate" },
    { kind: "chart", mode: "histogram", score: 38, reason: "distribution candidate" },
    { kind: "waterfall", score: 42, reason: "cumulative bridge" },
    { kind: "treemap", score: 36, reason: "part-to-whole" },
    { kind: "sankey", score: 30, reason: "flow candidate" },
  ];
  const byKey = new Map();
  [...recommendations, ...baseline].forEach((item) => {
    const key = `${item.kind || "chart"}:${item.mode || ""}`;
    const existing = byKey.get(key);
    if (!existing || Number(item.score || 0) > Number(existing.score || 0)) byKey.set(key, item);
  });
  return [...byKey.values()].sort((a, b) => Number(b.score || 0) - Number(a.score || 0));
}

function visualizationRecommendationPreviewHtml(recommendation, content, index) {
  const title = visualizationKindLabel(recommendation);
  const previewNode = {
    id: `viz-preview-${index}`,
    type: "viz",
    kind: recommendation.kind || "chart",
    mode: recommendation.mode || "bar",
    title,
    expr: recommendation.expr || "",
    domain: recommendation.domain || "",
    range: recommendation.range || "",
    content,
  };
  return VisualizationRenderer.renderVisualizationHtml(previewNode);
}

function copySelectedTableCells() {
  const selection = selectedTableCellMatrix();
  if (!selection) return false;
  writeTableClipboard(selection.rows);
  const cellCount = selection.selectedCellCount || selection.rows.reduce((sum, row) => sum + row.length, 0);
  el.status.textContent = `Copied ${cellCount} table cell${cellCount === 1 ? "" : "s"}`;
  return true;
}

function writeTableClipboard(matrix) {
  const text = tableMatrixToTsv(matrix);
  const html = tableMatrixToHtml(matrix);
  try {
    if (navigator.clipboard?.write && typeof ClipboardItem !== "undefined" && typeof Blob !== "undefined") {
      const item = new ClipboardItem({
        "text/plain": new Blob([text], { type: "text/plain" }),
        "text/html": new Blob([html], { type: "text/html" }),
      });
      navigator.clipboard.write([item]).catch(() => writeSystemClipboard(text));
      return;
    }
  } catch {}
  writeSystemClipboard(text);
}

function pasteTextIntoSelectedTable(text) {
  return pasteClipboardPayloadIntoSelectedTable({ plainText: text });
}

function pasteClipboardPayloadIntoSelectedTable(payload = {}) {
  const selection = currentTableCellSelection();
  if (!selection) return false;
  const matrix = parseClipboardTablePayload(payload);
  const node = findNodeById(selection.tableId);
  if (!matrix || !node || node.type !== "table") return false;
  const target = tableSelectionPasteTarget(selection, matrix);
  if (!target) return false;
  let pasteResult = null;
  const changed = updateTableStructure(node, (data, meta) => {
    pasteResult = tablePaste.applyPaste(data, target, matrix, meta);
    return pasteResult?.mutation || { changed: false, reason: "missing-paste-result" };
  });
  if (changed && pasteResult?.selection) {
    setTableCellSelection(
      node.id,
      pasteResult.selection.startRow,
      pasteResult.selection.startCol,
      pasteResult.selection.endRow,
      pasteResult.selection.endCol,
    );
  }
  if (pasteResult?.status) el.status.textContent = pasteResult.status;
  return true;
}

function createLinkElement(label, url) {
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  anchor.textContent = label || url;
  return anchor;
}

function applyEditableLink(target, label, url) {
  const root = target.root;
  if (!root?.isConnected) return false;
  root.focus({ preventScroll: true });
  if (target.anchor) {
    target.anchor.textContent = label || url;
    target.anchor.setAttribute("href", url);
    target.anchor.setAttribute("target", "_blank");
    target.anchor.setAttribute("rel", "noopener noreferrer");
    persistEditableLinkTarget(target);
    return true;
  }
  const selection = window.getSelection();
  const range = target.range?.cloneRange();
  if (!range) return false;
  selection.removeAllRanges();
  selection.addRange(range);
  const anchor = createLinkElement(label || range.toString() || url, url);
  range.deleteContents();
  range.insertNode(anchor);
  const after = document.createRange();
  after.setStartAfter(anchor);
  after.collapse(true);
  selection.removeAllRanges();
  selection.addRange(after);
  persistEditableLinkTarget(target);
  return true;
}

function removeEditableLink(target) {
  if (!target?.anchor) return;
  const root = target.root;
  const text = document.createTextNode(target.anchor.textContent || "");
  target.anchor.replaceWith(text);
  persistEditableLinkTarget(target);
  root.focus({ preventScroll: true });
}

function applyObjectLink(target, url) {
  const node = findNodeById(target.nodeId);
  if (!node) return false;
  const op = applyBoardOperation({
    type: "object.update",
    objectId: target.nodeId,
    previous: { link: node.link || "" },
    props: { link: url },
    quoted: ["link"],
  });
  renderAfterBoardOperation(op);
  selectNode(target.nodeId, { focusBoard: false });
  return true;
}

function saveLinkDialog() {
  const target = objectDialogState.linkTarget();
  if (!target) return;
  const url = safeLinkUrl(el.linkUrlInput?.value || "");
  if (!url) {
    if (el.linkPreview) el.linkPreview.innerHTML = `<span class="link-preview-empty">Enter a safe link</span>`;
    el.status.textContent = "Enter a safe link";
    return;
  }
  let saved = false;
  if (target.type === "object") {
    saved = applyObjectLink(target, url);
  } else {
    saved = applyEditableLink(target, el.linkTextInput?.value?.trim() || target.label || url, url);
  }
  if (!saved) {
    if (el.linkPreview) el.linkPreview.innerHTML = `<span class="link-preview-empty">Could not insert this link. Keep the text editor open and try again.</span>`;
    el.status.textContent = "Link was not inserted";
    return;
  }
  closeLinkDialog({ restoreFocus: target.type !== "object" });
  el.status.textContent = "Link inserted";
}

function removeLinkDialog() {
  const target = objectDialogState.linkTarget();
  if (!target) return;
  if (target.type === "object") {
    applyObjectLink(target, "");
  } else {
    removeEditableLink(target);
  }
  closeLinkDialog({ restoreFocus: target.type !== "object" });
  el.status.textContent = "Link removed";
}

function handleContextMenuAction(action) {
  const target = boardContextMenuState.read();
  if (!target) return;
  const tableId = target.node?.id || target.tableId;
  closeContextMenu();
  if (String(action || "").startsWith("create-viz-recommendation:")) {
    const index = Number(String(action).split(":")[1]) || 0;
    addVisualizationFromTableSelection(target, index);
  } else if (action === "edit-cell" && target.kind === "cell") editTableCell(tableId, target.cell);
  else if (action === "show-cell-links" && target.kind === "cell") showFormulaLinksForCell(tableId, target.cell?.dataset?.address);
  else if (action === "show-table-links" && tableId) showFormulaLinksForTable(tableId);
  else if (action === "show-all-links") showAllFormulaLinks();
  else if (action === "hide-links") setFormulaLinksVisible(false);
  else if (action === "toggle-editorial-grid") toggleEditorialGrid();
  else if (action === "table-titled") setSelectedTableView("titled");
  else if (action === "table-plain") setSelectedTableView("plain");
  else if (action === "add-row") addTableRow();
  else if (action === "add-col") addTableColumn();
  else if (action === "remove-row") removeTableRow();
  else if (action === "remove-col") removeTableColumn();
  else if (action === "create-wheel-here") openCreateWheelAt(target.clientX, target.clientY, { mode: "menu" });
  else if (action === "add-note-here") addNote({ point: target.worldPoint });
  else if (action === "add-viz-here") addVisualization({ point: target.worldPoint });
  else if (action === "add-frame-here") addFrame({ point: target.worldPoint });
  else if (action === "insert-assignment") openAssignDialogForContextTarget(target);
  else if (action === "edit-link") openLinkDialog(objectLinkTargetForNode(target.node?.id) || currentObjectLinkTarget());
  else if (action === "enter-crop" && target.node?.type === "media") enterCropMode(target.node.id);
  else if (action === "reset-crop" && target.node?.type === "media") resetMediaCrop(target.node.id);
  else if (action === "copy") copySelection();
  else if (action === "duplicate") duplicateSelection();
  else if (action === "delete") deleteSelection();
}

function rememberPendingQuickTableCell(tableId, cell) {
  tableCellEditSession.rememberPendingQuickTableCell({ tableId, cell });
}

function consumePendingQuickTableCell(event, boardEditingAllowed) {
  const quickEditPlan = tableCellEditSession.consumePendingQuickTableCell({
    event,
    boardEditingAllowed,
    isTableSelected: (tableId) => selectedIds.has(tableId),
  });
  if (!quickEditPlan.ok) return false;
  if (quickEditPlan.preventDefault) event.preventDefault();
  if (quickEditPlan.stopPropagation) event.stopPropagation();
  editTableCell(quickEditPlan.tableId, quickEditPlan.cell, { initialText: quickEditPlan.initialText });
  return true;
}

function openAssignDialogForContextTarget(target) {
  if (!target) return false;
  if (target.kind === "cell" && target.cell) {
    editTableCell(target.node?.id || target.tableId, target.cell, { selectAll: false });
    requestAnimationFrame(() => openAssignDialog(currentEditableAssignTarget()));
    return true;
  }
  const node = target.node;
  if (!node || !["note", "frame", "text", "assign"].includes(node.type)) return false;
  const nodeElement = document.querySelector(`[data-node-id="${CSS.escape(node.id)}"]`);
  const content = nodeElement?.querySelector?.(".note-content, .frame-content, .text-content, .assign-card-body");
  if (!content) return false;
  content.setAttribute("contenteditable", "true");
  setEditableContentEnd(content);
  requestAnimationFrame(() => openAssignDialog(currentEditableAssignTarget()));
  return true;
}

function editTableCell(tableId, cell, options = {}) {
  cancelTableCellDwellEdit();
  const node = scene?.nodes.find((item) => item.id === tableId);
  const startPlan = tableCellEditSession.startCellEdit({ tableId, cell, node, options });
  if (!startPlan.ok) return;
  if (isLockedByOther(startPlan.tableId)) {
    el.status.textContent = `Locked by ${lockInfo(startPlan.tableId)?.name || "someone"}`;
    return;
  }
  acquireEditLock(startPlan.lockId);
  cell.dataset.original = startPlan.originalText;
  cell.textContent = startPlan.nextText;
  cell.setAttribute("contenteditable", "true");
  cell.classList.add("editing");
  setActiveTableCellEdit(startPlan.activeEdit);
  setFormulaHelpDismissed(false);
  cell.focus();
  if (startPlan.selectionMode === "caret") setEditableTextCaret(cell, startPlan.caretOffset);
  else selectElementText(cell);
  refreshFormulaReferenceMode();

  const commit = () => commitTableCell(startPlan.tableId, cell);
  cell.addEventListener("input", () => {
    applyRichMarkdownShortcut(cell);
    updateBoardLinkSuggestions(cell);
    refreshFormulaReferenceMode();
    syncRangeValuePopover();
  });
  cell.addEventListener("pointerover", handleFormulaTokenPointerOver);
  cell.addEventListener("pointermove", handleFormulaTokenPointerMove);
  cell.addEventListener("pointerout", handleFormulaTokenPointerOut);
  cell.addEventListener("pointerleave", clearFormulaReferenceHighlights);
  cell.addEventListener("mouseover", handleFormulaTokenPointerOver);
  cell.addEventListener("mousemove", handleFormulaTokenPointerMove);
  cell.addEventListener("mouseout", handleFormulaTokenPointerOut);
  cell.addEventListener("mouseleave", clearFormulaReferenceHighlights);
  cell.addEventListener("blur", (event) => {
    if (shouldKeepInlineEditForLinkDialog(event, cell)) return;
    if (shouldKeepInlineEditForRangePopover(event)) return;
    closeBoardLinkSuggestions();
    commit();
  });
  cell.addEventListener("keydown", (event) => {
    if (handleBoardLinkSuggestionKeydown(event)) return;
    if (handleFormulaHelpKeydown(event)) return;
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      commit();
    }
    if (event.key === "Escape") {
      event.preventDefault();
      const cancelPlan = tableCellEditSession.cancelCellEdit({
        tableId: startPlan.tableId,
        cell,
        activeEdit: currentActiveTableCellEdit(),
      });
      if (cancelPlan.ok) {
        cell.textContent = cancelPlan.restoreText;
        if (cancelPlan.clearEditable) {
          cell.removeAttribute("contenteditable");
          cell.classList.remove("editing");
        }
        endActiveTableCellEdit(cell);
        if (cancelPlan.releaseLockId) releaseEditLock(cancelPlan.releaseLockId);
        if (cancelPlan.selectTableId) selectNode(cancelPlan.selectTableId);
      }
      cell.blur();
    }
  });
}

function commitTableCell(tableId, cell) {
  if (!isInlineContentEditable(cell)) return;
  const node = scene?.nodes.find((item) => item.id === tableId);
  if (!node) return;
  const plan = tableCellEditPlan({ tableId, cell, node });
  const finishPlan = tableCellEditSession.finishCellEdit({ tableId, cell, node, editPlan: plan });
  if (!finishPlan.ok) return;
  if (finishPlan.clearEditable) {
    cell.removeAttribute("contenteditable");
    cell.classList.remove("editing");
  }
  endActiveTableCellEdit(cell);
  if (finishPlan.renderOnly) {
    render({ fit: false });
    selectNode(finishPlan.selectTableId);
    releaseEditLock(finishPlan.releaseLockId);
    return;
  }
  const op = applyBoardOperation(finishPlan.operation);
  renderAfterBoardOperation(op);
  selectNode(finishPlan.selectTableId);
  releaseEditLock(finishPlan.releaseLockId);
}

function selectElementText(element) {
  const range = document.createRange();
  range.selectNodeContents(element);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

function setEditableContentEnd(element) {
  if (!element) return;
  element.focus({ preventScroll: true });
  const line = element.querySelector?.(".text-line:last-child");
  const range = document.createRange();
  range.selectNodeContents(line || element);
  range.collapse(false);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

function htmlToMarkdown(root) {
  return contentRenderer.htmlToMarkdown(root);
}

function nodeToMarkdown(node) {
  return contentRenderer.nodeToMarkdown(node);
}

function taskElementToMarkdown(element, listPrefix = false) {
  return contentRenderer.taskElementToMarkdown(element, listPrefix);
}

function inlineHtmlToMarkdown(root) {
  return contentRenderer.inlineHtmlToMarkdown(root);
}

function inlineMarkdown(text) {
  return contentRenderer.inlineMarkdown(text);
}

window.addEventListener("tomc:katex-ready", () => {
  if (scene) render({ fit: false });
});

function fitToView() {
  if (!scene) return;
  const rect = el.viewport.getBoundingClientRect();
  view = viewportState.fitToBounds({
    viewportWidth: rect.width,
    viewportHeight: rect.height,
    bounds: scene.bounds,
  });
  applyView();
}

function applyView() {
  el.world.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.scale})`;
  updateGridAndZoomUi();
  schedulePdfReaderRendersForScale();
  scheduleOverlayRefresh();
  if (!window.__renderingCollaborators) renderCollaborators();
}

function updateGridAndZoomUi() {
  const percent = Math.round(view.scale * 100);
  if (el.zoomValue) el.zoomValue.textContent = `${percent}%`;
  if (!el.viewport) return;
  const baseWorldStep = gridWorldStepForScale(view.scale);
  const rawMinorPx = baseWorldStep * view.scale;
  const minorPx = snapScreenLength(rawMinorPx);
  const majorPx = minorPx * GRID_MAJOR_EVERY;
  const offsetX = snapScreenModulo(view.x, minorPx);
  const offsetY = snapScreenModulo(view.y, minorPx);
  const majorOffsetX = snapScreenModulo(view.x, majorPx);
  const majorOffsetY = snapScreenModulo(view.y, majorPx);
  const gridFade = clampValue((rawMinorPx - GRID_MINOR_FADE_IN_PX) / (GRID_MINOR_FULL_PX - GRID_MINOR_FADE_IN_PX), 0, 1);
  const minorOpacity = GRID_MINOR_MIN_OPACITY + (GRID_MINOR_MAX_OPACITY - GRID_MINOR_MIN_OPACITY) * gridFade;
  const majorOpacity = GRID_MAJOR_MIN_OPACITY + (GRID_MAJOR_MAX_OPACITY - GRID_MAJOR_MIN_OPACITY) * gridFade;
  el.viewport.style.setProperty("--grid-size", `${minorPx}px`);
  el.viewport.style.setProperty("--grid-major-size", `${majorPx}px`);
  el.viewport.style.setProperty("--grid-offset-x", `${offsetX}px`);
  el.viewport.style.setProperty("--grid-offset-y", `${offsetY}px`);
  el.viewport.style.setProperty("--grid-major-offset-x", `${majorOffsetX}px`);
  el.viewport.style.setProperty("--grid-major-offset-y", `${majorOffsetY}px`);
  el.viewport.style.setProperty("--grid-minor-opacity", `${Math.round(minorOpacity * 100)}%`);
  el.viewport.style.setProperty("--grid-major-opacity", `${Math.round(majorOpacity * 100)}%`);
  updateEditorialGridLayer({ majorPx, gridFade });
}

function gridWorldStepForScale(scale) {
  const rawWorldStep = GRID_TARGET_SCREEN_STEP / Math.max(0.01, Number(scale) || 1);
  const power = 10 ** Math.floor(Math.log10(rawWorldStep));
  const normalized = rawWorldStep / power;
  const multiplier = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return multiplier * power;
}

function devicePixelRatioSafe() {
  return Math.max(1, Math.min(4, Number(window.devicePixelRatio || 1)));
}

function snapScreenCoord(value) {
  const ratio = devicePixelRatioSafe();
  return Math.round((Number(value) || 0) * ratio) / ratio;
}

function snapScreenLength(value) {
  return Math.max(1, snapScreenCoord(value));
}

function snapScreenModulo(value, base) {
  const safeBase = Math.max(0.0001, Number(base) || 1);
  const snapped = snapScreenCoord(modulo(value, safeBase));
  return snapped >= safeBase ? 0 : snapped;
}

function modulo(value, base) {
  const safeBase = Math.max(0.0001, Number(base) || 1);
  return ((Number(value) || 0) % safeBase + safeBase) % safeBase;
}

function editorialGridEnabled() {
  return boardMetaBool(scene?.meta?.editorialGrid);
}

function boardMetaBool(value) {
  return /^(1|true|yes|on)$/i.test(String(value || "").trim());
}

function editorialGridSeed() {
  const numeric = Number(scene?.meta?.editorialGridSeed);
  if (Number.isFinite(numeric) && numeric > 0) return Math.floor(numeric);
  return stablePositiveHash(`${currentProjectId || "local"}:${initialSource || el.source?.value || ""}`);
}

function randomEditorialGridSeed() {
  return Math.floor(100000 + Math.random() * 900000);
}

function stablePositiveHash(value) {
  let hash = 2166136261;
  String(value || "").split("").forEach((char) => {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  });
  return (hash >>> 0) || 1;
}

function seededRandom(seed) {
  let state = Number(seed) >>> 0;
  return () => {
    state += 0x6D2B79F5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function editorialChunkSeed(seed, tileX, tileY) {
  return stablePositiveHash(`${seed}:${tileX}:${tileY}:editorial-tile-v2`);
}

function editorialGridPattern(seed, tile) {
  const key = `${seed}:${tile.tileX}:${tile.tileY}`;
  return editorialGridState.pattern(key, () => {
    const random = seededRandom(editorialChunkSeed(seed, tile.tileX, tile.tileY));
    const segments = [];
    subdivideEditorialRect(
      {
        x: tile.x,
        y: tile.y,
        width: EDITORIAL_GRID_TILE_CELLS,
        height: EDITORIAL_GRID_TILE_CELLS,
      },
      0,
      random,
      segments,
      { force: false },
    );
    if (segments.length < EDITORIAL_GRID_MIN_TILE_LINES) {
      segments.length = 0;
      subdivideEditorialRect(
        {
          x: tile.x,
          y: tile.y,
          width: EDITORIAL_GRID_TILE_CELLS,
          height: EDITORIAL_GRID_TILE_CELLS,
        },
        0,
        random,
        segments,
        { force: true },
      );
    }
    return { key, seed, segments };
  });
}

function editorialGridTilesForViewport(width, height) {
  const cellPx = editorialGridCellPx();
  const minCellX = Math.floor((0 - view.x) / cellPx) - EDITORIAL_GRID_VIEW_PADDING_CELLS;
  const maxCellX = Math.ceil((width - view.x) / cellPx) + EDITORIAL_GRID_VIEW_PADDING_CELLS;
  const minCellY = Math.floor((0 - view.y) / cellPx) - EDITORIAL_GRID_VIEW_PADDING_CELLS;
  const maxCellY = Math.ceil((height - view.y) / cellPx) + EDITORIAL_GRID_VIEW_PADDING_CELLS;
  const startTileX = Math.floor(minCellX / EDITORIAL_GRID_TILE_CELLS);
  const endTileX = Math.floor(maxCellX / EDITORIAL_GRID_TILE_CELLS);
  const startTileY = Math.floor(minCellY / EDITORIAL_GRID_TILE_CELLS);
  const endTileY = Math.floor(maxCellY / EDITORIAL_GRID_TILE_CELLS);
  const tiles = [];
  for (let tileY = startTileY; tileY <= endTileY; tileY += 1) {
    for (let tileX = startTileX; tileX <= endTileX; tileX += 1) {
      tiles.push({
        tileX,
        tileY,
        x: tileX * EDITORIAL_GRID_TILE_CELLS,
        y: tileY * EDITORIAL_GRID_TILE_CELLS,
      });
    }
  }
  return tiles;
}

function editorialGridCellPx() {
  return Math.max(1, EDITORIAL_GRID_WORLD_CELL * Math.max(0.01, view.scale));
}

function subdivideEditorialRect(rect, depth, random, segments, options = {}) {
  const canSplitVertical = rect.width >= 2;
  const canSplitHorizontal = rect.height >= 2;
  if ((!canSplitVertical && !canSplitHorizontal) || depth >= EDITORIAL_GRID_MAX_DEPTH) return;
  const longSide = Math.max(rect.width, rect.height);
  const area = Math.max(1, rect.width * rect.height);
  const mustKeepDividing = options.force || depth < 4 || longSide > 6 || area > 32;
  if (!mustKeepDividing && depth > 3 && random() < 0.16 + depth * 0.055) return;

  const aspect = rect.width / Math.max(1, rect.height);
  const splitVertical = canSplitVertical && (!canSplitHorizontal || aspect > 1.2 || (aspect > 0.76 && random() > 0.5));
  const length = splitVertical ? rect.width : rect.height;
  const minInset = 1;
  const maxInset = length - 1;
  if (maxInset <= minInset) return;
  const ratio = editorialSplitRatio(random);
  const offset = Math.max(minInset, Math.min(maxInset, Math.round(length * ratio)));

  if (splitVertical) {
    const x = rect.x + offset;
    segments.push({
      x1: x,
      y1: rect.y,
      x2: x,
      y2: rect.y + rect.height,
      level: depth,
    });
    subdivideEditorialRect({ x: rect.x, y: rect.y, width: offset, height: rect.height }, depth + 1, random, segments, options);
    subdivideEditorialRect({ x, y: rect.y, width: rect.width - offset, height: rect.height }, depth + 1, random, segments, options);
  } else {
    const y = rect.y + offset;
    segments.push({
      x1: rect.x,
      y1: y,
      x2: rect.x + rect.width,
      y2: y,
      level: depth,
    });
    subdivideEditorialRect({ x: rect.x, y: rect.y, width: rect.width, height: offset }, depth + 1, random, segments, options);
    subdivideEditorialRect({ x: rect.x, y, width: rect.width, height: rect.height - offset }, depth + 1, random, segments, options);
  }
}

function editorialSplitRatio(random) {
  const anchors = [0.25, 0.333, 0.382, 0.5, 0.618, 0.667, 0.75];
  const base = anchors[Math.floor(random() * anchors.length)] || 0.5;
  return clampValue(base + (random() - 0.5) * 0.12, 0.18, 0.82);
}

function clearEditorialGridLayer() {
  editorialGridState.clearRenderKey();
  if (!el.editorialGridLayer) return;
  el.editorialGridLayer.setAttribute("hidden", "");
  el.editorialGridLayer.innerHTML = "";
  syncEditorialGridUi(false);
}

function updateEditorialGridLayer({ majorPx, gridFade }) {
  const enabled = editorialGridEnabled();
  syncEditorialGridUi(enabled);
  if (!el.editorialGridLayer) return;
  if (!enabled || !scene) {
    clearEditorialGridLayer();
    return;
  }
  const rect = el.viewport.getBoundingClientRect();
  const width = Math.max(1, Math.round(rect.width));
  const height = Math.max(1, Math.round(rect.height));
  const seed = editorialGridSeed();
  const cellPx = editorialGridCellPx();
  const fade = 1;
  const key = [
    seed,
    width,
    height,
    roundFloat(view.x, 2),
    roundFloat(view.y, 2),
    roundFloat(view.scale, 4),
    roundFloat(cellPx, 2),
    document.documentElement.dataset.boardTheme || "architect",
  ].join(":");
  if (!editorialGridState.shouldRender(key)) return;

  const margin = cellPx * 2;
  const lineCandidates = [];
  editorialGridTilesForViewport(width, height).forEach((tile) => {
    const pattern = editorialGridPattern(seed, tile);
    pattern.segments.forEach((segment) => {
      const x1 = snapScreenCoord(view.x + segment.x1 * cellPx);
      const y1 = snapScreenCoord(view.y + segment.y1 * cellPx);
      const x2 = snapScreenCoord(view.x + segment.x2 * cellPx);
      const y2 = snapScreenCoord(view.y + segment.y2 * cellPx);
      if (Math.max(x1, x2) < -margin || Math.min(x1, x2) > width + margin) return;
      if (Math.max(y1, y2) < -margin || Math.min(y1, y2) > height + margin) return;
      const level = segment.level <= 1 ? 3 : segment.level <= 4 ? 2 : 1;
      lineCandidates.push({ x1, y1, x2, y2, level });
    });
  });
  if (lineCandidates.length < 2) {
    const fallbackX = snapScreenCoord(view.x + Math.round((width / 2 - view.x) / cellPx) * cellPx);
    const fallbackY = snapScreenCoord(view.y + Math.round((height / 2 - view.y) / cellPx) * cellPx);
    appendEditorialViewportLine(lineCandidates, "v", fallbackX, 3, width, height);
    appendEditorialViewportLine(lineCandidates, "h", fallbackY, 2, width, height);
  }
  const lines = compactEditorialLines(lineCandidates, majorPx / GRID_MAJOR_EVERY).map(editorialLineSvg);

  el.editorialGridLayer.setAttribute("viewBox", `0 0 ${width} ${height}`);
  el.editorialGridLayer.setAttribute("width", String(width));
  el.editorialGridLayer.setAttribute("height", String(height));
  el.editorialGridLayer.style.setProperty("--editorial-grid-fade", String(fade));
  el.editorialGridLayer.innerHTML = lines.join("");
  el.editorialGridLayer.removeAttribute("hidden");
  editorialGridState.markRendered(key);
}

function compactEditorialLines(lines, minorPx) {
  const gridPx = Math.max(1, Number(minorPx) || 1);
  const gridOffsetX = snapScreenModulo(view.x, gridPx);
  const gridOffsetY = snapScreenModulo(view.y, gridPx);
  const prepared = [];
  lines.forEach((line) => {
    const vertical = Math.abs(line.x1 - line.x2) <= Math.abs(line.y1 - line.y2);
    const start = snapScreenCoord(Math.min(vertical ? line.y1 : line.x1, vertical ? line.y2 : line.x2));
    const end = snapScreenCoord(Math.max(vertical ? line.y1 : line.x1, vertical ? line.y2 : line.x2));
    if (end - start < 1) return;
    const axis = snapEditorialAxisCoord(
      vertical ? line.x1 : line.y1,
      gridPx,
      vertical ? gridOffsetX : gridOffsetY,
    );
    prepared.push({
      orientation: vertical ? "v" : "h",
      axis,
      start,
      end,
      level: line.level,
    });
  });
  prepared.sort((a, b) =>
    a.orientation.localeCompare(b.orientation) ||
    a.axis - b.axis ||
    a.start - b.start ||
    a.end - b.end
  );
  const merged = [];
  prepared.forEach((line) => {
    const match = findMergeableEditorialLine(merged, line);
    if (!match) {
      merged.push({ ...line });
      return;
    }
    const lineWinsAxis = line.level > match.level;
    match.axis = lineWinsAxis ? line.axis : match.axis;
    match.start = Math.min(match.start, line.start);
    match.end = Math.max(match.end, line.end);
    match.level = Math.max(match.level, line.level);
  });
  return merged;
}

function findMergeableEditorialLine(lines, line) {
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const candidate = lines[index];
    if (candidate.orientation !== line.orientation) continue;
    const axisGap = Math.abs(candidate.axis - line.axis);
    if (axisGap > EDITORIAL_GRID_DUPLICATE_TOLERANCE_PX) {
      if (candidate.axis < line.axis - EDITORIAL_GRID_DUPLICATE_TOLERANCE_PX) break;
      continue;
    }
    const overlap = Math.min(candidate.end, line.end) - Math.max(candidate.start, line.start);
    const intervalGap = Math.max(candidate.start, line.start) - Math.min(candidate.end, line.end);
    if (overlap >= -0.5 || intervalGap <= 0.75) return candidate;
  }
  return null;
}

function snapEditorialAxisCoord(value, gridPx, gridOffset) {
  const snapped = snapScreenCoord(value);
  const gridIndex = Math.round((snapped - gridOffset) / gridPx);
  const gridCoord = snapScreenCoord(gridOffset + gridIndex * gridPx);
  const coord = Math.abs(snapped - gridCoord) <= EDITORIAL_GRID_BASE_SNAP_TOLERANCE_PX
    ? gridCoord
    : snapped;
  return snapEditorialStrokeCoord(coord);
}

function snapEditorialStrokeCoord(value) {
  const ratio = devicePixelRatioSafe();
  return (Math.round((Number(value) || 0) * ratio) + 0.5) / ratio;
}

function editorialLineSvg(line) {
  if (line.orientation === "v") {
    const coords = `x1="${formatScreenCoord(line.axis)}" y1="${formatScreenCoord(line.start)}" x2="${formatScreenCoord(line.axis)}" y2="${formatScreenCoord(line.end)}"`;
    return `<line class="editorial-structure-line level-${line.level}" ${coords} vector-effect="non-scaling-stroke"></line>`;
  }
  const coords = `x1="${formatScreenCoord(line.start)}" y1="${formatScreenCoord(line.axis)}" x2="${formatScreenCoord(line.end)}" y2="${formatScreenCoord(line.axis)}"`;
  return `<line class="editorial-structure-line level-${line.level}" ${coords} vector-effect="non-scaling-stroke"></line>`;
}

function appendEditorialViewportLine(lines, orientation, coord, level, width, height) {
  const value = snapScreenCoord(coord);
  const edgePadding = Math.min(48, Math.max(10, Math.min(width, height) * 0.04));
  if (orientation === "v" && (value < edgePadding || value > width - edgePadding)) return;
  if (orientation === "h" && (value < edgePadding || value > height - edgePadding)) return;
  if (orientation === "v") {
    lines.push({ x1: value, y1: 0, x2: value, y2: height, level });
    return;
  }
  lines.push({ x1: 0, y1: value, x2: width, y2: value, level });
}

function syncEditorialGridUi(enabled = editorialGridEnabled()) {
  el.viewport?.classList.toggle("editorial-grid-active", Boolean(enabled));
  el.editorialGridBtn?.classList.toggle("active", Boolean(enabled));
  el.editorialGridBtn?.setAttribute("aria-pressed", enabled ? "true" : "false");
}

function toggleEditorialGrid() {
  const enabled = editorialGridEnabled();
  setEditorialGridEnabled(!enabled);
}

function setEditorialGridEnabled(nextEnabled) {
  if (!scene) render({ fit: false });
  const seed = Number(scene?.meta?.editorialGridSeed) > 0 ? scene.meta.editorialGridSeed : randomEditorialGridSeed();
  setBoardMetaValues({
    editorialGrid: nextEnabled ? "true" : "false",
    editorialGridSeed: seed,
  });
  render({ fit: false });
  el.status.textContent = nextEnabled ? "Procedural grid shown" : "Procedural grid hidden";
  syncTomcMenu();
  focusViewportForShortcuts();
}

function setBoardMetaValues(updates) {
  if (!el.source) return;
  const source = el.source.value.replace(/\r\n/g, "\n");
  const fm = source.match(/^---\n([\s\S]*?)\n---\n?/);
  let lines = fm ? fm[1].split("\n") : [];
  Object.entries(updates).forEach(([key, value]) => {
    const re = new RegExp(`^${escapeRegExp(key)}\\s*:`);
    let found = false;
    lines = lines.map((line) => {
      if (!re.test(line)) return line;
      found = true;
      return value === null || value === undefined ? "" : `${key}: ${value}`;
    }).filter((line) => line.trim());
    if (!found && value !== null && value !== undefined) lines.push(`${key}: ${value}`);
  });
  const nextFrontmatter = `---\n${lines.join("\n")}\n---\n`;
  const body = fm ? source.slice(fm[0].length) : `\n${source}`;
  const nextSource = `${nextFrontmatter}${body}`;
  if (nextSource === source) return;
  recordHistory();
  setSourceValue(nextSource);
}

function refreshBoardOverlays() {
  updateShapeOverlay();
  updateCropOverlay();
  updateConnectorOverlay();
}

function scheduleOverlayRefresh() {
  overlayRefreshState.schedule(() => refreshBoardOverlays());
}

function zoomAtClient(clientX, clientY, factor) {
  const rect = el.viewport.getBoundingClientRect();
  view = viewportState.zoomAtClient({
    clientX,
    clientY,
    viewportLeft: rect.left,
    viewportTop: rect.top,
    factor,
  });
  applyView();
}

function zoomAtViewportCenter(factor) {
  const point = clientPointForViewportCenter();
  zoomAtClient(point.x, point.y, factor);
}

function viewportWheelOptions() {
  return {
    pageSize: Math.max(1, el.viewport?.clientHeight || window.innerHeight || 800),
    wheelZoomSensitivity: WHEEL_ZOOM_SENSITIVITY,
    touchpadPinchZoomSensitivity: TOUCHPAD_PINCH_ZOOM_SENSITIVITY,
    wheelZoomMaxStep: WHEEL_ZOOM_MAX_STEP,
    touchpadPinchZoomMaxStep: TOUCHPAD_PINCH_ZOOM_MAX_STEP,
  };
}

function wheelDeltaPixels(event) {
  return interactionController.viewportWheelDelta(event, viewportWheelOptions());
}

function wheelIntent(event) {
  return interactionController.viewportWheelIntent(event, viewportState.wheelMemory(), viewportWheelOptions());
}

function panViewportByWheel(event) {
  const { deltaX, deltaY } = interactionController.viewportWheelPanDelta(event, viewportWheelOptions());
  view = viewportState.panBy({ x: -deltaX, y: -deltaY });
  applyView();
}

function zoomFactorForWheel(event) {
  return interactionController.viewportWheelZoomFactor(event, viewportWheelOptions());
}

function tableGridForWheelEvent(event) {
  const compactTable = event.target?.closest?.(".table-node.table-compact");
  const grid = compactTable?.querySelector?.(".table-grid") || event.target?.closest?.(".table-node.table-compact .table-grid");
  return grid && el.viewport.contains(grid) ? grid : null;
}

function tableGridShouldHandleWheel(event) {
  const grid = tableGridForWheelEvent(event);
  if (!grid) return false;
  const delta = wheelDeltaPixels(event);
  return (
    tableMeasurement.wheelScrollDecision({
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      scrollWidth: grid.scrollWidth,
      clientWidth: grid.clientWidth,
      scrollHeight: grid.scrollHeight,
      clientHeight: grid.clientHeight,
      deltaX: delta.x,
      deltaY: delta.y,
    }) === "table-scroll"
  );
}

function handlePdfWheel(event) {
  const layer = event.target?.closest?.(".pdf-reader-wheel-layer");
  if (!layer || event.ctrlKey || event.metaKey) return false;
  const nodeElement = layer.closest(".pdf-node");
  const nodeId = nodeElement?.dataset.nodeId;
  const node = nodeId ? scene?.nodes.find((item) => item.id === nodeId) : null;
  if (!node || pdfReaderMode(node) !== "page") return false;
  event.preventDefault();
  event.stopPropagation();
  const delta = wheelDeltaPixels(event);
  const action = viewportState.pdfPageWheelAction({ deltaX: delta.x, deltaY: delta.y });
  if (action.action !== "next" && action.action !== "previous") return true;
  updatePdfReader(node, "page", pdfReaderPage(node) + (action.action === "next" ? 1 : -1));
  return true;
}

function handleTableGridWheel(event) {
  const grid = tableGridForWheelEvent(event);
  if (!grid) return false;
  const delta = wheelDeltaPixels(event);
  if (
    tableMeasurement.wheelScrollDecision({
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      scrollWidth: grid.scrollWidth,
      clientWidth: grid.clientWidth,
      scrollHeight: grid.scrollHeight,
      clientHeight: grid.clientHeight,
      deltaX: delta.x,
      deltaY: delta.y,
    }) !== "table-scroll"
  ) {
    return false;
  }
  event.preventDefault();
  event.stopPropagation();
  const scroll = tableMeasurement.scrollDelta({ deltaX: delta.x, deltaY: delta.y, shiftKey: event.shiftKey });
  grid.scrollLeft += scroll.left;
  grid.scrollTop += scroll.top;
  scheduleFormulaLinksRefresh();
  return true;
}

function handleCommentScrollableWheel(event) {
  const scroller = event.target?.closest?.(".comment-reply-list, .comment-body, .comment-reply-input");
  if (!scroller || !el.viewport.contains(scroller)) return false;
  const commentNode = scroller.closest?.(".comment-node");
  if (!commentNode) return false;
  event.preventDefault();
  event.stopPropagation();
  const delta = wheelDeltaPixels(event);
  if (event.shiftKey) scroller.scrollLeft += delta.y || delta.x;
  else {
    scroller.scrollTop += delta.y;
    scroller.scrollLeft += delta.x;
  }
  return true;
}

function pdfWheelRoutingFacts(event) {
  const pageLayer = event.target?.closest?.(".pdf-reader-wheel-layer");
  const reader = pageLayer?.closest?.(".pdf-reader") || event.target?.closest?.(".pdf-reader");
  if (!reader || !el.viewport.contains(reader)) {
    return { pdfPageTarget: false, pdfScrollTarget: false, pdfMode: null };
  }
  const mode = reader.dataset.pdfMode === "page" ? "page" : "scroll";
  return {
    pdfPageTarget: Boolean(pageLayer),
    pdfScrollTarget: !pageLayer && mode === "scroll",
    pdfMode: mode,
  };
}

function viewportWheelOwnerForEvent(event) {
  return ViewportWheelRoutingPolicyModule.wheelOwner({
    ...pdfWheelRoutingFacts(event),
    ctrlKey: event.ctrlKey,
    metaKey: event.metaKey,
    tableGridScrollable: tableGridShouldHandleWheel(event),
    viewportIntent: wheelIntent(event),
  });
}

function selectNode(id, options = {}) {
  if (activeVizPart?.nodeId && activeVizPart.nodeId !== id) hideVisualizationColorPopover();
  if (!tableCellSelectionState.isActiveForTable(id)) clearTableCellSelection({ render: false });
  const selection = syncBoardSelectionGlobals(boardSelectionState.selectNode(id));
  applySelection();
  if (selection.sourceSyncId) syncSourceSelectionForObject(selection.sourceSyncId, options);
  else clearSourceBlockHighlight();
  refreshInspector(options);
  updateShapeOverlay();
  updateConnectorOverlay();
  const activeCrop = mediaCropState.readCropMode();
  if (activeCrop && activeCrop.nodeId !== id) exitCropMode();
  maybeCaptureCommunicationPickTarget();
  syncCommunicationTargetUi();
  if (options.focusBoard) focusViewportForShortcuts();
  updatePresenceSoon();
}

function selectNodes(ids, options = {}) {
  hideVisualizationColorPopover();
  clearTableCellSelection({ render: false });
  const selection = syncBoardSelectionGlobals(boardSelectionState.selectNodes(ids));
  applySelection();
  if (selection.sourceSyncId) syncSourceSelectionForObject(selection.sourceSyncId, options);
  else clearSourceBlockHighlight();
  refreshInspector();
  updateShapeOverlay();
  updateConnectorOverlay();
  exitCropMode();
  maybeCaptureCommunicationPickTarget();
  syncCommunicationTargetUi();
  if (options.focusBoard) focusViewportForShortcuts();
  updatePresenceSoon();
}

function selectMixedSelection(nodeIds = [], arrowIds = [], options = {}) {
  clearTableCellSelection({ render: false });
  const selection = syncBoardSelectionGlobals(boardSelectionState.selectMixed({ nodeIds, arrowIds }));
  applySelection();
  if (selection.sourceSyncId) syncSourceSelectionForObject(selection.sourceSyncId, options);
  else clearSourceBlockHighlight();
  refreshInspector();
  updateShapeOverlay();
  updateConnectorOverlay();
  exitCropMode();
  maybeCaptureCommunicationPickTarget();
  syncCommunicationTargetUi();
  if (options.focusBoard) focusViewportForShortcuts();
  updatePresenceSoon();
}

function clearSelection() {
  hideVisualizationColorPopover();
  clearTableCellSelection({ render: false });
  syncBoardSelectionGlobals(boardSelectionState.clear());
  applySelection();
  clearSourceBlockHighlight();
  refreshInspector();
  updateShapeOverlay();
  updateConnectorOverlay();
  exitCropMode();
  updatePresenceSoon();
}

function selectArrow(id, options = {}) {
  hideVisualizationColorPopover();
  clearTableCellSelection({ render: false });
  const selection = syncBoardSelectionGlobals(boardSelectionState.selectArrow(id));
  applySelection();
  if (selection.sourceSyncId) syncSourceSelectionForObject(selection.sourceSyncId, options);
  else clearSourceBlockHighlight();
  refreshInspector();
  updateShapeOverlay();
  updateConnectorOverlay();
  exitCropMode();
  el.status.textContent = `Selected arrow #${id}`;
  if (options.focusBoard) focusViewportForShortcuts();
  updatePresenceSoon();
}

function syncSelectedArrowFocus() {
  syncBoardSelectionGlobals(boardSelectionState.selectMixed({
    nodeIds: [...selectedIds],
    arrowIds: [...selectedArrowIds],
  }));
}

function toggleArrowSelection(id) {
  if (!id) return;
  const selection = syncBoardSelectionGlobals(boardSelectionState.toggleArrow(id));
  applySelection();
  if (selection.sourceSyncId) syncSourceSelectionForObject(selection.sourceSyncId);
  else clearSourceBlockHighlight();
  refreshInspector();
  updateShapeOverlay();
  updateConnectorOverlay();
  exitCropMode();
  focusViewportForShortcuts();
  updatePresenceSoon();
  el.status.textContent = selection.total ? `Selected ${selection.total}` : "No selection";
}

function focusViewportForShortcuts() {
  const active = document.activeElement;
  if (active?.isContentEditable || document.querySelector(".arrow-inline-editor")) return;
  el.viewport.focus({ preventScroll: true });
}

function updateInspectorCollapsedUi() {
  const collapsed = inspectorState.isCollapsed();
  el.inspector?.classList.toggle("collapsed", collapsed);
  syncInspectorPanelModeUi();
  if (!el.closeInspectorBtn) return;
  el.closeInspectorBtn.textContent = collapsed ? "<" : ">";
  el.closeInspectorBtn.title = collapsed ? "Expand inspector" : "Collapse inspector";
  el.closeInspectorBtn.setAttribute("aria-label", collapsed ? "Expand inspector" : "Collapse inspector");
  el.closeInspectorBtn.setAttribute("aria-expanded", collapsed ? "false" : "true");
}

function syncInspectorPanelModeUi() {
  const chatActive = inspectorPanelMode === "chat";
  el.inspector?.setAttribute("data-inspector-mode", chatActive ? "chat" : "properties");
  el.inspectorPropertiesTab?.setAttribute("aria-selected", chatActive ? "false" : "true");
  el.inspectorChatTab?.setAttribute("aria-selected", chatActive ? "true" : "false");
  if (el.propertiesPanel) el.propertiesPanel.hidden = chatActive;
  if (el.communicationPanel) el.communicationPanel.hidden = !chatActive;
}

function setInspectorPanelMode(mode, options = {}) {
  inspectorPanelMode = mode === "chat" ? "chat" : "properties";
  if (el.inspector) el.inspector.hidden = false;
  syncInspectorPanelModeUi();
  if (inspectorPanelMode === "chat") renderCommunicationPanel();
  if (options.expand !== false && inspectorState.isCollapsed()) {
    setInspectorCollapsed(false);
  }
}

function setInspectorCollapsed(value) {
  const result = inspectorState.setCollapsed(value);
  localStorage.setItem("board-markdown-inspector-collapsed", result.collapsed ? "true" : "false");
  updateInspectorCollapsedUi();
  return result;
}

function toggleInspectorCollapsed() {
  const result = inspectorState.toggleCollapsed();
  localStorage.setItem("board-markdown-inspector-collapsed", result.collapsed ? "true" : "false");
  updateInspectorCollapsedUi();
  if (result.collapsed) focusViewportForShortcuts();
}

function showEmptyInspector(title = "Properties") {
  inspectorState.beginUpdate("empty-inspector");
  try {
    el.inspector.hidden = false;
    el.inspector.classList.add("empty");
    updateInspectorCollapsedUi();
    syncInspectorPanelModeUi();
    el.inspectorTitle.textContent = title;
    el.contentEditor.hidden = true;
    el.mediaEditor.hidden = true;
    el.shapeEditor.hidden = true;
    el.textEditor.hidden = true;
  } finally {
    inspectorState.endUpdate("empty-inspector");
  }
}

function isStrokeOnlyShapeKind(kind) {
  return kind === "line" || kind === "arrow";
}

function syncShapeStrokeOnlyControls(kind) {
  const strokeOnly = isStrokeOnlyShapeKind(kind);
  el.fillInput?.closest("label")?.toggleAttribute("hidden", strokeOnly);
  el.fillColorValueInput?.closest("label")?.toggleAttribute("hidden", strokeOnly);
  el.fillOpacityInput?.closest("label")?.toggleAttribute("hidden", strokeOnly);
  el.radiusInput?.closest("label")?.toggleAttribute("hidden", kind !== "rect");
  el.shapeOverlayFill?.toggleAttribute("hidden", strokeOnly);
  el.shapeOverlayOpacity?.toggleAttribute("hidden", strokeOnly);
  el.shapeOverlay?.classList.toggle("stroke-only-shape", strokeOnly);
}

function applySelection() {
  document.querySelectorAll(".node.selected").forEach((node) => node.classList.remove("selected"));
  document.querySelectorAll(".arrow-hit.selected, .arrow-line.selected, .arrow-label.selected").forEach((arrow) => {
    arrow.classList.remove("selected");
  });
  selectedIds.forEach((id) => {
    const target = document.querySelector(`[data-node-id="${CSS.escape(id)}"]`);
    if (target) target.classList.add("selected");
  });
  const arrowSelection = new Set(selectedArrowIds);
  if (selectedArrowId) arrowSelection.add(selectedArrowId);
  arrowSelection.forEach((arrowId) => {
    document.querySelectorAll(`[data-arrow-id="${CSS.escape(arrowId)}"]`).forEach((arrow) => {
      arrow.classList.add("selected");
    });
  });
  updateTimecodeCommentVisibility();
  renderTableCellSelection();
}

function updateTimecodeCommentVisibility() {
  if (!scene?.nodes) return;
  const selected = new Set(selectedIds);
  scene.nodes.forEach((node) => {
    if (node?.type !== "comment") return;
    const element = document.querySelector(`[data-node-id="${CSS.escape(node.id)}"]`);
    if (!element) return;
    const targetId = commentTargetId(node);
    const hasTimecode = Boolean(commentTimecodeLabel(node) && targetId);
    const target = targetId ? scene.nodes.find((item) => item.id === targetId) : null;
    const isTimecodeComment = hasTimecode && target?.type === "media";
    element.classList.toggle("timecode-comment", isTimecodeComment);
    element.classList.toggle("timecode-comment-collapsed", isTimecodeComment && !selected.has(node.id) && !selected.has(targetId));
  });
}

function refreshInspector(options = {}) {
  if (!scene || !selectedId || selectedIds.size !== 1 || selectedArrowIds.size) {
    showEmptyInspector();
    return;
  }
  const node = scene.nodes.find((item) => item.id === selectedId);
  if (!node) {
    syncBoardSelectionGlobals(boardSelectionState.clear());
    showEmptyInspector();
    return;
  }

  if (node.type === "origin") {
    showEmptyInspector(`#${node.id} ${node.type}`);
    return;
  }

  inspectorState.beginUpdate("refresh-inspector");
  try {
    el.inspector.hidden = false;
    el.inspector.classList.remove("empty");
    updateInspectorCollapsedUi();
    syncInspectorPanelModeUi();
    el.inspectorTitle.textContent = `#${node.id} ${node.type}`;
    el.posXInput.value = roundCoord(node.x);
    el.posYInput.value = roundCoord(node.y);
    el.widthInput.value = roundCoord(node.width);
    el.heightInput.value = roundCoord(node.height);
    el.widthInput.disabled = node.type === "card";
    el.heightInput.disabled = node.type === "card";
    el.rotateInput.value = Number(node.rotate || 0);
    el.placementInput.value = node.anchor ? `anchor(${node.anchor})` : `at(${roundCoord(node.x)},${roundCoord(node.y)})`;

    el.contentEditor.hidden = !(node.type === "note" || node.type === "frame" || node.type === "text" || node.type === "math" || node.type === "comment");
    el.mediaEditor.hidden = !(node.type === "media" || node.type === "pdf");
    el.shapeEditor.hidden = node.type !== "shape";
    el.textEditor.hidden = node.type !== "text";
    el.contentInput.value = node.content || "";
    el.srcInput.value = node.src || "";
    el.shapeLabelInput.value = node.label || "";
    el.shapeKindInput.value = node.kind || "rect";
    syncShapeStrokeOnlyControls(node.kind || "rect");
    el.fillInput.value = normalizeHex(node.fill || node.color || "#DCE3EA");
    el.strokeInput.value = normalizeHex(node.stroke || "#2F3542");
    syncShapeColorTextInputs();
    el.fillOpacityInput.value = clamp01(node.fillOpacity ?? 1);
    el.radiusInput.value = Math.max(0, Number(node.radius ?? 4));
    el.strokeWidthInput.value = Number(node.strokeWidth ?? 2);
    el.strokeOpacityInput.value = clamp01(node.strokeOpacity ?? 1);
    el.textFontInput.value = node.font || "inter";
    el.textSizeInput.value = Number(node.fontSize || node.textSize || 28);
    el.textColorInput.value = normalizeHex(node.color || getComputedStyle(document.documentElement).getPropertyValue("--board-text-object-color") || "#25313a");
    el.textWeightInput.value = String(node.weight || 600);
    el.textAlignInput.value = node.align || "left";
  } finally {
    inspectorState.endUpdate("refresh-inspector");
  }

  if (options.focusEditor) {
    if (node.type === "note" || node.type === "frame" || node.type === "text" || node.type === "math" || node.type === "comment") el.contentInput.focus();
    else if (node.type === "media" || node.type === "pdf") el.srcInput.focus();
    else if (node.type === "shape") el.fillInput.focus();
  }
}

function syncInspectorContentPreview(objectId, nextContent) {
  const node = findNodeById(objectId);
  const nodeElement = document.querySelector(`[data-node-id="${CSS.escape(objectId)}"]`);
  if (!node || !nodeElement) return;
  node.content = nextContent;
  const previewNode = { ...node, content: nextContent || "" };
  if (["text", "note", "math", "frame"].includes(node.type)) {
    const result = renderAdapterRegistry.updateRichContentElement(nodeElement, previewNode, richContentRenderContextForNode(node));
    if (!result.handled) return;
  }
  if (node.type === "text") {
    const content = nodeElement.querySelector(".text-content");
    if (!content) return;
    syncLiveTextNodeBounds(node, nodeElement, content);
  } else if (node.type === "note") {
    const content = nodeElement.querySelector(".note-content");
    if (!content) return;
    applyNoteTextFit(node, nodeElement, content, { grow: true });
    updateShapeOverlay();
    updateConnectorOverlay();
  } else if (node.type === "math") {
    bindMathVariableReferences(nodeElement, node);
  } else if (node.type === "frame") {
    updateShapeOverlay();
    updateConnectorOverlay();
  } else if (node.type === "comment") {
    const result = renderAdapterRegistry.updateCommentElement(nodeElement, previewNode, staticRenderContextForNode(previewNode));
    if (!result.handled) return;
    renderAdapterRegistry.bindNodeContent(nodeElement, previewNode, staticBindContextForNode(previewNode));
  }
  refreshRenderedConnectorsForNodeIds([node.id]);
}

function selectedInspectorContentNode() {
  if (!selectedId || !scene) return null;
  const node = scene.nodes.find((item) => item.id === selectedId);
  return node && ["note", "frame", "text", "math", "comment"].includes(node.type) ? node : null;
}

async function beginInspectorContentEdit() {
  if (inspectorState.isUpdating()) return;
  const node = selectedInspectorContentNode();
  if (!node) return;
  beginElementHistoryBatch(el.contentInput);
  if (isLockedByOther(node.id)) {
    endElementHistoryBatch(el.contentInput);
    el.contentInput?.blur();
    el.status.textContent = `Locked by ${lockInfo(node.id)?.name || "someone"}`;
    return;
  }
  const ok = await acquireEditLock(node.id);
  if (selectedId !== node.id) {
    endElementHistoryBatch(el.contentInput);
    releaseEditLock(node.id);
    return;
  }
  if (!ok && selectedId === node.id) {
    endElementHistoryBatch(el.contentInput);
    el.contentInput?.blur();
    el.status.textContent = `Locked by ${lockInfo(node.id)?.name || "someone"}`;
    return;
  }
  if (el.contentInput) el.contentInput.dataset.editLockId = node.id;
}

function endInspectorContentEdit() {
  endElementHistoryBatch(el.contentInput);
  const objectId = el.contentInput?.dataset.editLockId;
  if (objectId) releaseEditLock(objectId);
  if (el.contentInput) delete el.contentInput.dataset.editLockId;
}

function updateSelectedFromInspector(kind) {
  if (inspectorState.isUpdating() || !selectedId || !scene) return;
  const node = scene.nodes.find((item) => item.id === selectedId);
  if (!node) return;
  let dirtyRenderOp = null;

  if (kind === "position") {
    dirtyRenderOp = applyBoardOperation({
      type: "object.move",
      objectId: selectedId,
      previous: { x: roundCoord(node.x), y: roundCoord(node.y) },
      x: roundCoord(el.posXInput.value),
      y: roundCoord(el.posYInput.value),
    });
  } else if (kind === "size") {
    if (node.type === "card") {
      el.widthInput.value = roundCoord(node.width);
      el.heightInput.value = roundCoord(node.height);
      el.status.textContent = "Cards keep their own size";
      return;
    }
    dirtyRenderOp = applyBoardOperation({
      type: "object.resize",
      objectId: selectedId,
      previous: { width: roundCoord(node.width), height: roundCoord(node.height) },
      width: roundCoord(el.widthInput.value),
      height: roundCoord(el.heightInput.value),
    });
  } else if (kind === "rotate") {
    dirtyRenderOp = applyBoardOperation({
      type: "object.rotate",
      objectId: selectedId,
      previous: { rotate: roundCoord(node.rotate || 0) },
      rotate: roundCoord(el.rotateInput.value),
    });
  } else if (kind === "placement") {
    rewritePlacementFromInput(node, el.placementInput.value.trim());
  } else if (kind === "content") {
    dirtyRenderOp = applyBoardOperation({
      type: "object.content.update",
      objectId: selectedId,
      previousContent: node.content || "",
      nextContent: el.contentInput.value,
    });
  } else if (kind === "src") {
    applyBoardOperation({
      type: "media.attach",
      objectId: selectedId,
      previous: { src: node.src || "" },
      src: el.srcInput.value.trim(),
    });
  } else if (kind === "shape") {
    const nextKind = el.shapeKindInput.value;
    const strokeOnly = isStrokeOnlyShapeKind(nextKind);
    const props = {
      label: el.shapeLabelInput.value.trim(),
      kind: nextKind,
      stroke: el.strokeInput.value,
      strokeWidth: Math.max(0, roundCoord(el.strokeWidthInput.value)),
      strokeOpacity: clamp01(el.strokeOpacityInput.value),
    };
    if (!strokeOnly) {
      props.fill = el.fillInput.value;
      props.fillOpacity = clamp01(el.fillOpacityInput.value);
    }
    if (nextKind === "rect") {
      props.radius = Math.max(0, roundCoord(el.radiusInput.value));
    }
    dirtyRenderOp = applyBoardOperation({
      type: "object.update",
      objectId: selectedId,
      previous: {
        label: node.label || "",
        kind: node.kind || "rect",
        fill: node.fill || "",
        stroke: node.stroke || "",
        fillOpacity: node.fillOpacity ?? null,
        radius: node.radius ?? null,
        strokeWidth: node.strokeWidth ?? null,
        strokeOpacity: node.strokeOpacity ?? null,
      },
      props,
      quoted: ["label"],
    });
  } else if (kind === "text") {
    dirtyRenderOp = applyBoardOperation({
      type: "object.update",
      objectId: selectedId,
      previous: {
        font: node.font || "inter",
        fontSize: node.fontSize || node.textSize || 28,
        color: node.color || "#25313a",
        weight: node.weight || 600,
        align: node.align || "left",
      },
      props: {
        font: el.textFontInput.value,
        fontSize: Math.max(10, roundCoord(el.textSizeInput.value)),
        color: el.textColorInput.value,
        weight: el.textWeightInput.value,
        align: el.textAlignInput.value,
      },
    });
  }

  renderAfterBoardOperation(dirtyRenderOp);
  syncBoardSelectionGlobals(boardSelectionState.selectNode(node.id));
  applySelection();
  refreshInspector();
}

function syncRenderedTextNodeBounds(compiled = scene) {
  if (!compiled?.nodes) return;
  compiled.nodes.forEach((node) => {
    if (node.type !== "text") return;
    const nodeElement = document.querySelector(`[data-node-id="${CSS.escape(node.id)}"]`);
    const contentElement = nodeElement?.querySelector(".text-content");
    applyMeasuredTextBounds(node, nodeElement, contentElement);
  });
}

function syncLiveTextNodeBounds(node, nodeElement, contentElement) {
  const size = applyMeasuredTextBounds(node, nodeElement, contentElement);
  if (!size) return;
  if (size.changed) refreshRenderedConnectorsForNodeIds([node.id]);
  if (selectedIds.has(node.id)) {
    updateShapeOverlay();
    updateConnectorOverlay();
  }
  if (selectedId === node.id && selectedIds.size === 1) {
    if (el.widthInput) el.widthInput.value = roundCoord(size.width);
    if (el.heightInput) el.heightInput.value = roundCoord(size.height);
  }
}

function updateShapeOverlay() {
  if (!scene || mediaCropState.snapshot().active) {
    el.shapeOverlay.hidden = true;
    return;
  }
  if (selectedIds.size > 1) {
    updateGroupSelectionOverlay();
    return;
  }
  if (!selectedId || selectedIds.size !== 1) {
    el.shapeOverlay.hidden = true;
    return;
  }
  const node = scene.nodes.find((item) => item.id === selectedId);
  const target = document.querySelector(`[data-node-id="${CSS.escape(selectedId)}"]`);
  if (!node || node.type === "origin" || !target) {
    el.shapeOverlay.hidden = true;
    return;
  }

  const viewportRect = el.viewport.getBoundingClientRect();
  const nodeRect = selectionRectForNodeElement(node, target);
  el.shapeOverlay.hidden = false;
  el.shapeOverlay.dataset.targetType = node.type;
  el.shapeOverlay.style.left = `${nodeRect.left - viewportRect.left}px`;
  el.shapeOverlay.style.top = `${nodeRect.top - viewportRect.top}px`;
  el.shapeOverlay.style.width = `${Math.max(8, nodeRect.width)}px`;
  el.shapeOverlay.style.height = `${Math.max(8, nodeRect.height)}px`;
  el.shapeOverlay.querySelector(".shape-mini-toolbar").hidden = node.type !== "shape";
  el.shapeOverlay.querySelector(".rotate-handle").hidden = false;
  el.shapeOverlay.querySelectorAll(".resize-handle").forEach((handle) => {
    handle.hidden = node.type === "card";
  });
  el.noteMiniToolbar.hidden = node.type !== "note";

  if (!inspectorState.isUpdating()) {
    inspectorState.beginUpdate("shape-overlay");
    try {
      syncShapeStrokeOnlyControls(node.type === "shape" ? node.kind || "rect" : "");
      el.shapeOverlayFill.value = normalizeHex(node.fill || node.color || "#DCE3EA");
      el.shapeOverlayStroke.value = normalizeHex(node.stroke || "#2F3542");
      el.shapeOverlayStrokeWidth.value = Number(node.strokeWidth ?? 2);
      el.shapeOverlayOpacity.value = clamp01(node.fillOpacity ?? 1);
      el.shapeOverlayStrokeOpacity.value = clamp01(node.strokeOpacity ?? 1);
      updateNoteToolbarSelection(node);
    } finally {
      inspectorState.endUpdate("shape-overlay");
    }
  }
}

function updateGroupSelectionOverlay() {
  const rects = [...selectedIds]
    .map((id) => {
      const node = scene?.nodes.find((item) => item.id === id);
      const target = document.querySelector(`[data-node-id="${CSS.escape(id)}"]`);
      return node && target ? selectionRectForNodeElement(node, target) : null;
    })
    .filter(Boolean);
  const groupRect = unionClientRects(rects);
  if (!groupRect) {
    el.shapeOverlay.hidden = true;
    return;
  }
  const viewportRect = el.viewport.getBoundingClientRect();
  el.shapeOverlay.hidden = false;
  el.shapeOverlay.dataset.targetType = "group";
  el.shapeOverlay.style.left = `${groupRect.left - viewportRect.left}px`;
  el.shapeOverlay.style.top = `${groupRect.top - viewportRect.top}px`;
  el.shapeOverlay.style.width = `${Math.max(8, groupRect.width)}px`;
  el.shapeOverlay.style.height = `${Math.max(8, groupRect.height)}px`;
  el.shapeOverlay.querySelector(".shape-mini-toolbar").hidden = true;
  el.noteMiniToolbar.hidden = true;
  el.shapeOverlay.querySelector(".rotate-handle").hidden = true;
  el.shapeOverlay.querySelectorAll(".resize-handle").forEach((handle) => {
    handle.hidden = true;
  });
}

function selectionRectForNodeElement(node, element) {
  if (node?.type === "text") return element.querySelector(".text-content")?.getBoundingClientRect() || element.getBoundingClientRect();
  return element.getBoundingClientRect();
}

function selectionViewportLocalRect(node, element) {
  const viewport = el.viewport.getBoundingClientRect();
  const rect = selectionRectForNodeElement(node, element);
  return {
    x: rect.left - viewport.left,
    y: rect.top - viewport.top,
    width: rect.width,
    height: rect.height,
  };
}

function unionClientRects(rects) {
  if (!rects.length) return null;
  const left = Math.min(...rects.map((rect) => rect.left));
  const top = Math.min(...rects.map((rect) => rect.top));
  const right = Math.max(...rects.map((rect) => rect.right));
  const bottom = Math.max(...rects.map((rect) => rect.bottom));
  return {
    left,
    top,
    right,
    bottom,
    width: right - left,
    height: bottom - top,
  };
}

function updateSelectedShapeFromOverlay() {
  if (inspectorState.isUpdating() || !selectedId) return;
  const node = scene?.nodes.find((item) => item.id === selectedId);
  const strokeOnly = isStrokeOnlyShapeKind(node?.kind);
  const props = {
    stroke: el.shapeOverlayStroke.value,
    strokeWidth: Math.max(0, roundCoord(el.shapeOverlayStrokeWidth.value)),
    strokeOpacity: clamp01(el.shapeOverlayStrokeOpacity.value),
  };
  if (!strokeOnly) {
    props.fill = el.shapeOverlayFill.value;
    props.fillOpacity = clamp01(el.shapeOverlayOpacity.value);
  }
  const op = applyBoardOperation({
    type: "object.update",
    objectId: selectedId,
    props,
  });
  renderAfterBoardOperation(op);
  selectNode(selectedId);
}

function editShapeLabel(nodeId, nodeElement) {
  const node = scene?.nodes.find((item) => item.id === nodeId);
  if (!node) return;
  if (isLockedByOther(nodeId)) {
    el.status.textContent = `Locked by ${lockInfo(nodeId)?.name || "someone"}`;
    return;
  }
  acquireEditLock(nodeId);

  let label = nodeElement.querySelector(".shape-label");
  if (!label) {
    label = document.createElement("span");
    label.className = "shape-label";
    nodeElement.appendChild(label);
  }

  const original = node.label || "";
  label.textContent = original;
  label.setAttribute("contenteditable", "true");
  label.classList.add("editing");
  label.focus();

  const selection = window.getSelection();
  const range = document.createRange();
  range.selectNodeContents(label);
  selection.removeAllRanges();
  selection.addRange(range);

  const cleanup = () => {
    label.removeEventListener("blur", commit);
    label.removeEventListener("keydown", onKeydown);
    label.removeAttribute("contenteditable");
    label.classList.remove("editing");
  };
  const commit = () => {
    const value = label.textContent.trim();
    cleanup();
    const op = applyBoardOperation({
      type: "object.update",
      objectId: nodeId,
      previous: { label: original },
      props: { label: value },
      quoted: ["label"],
    });
    releaseEditLock(nodeId);
    renderAfterBoardOperation(op);
    selectNode(nodeId, { focusBoard: true });
    el.status.textContent = value ? `Labeled #${nodeId}` : `Cleared label for #${nodeId}`;
  };
  const cancel = () => {
    cleanup();
    label.textContent = original;
    releaseEditLock(nodeId);
    render({ fit: false });
    selectNode(nodeId, { focusBoard: true });
  };
  const onKeydown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      commit();
    } else if (event.key === "Escape") {
      event.preventDefault();
      cancel();
    }
  };

  label.addEventListener("blur", commit);
  label.addEventListener("keydown", onKeydown);
}

function editFrameTitle(nodeId, nodeElement) {
  const node = findNodeById(nodeId);
  const title = nodeElement?.querySelector?.(".frame-title");
  if (!node || !title) return;
  if (isLockedByOther(nodeId)) {
    el.status.textContent = `Locked by ${lockInfo(nodeId)?.name || "someone"}`;
    return;
  }
  const originalContent = node.content || "";
  const originalTitle = frameContentParts(originalContent).title;
  acquireEditLock(nodeId);
  title.textContent = originalTitle;
  title.setAttribute("contenteditable", "true");
  title.classList.add("editing");
  title.focus();
  selectElementText(title);

  const cleanup = () => {
    title.removeEventListener("blur", commit);
    title.removeEventListener("keydown", onKeydown);
    title.removeAttribute("contenteditable");
    title.classList.remove("editing");
  };
  const commit = () => {
    const nextContent = frameContentWithTitle(originalContent, title.textContent || originalTitle);
    cleanup();
    if (nextContent !== originalContent) {
      const op = applyBoardOperation({
        type: "object.content.update",
        objectId: nodeId,
        previousContent: originalContent,
        nextContent,
      });
      releaseEditLock(nodeId);
      renderAfterBoardOperation(op);
    } else {
      releaseEditLock(nodeId);
      render({ fit: false });
    }
    selectNode(nodeId, { focusBoard: false });
  };
  const cancel = () => {
    cleanup();
    title.textContent = originalTitle;
    releaseEditLock(nodeId);
    render({ fit: false });
    selectNode(nodeId, { focusBoard: false });
  };
  const onKeydown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      commit();
    } else if (event.key === "Escape") {
      event.preventDefault();
      cancel();
    }
  };

  title.addEventListener("blur", commit);
  title.addEventListener("keydown", onKeydown);
}

function updateSelectedNoteColor(color) {
  if (!selectedId) return;
  const node = scene?.nodes.find((item) => item.id === selectedId);
  if (!node || node.type !== "note") return;
  const op = applyBoardOperation({
    type: "object.update",
    objectId: selectedId,
    previous: { color: node.color || node.fill || "" },
    props: { color },
  });
  renderAfterBoardOperation(op);
  selectNode(selectedId);
}

function bindVisualizationPartInteractions(root, node) {
  root.querySelectorAll("[data-viz-part]").forEach((part) => {
    part.addEventListener("pointerdown", (event) => {
      if (isBoardLinkEvent(event)) return;
      event.stopPropagation();
      selectNode(node.id, { focusBoard: false, skipSourceSync: true });
    });
    part.addEventListener("click", (event) => {
      if (hasActivePlacementTool()) return;
      event.preventDefault();
      event.stopPropagation();
      const key = part.dataset.vizPart || "";
      if (!key) return;
      selectVisualizationPart(node.id, key, event);
    });
  });
}

function selectVisualizationPart(nodeId, partKey, event = null) {
  const node = scene?.nodes.find((item) => item.id === nodeId);
  if (!node || node.type !== "viz") return;
  activeVizPart = { nodeId, partKey };
  selectNode(nodeId, { focusBoard: false, skipSourceSync: true });
  highlightSelectedVizPart();
  showVisualizationColorPopover(node, partKey, event?.clientX, event?.clientY);
  el.status.textContent = `Selected ${node.id}:${partKey}`;
}

function highlightSelectedVizPart() {
  document.querySelectorAll(".viz-part.selected").forEach((part) => part.classList.remove("selected"));
  if (!activeVizPart?.nodeId || !activeVizPart.partKey) return;
  const nodeSelector = `[data-node-id="${CSS.escape(activeVizPart.nodeId)}"]`;
  const partSelector = `[data-viz-part="${CSS.escape(activeVizPart.partKey)}"]`;
  document.querySelectorAll(`${nodeSelector} ${partSelector}`).forEach((part) => part.classList.add("selected"));
}

function showVisualizationColorPopover(node, partKey, clientX, clientY) {
  const popover = ensureVisualizationColorPopover();
  popover.dataset.nodeId = node.id;
  popover.dataset.partKey = partKey;
  const overrides = VisualizationRenderer.parseColorOverrides(node.colors || "");
  const current = normalizeHex(overrides[partKey] || node.color || "") || VisualizationRenderer.VIZ_PALETTE[0];
  popover.querySelector(".viz-color-current").value = current;
  popover.querySelectorAll("[data-viz-color]").forEach((button) => {
    button.classList.toggle("active", normalizeHex(button.dataset.vizColor) === current);
  });
  const anchor = clientX && clientY ? { x: clientX, y: clientY } : visualizationPopoverFallbackPoint(node.id);
  positionVisualizationColorPopover(popover, anchor.x, anchor.y);
  popover.hidden = false;
}

function ensureVisualizationColorPopover() {
  if (vizPartPopover) return vizPartPopover;
  const popover = document.createElement("div");
  popover.className = "viz-color-popover";
  popover.hidden = true;
  const quickColors = VisualizationRenderer.VIZ_PALETTE.slice(0, 12);
  popover.innerHTML = `
    <div class="viz-color-popover-title">Segment color</div>
    <div class="viz-color-grid">
      ${quickColors.map((color) => `<button type="button" data-viz-color="${escapeAttr(color)}" style="--viz-swatch:${escapeAttr(color)}" title="${escapeAttr(color)}" aria-label="${escapeAttr(color)}"></button>`).join("")}
    </div>
    <label class="viz-color-custom">Custom <input class="viz-color-current" type="color" /></label>
  `;
  popover.querySelectorAll("[data-viz-color]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      commitVisualizationPartColor(popover.dataset.nodeId, popover.dataset.partKey, button.dataset.vizColor);
    });
  });
  popover.querySelector(".viz-color-current")?.addEventListener("input", (event) => {
    commitVisualizationPartColor(popover.dataset.nodeId, popover.dataset.partKey, event.target.value);
  });
  popover.addEventListener("pointerdown", (event) => event.stopPropagation());
  document.body.appendChild(popover);
  vizPartPopover = popover;
  return popover;
}

function positionVisualizationColorPopover(popover, x, y) {
  const width = 220;
  const height = 142;
  const left = Math.min(window.innerWidth - width - 12, Math.max(12, x + 12));
  const top = Math.min(window.innerHeight - height - 12, Math.max(12, y + 12));
  popover.style.left = `${left}px`;
  popover.style.top = `${top}px`;
}

function visualizationPopoverFallbackPoint(nodeId) {
  const rect = document.querySelector(`[data-node-id="${CSS.escape(nodeId)}"]`)?.getBoundingClientRect?.();
  return rect ? { x: rect.left + rect.width - 20, y: rect.top + 32 } : { x: window.innerWidth / 2, y: window.innerHeight / 2 };
}

function hideVisualizationColorPopover() {
  activeVizPart = null;
  document.querySelectorAll(".viz-part.selected").forEach((part) => part.classList.remove("selected"));
  if (vizPartPopover) vizPartPopover.hidden = true;
}

function commitVisualizationPartColor(nodeId, partKey, color) {
  const node = scene?.nodes.find((item) => item.id === nodeId);
  const nextColor = normalizeHex(color);
  if (!node || node.type !== "viz" || !partKey || !nextColor) return;
  const overrides = VisualizationRenderer.parseColorOverrides(node.colors || "");
  overrides[partKey] = nextColor;
  const nextColors = VisualizationRenderer.serializeColorOverrides(overrides);
  activeVizPart = { nodeId, partKey };
  const op = applyBoardOperation({
    type: "object.update",
    objectId: nodeId,
    previous: { colors: node.colors || "" },
    props: { colors: nextColors },
  });
  renderAfterBoardOperation(op);
  selectNode(nodeId, { focusBoard: false, skipSourceSync: true });
  window.requestAnimationFrame(() => {
    const updated = scene?.nodes.find((item) => item.id === nodeId) || node;
    highlightSelectedVizPart();
    showVisualizationColorPopover(updated, partKey);
  });
}

function selectedTableNode() {
  if (!selectedId || !scene) return;
  const node = scene.nodes.find((item) => item.id === selectedId);
  return node?.type === "table" ? node : null;
}

function updateSelectedTable(updater, options = {}) {
  const node = selectedTableNode();
  if (!node) return;
  updateTableStructure(node, updater, options);
}

function updateTableStructure(node, updater, options = {}) {
  const plan = planStructureUpdate(node, updater, options);
  if (!plan.changed || !plan.operation) return false;
  const op = applyBoardOperation(plan.operation);
  renderAfterBoardOperation(op);
  selectNode(node.id);
  return true;
}

function runTableStructureCommand(node, command = {}) {
  if (!node || node.type !== "table") return false;
  let commandResult = null;
  const changed = updateTableStructure(node, (data, meta) => {
    commandResult = tableStructureCommands.applyStructureCommand(data, meta, {
      ...command,
      node,
    });
    return commandResult?.mutation || { changed: false, reason: "missing-command-result" };
  });
  if (commandResult?.status) el.status.textContent = commandResult.status;
  return changed;
}

function runSelectedTableStructureCommand(command = {}) {
  const node = selectedTableNode();
  if (!node) return false;
  return runTableStructureCommand(node, command);
}

function setSelectedTableView(mode) {
  if (!selectedId || !scene) return;
  const node = scene.nodes.find((item) => item.id === selectedId);
  if (!node || node.type !== "table") return;
  const nextMode = mode === "plain" ? "plain" : "titled";
  const previousMode = tableViewMode(node);
  if (previousMode === nextMode) return;
  const op = applyBoardOperation({
    type: "object.update",
    objectId: selectedId,
    previous: { mode: node.mode || null },
    props: { mode: nextMode === "plain" ? "plain" : null },
  });
  renderAfterBoardOperation(op);
  selectNode(selectedId);
}

function handleTableDisplayToggle(event, node) {
  event.preventDefault();
  event.stopPropagation();
  if (!node || node.type !== "table") return;
  if (isLockedByOther(node.id)) {
    el.status.textContent = `Locked by ${lockInfo(node.id)?.name || "someone"}`;
    return;
  }
  selectNode(node.id, { focusBoard: false });
  setTableDisplay(node, tableDisplayMode(node) === "compact" ? "full" : "compact");
}

function setSelectedTableDisplay(mode) {
  if (!selectedId || !scene) return;
  const node = scene.nodes.find((item) => item.id === selectedId);
  if (!node || node.type !== "table") return;
  setTableDisplay(node, mode);
}

function setTableDisplay(node, mode) {
  if (!node || node.type !== "table") return;
  const plan = planDisplayUpdate(node, mode);
  if (!plan.operations.length) return;
  beginHistoryBatch();
  const ops = plan.operations.map((operation) => applyBoardOperation(operation));
  endHistoryBatch();
  renderAfterBoardOperations(ops);
  selectNode(node.id);
  el.status.textContent = plan.status;
}

function addTableRow() {
  runSelectedTableStructureCommand({ action: "add-row" });
}

function addTableColumn() {
  runSelectedTableStructureCommand({ action: "add-column" });
}

function removeTableRow() {
  runSelectedTableStructureCommand({ action: "remove-row" });
}

function removeTableColumn() {
  runSelectedTableStructureCommand({ action: "remove-column" });
}

function handleTableEdgeTabClick(event, node) {
  event.preventDefault();
  event.stopPropagation();
  if (!node || node.type !== "table") return;
  if (isLockedByOther(node.id)) {
    el.status.textContent = `Locked by ${lockInfo(node.id)?.name || "someone"}`;
    return;
  }
  selectNode(node.id, { focusBoard: false });
  const removing = event.altKey || isPressedKey("alt");
  const axis = event.currentTarget?.dataset?.tableEdgeAxis;
  const edge = event.currentTarget?.dataset?.tableEdge || (axis === "col" ? "right" : "bottom");
  if (axis === "col") {
    if (removing) removeTableColumnAtEdge(node, edge);
    else addTableColumnAtEdge(node, edge);
  } else if (axis === "row") {
    if (removing) removeTableRowAtEdge(node, edge);
    else addTableRowAtEdge(node, edge);
  }
}

function addTableColumnAtEdge(node, edge = "right") {
  runTableStructureCommand(node, { action: "add-column", edge, announce: true });
}

function removeTableColumnAtEdge(node, edge = "right") {
  runTableStructureCommand(node, { action: "remove-column", edge, announce: true });
}

function addTableRowAtEdge(node, edge = "bottom") {
  runTableStructureCommand(node, { action: "add-row", edge, announce: true });
}

function removeTableRowAtEdge(node, edge = "bottom") {
  runTableStructureCommand(node, { action: "remove-row", edge, announce: true });
}

function startTableFillDrag(event, node, cell) {
  if (!scene || !node || node.type !== "table" || !cell || isInlineContentEditable(cell)) return;
  if (event.button !== 0) return;
  if (isLockedByOther(node.id)) {
    el.status.textContent = `Locked by ${lockInfo(node.id)?.name || "someone"}`;
    return;
  }
  const row = Number(cell.dataset.row);
  const col = Number(cell.dataset.col);
  if (!Number.isFinite(row) || !Number.isFinite(col)) return;
  event.preventDefault();
  event.stopPropagation();
  selectNode(node.id, { focusBoard: false, skipSourceSync: true });
  const fillStart = tableFillDragState.start({
    tableId: node.id,
    startRow: row,
    startCol: col,
    sourceValue: cell.dataset.raw ?? "",
  }, { pointerId: event.pointerId });
  if (!fillStart.started) return;
  cell.classList.add("table-fill-source");
  updateTableFillPreview();
  try {
    event.currentTarget?.setPointerCapture?.(event.pointerId);
  } catch {
    try {
      el.viewport.setPointerCapture?.(event.pointerId);
    } catch {}
  }
}

function moveTableFillDrag(event) {
  if (!tableFillDragState.snapshot().active) return;
  if (!tableFillDragState.shouldHandlePointer(event.pointerId)) return;
  event.preventDefault();
  const activeFill = tableFillDragState.current();
  const cell = tableCellFromPoint(event.clientX, event.clientY, activeFill.tableId);
  if (!cell) return;
  const row = Number(cell.dataset.row);
  const col = Number(cell.dataset.col);
  if (!Number.isFinite(row) || !Number.isFinite(col)) return;
  const fillUpdate = tableFillDragState.update({ row, col });
  if (!fillUpdate.updated || !fillUpdate.changed) return;
  updateTableFillPreview();
}

function endTableFillDrag(event) {
  if (!tableFillDragState.snapshot().active) return;
  if (event?.pointerId !== undefined && !tableFillDragState.shouldHandlePointer(event.pointerId)) return;
  event?.preventDefault?.();
  const dragState = tableFillDragState.finish().session;
  clearTableFillPreview();
  if (!dragState) return;
  const node = findNodeById(dragState.tableId);
  if (!node || node.type !== "table") return;
  const range = tableFillRange(dragState);
  let fillResult = null;
  const changed = updateTableStructure(node, (data) => {
    fillResult = applyTableFill(data, dragState, range);
    return fillResult?.mutation || { changed: false };
  });
  el.status.textContent = fillResult?.status || (changed ? "Table fill changed" : "Table fill unchanged");
}

function tableCellFromPoint(clientX, clientY, tableId) {
  return document
    .elementsFromPoint(clientX, clientY)
    .map((item) => item.closest?.(`.table-cell[data-node-id="${CSS.escape(tableId)}"]`))
    .find(Boolean) || null;
}

function updateTableFillPreview() {
  clearTableFillPreview();
  const fillDrag = tableFillDragState.current();
  if (!fillDrag) return;
  const range = tableFillRange(fillDrag);
  if (!range) return;
  tableFillRangeCells(fillDrag.tableId, range).forEach((cell) => {
    const row = Number(cell.dataset.row);
    const col = Number(cell.dataset.col);
    cell.classList.toggle("table-fill-source", row === fillDrag.startRow && col === fillDrag.startCol);
    cell.classList.toggle("table-fill-target", row !== fillDrag.startRow || col !== fillDrag.startCol);
  });
}

function clearTableFillPreview() {
  document.querySelectorAll(".table-cell.table-fill-source, .table-cell.table-fill-target").forEach((cell) => {
    cell.classList.remove("table-fill-source", "table-fill-target");
  });
}

function tableFillRangeCells(tableId, range) {
  if (!range) return [];
  return [...document.querySelectorAll(`.table-cell[data-node-id="${CSS.escape(tableId)}"]`)].filter((cell) => {
    const row = Number(cell.dataset.row);
    const col = Number(cell.dataset.col);
    return row >= range.minRow && row <= range.maxRow && col >= range.minCol && col <= range.maxCol;
  });
}

function updateNoteToolbarSelection(node) {
  const color = notePaletteColor(node?.color || node?.fill).color.toLowerCase();
  el.noteMiniToolbar?.querySelectorAll("[data-note-color]").forEach((button) => {
    button.classList.toggle("active", button.dataset.noteColor.toLowerCase() === color);
  });
}

function notePaletteColor(value) {
  const raw = normalizeOptionalHex(value)?.toLowerCase();
  return notePalette.find((item) => item.color.toLowerCase() === raw) || notePalette[0];
}

function commitLiveNoteSizeIfNeeded(node) {
  if (!node || node.type !== "note") return;
  const range = getBlockRangeById(node.id);
  if (!range) return;
  const header = range.header;
  const match = header.match(/size\(([^,]+),([^)]+)\)/);
  const rawHeight = match?.[2]?.trim();
  const currentHeight = rawHeight && rawHeight !== "auto" ? Number(rawHeight) : NaN;
  const nextHeight = roundCoord(node.height);
  if (Number.isFinite(currentHeight) && Math.abs(currentHeight - nextHeight) < 1) return;
  setHeaderCall(node.id, "size", `${roundCoord(node.width)},${nextHeight}`);
}

function updateConnectorOverlay() {
  if (!scene || !selectedId || selectedIds.size !== 1 || mediaCropState.snapshot().active) {
    el.connectorOverlay.hidden = true;
    delete el.connectorOverlay.dataset.targetType;
    setConnectorOverlayActive(false);
    return;
  }
  const node = scene.nodes.find((item) => item.id === selectedId);
  const target = document.querySelector(`[data-node-id="${CSS.escape(selectedId)}"]`);
  const isStandaloneStroke = node?.type === "shape" && ["line", "arrow"].includes(node.kind || "");
  const connectorDisabled = node?.type === "card" || node?.type === "deck";
  if (!node || node.type === "origin" || isStandaloneStroke || connectorDisabled || !target) {
    el.connectorOverlay.hidden = true;
    delete el.connectorOverlay.dataset.targetType;
    setConnectorOverlayActive(false);
    return;
  }
  el.connectorOverlay.dataset.targetType = node.type;
  const viewportRect = el.viewport.getBoundingClientRect();
  const nodeRect = selectionRectForNodeElement(node, target);
  el.connectorOverlay.hidden = false;
  el.connectorOverlay.style.left = `${nodeRect.left - viewportRect.left}px`;
  el.connectorOverlay.style.top = `${nodeRect.top - viewportRect.top}px`;
  el.connectorOverlay.style.width = `${nodeRect.width}px`;
  el.connectorOverlay.style.height = `${nodeRect.height}px`;
  setConnectorOverlayActive(connectorDragState.snapshot().active);
}

function setConnectorOverlayActive(active) {
  el.connectorOverlay.classList.toggle("active", active);
}

function updateConnectorProximity(event) {
  if (connectorDragState.snapshot().active || el.connectorOverlay.hidden || !selectedId || mediaCropState.snapshot().active) return;
  const target = document.querySelector(`[data-node-id="${CSS.escape(selectedId)}"]`);
  if (!target) {
    setConnectorOverlayActive(false);
    return;
  }
  setConnectorOverlayActive(isNearConnectorHandle(event.clientX, event.clientY));
}

function isNearConnectorHandle(clientX, clientY) {
  const isTableTarget = el.connectorOverlay.dataset.targetType === "table";
  const padding = isTableTarget ? 14 : 18;
  return [...el.connectorOverlay.querySelectorAll(".connector-handle")].some((handle) =>
    pointInExpandedRect(clientX, clientY, handle.getBoundingClientRect(), padding),
  );
}

function pointInExpandedRect(clientX, clientY, rect, padding) {
  return (
    clientX >= rect.left - padding &&
    clientX <= rect.right + padding &&
    clientY >= rect.top - padding &&
    clientY <= rect.bottom + padding
  );
}

function startConnectorDrag(event) {
  if (!scene || !selectedId) return;
  const node = scene.nodes.find((item) => item.id === selectedId);
  if (!node) return;
  event.preventDefault();
  event.stopPropagation();
  const point = event.currentTarget.dataset.point;
  const start = pointOnNode(node, point);
  const dragStart = connectorDragState.start({ fromId: node.id, fromPoint: point, start }, { pointerId: event.pointerId });
  if (!dragStart.started) return;
  setConnectorOverlayActive(true);
  drawTempConnector(event.clientX, event.clientY);
  event.currentTarget.setPointerCapture(event.pointerId);
}

function drawTempConnector(clientX, clientY, snap = null) {
  const connectorDrag = connectorDragState.current();
  if (!connectorDrag) return;
  const path = el.tempConnector.querySelector(".temp-connector-path");
  if (!path) return;
  const finishPerfAudit = perfAuditStart("drawTempConnector");
  el.tempConnector.toggleAttribute("hidden", false);
  const targetId = snap?.targetEl?.dataset?.nodeId || "";
  const endWorld = snap ? snap.point : preciseWorldPointAtClient(clientX, clientY);
  const route = routedArrowGeometry(
    connectorDrag.start,
    endWorld,
    tempConnectorObstacleRects(connectorDrag.fromId, targetId, connectorDrag.start, endWorld),
    {
      fromSide: connectorDrag.fromPoint,
      toSide: snap?.toPoint,
    },
  );
  path.setAttribute("d", buildArrowPathD(route.points.map(screenPointForWorld)));
  finishPerfAudit({
    snap: Boolean(snap),
    nodes: scene?.nodes?.length || 0,
  });
}

function moveConnectorDrag(event) {
  if (!connectorDragState.snapshot().active) return;
  if (!connectorDragState.shouldHandlePointer(event.pointerId)) return;
  const finishPerfAudit = perfAuditStart("moveConnectorDrag");
  const nextSnap = findConnectorTarget(event.clientX, event.clientY);
  connectorDragState.update({
    snap: nextSnap,
    target: connectorTargetPayload(nextSnap),
  });
  updateConnectorSnapHighlight();
  drawTempConnector(event.clientX, event.clientY, nextSnap);
  finishPerfAudit({
    snap: Boolean(nextSnap),
    nodes: scene?.nodes?.length || 0,
  });
}

function endConnectorDrag(event) {
  if (!connectorDragState.snapshot().active) return;
  if (event && !connectorDragState.shouldHandlePointer(event.pointerId)) return;
  el.tempConnector.toggleAttribute("hidden", true);
  const target = connectorDragState.currentSnap() || findConnectorTarget(event.clientX, event.clientY);
  const intent = connectorDragState.finish({ target: connectorTargetPayload(target) }).intent || { type: "cancel" };
  if (intent.type === "connect") {
    const id = uniqueId("arrow");
    const op = applyBoardOperation({
      type: "arrow.create",
      objectId: id,
      from: `${intent.fromId}.${intent.fromPoint}`,
      to: `${intent.targetId}.${intent.toPoint}`,
      block: `:::arrow #${id} from(${intent.fromId}.${intent.fromPoint}) to(${intent.targetId}.${intent.toPoint})
:::`,
    });
    renderAfterBoardOperation(op);
    selectNode(intent.fromId);
    el.status.textContent = `Connected #${intent.fromId} to #${intent.targetId}`;
  }
  updateConnectorSnapHighlight();
  setConnectorOverlayActive(false);
  el.tempConnector.toggleAttribute("hidden", true);
  if (intent.type === "create-wheel") {
    openCreateWheelAt(event.clientX, event.clientY, {
      connector: intent.connector,
      mode: "menu",
    });
  }
}

function connectorTargetPayload(target) {
  const targetId = target?.targetEl?.dataset?.nodeId || target?.targetId || "";
  if (!targetId) return null;
  return {
    targetId,
    toPoint: target.toPoint,
    point: target.point,
  };
}

function nearestPointForTarget(targetEl, clientX, clientY) {
  const rect = targetEl.getBoundingClientRect();
  const distances = [
    ["top", Math.abs(clientY - rect.top)],
    ["right", Math.abs(clientX - rect.right)],
    ["bottom", Math.abs(clientY - rect.bottom)],
    ["left", Math.abs(clientX - rect.left)],
  ];
  distances.sort((a, b) => a[1] - b[1]);
  return distances[0][0];
}

function findConnectorTarget(clientX, clientY) {
  const connectorDrag = connectorDragState.current();
  if (!connectorDrag || !scene) return null;
  const targetEl = document
    .elementsFromPoint(clientX, clientY)
    .map((item) => item.closest?.(".node"))
    .find((item) => item && item.dataset.nodeId !== connectorDrag.fromId);
  if (!targetEl) return null;
  const targetId = targetEl.dataset.nodeId;
  const targetNode = scene.nodes.find((item) => item.id === targetId);
  if (!targetNode) return null;
  const toPoint = nearestPointForTarget(targetEl, clientX, clientY);
  return {
    targetEl,
    toPoint,
    point: pointOnNode(targetNode, toPoint),
  };
}

function updateConnectorSnapHighlight() {
  document.querySelectorAll(".node.connector-snap").forEach((node) => node.classList.remove("connector-snap"));
  const connectorSnap = connectorDragState.currentSnap();
  if (connectorSnap?.targetEl) connectorSnap.targetEl.classList.add("connector-snap");
}

function screenPointForWorld(point) {
  return {
    x: view.x + point.x * view.scale,
    y: view.y + point.y * view.scale,
  };
}

function openCreateWheelAt(clientX, clientY, options = {}) {
  if (!scene) render({ fit: false });
  closeContextMenu();
  cancelCreateWheel();
  const createWheel = createWheelState.open(interactionController.startCreateWheelSession({
    clientX,
    clientY,
    worldCenter: worldPointAtClient(clientX, clientY),
    mode: options.mode || "drag",
    connector: options.connector || null,
  }, createWheelInteractionOptions()), { pointerId: options.pointerId });
  renderCreateWheel();
  updateCreateWheelSelection(clientX, clientY);
  el.status.textContent = createWheelStatusText(createWheel.selection);
}

function createWheelInteractionOptions() {
  return {
    noteVariants: notePalette,
    primaryRadius: 66,
    secondaryRadius: CREATE_WHEEL_SECONDARY_RADIUS,
    noteMagnetRadius: CREATE_WHEEL_NOTE_MAGNET_RADIUS,
    secondaryHitRadius: CREATE_WHEEL_SECONDARY_HIT_RADIUS,
  };
}

function startCreateWheel(event) {
  if (event.button !== 0 || !event.altKey) return false;
  event.preventDefault();
  event.stopPropagation();
  focusViewportForShortcuts();
  try {
    el.viewport.setPointerCapture(event.pointerId);
  } catch {}
  openCreateWheelAt(event.clientX, event.clientY, { mode: "drag", pointerId: event.pointerId });
  return true;
}

function renderCreateWheel() {
  const createWheel = createWheelState.current();
  if (!createWheel) return;
  const overlay = document.createElement("div");
  overlay.className = "create-wheel";
  overlay.style.left = `${createWheel.center.x}px`;
  overlay.style.top = `${createWheel.center.y}px`;
  overlay.innerHTML = createWheelHtml();
  overlay.addEventListener("pointerdown", (event) => event.stopPropagation());
  overlay.addEventListener("pointermove", (event) => {
    if (createWheelState.current()?.mode === "menu") updateCreateWheelSelection(event.clientX, event.clientY);
  });
  overlay.addEventListener("click", (event) => {
    const option = event.target.closest?.("[data-create-kind]");
    if (!option) return;
    event.preventDefault();
    event.stopPropagation();
    finishCreateWheel({
      kind: option.dataset.createKind,
      variant: option.dataset.createVariant || undefined,
    });
  });
  document.body.appendChild(overlay);
  createWheelState.attachOverlay(overlay);
  updateCreateWheelUi();
}

function createWheelHtml() {
  const createWheel = createWheelState.current();
  const primary = createWheelPrimaryOptions();
  const secondary = createWheelSecondaryOptions(createWheel?.selection?.kind);
  const segments = primary.map((option) => createWheelSegmentHtml(option)).join("");
  const subButtons = secondary.map((option) => createWheelButtonHtml(option, "secondary")).join("");
  return `
    <svg class="create-wheel-ring" viewBox="-150 -150 300 300" aria-hidden="true">
      ${segments}
      <g class="create-wheel-hub-zone" data-create-kind="note">
        <title>Sticky note</title>
        <circle class="create-wheel-hub" cx="0" cy="0" r="${CREATE_WHEEL_HUB_RADIUS}"></circle>
        ${createWheelIconSvg("note", 0, 0, "hub")}
        <rect class="create-wheel-hub-label-bg" x="-34" y="27" width="68" height="20" rx="10"></rect>
        <text class="create-wheel-hub-label" x="0" y="37" text-anchor="middle" dominant-baseline="middle">Sticky</text>
      </g>
    </svg>
    ${subButtons}
  `;
}

function createWheelSegmentHtml(option) {
  const path = donutSegmentPath(option.startAngle, option.endAngle, CREATE_WHEEL_INNER_RADIUS, CREATE_WHEEL_OUTER_RADIUS);
  const icon = polarPoint(CREATE_WHEEL_ICON_RADIUS, option.angle);
  const label = polarPoint(CREATE_WHEEL_ICON_RADIUS + 24, option.angle);
  const labelText = option.short || option.label;
  const labelWidth = Math.max(48, Math.min(92, labelText.length * 7 + 20));
  const colorStyle = option.color ? ` style="--wheel-sector-color:${escapeAttr(option.color)}"` : "";
  return `
    <g class="create-wheel-segment-group" data-create-kind="${escapeAttr(option.kind)}"${colorStyle}>
      <title>${escapeHtml(option.label)}</title>
      <path class="create-wheel-segment" d="${path}"></path>
      ${createWheelIconSvg(option.icon || option.kind, icon.x, icon.y)}
      <rect class="create-wheel-segment-label-bg" x="${formatScreenCoord(label.x - labelWidth / 2)}" y="${formatScreenCoord(label.y - 10)}" width="${formatScreenCoord(labelWidth)}" height="20" rx="10"></rect>
      <text class="create-wheel-segment-label" x="${formatScreenCoord(label.x)}" y="${formatScreenCoord(label.y)}" text-anchor="middle" dominant-baseline="middle">${escapeHtml(labelText)}</text>
    </g>
  `;
}

function createWheelIconSvg(icon, x, y, extraClass = "") {
  const tx = formatScreenCoord(x);
  const ty = formatScreenCoord(y);
  const cls = `create-wheel-sector-icon ${escapeAttr(icon)}${extraClass ? ` ${escapeAttr(extraClass)}` : ""}`;
  if (icon === "note") {
    return `<g class="${cls}" transform="translate(${tx} ${ty})"><rect x="-10" y="-10" width="20" height="20" rx="3"></rect><path d="M4 -10 L10 -4 L4 -4 Z"></path><path d="M-5 3 H5"></path></g>`;
  }
  if (icon === "shape") {
    return `<g class="${cls}" transform="translate(${tx} ${ty})"><rect x="-11" y="-8" width="15" height="15" rx="3"></rect><circle cx="6" cy="4" r="6"></circle></g>`;
  }
  if (icon === "table") {
    return `<g class="${cls}" transform="translate(${tx} ${ty})"><rect x="-11" y="-11" width="22" height="22" rx="3"></rect><path d="M-11 -4 H11 M-11 4 H11 M-4 -11 V11 M4 -11 V11"></path></g>`;
  }
  if (icon === "frame") {
    return `<g class="${cls}" transform="translate(${tx} ${ty})"><rect x="-12" y="-9" width="24" height="18" rx="2"></rect><path d="M-7 -4 H7 M-7 4 H2"></path></g>`;
  }
  return `<g class="${cls}" transform="translate(${tx} ${ty})"><circle cx="0" cy="0" r="10"></circle></g>`;
}

function createWheelButtonHtml(option, ring = "secondary") {
  const style = `--wheel-x:${roundCoord(option.x)}px;--wheel-y:${roundCoord(option.y)}px;${option.color ? `--wheel-color:${escapeAttr(option.color)};` : ""}`;
  const variantAttr = option.variant ? ` data-create-variant="${escapeAttr(option.variant)}"` : "";
  const swatch = option.color ? `<span class="create-wheel-swatch" aria-hidden="true"></span>` : "";
  const icon = option.icon ? `<span class="create-wheel-shape-icon ${escapeAttr(option.icon)}" aria-hidden="true"></span>` : "";
  const label = option.short || option.label;
  return `<button class="create-wheel-option ${ring}" type="button" data-create-kind="${escapeAttr(option.kind)}"${variantAttr} style="${style}" title="${escapeAttr(option.label)}" aria-label="${escapeAttr(option.label)}" data-wheel-label="${escapeAttr(label)}">${swatch}${icon}<span>${escapeHtml(label)}</span></button>`;
}

function createWheelPrimaryOptions() {
  return interactionController.createWheelPrimaryOptions(createWheelInteractionOptions());
}

function createWheelSecondaryOptions(kind) {
  return interactionController.createWheelSecondaryOptions(kind, createWheelInteractionOptions());
}

function donutSegmentPath(startAngle, endAngle, innerRadius, outerRadius) {
  const startOuter = polarPoint(outerRadius, startAngle);
  const endOuter = polarPoint(outerRadius, endAngle);
  const startInner = polarPoint(innerRadius, startAngle);
  const endInner = polarPoint(innerRadius, endAngle);
  const largeArc = Math.abs(endAngle - startAngle) > 180 ? 1 : 0;
  return [
    `M ${formatScreenCoord(startOuter.x)} ${formatScreenCoord(startOuter.y)}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${formatScreenCoord(endOuter.x)} ${formatScreenCoord(endOuter.y)}`,
    `L ${formatScreenCoord(endInner.x)} ${formatScreenCoord(endInner.y)}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${formatScreenCoord(startInner.x)} ${formatScreenCoord(startInner.y)}`,
    "Z",
  ].join(" ");
}

function polarPoint(radius, angle) {
  const radians = angle * Math.PI / 180;
  return {
    x: Math.cos(radians) * radius,
    y: Math.sin(radians) * radius,
  };
}

function updateCreateWheelSelection(clientX, clientY) {
  const createWheel = createWheelState.current();
  if (!createWheel) return null;
  const result = interactionController.updateCreateWheelSelection(
    createWheel,
    { clientX, clientY },
    createWheelInteractionOptions(),
  );
  if (!result) return null;
  const nextCreateWheel = createWheelState.update(result.session);
  if (result.kindChanged && nextCreateWheel?.overlay) {
    nextCreateWheel.overlay.innerHTML = createWheelHtml();
  }
  updateCreateWheelUi();
  if (result.selectionChanged) {
    el.status.textContent = createWheelStatusText(nextCreateWheel?.selection);
  }
  return nextCreateWheel?.selection || null;
}

function createWheelSelectionKey(selection) {
  return interactionController.createWheelSelectionKey(selection);
}

function createWheelSelectionLabel(selection) {
  if (!selection?.kind) return "object";
  if (selection.kind === "note") {
    const color = notePaletteColor(selection.variant || notePalette[0]?.color);
    return `${color.name || "Sticky"} sticky note`;
  }
  if (selection.kind === "shape") {
    const labels = {
      rect: "rectangle",
      ellipse: "oval",
      diamond: "diamond",
      arrow: "arrow",
    };
    return labels[selection.variant] || "shape";
  }
  if (selection.kind === "table") return "table";
  if (selection.kind === "frame") return "frame";
  return selection.kind;
}

function createWheelStatusText(selection) {
  const label = createWheelSelectionLabel(selection);
  return createWheelState.current()?.connector
    ? `Release to connect a ${label}`
    : `Release to add a ${label}`;
}

function updateCreateWheelUi() {
  const createWheel = createWheelState.current();
  if (!createWheel?.overlay) return;
  createWheel.overlay.querySelectorAll("[data-create-kind]").forEach((button) => {
    const active = button.dataset.createKind === createWheel.selection?.kind &&
      (!button.dataset.createVariant || button.dataset.createVariant === String(createWheel.selection?.variant || ""));
    button.classList.toggle("active", active);
  });
}

function moveCreateWheel(event) {
  const createWheel = createWheelState.current();
  if (!createWheel || createWheel.mode !== "drag") return;
  event.preventDefault();
  updateCreateWheelSelection(event.clientX, event.clientY);
}

function endCreateWheel(event) {
  const createWheel = createWheelState.current();
  if (!createWheel || createWheel.mode !== "drag") return;
  if (!createWheelState.shouldAcceptPointer(event.pointerId)) return;
  event.preventDefault();
  updateCreateWheelSelection(event.clientX, event.clientY);
  finishCreateWheel();
}

function cancelCreateWheel() {
  createWheelState.clear();
}

function finishCreateWheel(selection = createWheelState.current()?.selection) {
  const wheel = createWheelState.current();
  if (!wheel || !selection?.kind) return;
  const connector = wheel.connector;
  const result = createWheelObject(selection.kind, selection.variant, wheel.worldCenter);
  if (!result) {
    cancelCreateWheel();
    return;
  }
  const ops = [result.op];
  if (connector) {
    const arrowOp = createArrowToCreatedObject(connector, result);
    if (arrowOp) ops.push(arrowOp);
  }
  renderAfterBoardOperations(ops);
  maybePostHomeTutorialCreateWheelAction(selection, result);
  selectNode(result.id, { focusBoard: !connector });
  if (result.kind === "note") startNoteEditing(result.id);
  el.status.textContent = connector
    ? `Connected #${connector.fromId} to #${result.id}`
    : `Added #${result.id}`;
  cancelCreateWheel();
}

function createWheelObject(kind, variant, centerPoint) {
  const spec = createWheelObjectSpec(kind, variant, centerPoint);
  if (!spec) return null;
  const op = applyBoardOperation({
    type: "object.create",
    objectId: spec.id,
    block: spec.block,
  });
  return { ...spec, op };
}

function createWheelObjectSpec(kind, variant, centerPoint) {
  if (kind === "note") {
    const id = uniqueId("note");
    const width = NOTE_BASE_SIZE;
    const height = NOTE_BASE_SIZE;
    const topLeft = topLeftFromCenter(centerPoint, width, height);
    const color = notePaletteColor(variant || notePalette[0]?.color).color;
    return {
      id,
      kind: "note",
      x: topLeft.x,
      y: topLeft.y,
      width,
      height,
      block: `:::note #${id} at(${topLeft.x},${topLeft.y}) size(${width},${height}) color=${color}
:::`,
    };
  }
  if (kind === "shape") {
    const shapeKind = ["rect", "ellipse", "diamond", "arrow"].includes(variant) ? variant : "rect";
    const size = shapeDefaultSize(shapeKind);
    const topLeft = topLeftFromCenter(centerPoint, size.width, size.height);
    const strokeWidth = shapeKind === "arrow" || shapeKind === "line" ? 3 : 0;
    const id = uniqueId("shape");
    return {
      id,
      kind: "shape",
      x: topLeft.x,
      y: topLeft.y,
      width: size.width,
      height: size.height,
      block: `:::shape #${id} at(${topLeft.x},${topLeft.y}) size(${size.width},${size.height}) kind=${shapeKind} fill=#DCE3EA stroke=#2F3542 strokeWidth=${strokeWidth} fillOpacity=0.95 strokeOpacity=1
:::`,
    };
  }
  if (kind === "table") {
    const id = uniqueId("table");
    const width = 560;
    const height = 230;
    const topLeft = topLeftFromCenter(centerPoint, width, height);
    return {
      id,
      kind: "table",
      x: topLeft.x,
      y: topLeft.y,
      width,
      height,
      block: `:::table #${id} at(${topLeft.x},${topLeft.y}) size(${width},${height}) rows=4 cols=3
${serializeTableData(defaultTableData())}
:::`,
    };
  }
  if (kind === "frame") {
    const id = uniqueId("frame");
    const width = 640;
    const height = 420;
    const topLeft = topLeftFromCenter(centerPoint, width, height);
    return {
      id,
      kind: "frame",
      x: topLeft.x,
      y: topLeft.y,
      width,
      height,
      block: `:::frame #${id} at(${topLeft.x},${topLeft.y}) size(${width},${height})
Frame
:::`,
    };
  }
  return null;
}

function topLeftFromCenter(centerPoint, width, height) {
  return {
    x: roundCoord(centerPoint.x - width / 2),
    y: roundCoord(centerPoint.y - height / 2),
  };
}

function createArrowToCreatedObject(connector, target) {
  const id = uniqueId("arrow");
  const toPoint = nearestAnchorForRectToward(target, connector.start);
  return applyBoardOperation({
    type: "arrow.create",
    objectId: id,
    from: `${connector.fromId}.${connector.fromPoint}`,
    to: `${target.id}.${toPoint}`,
    block: `:::arrow #${id} from(${connector.fromId}.${connector.fromPoint}) to(${target.id}.${toPoint})
:::`,
  });
}

function nearestAnchorForRectToward(rect, toward) {
  const center = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
  const dx = (toward?.x || center.x) - center.x;
  const dy = (toward?.y || center.y) - center.y;
  if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? "left" : "right";
  return dy < 0 ? "top" : "bottom";
}

function startTableTrackResize(event, node, axis, index) {
  if (!scene || !node || node.type !== "table") return;
  if (isLockedByOther(node.id)) {
    el.status.textContent = `Locked by ${lockInfo(node.id)?.name || "someone"}`;
    return;
  }
  const safeIndex = Number(index);
  if (!Number.isFinite(safeIndex) || safeIndex < 0) return;
  const grid = event.currentTarget.closest(".table-grid");
  if (!grid) return;
  const tableElement = grid.closest(".table-node");
  const data = tableDataForNode(node);
  const startSizes = axis === "row" ? tableRowHeights(node, data.length) : tableColumnWidths(node, tableColumnCount(data));
  if (!startSizes[safeIndex + 1]) return;

  event.preventDefault();
  event.stopPropagation();
  selectNode(node.id, { focusBoard: false });
  acquireEditLock(node.id);
  const resizeStart = tableTrackResizeState.start({
    node,
    axis,
    index: safeIndex,
    clientX: event.clientX,
    clientY: event.clientY,
    sizes: startSizes,
    minSize: axis === "row" ? 30 : 44,
    grid,
    tableElement,
  }, { pointerId: event.pointerId });
  if (!resizeStart.started) return;
  setTableNodePreviewLabel(tableElement, tableTrackPreviewLabel(axis, safeIndex, startSizes), "track");
  event.currentTarget.setPointerCapture?.(event.pointerId);
}

function moveTableTrackResize(event) {
  if (!tableTrackResizeState.snapshot().active) return;
  if (!tableTrackResizeState.shouldHandlePointer(event.pointerId)) return;
  const trackUpdate = tableTrackResizeState.update({
    clientX: event.clientX,
    clientY: event.clientY,
    scale: view.scale,
  });
  if (!trackUpdate.updated) return;
  const activeResize = tableTrackResizeState.current();
  const sizes = trackUpdate.result.sizes;
  applyTableTrackPreview(activeResize.grid, activeResize.axis, sizes);
  setTableNodePreviewLabel(
    activeResize.tableElement,
    tableTrackPreviewLabel(activeResize.axis, activeResize.index, sizes),
    "track",
  );
  el.status.textContent = tableTrackPreviewLabel(activeResize.axis, activeResize.index, sizes);
}

function endTableTrackResize(event = {}) {
  if (!tableTrackResizeState.snapshot().active) return;
  if (event && !tableTrackResizeState.shouldHandlePointer(event.pointerId)) return;
  const activeResize = tableTrackResizeState.current();
  const { node, axis, tableElement } = activeResize;
  const trackFinish = tableTrackResizeState.finish({
    cancelled: event?.type === "pointercancel",
  }).intent || { operation: null };
  clearTableNodePreviewLabel(tableElement);
  releaseEditLock(node.id);
  if (!trackFinish.operation) return;
  const committedOp = applyBoardOperation(trackFinish.operation);
  renderAfterBoardOperation(committedOp);
  selectNode(node.id);
  el.status.textContent = axis === "col" ? "Column width changed" : "Row height changed";
}

function tableTrackPreviewLabel(axis, index, sizes) {
  return axis === "col"
    ? `Column split ${index + 1}/${index + 2}`
    : `Row split ${index + 1}/${index + 2}`;
}

function setTableNodePreviewLabel(tableElement, label, mode) {
  if (!tableElement) return;
  tableElement.dataset.previewLabel = label;
  tableElement.classList.toggle("table-resizing", mode === "resize");
  tableElement.classList.toggle("table-track-resizing", mode === "track");
}

function clearTableNodePreviewLabel(tableElement) {
  if (!tableElement) return;
  tableElement.classList.remove("table-resizing", "table-track-resizing");
  delete tableElement.dataset.previewLabel;
}

function applyTableResizePreview(node, target, width, height, baseLayout = {}) {
  if (!node || !target) return null;
  const grid = target.querySelector(".table-grid");
  const layout = tableResizePreviewLayout(node, width, height, baseLayout);
  applyTableTrackPreview(grid, "col", layout.colWidths);
  applyTableTrackPreview(grid, "row", layout.rowHeights);
  setTableNodePreviewLabel(
    target,
    tablePreviewStructureLabel(layout.columns, layout.rows, width, height),
    "resize",
  );
  return layout;
}

function applyTableTrackPreview(grid, axis, sizes) {
  if (!grid) return;
  if (axis === "col") {
    grid.style.gridTemplateColumns = gridTemplatePx(sizes);
    grid.dataset.colWidths = formatTrackSizes(sizes);
  } else {
    grid.style.gridTemplateRows = gridTemplatePx(sizes);
    grid.dataset.rowHeights = formatTrackSizes(sizes);
  }
  let position = 0;
  grid.querySelectorAll(`.table-track-handle.${axis}`).forEach((handle, handleIndex) => {
    position += sizes[handleIndex] || 0;
    handle.style[axis === "col" ? "left" : "top"] = `${roundCoord(position)}px`;
  });
}

function startShapeResize(event) {
  if (!scene || !selectedId) return;
  const node = scene.nodes.find((item) => item.id === selectedId);
  if (!node || node.type === "origin" || node.type === "card") return;
  event.preventDefault();
  event.stopPropagation();
  beginHistoryBatch();

  const tableData = node.type === "table" ? tableDataForNode(node) : null;
  const tableColumns = tableData ? tableColumnCount(tableData) : 0;
  const tableRows = tableData ? tableData.length : 0;
  const resizeStart = shapeResizeState.start({
    node,
    startColWidths: tableData ? tableColumnWidths(node, tableColumns) : null,
    startRowHeights: tableData ? tableRowHeights(node, tableRows) : null,
    tableColumns,
    tableRows,
    handle: event.currentTarget.dataset.handle,
    clientX: event.clientX,
    clientY: event.clientY,
  }, {
    pointerId: event.pointerId,
  });
  if (!resizeStart.started) {
    endHistoryBatch();
    return;
  }
  if (node.type === "table") {
    const target = document.querySelector(`[data-node-id="${CSS.escape(node.id)}"]`);
    setTableNodePreviewLabel(target, tablePreviewStructureLabel(tableColumns, tableRows, node.width, node.height), "resize");
  }
  event.currentTarget.setPointerCapture(event.pointerId);
}

function moveShapeResize(event) {
  if (!shapeResizeState.snapshot().active) return;
  if (!shapeResizeState.shouldHandlePointer(event.pointerId)) return;
  const resizeUpdate = shapeResizeState.update({
    clientX: event.clientX,
    clientY: event.clientY,
    scale: view.scale,
    minSize: 32,
  });
  if (!resizeUpdate.updated || !resizeUpdate.result) return;
  const activeResize = resizeUpdate.session;
  const { x, y, width, height } = resizeUpdate.result.rect;

  const target = document.querySelector(`[data-node-id="${CSS.escape(activeResize.node.id)}"]`);
  if (target) {
    target.style.left = `${x}px`;
    target.style.top = `${y}px`;
    target.style.width = `${width}px`;
    target.style.height = `${height}px`;
    if (activeResize.node.type === "table") {
      applyTableResizePreview(activeResize.node, target, width, height, {
        columns: activeResize.tableColumns,
        rows: activeResize.tableRows,
        colWidths: activeResize.startColWidths,
        rowHeights: activeResize.startRowHeights,
      });
    }
    activeResize.node.x = x;
    activeResize.node.y = y;
    activeResize.node.width = width;
    activeResize.node.height = height;
    el.posXInput.value = x;
    el.posYInput.value = y;
    el.widthInput.value = width;
    el.heightInput.value = height;
    updateShapeOverlay();
    updateConnectorOverlay();
    scheduleDragConnectorPreview();
  }
}

function endShapeResize(event = {}) {
  if (!shapeResizeState.snapshot().active) return;
  if (event && !shapeResizeState.shouldHandlePointer(event.pointerId)) return;
  const activeResize = shapeResizeState.current();
  const target = document.querySelector(`[data-node-id="${CSS.escape(activeResize.node.id)}"]`);
  if (target) {
    const finishResult = shapeResizeState.finish({
      cancelled: event?.type === "pointercancel",
    });
    const resizeFinish = finishResult.intent || { operation: null };
    const finishedSession = finishResult.session || activeResize;
    clearTableNodePreviewLabel(target);
    if (resizeFinish.operation) {
      const { x, y, width, height } = resizeFinish.operation;
      const op = {
        ...resizeFinish.operation,
        previous: { ...resizeFinish.operation.previous },
      };
      if (finishedSession.node.type === "table") {
        const colWidths = finishedSession.startColWidths || [];
        const rowHeights = finishedSession.startRowHeights || [];
        op.previous.colWidths = colWidths;
        op.previous.rowHeights = rowHeights;
        op.colWidths = scaleTrackSizes(colWidths, width, 44);
        op.rowHeights = scaleTrackSizes(rowHeights, height - (tableViewMode(finishedSession.node) === "titled" ? 33 : 0), 30);
      }
      const committedOp = applyBoardOperation(op);
      renderAfterBoardOperation(committedOp);
      selectNode(finishedSession.node.id);
      el.status.textContent = `Resized #${finishedSession.node.id}`;
    }
  } else {
    shapeResizeState.clear();
  }
  endHistoryBatch();
}

function startRotateDrag(event) {
  if (!scene || !selectedId) return;
  const node = scene.nodes.find((item) => item.id === selectedId);
  const target = document.querySelector(`[data-node-id="${CSS.escape(selectedId)}"]`);
  if (!node || node.type === "origin") return;
  event.preventDefault();
  event.stopPropagation();
  const rect = target?.getBoundingClientRect();
  const center = rect
    ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
    : {
        x: event.clientX,
        y: event.clientY,
      };
  const rotateStart = objectRotateState.start({
    node,
    center,
    clientX: event.clientX,
    clientY: event.clientY,
  }, {
    pointerId: event.pointerId,
  });
  if (!rotateStart.started) return;
  beginHistoryBatch();
  event.currentTarget.setPointerCapture(event.pointerId);
}

function moveRotateDrag(event) {
  if (!objectRotateState.snapshot().active) return;
  if (!objectRotateState.shouldHandlePointer(event.pointerId)) return;
  const rotateUpdate = objectRotateState.update({
    clientX: event.clientX,
    clientY: event.clientY,
    snapToIncrement: event.altKey,
    snapIncrement: 15,
  });
  if (!rotateUpdate.updated || !rotateUpdate.result) return;
  const snapped = rotateUpdate.result.rotate;
  const target = document.querySelector(`[data-node-id="${CSS.escape(rotateUpdate.session.node.id)}"]`);
  if (target) target.style.transform = `rotate(${snapped}deg)`;
  el.rotateInput.value = snapped;
  updateShapeOverlay();
  updateConnectorOverlay();
  el.status.textContent = `Rotate ${snapped}deg`;
}

function endRotateDrag(event) {
  const snapshot = objectRotateState.snapshot();
  if (!snapshot.active) return;
  if (!objectRotateState.shouldHandlePointer(event.pointerId)) return;
  const id = snapshot.nodeId;
  const rotateUpdate = objectRotateState.update({
    clientX: event.clientX,
    clientY: event.clientY,
    snapToIncrement: event.altKey,
    snapIncrement: 15,
  });
  const rotateFinish = objectRotateState.finish({ cancelled: false }).intent || { operation: null };
  endHistoryBatch();
  if (rotateFinish.operation) {
    const committedOp = applyBoardOperation(rotateFinish.operation);
    renderAfterBoardOperation(committedOp);
    selectNode(id);
  }
}

function cancelRotateDrag(event) {
  if (!objectRotateState.snapshot().active) return;
  if (event && !objectRotateState.shouldHandlePointer(event.pointerId)) return;
  objectRotateState.clear();
  endHistoryBatch();
}

function enterCropMode(nodeId) {
  const node = scene?.nodes.find((item) => item.id === nodeId);
  if (!node || node.type !== "media") return;
  mediaCropOverlayAdapter.clearEditingNodes();
  const crop = parseCrop(node.crop);
  mediaCropState.enter({
    nodeId,
    crop,
    original: originalMediaRectForCrop(node, crop),
  });
  updateShapeOverlay();
  updateConnectorOverlay();
  updateCropOverlay();
  el.status.textContent = `Cropping #${nodeId}`;
}

function exitCropMode() {
  const result = mediaCropState.exit();
  if (!result.hadActive && !result.hadResize && !result.hadPan) return;
  mediaCropOverlayAdapter.clearOriginalPreview();
  mediaCropOverlayAdapter.clearEditingNodes();
  mediaCropOverlayAdapter.hideOverlay();
  updateShapeOverlay();
  updateConnectorOverlay();
}

function updateCropOverlay() {
  const activeCrop = mediaCropState.readCropMode();
  if (!activeCrop || !scene) {
    mediaCropOverlayAdapter.hideOverlay();
    return;
  }
  const node = scene.nodes.find((item) => item.id === activeCrop.nodeId);
  if (!node) {
    exitCropMode();
    return;
  }

  const original = activeCrop.original || originalMediaRectForCrop(node, parseCrop(node.crop));
  mediaCropOverlayAdapter.renderOverlay({
    node,
    crop: activeCrop.crop,
    original,
  });
}

function startCropResize(event) {
  const activeCrop = mediaCropState.readCropMode();
  if (!activeCrop) return;
  const node = scene.nodes.find((item) => item.id === activeCrop.nodeId);
  if (!node) return;
  event.preventDefault();
  event.stopPropagation();
  beginHistoryBatch();
  const resizeSession = interactionController.startMediaCropResizeSession({
    node,
    handle: event.currentTarget.dataset.cropHandle,
    clientX: event.clientX,
    clientY: event.clientY,
    crop: activeCrop.crop,
    original: activeCrop.original || originalMediaRectForCrop(node, parseCrop(node.crop)),
  });
  mediaCropState.startResize(resizeSession);
  event.currentTarget.setPointerCapture(event.pointerId);
}

function moveCropResize(event) {
  const resizeSession = mediaCropState.readResize();
  if (!resizeSession) return;
  const cropUpdate = interactionController.updateMediaCropResizeSession(resizeSession, {
    clientX: event.clientX,
    clientY: event.clientY,
    scale: view.scale,
  });
  if (!cropUpdate) return;
  mediaCropState.updateResize(cropUpdate.session, cropUpdate.crop);
  const activeCrop = mediaCropState.readCropMode();
  if (!activeCrop) return;
  mediaCropOverlayAdapter.applyCropPreview(activeCrop.nodeId, cropUpdate.session.original, activeCrop.crop);
  updateCropOverlay();
}

function endCropResize(event) {
  const resizeSession = mediaCropState.readResize();
  const activeCrop = mediaCropState.readCropMode();
  if (!resizeSession || !activeCrop) return;
  const nodeId = activeCrop.nodeId;
  const cropFinish = interactionController.finishMediaCropResizeSession(resizeSession, {
    crop: activeCrop.crop,
    cancelled: event?.type === "pointercancel",
  });
  if (cropFinish.operation) {
    const op = cropFinish.operation;
    const committedOp = applyBoardOperation({
      type: "media.crop",
      objectId: op.objectId,
      previous: {
        crop: formatCrop(op.previous.crop),
        x: op.previous.x,
        y: op.previous.y,
        width: op.previous.width,
        height: op.previous.height,
      },
      crop: formatCrop(op.crop),
      x: op.x,
      y: op.y,
      width: op.width,
      height: op.height,
    });
    mediaCropState.clearResize();
    endHistoryBatch();
    renderAfterBoardOperation(committedOp);
    enterCropMode(nodeId);
    return;
  }
  mediaCropState.clearResize();
  endHistoryBatch();
  render({ fit: false });
  enterCropMode(nodeId);
}

function startMediaCropPan(event, node) {
  const startCrop = parseCrop(node.crop);
  if (startCrop.w >= 0.999 && startCrop.h >= 0.999) return false;
  event.preventDefault();
  event.stopPropagation();
  beginHistoryBatch();
  const panSession = interactionController.startMediaCropPanSession({
    node,
    clientX: event.clientX,
    clientY: event.clientY,
    crop: startCrop,
  });
  mediaCropState.startPan(panSession);
  mediaCropOverlayAdapter.setPanning(node.id, true);
  try {
    event.currentTarget.setPointerCapture?.(event.pointerId);
  } catch {
    el.viewport.setPointerCapture?.(event.pointerId);
  }
  el.status.textContent = `Pan crop #${node.id}`;
  return true;
}

function moveMediaCropPan(event) {
  const panSession = mediaCropState.readPan();
  if (!panSession) return;
  event.preventDefault();
  const cropPanUpdate = interactionController.updateMediaCropPanSession(panSession, {
    clientX: event.clientX,
    clientY: event.clientY,
    scale: view.scale,
  });
  if (!cropPanUpdate) return;
  mediaCropState.updatePan(cropPanUpdate.session);
  mediaCropOverlayAdapter.applyCrop(cropPanUpdate.session.node.id, cropPanUpdate.session.crop);
}

function endMediaCropPan(event) {
  const panSession = mediaCropState.readPan();
  if (!panSession) return;
  const { node } = panSession;
  const cropPanFinish = interactionController.finishMediaCropPanSession(panSession, {
    cancelled: event?.type === "pointercancel",
  });
  mediaCropState.clearPan();
  mediaCropOverlayAdapter.setPanning(node.id, false);
  endHistoryBatch();
  if (!cropPanFinish.operation) {
    if (cropPanFinish.cancelled) {
      render({ fit: false });
      selectNode(node.id);
    }
    return;
  }
  const committedOp = applyBoardOperation({
    type: "media.crop",
    objectId: cropPanFinish.operation.objectId,
    previous: { crop: formatCrop(cropPanFinish.operation.previous.crop) },
    crop: formatCrop(cropPanFinish.operation.crop),
  });
  renderAfterBoardOperation(committedOp);
  selectNode(node.id);
}

function resetMediaCrop(nodeId = mediaCropState.readCropMode()?.nodeId || selectedId) {
  const node = scene?.nodes.find((item) => item.id === nodeId);
  if (!node || node.type !== "media") return;
  const currentCrop = parseCrop(node.crop);
  const original = originalMediaRectForCrop(node, currentCrop);
  const committedOp = applyBoardOperation({
    type: "media.crop",
    objectId: node.id,
    previous: {
      crop: formatCrop(currentCrop),
      x: roundCoord(node.x),
      y: roundCoord(node.y),
      width: roundCoord(node.width),
      height: roundCoord(node.height),
    },
    crop: "0,0,1,1",
    x: original.x,
    y: original.y,
    width: original.width,
    height: original.height,
  });
  renderAfterBoardOperation(committedOp);
  selectNode(node.id, { focusBoard: true });
  enterCropMode(node.id);
  el.status.textContent = `Reset crop for #${node.id}`;
}

function finishInlineTextEditOnOutside(event) {
  const active = document.activeElement;
  if (!active?.matches?.(`${activeInlineRichEditSelector}, .shape-label[contenteditable='true']`)) return;
  if (active.contains(event.target)) return;
  if (event.target.closest?.("#formulaHelp, #formulaArgHelp, #rangeValuePopover, #source, #inspector, .arrow-inline-editor")) return;
  if (isFormulaReferencePointerEvent(event)) return;
  active.blur();
}

function formulaReferenceTargetFromPointer(event) {
  if (!scene || !event || !Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return null;
  const elements = document.elementsFromPoint(event.clientX, event.clientY);
  const cell = elements
    .map((item) => item.closest?.(".table-cell"))
    .find(Boolean);
  if (cell) {
    const tableElement = cell.closest(".table-node");
    const tableId = tableElement?.dataset?.nodeId;
    if (tableId) return { kind: "cell", tableId, cell };
  }
  const nodeElement = elements
    .map((item) => item.closest?.(".node"))
    .find((item) => item?.dataset?.nodeId);
  const node = nodeElement ? scene.nodes.find((item) => item.id === nodeElement.dataset.nodeId) : null;
  return node ? { kind: "node", node } : null;
}

function isFormulaReferencePointerEvent(event) {
  if (!isFormulaEditingActive()) return false;
  const target = formulaReferenceTargetFromPointer(event);
  return Boolean(target && formulaReferenceForTarget(target));
}

function isShiftSelectModifier(event) {
  return (event.shiftKey || isPressedKey("shift")) && !event.altKey;
}

function handleShiftMultiSelectCapture(event) {
  const shiftSelect = isShiftSelectModifier(event);
  const viewportContainsTarget = el.viewport.contains(event.target);
  const blockedTarget = viewportContainsTarget && Boolean(
    event.target.closest?.(".table-cell, .table-track-handle, .table-edge-tab, .table-display-toggle") ||
      event.target.closest?.("input, textarea, select, #source, #inspector, #shapeMenu, #gameMenu, #pluginBrowser, #themeMenu, #tomcMenu, #contextMenu, #formulaHelp, #formulaArgHelp, .task-item, .task-box, .resize-handle, .rotate-handle, .connector-handle, .crop-handle"),
  );
  const shouldHitTestNode = shiftSelect && event.button === 0 && viewportContainsTarget && !blockedTarget;
  const nodeElement = shouldHitTestNode
    ? document
      .elementsFromPoint(event.clientX, event.clientY)
      .map((item) => item.closest?.(".node"))
      .find((item) => item?.dataset?.nodeId)
    : null;
  const intent = interactionController.shiftMultiSelectCaptureIntent({
    shiftSelect,
    button: event.button,
    viewportContainsTarget,
    blockedTarget,
    nodeId: nodeElement?.dataset?.nodeId || "",
    frameInterior: Boolean(nodeElement?.classList.contains("frame-node") && !isFrameEdgeEvent(event, nodeElement)),
  });
  if (intent.action === "ignore") return false;
  if (intent.action === "suppress-frame-interior") {
    event.preventDefault();
    event.stopPropagation();
    clickSuppressionState.suppressNodeAndViewportClick();
    return true;
  }
  finishInlineTextEditOnOutside(event);
  event.preventDefault();
  event.stopPropagation();
  toggleNodeSelection(intent.nodeId);
  clickSuppressionState.suppressNodeAndViewportClick();
  return true;
}

function isTableInternalDragTarget(event) {
  const target = event?.target;
  if (!target?.closest) return false;
  if (target.closest(".table-title, .table-drag-tab")) return false;
  if (target.closest(".table-edge-tab, .table-track-handle, .table-display-toggle")) return false;
  return Boolean(target.closest(".table-grid, .table-cell, .table-column-label-row"));
}

function startViewportPan(event) {
  const panStart = viewportPanState.start({
    button: event.button,
    clientX: event.clientX,
    clientY: event.clientY,
    viewX: view.x,
    viewY: view.y,
  }, {
    pointerId: event.pointerId,
  });
  if (!panStart.started) return false;
  event.preventDefault();
  event.stopPropagation();
  commitArrowEditor();
  el.viewport.classList.add("panning");
  try {
    el.viewport.setPointerCapture(event.pointerId);
  } catch {
    event.currentTarget?.setPointerCapture?.(event.pointerId);
  }
  return true;
}

function updateViewportPan(event) {
  if (!viewportPanState.snapshot().active) return false;
  if (!viewportPanState.shouldHandlePointer(event.pointerId)) return false;
  const panUpdate = viewportPanState.update({
    clientX: event.clientX,
    clientY: event.clientY,
  });
  if (!panUpdate.updated || !panUpdate.result?.view) return false;
  view = viewportState.setView({ ...view, x: panUpdate.result.view.x, y: panUpdate.result.view.y });
  applyView();
  return true;
}

function endViewportPan(event) {
  if (viewportPanState.snapshot().active && !viewportPanState.shouldHandlePointer(event.pointerId)) {
    return { hadPan: false, suppressContextMenu: false };
  }
  const panFinish = viewportPanState.finish().intent || { hadPan: false, suppressContextMenu: false };
  el.viewport.classList.remove("panning");
  return panFinish;
}

function cancelViewportPan(event) {
  if (event && viewportPanState.snapshot().active && !viewportPanState.shouldHandlePointer(event.pointerId)) return;
  if (!viewportPanState.clear().cleared) return;
  el.viewport.classList.remove("panning");
}

function isFrameEdgeEvent(event, element) {
  if (!element?.classList?.contains("frame-node")) return false;
  const rect = element.getBoundingClientRect();
  const inset = Math.max(10, Math.min(24, Math.min(rect.width, rect.height) * 0.08));
  return (
    event.clientX - rect.left <= inset ||
    rect.right - event.clientX <= inset ||
    event.clientY - rect.top <= inset ||
    rect.bottom - event.clientY <= inset
  );
}

function toggleNodeSelection(id) {
  if (!id) return;
  const selection = syncBoardSelectionGlobals(boardSelectionState.toggleNode(id));
  applySelection();
  if (selection.sourceSyncId) syncSourceSelectionForObject(selection.sourceSyncId);
  else clearSourceBlockHighlight();
  refreshInspector();
  updateShapeOverlay();
  updateConnectorOverlay();
  exitCropMode();
  focusViewportForShortcuts();
  updatePresenceSoon();
  el.status.textContent = selection.total ? `Selected ${selection.total}` : "No selection";
}

function startNumberScrub(event) {
  const input = event.target.closest?.("input");
  const scrub = numberScrubState.start({
    altKey: event.altKey,
    button: event.button,
    clientX: event.clientX,
    input: input
      ? {
          type: input.type,
          step: input.step,
          min: input.min,
          max: input.max,
          value: input.value,
          inScrubSurface: isScrubbableInput(input),
        }
      : null,
  });
  if (!scrub.started) return;
  event.preventDefault();
  event.stopPropagation();
  numberScrubInput = input;
  beginHistoryBatch();
  input.focus();
  input.setPointerCapture?.(event.pointerId);
  document.body.classList.add("scrubbing-number");
}

function moveNumberScrub(event) {
  if (!numberScrubInput) return;
  event.preventDefault();
  const scrub = numberScrubState.move({ clientX: event.clientX, shiftKey: event.shiftKey });
  if (!scrub.active || !scrub.changed) return;
  numberScrubInput.value = scrub.value;
  applyScrubbedInput(numberScrubInput);
}

function endNumberScrub() {
  const scrub = numberScrubState.end();
  if (!scrub.wasActive) return;
  numberScrubInput = null;
  document.body.classList.remove("scrubbing-number");
  endHistoryBatch();
  if (scrub.changed && selectedId) {
    render({ fit: false });
    selectNode(selectedId);
  }
}

function isScrubbableInput(input) {
  return numberScrubState.isScrubbableInput({
    type: input?.type,
    inScrubSurface: Boolean(input?.closest?.("#inspector, #shapeOverlay")),
  });
}

function applyScrubbedInput(input) {
  if (input === el.posXInput || input === el.posYInput) {
    updateSelectedFromInspector("position");
  } else if (input === el.widthInput || input === el.heightInput) {
    updateSelectedFromInspector("size");
  } else if (input === el.rotateInput) {
    updateSelectedFromInspector("rotate");
  } else if (input === el.fillOpacityInput || input === el.strokeWidthInput || input === el.strokeOpacityInput) {
    updateSelectedFromInspector("shape");
  } else if (
    input === el.shapeOverlayStrokeWidth ||
    input === el.shapeOverlayOpacity ||
    input === el.shapeOverlayStrokeOpacity
  ) {
    updateSelectedShapeFromOverlay();
  }
}

function handleActiveCanvasToolPointerDown(event, options = {}) {
  if (boardReadOnly) return false;
  const owner = options.owner || interactionController.pointerToolOwnerForEvent(currentInteractionToolState(), event);
  if (!owner) return false;
  let handled = false;
  if (owner === "shape") handled = startShapeDraw(event);
  else if (owner === "ink") handled = startInkDraw(event);
  else if (owner === "note") handled = placeNoteAtEvent(event);
  else if (owner === "text") {
    placeTextAtEvent(event);
    handled = true;
  } else if (owner === "comment") {
    placeCommentAtEvent(event);
    handled = true;
  } else if (owner === "object") handled = startObjectDraw(event);
  if (handled && options.fromNode) clickSuppressionState.suppressNodeClick();
  return Boolean(handled);
}

function startNodeDrag(event) {
  if (!scene) return;
  const earlyNodePointerIntent = interactionController.nodePointerDownIntent({
    boardLink: isBoardLinkEvent(event),
    boardReadOnly,
    activeToolOwner: interactionController.pointerToolOwnerForEvent(currentInteractionToolState(), event),
    button: event.button,
  });
  if (earlyNodePointerIntent.action === "ignore") return;
  if (earlyNodePointerIntent.action === "pan") {
    startViewportPan(event);
    return;
  }
  if (earlyNodePointerIntent.action === "active-tool") {
    if (handleActiveCanvasToolPointerDown(event, { fromNode: true, owner: earlyNodePointerIntent.owner })) return;
  }
  const nodeId = event.currentTarget.dataset.nodeId;
  const referenceNode = scene.index?.nodeById?.get(nodeId) || scene.nodes.find((item) => item.id === nodeId);
  if (referenceNode?.type === "table" && isTableInternalDragTarget(event)) return;
  const nodePointerIntent = interactionController.nodePointerDownIntent({
    button: event.button,
    contentEditable: Boolean(event.target.closest?.("[contenteditable='true']")),
    shiftSelect: isShiftSelectModifier(event),
    assignmentOnlyCandidate: Boolean((event.ctrlKey || event.metaKey) && referenceNode?.type === "assign"),
  });
  if (nodePointerIntent.action === "ignore") return;
  if (nodePointerIntent.action === "pan") {
    startViewportPan(event);
    return;
  }
  if (voteState.isVotingMode() && handleObjectVotePointer(event, nodeId)) return;
  if (shouldStartMediaCropPan(referenceNode) && startMediaCropPan(event, referenceNode)) return;
  if (handleFormulaReferencePointer(event, { kind: "node", node: referenceNode })) return;
  if (nodePointerIntent.action === "shift-select") {
    event.preventDefault();
    event.stopPropagation();
    toggleNodeSelection(nodeId);
    clickSuppressionState.suppressNodeAndViewportClick();
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  let node = scene.index?.nodeById?.get(nodeId) || scene.nodes.find((item) => item.id === nodeId);
  if (!node) return;
  if (!selectedIds.has(node.id)) selectNode(node.id, { focusBoard: true });
  else focusViewportForShortcuts();
  if (nodePointerIntent.action === "assignment-only") {
    const dragStart = nodeDragState.start({
      node,
      moving: [],
      movingIds: [node.id],
      allMovingIds: [node.id],
      clientX: event.clientX,
      clientY: event.clientY,
      assignmentMode: true,
      assignmentOnly: true,
      assignmentTarget: startAssignmentSun(node, event.clientX, event.clientY),
      historyBatched: false,
    }, { pointerId: event.pointerId });
    if (!dragStart.started) return;
    el.status.textContent = "Assign task: drag into a recipient sector";
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      el.viewport.setPointerCapture?.(event.pointerId);
    }
    return;
  }
  beginHistoryBatch();
  let movingIds = selectedIds.has(node.id) ? [...selectedIds] : [node.id];
  if (event.altKey) {
    const duplicated = duplicateSelectedForDrag();
    if (duplicated?.nodeIds.length) {
      movingIds = duplicated.nodeIds;
      node = scene.index?.nodeById?.get(movingIds[0]) || scene.nodes.find((item) => item.id === movingIds[0]) || node;
    }
  }
  const moving = movingIds
    .map((id) => scene.index?.nodeById?.get(id) || scene.nodes.find((item) => item.id === id))
    .filter(Boolean);
  if (!moving.length) {
    endHistoryBatch();
    return;
  }
  const explicitMovingIds = new Set(movingIds);
  const frameCompanionIds = frameMoveCompanionIds(moving, scene.nodes, explicitMovingIds);
  const attachedCommentIds = commentFollowerIdsForMoving([...new Set([...movingIds, ...frameCompanionIds])], scene.nodes, explicitMovingIds);
  const allMovingIds = [...new Set([...movingIds, ...frameCompanionIds, ...attachedCommentIds])];
  const allMoving = allMovingIds
    .map((id) => scene.index?.nodeById?.get(id) || scene.nodes.find((item) => item.id === id))
    .filter(Boolean);
  const preserved = scene.nodes
    .filter((item) => item.type !== "origin" && !allMovingIds.includes(item.id))
    .map((item) => ({ id: item.id, x: item.x, y: item.y }));

  const dragStart = nodeDragState.start({
    node,
    moving: allMoving,
    movingIds,
    allMovingIds,
    frameCompanionIds,
    attachedCommentIds,
    preserved,
    clientX: event.clientX,
    clientY: event.clientY,
    duplicatedFromAlt: event.altKey,
    assignmentMode: Boolean((event.ctrlKey || event.metaKey) && node.type === "assign"),
    assignmentTarget: null,
    historyBatched: true,
  }, { pointerId: event.pointerId });
  if (!dragStart.started) {
    endHistoryBatch();
    return;
  }
  let activeDrag = dragStart.session;
  if (activeDrag.assignmentMode) {
    nodeDragState.patch({ assignmentTarget: startAssignmentSun(node, event.clientX, event.clientY) });
    activeDrag = nodeDragState.current();
  }
  allMovingIds.forEach((id) => {
    const target = document.querySelector(`[data-node-id="${CSS.escape(id)}"]`);
    if (!target) return;
    activeDrag.elementById.set(id, target);
    target.classList.add("dragging");
  });
  try {
    event.currentTarget.setPointerCapture(event.pointerId);
  } catch {
    el.viewport.setPointerCapture?.(event.pointerId);
  }
}

function shouldStartMediaCropPan(node) {
  if (node?.type !== "media") return false;
  return isPressedKey("y") || mediaCropState.isActiveForNode(node.id);
}

function nodeDragDeltaFromEvent(event) {
  if (!nodeDragState.snapshot().active) return { dx: 0, dy: 0 };
  const axisConstrained = event.shiftKey || isPressedKey("shift");
  const dragDelta = nodeDragState.updateDelta({
    clientX: event.clientX,
    clientY: event.clientY,
    scale: view.scale,
    axisConstrained,
  });
  if (!dragDelta.updated || !dragDelta.result) return { dx: 0, dy: 0 };
  const snapIntent = objectSnappingState.snapIntent({ axisConstrained: dragDelta.result.axisConstrained });
  return applyObjectSnapToDelta(dragDelta.result.dx, dragDelta.result.dy, snapIntent.active);
}

function updateAxisLockGuide() {
  const drag = nodeDragState.current();
  if (!drag?.axisLock || !el.viewport) {
    clearAxisLockGuide();
    return;
  }
  if (!axisLockGuide) {
    axisLockGuide = document.createElement("div");
    axisLockGuide.className = "axis-lock-guide";
    el.viewport.appendChild(axisLockGuide);
  }
  const rect = el.viewport.getBoundingClientRect();
  axisLockGuide.classList.toggle("horizontal", drag.axisLock === "x");
  axisLockGuide.classList.toggle("vertical", drag.axisLock === "y");
  axisLockGuide.style.left = drag.axisLock === "y" ? `${drag.startClientX - rect.left}px` : "0";
  axisLockGuide.style.top = drag.axisLock === "x" ? `${drag.startClientY - rect.top}px` : "0";
}

function clearAxisLockGuide() {
  axisLockGuide?.remove();
  axisLockGuide = null;
}

function applyObjectSnapToDelta(dx, dy, snappingEnabled) {
  const finishPerfAudit = perfAuditStart("applyObjectSnapToDelta");
  const drag = nodeDragState.current();
  if (!drag || !snappingEnabled || !scene) {
    if (drag) nodeDragState.patch({ snapGuides: [] });
    finishPerfAudit({ skipped: true });
    return { dx, dy };
  }
  const threshold = OBJECT_SNAP_THRESHOLD_PX / Math.max(0.05, view.scale || 1);
  const startRect = nodeDragStartBounds();
  const proposed = {
    x: startRect.x + dx,
    y: startRect.y + dy,
    width: startRect.width,
    height: startRect.height,
  };
  const movingIdSet = new Set(drag.allMovingIds || drag.movingIds || []);
  const candidates = sceneNodesNearRect(scene, proposed, threshold + OBJECT_SNAP_QUERY_PAD, { excludeIds: movingIdSet });
  const snapDelta = interactionController.resolveObjectSnapDelta({
    dx,
    dy,
    threshold,
    startRect,
    axisLock: drag.axisLock,
    movingIds: [...movingIdSet],
    candidates,
  });
  dx = snapDelta.dx;
  dy = snapDelta.dy;
  nodeDragState.patch({ snapGuides: snapDelta.guides });
  finishPerfAudit({
    candidates: candidates.length,
    nodes: scene.nodes.length,
    guides: snapDelta.guides.length,
  });
  return { dx, dy };
}

function nodeDragStartBounds() {
  return nodeDragState.startBounds();
}

function updateObjectSnapGuides(guides = []) {
  const finishPerfAudit = perfAuditStart("updateObjectSnapGuides");
  if (!guides.length || !el.viewport) {
    hideObjectSnapGuides();
    finishPerfAudit({ guides: 0 });
    return;
  }
  const viewportRect = el.viewport.getBoundingClientRect();
  const activeGuides = guides.slice(0, 2);
  activeGuides.forEach((guide, index) => {
    const element = ensureObjectSnapGuideElement(index);
    element.hidden = false;
    element.classList.toggle("horizontal", guide.orientation === "horizontal");
    element.classList.toggle("vertical", guide.orientation === "vertical");
    element.dataset.snapValue = snapGuideLabel(guide);
    if (guide.orientation === "vertical") {
      element.style.left = `${view.x + guide.value * view.scale}px`;
      element.style.top = "0";
      element.style.height = `${viewportRect.height}px`;
      element.style.width = "";
    } else {
      element.style.left = "0";
      element.style.top = `${view.y + guide.value * view.scale}px`;
      element.style.width = `${viewportRect.width}px`;
      element.style.height = "";
    }
  });
  objectSnapGuideElements.slice(activeGuides.length).forEach((element) => {
    element.hidden = true;
  });
  finishPerfAudit({ guides: activeGuides.length });
}

function snapGuideLabel(guide) {
  return guide?.label || "";
}

function clearObjectSnapGuides() {
  hideObjectSnapGuides();
}

function hideObjectSnapGuides() {
  objectSnapGuideElements.forEach((guide) => {
    guide.hidden = true;
  });
}

function ensureObjectSnapGuideElement(index) {
  if (objectSnapGuideElements[index]?.isConnected) return objectSnapGuideElements[index];
  const element = document.createElement("div");
  element.className = "object-snap-guide";
  element.hidden = true;
  el.viewport.appendChild(element);
  objectSnapGuideElements[index] = element;
  return element;
}

function removeObjectSnapGuides() {
  objectSnapGuideElements.forEach((guide) => guide.remove());
  objectSnapGuideElements = [];
}

function moveNodeDrag(event) {
  if (!nodeDragState.snapshot().active) return;
  if (!nodeDragState.shouldHandlePointer(event.pointerId)) return;
  const finishPerfAudit = perfAuditStart("moveNodeDrag");
  let drag = nodeDragState.current();
  if (drag.assignmentOnly) {
    event.preventDefault();
    nodeDragState.patch({ assignmentTarget: updateAssignmentSun(event.clientX, event.clientY) || drag.assignmentTarget });
    finishPerfAudit({ assignmentOnly: true });
    return;
  }
  const { dx, dy } = nodeDragDeltaFromEvent(event);
  nodeDragState.patch({ currentDx: dx, currentDy: dy });
  drag = nodeDragState.current();
  updateAxisLockGuide();
  updateObjectSnapGuides(drag.snapGuides || []);
  drag.moving.forEach((node) => {
    const start = drag.starts.get(node.id);
    const target = drag.elementById?.get(node.id);
    if (!target || !start) return;
    const nextX = roundCoord(start.x + dx);
    const nextY = roundCoord(start.y + dy);
    node.x = nextX;
    node.y = nextY;
    target.style.left = `${nextX}px`;
    target.style.top = `${nextY}px`;
  });
  if (selectedId && drag.starts.has(selectedId)) {
    const start = drag.starts.get(selectedId);
    el.posXInput.value = roundCoord(start.x + dx);
    el.posYInput.value = roundCoord(start.y + dy);
  }
  if (drag.node?.type === "assign" && (drag.assignmentMode || event.ctrlKey || event.metaKey)) {
    nodeDragState.patch({
      assignmentMode: true,
      assignmentTarget: ensureAssignmentSun(drag.node, event.clientX, event.clientY),
    });
    drag = nodeDragState.current();
  }
  updateShapeOverlay();
  updateConnectorOverlay();
  if (scene?.arrows?.length) scheduleDragConnectorPreview();
  finishPerfAudit({
    moving: drag?.moving?.length || 0,
    arrows: scene?.arrows?.length || 0,
  });
}

function endNodeDrag(event) {
  if (!nodeDragState.snapshot().active) return;
  if (event && !nodeDragState.shouldHandlePointer(event.pointerId)) return;
  let activeDrag = nodeDragState.current();
  if (activeDrag.assignmentOnly && event && Number.isFinite(event.clientX) && Number.isFinite(event.clientY)) {
    nodeDragState.patch({ assignmentTarget: updateAssignmentSun(event.clientX, event.clientY) || activeDrag.assignmentTarget });
    activeDrag = nodeDragState.current();
  }
  if (event && Number.isFinite(event.clientX) && Number.isFinite(event.clientY)) {
    const { dx, dy } = nodeDragDeltaFromEvent(event);
    nodeDragState.patch({ currentDx: dx, currentDy: dy });
    activeDrag = nodeDragState.current();
  }
  const finishResult = nodeDragState.finish({
    cancelled: event?.type === "pointercancel",
  });
  const finishIntent = finishResult.intent || { cancelled: false, moves: [], duplicateDelta: null, assignment: null };
  const drag = finishResult.session || activeDrag;
  const { node, movingIds, frameCompanionIds, attachedCommentIds, preserved, assignmentMode, assignmentTarget } = drag;
  const { moves, duplicateDelta, assignment } = finishIntent;
  drag.elementById?.forEach((item) => item.classList.remove("dragging"));
  clearAxisLockGuide();
  clearObjectSnapGuides();
  cancelDragConnectorPreview();
  removeAssignmentSun();

  if (finishIntent.cancelled || !moves.length) {
    restoreNodeDragScenePositions(drag);
    if (drag.historyBatched) endHistoryBatch();
    if (assignment) {
      const assignmentOp = assignNodeToTarget(assignment.nodeId, assignment.target);
      if (assignmentOp) maybePostHomeTutorialAssignmentAction(assignment.target);
      renderAfterBoardOperation(assignmentOp);
      selectNode(assignment.nodeId);
    }
    if (finishIntent.cancelled) el.status.textContent = "Move cancelled";
    return;
  }
  tableCellEditSession.clearPendingQuickTableCell();
  if (drag.historyBatched) endHistoryBatch();
  const moveOp = applyBoardOperation({
    type: "object.move",
    moves,
    preserved,
  });
  const assignmentOp = assignment ? assignNodeToTarget(assignment.nodeId, assignment.target) : null;
  if (duplicateDelta) duplicateOffsetState.rememberDragDelta(duplicateDelta);
  if (assignment) {
    if (assignmentOp) maybePostHomeTutorialAssignmentAction(assignment.target);
    renderAfterBoardOperations([moveOp, assignmentOp]);
  } else {
    refreshAfterObjectMoveCommit(moves.map((move) => move.objectId), {
      elementById: drag.elementById,
      dragStarts: drag.starts,
    });
  }
  selectNodes(movingIds);
  const companionCount = frameCompanionIds?.length || 0;
  const attachedCommentCount = attachedCommentIds?.length || 0;
  el.status.textContent = assignmentMode && assignmentTarget
    ? `Assigned #${node.id} to ${assignmentTarget.name || "Guest"}`
    : attachedCommentCount
      ? `Moved #${node.id} with ${attachedCommentCount} comment${attachedCommentCount === 1 ? "" : "s"}`
    : companionCount
      ? `Moved #${node.id} with ${companionCount} object${companionCount === 1 ? "" : "s"}`
    : moves.length > 1
      ? `Moved ${moves.length} objects`
      : `Moved #${node.id}`;
}

function assignNodeToTarget(nodeId, target) {
  const node = scene?.nodes.find((item) => item.id === nodeId);
  if (!node || node.type !== "assign" || !target) return null;
  const targetName = target.name || (target.clientId === client.id ? client.name : "") || "Guest";
  return applyBoardOperation({
    type: "object.update",
    objectId: nodeId,
    previous: {
      to: node.to || "",
      assigneeId: node.assigneeId || "",
      assigneeName: node.assigneeName || "",
      assigneeAvatar: node.assigneeAvatar || "",
      assigneeColor: node.assigneeColor || "",
    },
    props: {
      to: `@${targetName}`,
      assigneeId: target.clientId || "",
      assigneeName: targetName,
      assigneeAvatar: target.avatar || "",
      assigneeColor: target.color || "",
    },
    quoted: ["to", "assigneeName", "assigneeAvatar", "assigneeColor"],
  });
}

function updateNodePositionInSource(node, x, y, layoutScene = scene) {
  updateNodePositionsInSource([{ objectId: node.id, x, y, node }], layoutScene);
}

function updateNodePositionsInSource(updates, layoutScene = scene) {
  const result = BoardDocumentModule.updateNodePositions(el.source.value, updates, { layoutScene, roundCoord });
  if (!result.changed) return false;
  recordHistory();
  setSourceValue(result.source);
  return true;
}

function rewritePosition(header, node, x, y, layoutScene = scene) {
  return BoardDocumentModule.rewritePosition(header, node, x, y, { layoutScene, roundCoord });
}

function preserveNodePositionsAfterMove(preserved) {
  if (!preserved.length) return;
  let layout;
  try {
    layout = compileScene(parseBoard(el.source.value));
  } catch {
    return;
  }

  const updates = [];
  preserved.forEach((oldNode) => {
    const nextNode = layout.nodes.find((item) => item.id === oldNode.id);
    if (!nextNode) return;
    if (roundCoord(nextNode.x) === roundCoord(oldNode.x) && roundCoord(nextNode.y) === roundCoord(oldNode.y)) return;
    updates.push({ objectId: nextNode.id, x: oldNode.x, y: oldNode.y, node: nextNode });
  });
  updateNodePositionsInSource(updates, layout);
}

function duplicateSelectedForDrag() {
  const fragment = createSelectionFragment();
  if (!fragment || !fragment.nodeIds.length) return null;
  const offset = duplicateOffsetState.dragPasteOffset();
  const result = pasteFragment(fragment, { offsetX: offset.x, offsetY: offset.y, select: true, renderAfter: true });
  return result.nodeIds.length ? result : null;
}

function startMarquee(event) {
  event.preventDefault();
  clearSelection();
  marqueeSelectionState.start(viewportLocalPointFromEvent(event), { pointerId: event.pointerId });
  drawMarquee();
  el.viewport.setPointerCapture(event.pointerId);
}

function updateMarquee(event) {
  if (!marqueeSelectionState.shouldHandlePointer(event.pointerId)) return;
  marqueeSelectionState.update(viewportLocalPointFromEvent(event));
  drawMarquee();
}

function drawMarquee() {
  const box = marqueeSelectionState.preview();
  if (!box) {
    el.marquee.hidden = true;
    return;
  }
  el.marquee.hidden = false;
  el.marquee.style.left = `${box.x}px`;
  el.marquee.style.top = `${box.y}px`;
  el.marquee.style.width = `${box.width}px`;
  el.marquee.style.height = `${box.height}px`;
}

function endMarquee(event) {
  if (!marqueeSelectionState.snapshot().active) return;
  if (event && !marqueeSelectionState.shouldHandlePointer(event.pointerId)) return;
  const candidates = [...document.querySelectorAll(".node")]
    .map((nodeElement) => {
      const node = scene?.nodes.find((item) => item.id === nodeElement.dataset.nodeId);
      return node ? { id: nodeElement.dataset.nodeId, rect: selectionViewportLocalRect(node, nodeElement) } : null;
    })
    .filter(Boolean);
  const finishResult = marqueeSelectionState.finish({ candidates });
  const finishIntent = finishResult.intent || { cancelled: true, selectedIds: [] };
  el.marquee.hidden = true;
  clickSuppressionState.suppressViewportClick();

  if (finishIntent.cancelled) {
    clearSelection();
    return;
  }

  const selected = finishIntent.selectedIds;
  selectNodes(selected);
  el.status.textContent = selected.length ? `Selected ${selected.length}` : "No selection";
}

function cancelMarquee() {
  if (!marqueeSelectionState.clear().cleared) return;
  drawMarquee();
}

function viewportLocalPointFromEvent(event) {
  const rect = el.viewport.getBoundingClientRect();
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  };
}

function rememberBoardPointer(event) {
  boardPointerState.remember({ x: event.clientX, y: event.clientY });
}

function selectInkTool() {
  deactivateShapeTool();
  deactivateObjectTool();
  deactivateNoteTool();
  deactivateTextTool();
  deactivateCommentTool();
  setToolMode("ink");
  clearSelection();
  syncInkControls();
  el.viewport.classList.add("drawing-ink");
  updateToolButtons();
  el.addInkBtn.classList.add("active");
  el.addInkBtn.setAttribute("aria-pressed", "true");
  el.inkOptions.hidden = false;
  el.status.textContent = "Draw tool: drag to draw, Alt + right-drag to resize brush";
}

function deactivateInkTool() {
  deactivateToolMode("ink");
  cancelInkDraw();
  releaseInkBrushPointerLock();
  inkBrushState.endBrushSizeDrag();
  hideInkBrushHud();
  el.viewport.classList.remove("drawing-ink");
  el.addInkBtn?.classList.remove("active");
  el.addInkBtn?.removeAttribute("aria-pressed");
  if (el.inkOptions) el.inkOptions.hidden = true;
  updateToolButtons();
}

function syncInkControls() {
  const brush = inkBrushState.snapshot();
  if (el.inkColorInput) el.inkColorInput.value = normalizeHex(brush.color);
  if (el.inkWidthInput) el.inkWidthInput.value = brush.width;
  if (el.inkWidthValue) el.inkWidthValue.textContent = String(brush.width);
  if (el.inkBrushPreview) {
    el.inkBrushPreview.style.width = `${Math.max(6, brush.width)}px`;
    el.inkBrushPreview.style.height = `${Math.max(6, brush.width)}px`;
    el.inkBrushPreview.style.background = brush.color;
  }
}

function ensureInkBrushHud() {
  if (inkBrushHud?.isConnected) return inkBrushHud;
  inkBrushHud = document.createElement("div");
  inkBrushHud.className = "ink-brush-hud";
  inkBrushHud.hidden = true;
  inkBrushHud.innerHTML = '<span class="ink-brush-hud-cursor"></span><span class="ink-brush-hud-ring"></span><span class="ink-brush-hud-value"></span>';
  el.viewport.appendChild(inkBrushHud);
  return inkBrushHud;
}

function formatInkBrushHudValue(value) {
  const rounded = Math.round((Number(value) || 0) * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

function updateInkBrushHud(event) {
  const hud = ensureInkBrushHud();
  const rect = el.viewport.getBoundingClientRect();
  const brush = inkBrushState.snapshot();
  const gesture = brush.brushSizeDrag || {};
  const size = Math.max(6, Math.round((Number(brush.width) || 1) * (Number(view.scale) || 1)));
  const anchorClientX = Number.isFinite(gesture.anchorClientX) ? gesture.anchorClientX : event.clientX;
  const anchorClientY = Number.isFinite(gesture.anchorClientY) ? gesture.anchorClientY : event.clientY;
  hud.hidden = false;
  hud.style.left = `${anchorClientX - rect.left}px`;
  hud.style.top = `${anchorClientY - rect.top}px`;
  hud.style.setProperty("--brush-hud-size", `${size}px`);
  hud.style.setProperty("--brush-hud-color", brush.color);
  const value = hud.querySelector(".ink-brush-hud-value");
  if (value) value.textContent = `${formatInkBrushHudValue(brush.width)} px`;
}

function hideInkBrushHud() {
  if (inkBrushHud) inkBrushHud.hidden = true;
}

function requestInkBrushPointerLock() {
  const target = el.viewport;
  if (!target?.requestPointerLock) return false;
  try {
    const lockRequest = target.requestPointerLock({ unadjustedMovement: true });
    lockRequest?.catch?.(() => {
      try {
        target.requestPointerLock();
      } catch {}
    });
  } catch {
    try {
      target.requestPointerLock();
    } catch {
      return false;
    }
  }
  el.viewport?.classList.add("brush-sizing");
  return true;
}

function releaseInkBrushPointerLock() {
  el.viewport?.classList.remove("brush-sizing");
  if (!inkBrushState.brushSizeDrag()?.pointerLockRequested || !document.exitPointerLock) return;
  try {
    document.exitPointerLock();
  } catch {}
}

function startInkDraw(event) {
  const brushSizeGesture = event.altKey && event.button === 2;
  if (!currentToolModeState().inkTool || (event.button !== 0 && !brushSizeGesture)) return false;
  event.preventDefault();
  event.stopPropagation();
  if (brushSizeGesture) {
    inkBrushState.startBrushSizeDrag(interactionController.startBrushSizeDragSession({
      clientX: event.clientX,
      clientY: event.clientY,
      startWidth: inkBrushState.width(),
      pointerLockRequested: requestInkBrushPointerLock(),
    }));
    updateInkBrushHud(event);
    clickSuppressionState.suppressContextMenu();
    el.status.textContent = `Brush ${formatInkBrushHudValue(inkBrushState.width())} px`;
    try {
      el.viewport.setPointerCapture?.(event.pointerId);
    } catch {
      event.currentTarget?.setPointerCapture?.(event.pointerId);
    }
    return true;
  }
  const start = worldPointAtClient(event.clientX, event.clientY);
  const preview = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  preview.classList.add("ink-draw-preview");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", inkBrushState.color());
  path.setAttribute("stroke-width", inkBrushState.width());
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("stroke-linejoin", "round");
  preview.appendChild(path);
  el.world.appendChild(preview);
  inkStrokeState.start({
    point: start,
    preview,
  });
  updateInkDrawPreview();
  sendInkDraftPresence(true);
  el.viewport.setPointerCapture?.(event.pointerId);
  return true;
}

function moveInkDraw(event) {
  const activeBrushDrag = inkBrushState.brushSizeDrag();
  if (activeBrushDrag) {
    event.preventDefault();
    const brushUpdate = interactionController.updateBrushSizeDragSession(activeBrushDrag, {
      clientX: event.clientX,
      clientY: event.clientY,
      movementX: event.movementX,
      movementY: event.movementY,
    });
    inkBrushState.updateBrushSizeDrag(brushUpdate);
    syncInkControls();
    updateInkBrushHud(event);
    el.status.textContent = `Brush ${formatInkBrushHudValue(inkBrushState.width())} px`;
    return;
  }
  if (!inkStrokeState.hasActive()) return;
  event.preventDefault();
  const point = worldPointAtClient(event.clientX, event.clientY);
  const strokeUpdate = inkStrokeState.update(point);
  if (strokeUpdate?.pointAdded) {
    updateInkDrawPreview();
    sendInkDraftPresence();
  }
}

function endInkDraw(event) {
  if (inkBrushState.hasBrushSizeDrag()) {
    releaseInkBrushPointerLock();
    inkBrushState.endBrushSizeDrag();
    clickSuppressionState.suppressContextMenu();
    hideInkBrushHud();
    el.status.textContent = `Brush ${formatInkBrushHudValue(inkBrushState.width())} px`;
    return;
  }
  if (!inkStrokeState.hasActive()) return;
  const strokeFinish = inkStrokeState.finish(
    event ? { point: worldPointAtClient(event.clientX, event.clientY) } : {},
    { padding: inkBrushState.width() + 4 },
  );
  const commit = strokeFinish?.commit || null;
  strokeFinish?.session?.preview?.remove();
  sendInkDraftPresence(true, null);
  if (!commit) {
    selectPointerTool();
    return;
  }
  const id = uniqueId("ink");
  appendBlock(`:::ink #${id} at(${commit.x},${commit.y}) size(${commit.width},${commit.height}) stroke=${inkBrushState.color()} strokeWidth=${inkBrushState.width()}
${commit.localText}
:::`); 
  selectNode(id);
  el.status.textContent = `Drew #${id}`;
}

function pointsTotalDistance(points) {
  let distance = 0;
  for (let index = 1; index < points.length; index += 1) {
    distance += Math.hypot(points[index].x - points[index - 1].x, points[index].y - points[index - 1].y);
  }
  return distance;
}

function updateInkDrawPreview() {
  const inkDraw = inkStrokeState.current();
  if (!inkDraw?.preview) return;
  const previewSpec = inkStrokeState.previewSpec({ padding: inkBrushState.width() + 4 });
  if (!previewSpec) return;
  const bounds = previewSpec.bounds;
  inkDraw.preview.style.left = `${bounds.x}px`;
  inkDraw.preview.style.top = `${bounds.y}px`;
  inkDraw.preview.style.width = `${bounds.width}px`;
  inkDraw.preview.style.height = `${bounds.height}px`;
  inkDraw.preview.setAttribute("width", bounds.width);
  inkDraw.preview.setAttribute("height", bounds.height);
  inkDraw.preview.setAttribute("viewBox", `0 0 ${bounds.width} ${bounds.height}`);
  inkDraw.preview.querySelector("path")?.setAttribute("d", pointsToSvgPath(previewSpec.localPoints));
}

function pointsBounds(points, padding = 0) {
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const x = Math.floor(Math.min(...xs) - padding);
  const y = Math.floor(Math.min(...ys) - padding);
  return {
    x,
    y,
    width: Math.max(1, Math.ceil(Math.max(...xs) - x + padding)),
    height: Math.max(1, Math.ceil(Math.max(...ys) - y + padding)),
  };
}

function cancelInkDraw() {
  inkStrokeState.clear().session?.preview?.remove();
}

function sendInkDraftPresence(force = false, draft = inkStrokeState.current()) {
  if (!projectApiIsAvailable() || !currentProjectId || currentProject()?.template) return;
  const draftPlan = inkBrushState.planDraftPresence({ force, draft });
  if (draftPlan.action === "skip") return;
  if (draftPlan.action === "send-null") {
    sendPresence({ force: true, inkDraft: null });
    return;
  }
  sendPresence({
    force: true,
    inkDraft: inkDraftPayload(draftPlan.draft),
  });
}

function startShapeDraw(event) {
  const shapeTool = currentToolModeState().shapeTool;
  if (!shapeTool || event.button !== 0) return false;
  event.preventDefault();
  event.stopPropagation();
  commitArrowEditor();
  clearSelection();
  const start = worldPointAtClient(event.clientX, event.clientY);
  const preview = document.createElement("div");
  preview.className = `shape-draw-preview ${shapeTool}`;
  el.world.appendChild(preview);
  drawSessionState.start("shape", { kind: shapeTool, point: start }, {
    preview,
    pointerId: event.pointerId,
  });
  updateShapeDrawPreview();
  try {
    el.viewport.setPointerCapture(event.pointerId);
  } catch {
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }
  return true;
}

function moveShapeDraw(event) {
  if (!drawSessionState.current("shape")) return;
  event.preventDefault();
  drawSessionState.update("shape", worldPointAtClient(event.clientX, event.clientY));
  updateShapeDrawPreview();
}

function endShapeDraw(event) {
  if (!drawSessionState.current("shape")) return;
  if (event) {
    event.preventDefault();
    drawSessionState.update("shape", worldPointAtClient(event.clientX, event.clientY));
  }
  const { session: draw } = drawSessionState.finish("shape");
  draw?.preview?.remove();

  const spec = shapeSpecFromDraw(draw);
  if (!spec) {
    el.status.textContent = `${shapeLabel(draw.kind)} tool: drag to draw`;
    return;
  }

  const id = uniqueId("shape");
  const strokeWidth = draw.kind === "line" || draw.kind === "arrow" ? 3 : 0;
  const rotate = spec.rotate ? ` rotate=${roundCoord(spec.rotate)}` : "";
  appendBlock(`:::shape #${id} at(${spec.x},${spec.y}) size(${spec.width},${spec.height}) kind=${draw.kind} fill=#DCE3EA stroke=#2F3542 strokeWidth=${strokeWidth} fillOpacity=0.95 strokeOpacity=1${rotate}
:::`); 
  deactivateShapeTool();
  selectNode(id);
  el.status.textContent = `Drew #${id}`;
}

function updateShapeDrawPreview() {
  const draw = drawSessionState.current("shape");
  if (!draw?.preview) return;
  const spec = shapePreviewSpec(draw);
  const preview = draw.preview;
  preview.style.left = `${spec.x}px`;
  preview.style.top = `${spec.y}px`;
  preview.style.width = `${spec.width}px`;
  preview.style.height = `${spec.height}px`;
  preview.style.transform = spec.rotate ? `rotate(${spec.rotate}deg)` : "";
}

function shapeSpecFromDraw(draw) {
  return interactionController.shapeDrawCommitSpec(draw);
}

function shapePreviewSpec(draw) {
  return interactionController.shapeDrawPreviewSpec(draw);
}

function startObjectDraw(event) {
  const objectTool = currentToolModeState().objectTool;
  if (!objectTool || event.button !== 0) return false;
  event.preventDefault();
  event.stopPropagation();
  commitArrowEditor();
  clearSelection();
  const start = worldPointAtClient(event.clientX, event.clientY);
  const preview = document.createElement("div");
  preview.className = `object-draw-preview ${objectTool}`;
  el.world.appendChild(preview);
  drawSessionState.start("object", { kind: objectTool, point: start }, {
    preview,
    pointerId: event.pointerId,
  });
  updateObjectDrawPreview();
  try {
    el.viewport.setPointerCapture(event.pointerId);
  } catch {
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }
  return true;
}

function moveObjectDraw(event) {
  if (!drawSessionState.current("object")) return;
  event.preventDefault();
  drawSessionState.update("object", worldPointAtClient(event.clientX, event.clientY));
  updateObjectDrawPreview();
}

function endObjectDraw(event) {
  if (!drawSessionState.current("object")) return;
  if (event) {
    event.preventDefault();
    drawSessionState.update("object", worldPointAtClient(event.clientX, event.clientY));
  }
  const { session: draw } = drawSessionState.finish("object");
  draw?.preview?.remove();
  const spec = objectSpecFromDraw(draw);
  if (draw.kind === "table") createTableFromSpec(spec);
  else createFrameFromSpec(spec);
  deactivateObjectTool();
}

function updateObjectDrawPreview() {
  const draw = drawSessionState.current("object");
  if (!draw?.preview) return;
  const rawSpec = objectPreviewSpec(draw);
  const spec = draw.kind === "table"
    ? {
        ...rawSpec,
        width: Math.max(180, roundCoord(rawSpec.width)),
        height: Math.max(120, roundCoord(rawSpec.height)),
      }
    : rawSpec;
  const preview = draw.preview;
  preview.style.left = `${spec.x}px`;
  preview.style.top = `${spec.y}px`;
  preview.style.width = `${spec.width}px`;
  preview.style.height = `${spec.height}px`;
  if (draw.kind === "table") {
    const sizing = tableSizingFromRect(spec);
    renderTableDrawPreview(preview, sizing, spec);
  }
}

function objectPreviewSpec(draw) {
  return interactionController.objectDrawPreviewSpec(draw);
}

function objectSpecFromDraw(draw) {
  return interactionController.objectDrawCommitSpec(draw);
}

function renderTableDrawPreview(preview, sizing, spec) {
  const visibleCols = Math.min(TABLE_DRAW_PREVIEW_MAX_COLS, sizing.cols);
  const visibleRows = Math.min(TABLE_DRAW_PREVIEW_MAX_ROWS, sizing.rows);
  const compact = shouldCreateCompactTable(
    Math.max(180, Number(spec?.width) || 0),
    Math.max(120, Number(spec?.height) || 0),
    sizing,
  );
  preview.style.setProperty("--preview-cols", visibleCols);
  preview.style.setProperty("--preview-rows", visibleRows);
  preview.classList.toggle("compact-preview", compact);
  preview.dataset.previewLabel = tablePreviewStructureLabel(sizing.cols, sizing.rows, spec.width, spec.height);
  const signature = `${visibleCols}:${visibleRows}:${sizing.cols}:${sizing.rows}`;
  if (preview.dataset.previewSignature === signature) return;
  preview.dataset.previewSignature = signature;
  const cells = [];
  for (let row = 0; row < visibleRows; row += 1) {
    for (let col = 0; col < visibleCols; col += 1) {
      const classes = ["table-preview-cell"];
      if (row === 0) classes.push("header");
      if ((row + col) % 2 === 0) classes.push("alternate");
      cells.push(`<span class="${classes.join(" ")}"></span>`);
    }
  }
  const overflowClass = sizing.cols > visibleCols || sizing.rows > visibleRows ? " overflowing" : "";
  preview.innerHTML = `<div class="table-preview-grid${overflowClass}">${cells.join("")}</div>`;
}

function createFrameFromSpec(spec) {
  const id = uniqueId("frame");
  appendBlock(`:::frame #${id} at(${roundCoord(spec.x)},${roundCoord(spec.y)}) size(${roundCoord(spec.width)},${roundCoord(spec.height)})
Frame
:::`);
  selectNode(id, { focusBoard: true });
  el.status.textContent = `Drew #${id}`;
}

function createTableFromSpec(spec) {
  const sizing = tableSizingFromRect(spec);
  const layout = initialTableLayout(spec, sizing);
  const data = defaultTableDataForSize(sizing.rows, sizing.cols);
  const id = uniqueId("table");
  appendBlock(`:::table #${id} at(${roundCoord(spec.x)},${roundCoord(spec.y)}) size(${layout.width},${layout.height}) rows=${sizing.rows} cols=${sizing.cols}${layout.displayProp} colWidths(${formatTrackSizes(layout.colWidths)}) rowHeights(${formatTrackSizes(layout.rowHeights)})
${serializeTableData(data)}
:::`);
  selectNode(id, { focusBoard: true });
  el.status.textContent = `Drew #${id}`;
}

function cancelObjectDraw() {
  const { session } = drawSessionState.clear("object");
  session?.preview?.remove();
}

function viewportLocalRect(node) {
  const viewport = el.viewport.getBoundingClientRect();
  const rect = node.getBoundingClientRect();
  return {
    x: rect.left - viewport.left,
    y: rect.top - viewport.top,
    width: rect.width,
    height: rect.height,
  };
}

function formatAnchor(ref, point, dx, dy) {
  const xPart = dx < 0 ? `${ref}.${point} - ${Math.abs(dx)}` : `${ref}.${point} + ${dx}`;
  return `${xPart},${dy}`;
}

function appendBlock(block) {
  applyBoardOperation({
    type: "object.create",
    block,
  });
}

function cancelBoardTools() {
  deactivateShapeTool();
  deactivateObjectTool();
  deactivateNoteTool();
  deactivateTextTool();
  deactivateCommentTool();
  deactivateInkTool();
  deactivateLatexDrawTool();
  removeAssignmentSun();
  updateToolButtons();
}

function selectPointerTool() {
  cancelBoardTools();
  focusViewportForShortcuts();
  el.status.textContent = "Select tool";
}

function updateToolButtons() {
  const { noteTool, commentTool, latexDrawTool } = currentToolModeState();
  const pointerActive = interactionController.pointerToolActive(currentInteractionToolState());
  el.selectToolBtn?.classList.toggle("active", pointerActive);
  el.selectToolBtn?.setAttribute("aria-pressed", pointerActive ? "true" : "false");
  el.addNoteBtn?.classList.toggle("active", noteTool);
  el.addNoteBtn?.setAttribute("aria-pressed", noteTool ? "true" : "false");
  el.addCommentBtn?.classList.toggle("active", commentTool);
  el.addCommentBtn?.setAttribute("aria-pressed", commentTool ? "true" : "false");
  el.latexDrawBtn?.classList.toggle("active", latexDrawTool);
  el.latexDrawBtn?.setAttribute("aria-pressed", latexDrawTool ? "true" : "false");
}

function addNote(options = {}) {
  cancelBoardTools();
  const id = uniqueId("note");
  const point = options.point ? { x: roundCoord(options.point.x), y: roundCoord(options.point.y) } : undefined;
  const placement = placementForNewNode(NOTE_BASE_SIZE, NOTE_BASE_SIZE, point);
  appendBlock(`:::note #${id} ${placement} size(${NOTE_BASE_SIZE},${NOTE_BASE_SIZE}) color=#F2D98A
:::`); 
  selectNode(id, { focusBoard: false });
  startNoteEditing(id);
  el.status.textContent = `Added #${id}`;
}

function selectNoteTool() {
  deactivateShapeTool();
  deactivateObjectTool();
  deactivateTextTool();
  deactivateCommentTool();
  deactivateInkTool();
  deactivateLatexDrawTool();
  setToolMode("note");
  clearSelection();
  el.viewport.classList.add("placing-note");
  updateToolButtons();
  el.status.textContent = "Sticky note tool: click on the board";
  focusViewportForShortcuts();
}

function deactivateNoteTool() {
  deactivateToolMode("note");
  el.viewport.classList.remove("placing-note");
  el.addNoteBtn?.classList.remove("active");
  el.addNoteBtn?.removeAttribute("aria-pressed");
  updateToolButtons();
}

function placeNoteAtEvent(event) {
  event.preventDefault();
  event.stopPropagation();
  const point = worldPointAtClient(event.clientX, event.clientY);
  addNote({ point });
  return true;
}

function startNoteEditing(nodeId) {
  window.setTimeout(() => {
    const target = document.querySelector(`[data-node-id="${CSS.escape(nodeId)}"] .note-content`);
    if (!target) return;
    target.setAttribute("contenteditable", "true");
    target.focus({ preventScroll: true });
    setEditableContentEnd(target);
  }, 0);
}

function selectTextTool() {
  deactivateShapeTool();
  deactivateObjectTool();
  deactivateNoteTool();
  deactivateCommentTool();
  deactivateInkTool();
  setToolMode("text");
  clearSelection();
  el.viewport.classList.add("placing-text");
  updateToolButtons();
  el.addTextBtn.classList.add("active");
  el.addTextBtn.setAttribute("aria-pressed", "true");
  el.status.textContent = "Text tool: click on the board";
}

function deactivateTextTool() {
  deactivateToolMode("text");
  el.viewport.classList.remove("placing-text");
  el.addTextBtn?.classList.remove("active");
  el.addTextBtn?.removeAttribute("aria-pressed");
  updateToolButtons();
}

function selectCommentTool() {
  deactivateShapeTool();
  deactivateObjectTool();
  deactivateNoteTool();
  deactivateTextTool();
  deactivateInkTool();
  deactivateLatexDrawTool();
  setToolMode("comment");
  clearSelection();
  el.viewport.classList.add("placing-comment");
  updateToolButtons();
  el.status.textContent = "Comment tool: click on the board";
  focusViewportForShortcuts();
}

function deactivateCommentTool() {
  deactivateToolMode("comment");
  el.viewport.classList.remove("placing-comment");
  el.addCommentBtn?.classList.remove("active");
  el.addCommentBtn?.removeAttribute("aria-pressed");
  updateToolButtons();
}

function placeTextAtEvent(event) {
  event.preventDefault();
  event.stopPropagation();
  const point = worldPointAtClient(event.clientX, event.clientY);
  const id = uniqueId("text");
  appendBlock(`:::text #${id} at(${roundCoord(point.x)},${roundCoord(point.y)}) font=inter fontSize=28 weight=600 align=left
New text
:::`); 
  deactivateTextTool();
  selectNode(id, { focusBoard: false });
  startTextNodeEditing(id);
  el.status.textContent = `Added #${id}`;
}

function placeCommentAtEvent(event) {
  event.preventDefault();
  event.stopPropagation();
  const point = worldPointAtClient(event.clientX, event.clientY);
  const id = uniqueId("comment");
  const author = escapeHeaderValue(client.name || "Me");
  const target = commentPlacementTargetFromEvent(event);
  const width = 280;
  const height = 156;
  const placement = target
    ? `${commentAnchorForTarget(target, width)} target=${target.id}`
    : `at(${roundCoord(point.x)},${roundCoord(point.y)})`;
  appendBlock(`:::comment #${id} ${placement} size(${width},${height}) author="${author}" status=open ready=false
New comment
:::`);
  deactivateCommentTool();
  selectNode(id, { focusBoard: false });
  startCommentEditing(id);
  el.status.textContent = `Added comment #${id}`;
}

function commentPlacementTargetFromEvent(event) {
  const nodeId = event.currentTarget?.dataset?.nodeId || event.target?.closest?.(".node")?.dataset?.nodeId || "";
  const target = nodeId ? scene?.index?.nodeById?.get?.(nodeId) || scene?.nodes?.find?.((item) => item.id === nodeId) : null;
  return target && target.type !== "origin" && target.type !== "comment" ? target : null;
}

function commentAnchorForTarget(target, commentWidth = 280) {
  const safeWidth = Math.max(160, Number(commentWidth) || 280);
  const dx = roundCoord(safeWidth / 2 + 24);
  return `anchor(${target.id}.right + ${dx},0)`;
}

function startCommentEditing(nodeId) {
  window.setTimeout(() => {
    const target = document.querySelector(`[data-node-id="${CSS.escape(nodeId)}"] .comment-body`);
    if (!target) return;
    target.setAttribute("contenteditable", "true");
    target.focus({ preventScroll: true });
    selectElementText(target);
  }, 0);
}

function startTextNodeEditing(nodeId) {
  window.setTimeout(() => {
    const target = document.querySelector(`[data-node-id="${CSS.escape(nodeId)}"] .text-content`);
    if (!target) return;
    target.setAttribute("contenteditable", "true");
    target.focus({ preventScroll: true });
    selectElementText(target);
  }, 0);
}

function addShape(kind = "rect") {
  selectShapeTool(kind);
}

function addMedia() {
  cancelBoardTools();
  el.mediaFileInput.value = "";
  el.mediaFileInput.click();
}

function selectObjectTool(kind) {
  deactivateShapeTool();
  deactivateNoteTool();
  deactivateTextTool();
  deactivateCommentTool();
  deactivateInkTool();
  cancelObjectDraw();
  const { objectTool } = setToolMode("object", { kind });
  clearSelection();
  el.viewport.classList.add("drawing-object", `drawing-${objectTool}`);
  el.addTableBtn?.classList.toggle("active", objectTool === "table");
  el.addFrameBtn?.classList.toggle("active", objectTool === "frame");
  el.addTableBtn?.setAttribute("aria-pressed", objectTool === "table" ? "true" : "false");
  el.addFrameBtn?.setAttribute("aria-pressed", objectTool === "frame" ? "true" : "false");
  updateToolButtons();
  el.status.textContent = `${objectTool === "table" ? "Table" : "Frame"} tool: click or drag on the board`;
}

function selectTableTool() {
  selectObjectTool("table");
}

function selectFrameTool() {
  selectObjectTool("frame");
}

function sourceBlockHeaderForObjectType(objectType, id, suffix = "") {
  const safeType = String(objectType || "").trim();
  const blockType = PluginEntityRegistryModule.sourceBlockTypeForObjectType(safeType) || safeType;
  const pluginTypeHeader = blockType === safeType ? "" : ` type=${safeType}`;
  const safeSuffix = String(suffix || "").trim();
  return `:::${blockType} #${id}${pluginTypeHeader}${safeSuffix ? ` ${safeSuffix}` : ""}`;
}

function sourceBlockHeaderForPluginObject(pluginCode, objectType, id, suffix = "") {
  const code = PluginSdkContractModule.normalizePluginCode(pluginCode);
  const localType = PluginSdkContractModule.normalizePluginObjectDefinition({ type: objectType }).type;
  const safeSuffix = String(suffix || "").trim();
  return `:::&${code}& #${id} type=${localType}${safeSuffix ? ` ${safeSuffix}` : ""}`;
}

function deactivateObjectTool() {
  deactivateToolMode("object");
  el.viewport.classList.remove("drawing-object", "drawing-table", "drawing-frame");
  el.addTableBtn?.classList.remove("active");
  el.addFrameBtn?.classList.remove("active");
  el.addTableBtn?.removeAttribute("aria-pressed");
  el.addFrameBtn?.removeAttribute("aria-pressed");
  cancelObjectDraw();
  updateToolButtons();
}

function addDeck() {
  cancelBoardTools();
  if (el.gameMenu) el.gameMenu.hidden = true;
  const id = uniqueId("deck");
  const width = 98;
  const height = 140;
  const placement = placementForNewNode(width, height);
  appendBlock(`${sourceBlockHeaderForObjectType("deck", id, `${placement} size(${width},${height})`)}
:::`);
  selectNode(id);
  el.status.textContent = `Added #${id}`;
}

function addPokerTable() {
  cancelBoardTools();
  if (el.gameMenu) el.gameMenu.hidden = true;
  const id = uniqueId("poker");
  const width = 760;
  const height = 420;
  const placement = placementForNewNode(width, height);
  appendBlock(`${sourceBlockHeaderForObjectType("poker-table", id, `${placement} size(${width},${height}) pot=0`)}
players:
  []
:::`);
  selectNode(id);
  el.status.textContent = `Added poker table #${id}`;
}

function chipStackOwnerOptions() {
  return [
    { clientId: "pot", name: "Table / pot", role: "pot" },
    ...dealTargets(),
  ];
}

function selectedChipStackNode() {
  if (!scene || selectedIds.size !== 1 || selectedArrowIds.size) return null;
  const id = [...selectedIds][0];
  const node = scene.nodes.find((item) => item.id === id);
  return node?.type === "chip-stack" ? node : null;
}

function normalizeChipAmount(value) {
  const amount = Math.round(Number(value));
  if (!Number.isFinite(amount)) return 100;
  return Math.max(0, amount);
}

function chipStackOwnerFromControls() {
  const options = chipStackOwnerOptions();
  const selected = el.chipStackOwnerSelect?.value || client.id || "pot";
  return options.find((item) => item.clientId === selected) || options[0];
}

function chipStackAmountFromControls() {
  return normalizeChipAmount(el.chipStackAmountInput?.value ?? 100);
}

function renderPluginBrowser() {
  renderOfficialPluginCards();
  renderCustomPluginCards();
  syncPluginBrowserDynamicRefs();
  filterPluginBrowser();
  hydrateOfficialPluginMenu();
  if (el.chipStackOwnerSelect) {
    const selectedChip = selectedChipStackNode();
    const selectedOwner = selectedChip?.owner || selectedChip?.target || client.id || "pot";
    el.chipStackOwnerSelect.replaceChildren(...chipStackOwnerOptions().map((owner) => {
      const option = document.createElement("option");
      option.value = owner.clientId;
      option.textContent = owner.name || owner.clientId;
      if (String(owner.clientId) === String(selectedOwner)) option.selected = true;
      return option;
    }));
  }
  const selectedChip = selectedChipStackNode();
  if (selectedChip && el.chipStackAmountInput && document.activeElement !== el.chipStackAmountInput) {
    el.chipStackAmountInput.value = String(normalizeChipAmount(selectedChip.amount ?? selectedChip.value ?? 100));
  }
  if (el.pluginApplyChipStackBtn) {
    el.pluginApplyChipStackBtn.disabled = !selectedChip;
  }
}

function syncPluginBrowserDynamicRefs() {
  el.officialPluginList = document.querySelector("#officialPluginList");
  el.customPluginList = document.querySelector("#customPluginList");
  el.pluginBrowserDetail = document.querySelector("#pluginBrowserDetail");
  el.pluginApplyChipStackBtn = document.querySelector("#pluginApplyChipStackBtn");
  el.chipStackAmountInput = document.querySelector("#chipStackAmountInput");
  el.chipStackOwnerSelect = document.querySelector("#chipStackOwnerSelect");
}

function customPluginListings() {
  try {
    const raw = JSON.parse(localStorage.getItem("tomc-custom-plugin-listings") || "[]");
    return Array.isArray(raw) ? raw.filter((item) => item && item.code && item.name) : [];
  } catch {
    return [];
  }
}

function saveCustomPluginListings(listings) {
  localStorage.setItem("tomc-custom-plugin-listings", JSON.stringify(listings.slice(0, 80)));
}

function readPluginInstallStorage() {
  try {
    const raw = JSON.parse(localStorage.getItem("tomc-plugin-install-state") || "{}");
    if (raw && typeof raw === "object" && Array.isArray(raw.installedCodes)) return raw;
  } catch {
    // Fall through to the legacy install-code key.
  }
  try {
    const legacyCodes = JSON.parse(localStorage.getItem("tomc-installed-plugin-codes") || "[]");
    return { installedCodes: Array.isArray(legacyCodes) ? legacyCodes.map(String) : [] };
  } catch {
    return {};
  }
}

function readPluginPermissionStorage() {
  try {
    const raw = JSON.parse(localStorage.getItem("tomc-plugin-permission-state") || "{}");
    if (raw && typeof raw === "object") {
      return {
        denials: raw.denials && typeof raw.denials === "object" ? raw.denials : {},
        grants: raw.grants && typeof raw.grants === "object" ? raw.grants : {},
      };
    }
  } catch {
    // Ignore malformed local permission snapshots; the policy will fall back to deny-by-default.
  }
  return {};
}

function persistPluginInstallState() {
  localStorage.setItem("tomc-plugin-install-state", JSON.stringify(pluginInstallState.toStorage()));
  localStorage.removeItem("tomc-installed-plugin-codes");
}

function persistPluginPermissionState() {
  localStorage.setItem("tomc-plugin-permission-state", JSON.stringify(pluginPermissionPolicy.toStorage()));
}

function installedCustomPluginCodes() {
  return new Set(pluginInstallState.installedPluginCodes());
}

function nextLocalPluginCode(listings = customPluginListings()) {
  return pluginCatalogState.nextCode(listings);
}

function enrichPluginInstallView(plugin) {
  let view = pluginInstallState.viewForPlugin(plugin);
  if (view.installed && view.enabled && plugin.version && view.installedVersion && plugin.version !== view.installedVersion) {
    pluginInstallState.markUpdateAvailable(plugin.code, plugin.version);
    view = pluginInstallState.viewForPlugin(plugin);
  }
  const installPlan = pluginInstallPlan.planForPlugin(plugin, { installView: view });
  const permissionReview = pluginPermissionReviewState.reviewForPlugin(plugin);
  return {
    ...view,
    installPlan,
    permissionReview,
    trust: installPlan.trust,
  };
}

function pluginMetaMarkup(plugin) {
  const meta = Array.isArray(plugin.meta) && plugin.meta.length ? plugin.meta : [plugin.collection || "Plugin"];
  const github = plugin.github
    ? `<a href="${escapeAttr(plugin.github)}" target="_blank" rel="noreferrer">GitHub</a>`
    : "<span>No GitHub</span>";
  return [...meta.map((item) => `<span>${escapeHtml(item)}</span>`), github].join("");
}

function pluginTrustMarkup(plugin) {
  const trust = plugin.trust || {};
  const installPlan = plugin.installPlan || {};
  const warnings = Array.isArray(installPlan.blockedReasons) && installPlan.blockedReasons.length
    ? installPlan.blockedReasons
    : Array.isArray(trust.warnings) ? trust.warnings : [];
  const details = [
    ...(installPlan.runtimeMode ? [`Runtime: ${installPlan.runtimeMode}`] : []),
    ...(Array.isArray(trust.requestedCapabilities) && trust.requestedCapabilities.length ? [`Capabilities: ${trust.requestedCapabilities.join(", ")}`] : []),
    ...(Array.isArray(trust.requestedPermissions) && trust.requestedPermissions.length ? [`Permissions: ${trust.requestedPermissions.join(", ")}`] : []),
    ...warnings,
  ];
  const title = details.length ? details.join("\n") : "No extra host permissions requested.";
  return `
    <div class="plugin-trust-row ${trust.executable ? "trusted" : "blocked"}" title="${escapeAttr(title)}">
      <span>${escapeHtml(trust.badge || "Unknown")}</span>
      <small>${escapeHtml(warnings[0] || "No extra host permissions requested.")}</small>
    </div>
  `;
}

function pluginCommandControlsMarkup(plugin, commands = []) {
  if (plugin.code !== POKER_PLUGIN_CODE || !commands.some((command) => command.group === "chips")) return "";
  return `
    <div class="plugin-chip-controls">
      <label>
        <span>Chips</span>
        <input id="chipStackAmountInput" type="number" min="0" step="25" value="${escapeAttr(String(chipStackAmountFromControls()))}" inputmode="numeric" />
      </label>
      <label>
        <span>Assign</span>
        <select id="chipStackOwnerSelect"></select>
      </label>
    </div>
  `;
}

function pluginCommandActionsMarkup(plugin) {
  const commands = Array.isArray(plugin.commands) ? plugin.commands.filter((command) => command.id) : [];
  if (!commands.length) return "";
  return `
    ${pluginCommandControlsMarkup(plugin, commands)}
    <div class="plugin-actions plugin-command-actions">
      ${commands.map((command) => `
        <button${command.id === "apply-chip-stack" ? ' id="pluginApplyChipStackBtn"' : ""} type="button" data-plugin-command-code="${escapeAttr(plugin.code)}" data-plugin-command="${escapeAttr(command.id)}" data-plugin-command-object="${escapeAttr(command.objectType || "")}">
          ${escapeHtml(command.label || command.id)}
        </button>
      `).join("")}
    </div>
  `;
}

function pluginObjectActionsMarkup(plugin) {
  const commandObjectTypes = new Set((plugin.commands || [])
    .filter((command) => command.intent === "create-object" && command.objectType)
    .map((command) => String(command.objectType)));
  const objects = Array.isArray(plugin.objects) ? plugin.objects.filter((object) => object.type) : [];
  const availableObjects = objects.filter((object) => !commandObjectTypes.has(object.type));
  if (!availableObjects.length) return "";
  return `
    <div class="plugin-actions plugin-object-actions">
      ${availableObjects.map((object) => `
        <button type="button" data-plugin-create-code="${escapeAttr(plugin.code)}" data-plugin-create-object="${escapeAttr(object.type)}">
          Add ${escapeHtml(object.label || object.type)}
        </button>
      `).join("")}
    </div>
  `;
}

function pluginPermissionReviewMarkup(plugin) {
  const review = plugin.permissionReview || {};
  if (!review.hasPermissions) return "";
  const rows = Array.isArray(review.rows) ? review.rows : [];
  return `
    <div class="plugin-permission-review" data-plugin-permission-code="${escapeAttr(plugin.code)}">
      <header>
        <strong>Permissions</strong>
        ${review.promptRequired ? `<button type="button" data-plugin-permission-action="grant-all" data-plugin-permission-code="${escapeAttr(plugin.code)}">Allow supported</button>` : ""}
      </header>
      <ul>
        ${rows.map((row) => `
          <li data-plugin-permission-state="${escapeAttr(row.state)}">
            <span>${escapeHtml(row.permission)}</span>
            <small>${escapeHtml(row.state)}</small>
            <span class="plugin-permission-actions">
              ${row.canGrant ? `<button type="button" data-plugin-permission-code="${escapeAttr(plugin.code)}" data-plugin-permission="${escapeAttr(row.permission)}" data-plugin-permission-action="grant">Allow</button>` : ""}
              ${row.canDeny ? `<button type="button" data-plugin-permission-code="${escapeAttr(plugin.code)}" data-plugin-permission="${escapeAttr(row.permission)}" data-plugin-permission-action="deny">Deny</button>` : ""}
            </span>
          </li>
        `).join("")}
      </ul>
    </div>
  `;
}

function pluginManagementActionsMarkup(plugin) {
  const actions = plugin.actions || {};
  const buttons = [];
  if (actions.install) {
    buttons.push(`<button type="button" data-plugin-install="${escapeAttr(plugin.code)}" data-plugin-install-code="${escapeAttr(plugin.code)}" data-plugin-install-action="install">Install</button>`);
  }
  if (actions.update) {
    buttons.push(`<button type="button" data-plugin-install-code="${escapeAttr(plugin.code)}" data-plugin-install-version="${escapeAttr(plugin.availableVersion || plugin.version || "")}" data-plugin-install-action="update">Update</button>`);
  }
  if (actions.enable) {
    buttons.push(`<button type="button" data-plugin-install-code="${escapeAttr(plugin.code)}" data-plugin-install-action="enable">Enable</button>`);
  }
  if (actions.disable) {
    buttons.push(`<button type="button" data-plugin-install-code="${escapeAttr(plugin.code)}" data-plugin-install-action="disable">Disable</button>`);
  }
  if (actions.remove) {
    buttons.push(`<button type="button" class="danger" data-plugin-install-code="${escapeAttr(plugin.code)}" data-plugin-install-action="remove">Remove</button>`);
  }
  if (!buttons.length) return "";
  return `<div class="plugin-actions plugin-management-actions">${buttons.join("")}</div>`;
}

function pluginArtMarkup(plugin, official = false) {
  const artClass = official && plugin.code === POKER_PLUGIN_CODE ? "poker-art" : "custom-art";
  if (plugin.media) return `<div class="plugin-card-art ${escapeAttr(artClass)}" aria-hidden="true"><img src="${escapeAttr(plugin.media)}" alt="" /></div>`;
  if (official && plugin.code === POKER_PLUGIN_CODE) return `<div class="plugin-card-art ${escapeAttr(artClass)}" aria-hidden="true"><span class="tool-icon poker-icon"></span></div>`;
  return `<div class="plugin-card-art ${escapeAttr(artClass)}" aria-hidden="true"><span>${escapeHtml(plugin.code)}</span></div>`;
}

function pluginStoreCardMarkup(plugin, options = {}) {
  const official = plugin.collection === "official";
  const custom = options.custom || plugin.collection === "community";
  const status = plugin.removed ? "Available" : plugin.disabled ? "Disabled" : plugin.badge || (plugin.installed ? "Installed" : "Available");
  const meta = Array.isArray(plugin.meta) && plugin.meta.length ? plugin.meta.slice(0, 2).join(" / ") : official ? "Official" : "Community";
  return `
    <button type="button" class="plugin-card plugin-store-item ${escapeAttr(custom ? "custom" : "official")}" data-plugin-detail-code="${escapeAttr(plugin.code)}" data-plugin-code="${escapeAttr(plugin.code)}" data-plugin-category="${escapeAttr(plugin.category)}" data-plugin-installed="${plugin.installed ? "true" : "false"}" data-plugin-enabled="${plugin.enabled ? "true" : "false"}" aria-pressed="false">
      ${pluginArtMarkup(plugin, official)}
      <span class="plugin-store-item-copy">
        <strong>${escapeHtml(plugin.name)}</strong>
        <small>${escapeHtml(plugin.description || "No description yet.")}</small>
        <em>${escapeHtml(meta)}</em>
      </span>
      <span class="plugin-store-item-status">${escapeHtml(status)}</span>
    </button>
  `;
}

function pluginStoreDetailMarkup(plugin) {
  const official = plugin.collection === "official";
  const objectActions = plugin.installed && plugin.enabled && plugin.objects?.length ? pluginObjectActionsMarkup(plugin) : "";
  const commandActions = plugin.installed && plugin.enabled && plugin.commands?.length ? pluginCommandActionsMarkup(plugin) : "";
  const actions = [
    pluginManagementActionsMarkup(plugin),
  ].filter(Boolean).join("");
  return `
    <article class="plugin-store-detail-card" data-plugin-code="${escapeAttr(plugin.code)}" data-plugin-installed="${plugin.installed ? "true" : "false"}" data-plugin-enabled="${plugin.enabled ? "true" : "false"}">
      <header class="plugin-store-detail-hero">
        ${pluginArtMarkup(plugin, official)}
        <div>
          <h3>${escapeHtml(plugin.name)}</h3>
          <p>${escapeHtml(official ? "Official TOMC plugin" : "Community plugin")}</p>
          <div class="plugin-card-meta">${pluginMetaMarkup(plugin)}</div>
        </div>
        <span class="plugin-store-item-status">${escapeHtml(plugin.badge || (plugin.installed ? "Installed" : "Available"))}</span>
      </header>
      <nav class="plugin-store-detail-tabs" aria-label="Plugin details">
        <span>Overview</span>
        <span>Objects</span>
        <span>Permissions</span>
        <span>Manifest</span>
      </nav>
      <section class="plugin-store-section">
        <h3>Description</h3>
        <p>${escapeHtml(plugin.description || "No description yet.")}</p>
      </section>
      <section class="plugin-store-section">
        <h3>Use on this board</h3>
        ${commandActions || objectActions ? `${commandActions}${objectActions}` : `<p class="plugin-store-muted">${plugin.installed ? "No board actions are exposed by this plugin yet." : "Install the plugin to use its board objects."}</p>`}
      </section>
      <section class="plugin-store-section plugin-store-permissions">
        <h3>Trust and permissions</h3>
        ${pluginTrustMarkup(plugin)}
        ${pluginPermissionReviewMarkup(plugin) || `<p class="plugin-store-muted">No extra permissions requested.</p>`}
      </section>
      ${actions}
    </article>
  `;
}

function renderOfficialPluginCards() {
  if (!el.officialPluginList) return;
  el.officialPluginList.innerHTML = pluginCatalogState.officialPlugins()
    .map((plugin) => pluginStoreCardMarkup(enrichPluginInstallView(plugin)))
    .join("");
}

function renderCustomPluginCards() {
  if (!el.customPluginList) return;
  const listings = customPluginListings();
  const installedCodes = installedCustomPluginCodes();
  el.customPluginList.innerHTML = listings
    .map((plugin) => pluginStoreCardMarkup(enrichPluginInstallView(pluginCatalogState.customPlugin(plugin, installedCodes)), { custom: true }))
    .join("");
}

function pluginBrowserState() {
  return {
    category: el.pluginBrowser?.dataset?.category || "all",
    filter: el.pluginBrowser?.dataset?.filter || "featured",
    selectedCode: el.pluginBrowser?.dataset?.selectedPlugin || "",
  };
}

function pluginBrowserPlugins() {
  const listings = customPluginListings();
  const installedCodes = installedCustomPluginCodes();
  return [
    ...pluginCatalogState.officialPlugins().map((plugin) => enrichPluginInstallView(plugin)),
    ...listings.map((plugin) => enrichPluginInstallView(pluginCatalogState.customPlugin(plugin, installedCodes))),
  ].filter((plugin) => plugin.code);
}

function pluginBrowserPluginByCode(code) {
  const normalized = PluginEntityRegistryModule.normalizePluginCode(code);
  return pluginBrowserPlugins().find((plugin) => PluginEntityRegistryModule.normalizePluginCode(plugin.code) === normalized) || null;
}

function renderPluginBrowserDetail() {
  if (!el.pluginBrowserDetail) return;
  const { selectedCode } = pluginBrowserState();
  const plugin = pluginBrowserPluginByCode(selectedCode) || pluginBrowserPlugins()[0];
  if (!plugin) {
    el.pluginBrowserDetail.innerHTML = `
      <div class="plugin-store-empty">
        <strong>No plugins yet</strong>
        <span>Create a listing or connect a manifest to start.</span>
      </div>
    `;
    return;
  }
  el.pluginBrowser.dataset.selectedPlugin = plugin.code;
  el.pluginBrowserDetail.innerHTML = pluginStoreDetailMarkup(plugin);
  el.pluginBrowser.querySelectorAll?.("[data-plugin-detail-code]").forEach((card) => {
    card.setAttribute("aria-pressed", card.dataset.pluginDetailCode === plugin.code ? "true" : "false");
  });
}

function setPluginBrowserSelected(code) {
  const plugin = pluginBrowserPluginByCode(code);
  if (!plugin || !el.pluginBrowser) return false;
  el.pluginBrowser.dataset.selectedPlugin = plugin.code;
  renderPluginBrowserDetail();
  return true;
}

function filterPluginBrowser() {
  const query = (el.pluginSearchInput?.value || "").trim().toLowerCase();
  const { category, filter } = pluginBrowserState();
  el.pluginBrowser?.querySelectorAll?.(".plugin-card").forEach((card) => {
    const haystack = `${card.textContent || ""} ${card.dataset.pluginCode || ""}`.toLowerCase();
    const matchesQuery = !query || haystack.includes(query);
    const matchesCategory = category === "all" || card.dataset.pluginCategory === category;
    const matchesFilter =
      filter === "featured"
      || (filter === "installed" && card.dataset.pluginInstalled === "true")
      || (filter === "developer" && card.dataset.pluginCategory === "developer");
    card.hidden = !(matchesQuery && matchesCategory && matchesFilter);
  });
  const selected = el.pluginBrowser?.dataset?.selectedPlugin || "";
  const selectedCard = selected ? el.pluginBrowser?.querySelector?.(`[data-plugin-detail-code="${CSS.escape(selected)}"]`) : null;
  if (!selectedCard || selectedCard.hidden) {
    const firstVisible = [...(el.pluginBrowser?.querySelectorAll?.("[data-plugin-detail-code]") || [])].find((card) => !card.hidden);
    if (firstVisible) el.pluginBrowser.dataset.selectedPlugin = firstVisible.dataset.pluginDetailCode || "";
  }
  renderPluginBrowserDetail();
}

function setPluginBrowserCategory(category) {
  if (!el.pluginBrowser) return;
  el.pluginBrowser.dataset.category = category || "all";
  el.pluginBrowser.querySelectorAll?.("[data-plugin-category]").forEach((button) => {
    if (button.tagName === "BUTTON") button.setAttribute("aria-pressed", button.dataset.pluginCategory === el.pluginBrowser.dataset.category ? "true" : "false");
  });
  filterPluginBrowser();
}

function setPluginBrowserFilter(filter) {
  if (!el.pluginBrowser) return;
  el.pluginBrowser.dataset.filter = filter || "featured";
  el.pluginBrowser.querySelectorAll?.("[data-plugin-filter]").forEach((button) => {
    button.setAttribute("aria-pressed", button.dataset.pluginFilter === el.pluginBrowser.dataset.filter ? "true" : "false");
  });
  filterPluginBrowser();
}

function changePluginInstallState(code, action, version = "") {
  if (!code) return;
  const plugin = pluginCatalogState.pluginByCode(code, customPluginListings());
  if (action === "install") pluginInstallState.install(code, { version: plugin.version || version });
  if (action === "enable") pluginInstallState.enable(code);
  if (action === "disable") pluginInstallState.disable(code);
  if (action === "remove") pluginInstallState.remove(code);
  if (action === "update") pluginInstallState.update(code, version || plugin.version);
  persistPluginInstallState();
  renderPluginBrowser();
  hydrateOfficialPluginMenu();
  const statusLabel = action === "remove" ? "removed" : action === "disable" ? "disabled" : action === "enable" ? "enabled" : action === "update" ? "updated" : "installed";
  el.status.textContent = `Plugin &${code}& ${statusLabel}`;
}

function changePluginPermissionReview(code, permission, action) {
  if (!code || !action) return;
  const plugin = pluginCatalogState.pluginByCode(code, customPluginListings());
  const review = pluginPermissionReviewState.applyAction(plugin, permission, action);
  persistPluginPermissionState();
  renderPluginBrowser();
  const label = action === "deny" ? "denied" : action === "grant-all" ? "allowed supported permissions" : "allowed";
  const target = permission || `${review.grantedPermissions?.length || 0} permission(s)`;
  el.status.textContent = `Plugin &${code}& ${label}: ${target}`;
}

function executePluginCommand(code, commandId) {
  const plugin = pluginCatalogState.pluginByCode(code, customPluginListings());
  if (!pluginInstallState.isEnabled(plugin.code || code)) {
    el.status.textContent = `Plugin &${code}& is disabled`;
    renderPluginBrowser();
    return;
  }
  const command = (plugin.commands || []).find((item) => item.id === commandId);
  if (!command) {
    el.status.textContent = "Plugin command is not declared";
    return;
  }
  if (plugin.code === POKER_PLUGIN_CODE) {
    if (command.id === "add-poker-table") addPokerTable();
    else if (command.id === "add-deck") addDeck();
    else if (command.id === "add-chip-stack") addChipStackFromPluginControls();
    else if (command.id === "apply-chip-stack") applyChipStackControlsToSelected();
    else if (command.objectType) addPluginObjectFromCatalog(plugin.code, command.objectType);
    else el.status.textContent = `Plugin command ${command.label || command.id} is not executable yet`;
    renderPluginBrowser();
    return;
  }
  if (command.intent === "create-object" && command.objectType) {
    addPluginObjectFromCatalog(plugin.code, command.objectType);
    renderPluginBrowser();
    return;
  }
  el.status.textContent = `Plugin command ${command.label || command.id} is not executable yet`;
}

function installPluginListing(code) {
  changePluginInstallState(code, "install");
}

function catalogPluginObjectDefinition(code, objectType) {
  const manifestDefinition = pluginManifestLoader.objectDefinitionByType?.(code, objectType);
  if (manifestDefinition) return manifestDefinition;
  const plugin = pluginCatalogState.pluginByCode(code, customPluginListings());
  return (plugin.objects || []).find((object) => object.type === objectType) || null;
}

function addPluginObjectFromCatalog(code, objectType) {
  if (!pluginInstallState.isEnabled(code)) {
    el.status.textContent = `Plugin &${code}& is disabled`;
    renderPluginBrowser();
    return;
  }
  const definition = catalogPluginObjectDefinition(code, objectType);
  if (!definition) {
    el.status.textContent = `Plugin object ${objectType || ""} is not declared`;
    return;
  }
  cancelBoardTools();
  if (el.gameMenu) el.gameMenu.hidden = true;
  const localType = PluginSdkContractModule.normalizePluginObjectDefinition({ type: definition.type || objectType }).type;
  const [width, height] = PluginSdkContractModule.normalizePluginObjectDefinition(definition).defaultSize;
  const id = uniqueId(localType.replace(/-/g, ""));
  const placement = placementForNewNode(width, height);
  appendBlock(`${sourceBlockHeaderForPluginObject(code, localType, id, `${placement} size(${width},${height})`)}
:::`);
  selectNode(id);
  el.status.textContent = `Added ${definition.label || localType} #${id}`;
}

function openPluginCreateForm() {
  if (!el.pluginCreateForm) return;
  el.pluginCreateForm.hidden = false;
  if (el.pluginCreateMessage) el.pluginCreateMessage.textContent = `Next plugin code: &${nextLocalPluginCode(customPluginListings())}&. Add a name and GitHub manifest when ready.`;
  el.pluginCreateForm.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  el.pluginNameInput?.focus({ preventScroll: true });
}

function showPluginDeveloperTools() {
  openPluginCreateForm();
  el.status.textContent = "Plugin developer tools opened";
}

function closePluginCreateForm() {
  if (el.pluginCreateForm) el.pluginCreateForm.hidden = true;
}

function submitPluginCreateForm() {
  const name = (el.pluginNameInput?.value || "").trim();
  if (!name) {
    if (el.pluginCreateMessage) el.pluginCreateMessage.textContent = "Name is required.";
    el.pluginNameInput?.focus({ preventScroll: true });
    return false;
  }
  const listings = customPluginListings();
  const plugin = {
    code: nextLocalPluginCode(listings),
    name,
    description: (el.pluginDescriptionInput?.value || "").trim(),
    github: (el.pluginGithubInput?.value || "").trim(),
    media: (el.pluginMediaInput?.value || "").trim(),
    createdAt: Date.now(),
  };
  saveCustomPluginListings([plugin, ...listings]);
  [el.pluginNameInput, el.pluginDescriptionInput, el.pluginGithubInput, el.pluginMediaInput].forEach((input) => {
    if (input) input.value = "";
  });
  closePluginCreateForm();
  renderPluginBrowser();
  el.status.textContent = `Plugin &${plugin.code}& added`;
  return true;
}

function openPluginBrowser() {
  if (el.pluginBrowser) {
    el.pluginBrowser.dataset.category ||= "all";
    el.pluginBrowser.dataset.filter ||= "featured";
  }
  renderPluginBrowser();
  if (el.pluginBrowser) el.pluginBrowser.hidden = false;
  if (el.gameMenu) el.gameMenu.hidden = true;
  el.status.textContent = "Plugin browser";
}

function closePluginBrowser() {
  if (el.pluginBrowser) el.pluginBrowser.hidden = true;
}

function hydrateOfficialPluginMenu() {
  document.querySelectorAll("[data-plugin-id]").forEach((item) => {
    const entity = PluginEntityRegistryModule.pluginEntityById(item.dataset.pluginId || "");
    if (!entity.code) return;
    item.dataset.pluginCode = entity.code;
    const installed = pluginInstallState.isInstalled(entity.code);
    const enabled = pluginInstallState.isEnabled(entity.code);
    if (item instanceof HTMLButtonElement) item.disabled = !enabled;
    item.classList.toggle("plugin-disabled", !enabled);
    const objectType = item.dataset.pluginObjectType || "";
    const object = objectType ? PluginEntityRegistryModule.pluginObjectDefinition(entity.code, objectType) : null;
    if (object?.label) {
      item.dataset.pluginObjectLabel = object.label;
    }
    if (!objectType) {
      const label = item.querySelector?.(".game-menu-label small");
      if (label) label.textContent = enabled ? "Installed" : installed ? "Disabled" : "Available";
    }
  });
  if (el.pokerPluginSubmenu && !pluginInstallState.isEnabled(POKER_PLUGIN_CODE)) {
    el.pokerPluginSubmenu.hidden = true;
    el.pokerPluginMenuBtn?.setAttribute("aria-expanded", "false");
  }
}

function togglePokerPluginSubmenu(event) {
  event?.preventDefault?.();
  event?.stopPropagation?.();
  if (!el.pokerPluginSubmenu) return;
  if (!pluginInstallState.isEnabled(POKER_PLUGIN_CODE)) {
    el.status.textContent = "Poker plugin is disabled. Enable it in Plugin Store.";
    openPluginBrowser();
    return;
  }
  el.pokerPluginSubmenu.hidden = !el.pokerPluginSubmenu.hidden;
  el.pokerPluginMenuBtn?.setAttribute("aria-expanded", String(!el.pokerPluginSubmenu.hidden));
}

function addChipStack(options = {}) {
  cancelBoardTools();
  if (el.gameMenu) el.gameMenu.hidden = true;
  const id = uniqueId("chips");
  const width = 140;
  const height = 110;
  const placement = placementForNewNode(width, height);
  const owner = options.owner || { clientId: client.id, name: client.name || "Me" };
  const amount = normalizeChipAmount(options.amount ?? 100);
  const role = owner.role === "pot" ? " role=pot" : "";
  appendBlock(`${sourceBlockHeaderForObjectType("chip-stack", id, `amount=${amount} owner=${escapeHeaderValue(owner.clientId || "pot")} ownerName="${escapeHeaderValue(owner.name || owner.clientId || "Table")}"${role} ${placement} size(${width},${height})`)}
:::`);
  selectNode(id);
  el.status.textContent = `Added chip stack #${id}`;
}

function addChipStackFromPluginControls() {
  addChipStack({
    amount: chipStackAmountFromControls(),
    owner: chipStackOwnerFromControls(),
  });
  renderPluginBrowser();
}

function applyChipStackControlsToSelected() {
  const node = selectedChipStackNode();
  if (!node) {
    el.status.textContent = "Select a chip stack first";
    renderPluginBrowser();
    return;
  }
  const owner = chipStackOwnerFromControls();
  const amount = chipStackAmountFromControls();
  applyBoardOperation({
    type: "object.update",
    objectId: node.id,
    previous: {
      amount: node.amount ?? "",
      owner: node.owner ?? "",
      ownerName: node.ownerName ?? "",
      role: node.role ?? "",
    },
    props: {
      amount,
      owner: owner.clientId || "pot",
      ownerName: owner.name || owner.clientId || "Table",
      role: owner.role === "pot" ? "pot" : null,
    },
    quoted: ["ownerName"],
  });
  el.status.textContent = `Updated #${node.id}`;
  renderPluginBrowser();
}

function pokerPlayersForNode(node) {
  return pokerTableStateForNode(node).players || [];
}

function nextPokerPlayerId(players = [], currentId = "") {
  const active = players.filter((player) => player.inHand !== false && player.folded !== true);
  if (!active.length) return "";
  const index = active.findIndex((player) => player.id === currentId);
  return active[index >= 0 ? (index + 1) % active.length : 0]?.id || "";
}

function pokerActionAmount(root, action, state = {}) {
  if (action === "raise") return normalizeChipAmount(root.querySelector?.("[data-poker-raise-input]")?.value ?? 25);
  if (action === "call") {
    const players = state.players || [];
    const currentBet = Math.max(0, ...players.map((player) => Number(player.bet || 0)));
    const actor = players.find((player) => player.id === state.actionPlayerId);
    return normalizeChipAmount(Math.max(0, currentBet - Number(actor?.bet || 0)));
  }
  return 0;
}

function upsertPokerBetStack(table, actorId, actorName, amount) {
  const betAmount = normalizeChipAmount(amount);
  if (!table?.id || !actorId || betAmount <= 0) return null;
  const existing = scene?.nodes?.find?.((item) => (
    item.type === "chip-stack"
    && String(item.table || "") === String(table.id)
    && String(item.owner || "") === String(actorId)
    && String(item.role || "").toLowerCase() === "bet"
  ));
  if (existing) {
    const op = applyBoardOperation({
      type: "object.update",
      objectId: existing.id,
      previous: {
        amount: existing.amount ?? "",
        owner: existing.owner ?? "",
        ownerName: existing.ownerName ?? "",
        role: existing.role ?? "",
        table: existing.table ?? "",
      },
      props: {
        amount: normalizeChipAmount(Number(existing.amount ?? existing.value ?? 0) + betAmount),
        owner: actorId,
        ownerName: actorName || actorId,
        role: "bet",
        table: table.id,
      },
      quoted: ["ownerName"],
    });
    return op;
  }
  const id = uniqueId("chips");
  const width = 126;
  const height = 88;
  const players = pokerPlayersForNode(table);
  const playerIndex = Math.max(0, players.findIndex((player) => player.id === actorId));
  const offsetX = ((playerIndex % 5) - 2) * 54;
  const offsetY = Math.floor(playerIndex / 5) * 42;
  const x = roundCoord(Number(table.x || 0) + Math.max(1, Number(table.width || 1)) / 2 - width / 2 + offsetX);
  const y = roundCoord(Number(table.y || 0) + Math.max(1, Number(table.height || 1)) / 2 + 36 + offsetY);
  appendBlock(`${sourceBlockHeaderForObjectType("chip-stack", id, `amount=${betAmount} owner=${escapeHeaderValue(actorId)} ownerName="${escapeHeaderValue(actorName || actorId)}" role=bet table=${escapeHeaderValue(table.id)} at(${x},${y}) size(${width},${height})`)}
:::`);
  return { type: "object.create", objectId: id };
}

function commitPokerAction(root, node, action) {
  if (!node || node.type !== "poker-table") return false;
  const state = pokerTableStateForNode(node);
  const actor = state.actionPlayerId || client.id || state.players?.[0]?.id || "";
  const actorPlayer = state.players?.find?.((player) => player.id === actor);
  const amount = pokerActionAmount(root, action, state);
  const folded = new Set(String(node.folded || "").split(/[,\s]+/).filter(Boolean));
  if (action === "fold" && actor) folded.add(actor);
  if ((action === "call" || action === "raise") && amount > 0) {
    upsertPokerBetStack(node, actor, actorPlayer?.name || actor, amount);
  }
  const nextAction = action === "next" ? nextPokerPlayerId(state.players, actor) : nextPokerPlayerId(state.players, actor);
  const pot = Math.max(0, Number(state.pot?.total ?? node.pot ?? 0)) + (action === "call" || action === "raise" ? amount : 0);
  const op = applyBoardOperation({
    type: "object.update",
    objectId: node.id,
    previous: {
      pot: node.pot ?? "",
      action: node.action ?? "",
      lastAction: node.lastAction ?? "",
      actionAmount: node.actionAmount ?? "",
      folded: node.folded ?? "",
    },
    props: {
      pot,
      action: nextAction,
      lastAction: actor ? `${actor}:${action}` : action,
      actionAmount: amount || null,
      folded: folded.size ? [...folded].join(",") : null,
    },
    quoted: ["lastAction"],
  });
  renderAfterBoardOperation(op);
  selectNode(node.id, { focusBoard: false, skipSourceSync: true });
  el.status.textContent = `Poker ${action}${amount ? ` ${amount}` : ""}`;
  return true;
}

function bindPokerTableControls(root, node) {
  root.querySelectorAll?.("[data-poker-action]").forEach((button) => {
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      event.stopPropagation();
    });
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      commitPokerAction(root, node, button.dataset.pokerAction || "check");
    });
  });
  root.querySelectorAll?.("[data-poker-raise-input]").forEach((input) => {
    input.addEventListener("pointerdown", (event) => event.stopPropagation());
    input.addEventListener("click", (event) => event.stopPropagation());
  });
}

function nearestPokerTableForNode(node) {
  const tables = scene?.nodes?.filter?.((item) => item.type === "poker-table") || [];
  if (!tables.length) return null;
  const cx = Number(node.x || 0) + Math.max(1, Number(node.width || 1)) / 2;
  const cy = Number(node.y || 0) + Math.max(1, Number(node.height || 1)) / 2;
  return tables.find((table) => (
    cx >= Number(table.x || 0)
    && cx <= Number(table.x || 0) + Math.max(1, Number(table.width || 1))
    && cy >= Number(table.y || 0)
    && cy <= Number(table.y || 0) + Math.max(1, Number(table.height || 1))
  )) || tables[0];
}

function assignSelectedChipStackToPokerPot(node, role = "pot") {
  if (!node || node.type !== "chip-stack") return false;
  const table = nearestPokerTableForNode(node);
  const nextRole = role === "bet" ? "bet" : "pot";
  const op = applyBoardOperation({
    type: "object.update",
    objectId: node.id,
    previous: {
      role: node.role ?? "",
      table: node.table ?? "",
      owner: node.owner ?? "",
      ownerName: node.ownerName ?? "",
    },
    props: {
      role: nextRole,
      table: table?.id || null,
      owner: nextRole === "pot" ? "pot" : node.owner || client.id,
      ownerName: nextRole === "pot" ? "Pot" : node.ownerName || client.name || "Me",
    },
    quoted: ["ownerName"],
  });
  renderAfterBoardOperation(op);
  selectNode(node.id, { focusBoard: false, skipSourceSync: true });
  el.status.textContent = nextRole === "pot" ? "Chips moved to pot" : "Chips marked as bet";
  return true;
}

function bindChipStackControls(root, node) {
  root.querySelectorAll?.("[data-chip-action]").forEach((button) => {
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      event.stopPropagation();
    });
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      assignSelectedChipStackToPokerPot(node, button.dataset.chipAction || "pot");
    });
  });
}

function addAssignment() {
  cancelBoardTools();
  const target = dealTargets()[0];
  const id = uniqueId("assign");
  const width = 300;
  const height = 122;
  const placement = placementForNewNode(width, height);
  appendBlock(`:::assign #${id} to="@${escapeHeaderValue(target.name || "Me")}" assigneeId=${target.clientId} assigneeName="${escapeHeaderValue(target.name || "Me")}" status=todo ${placement} size(${width},${height})
[ ] New task
:::`);
  selectNode(id, { focusBoard: true });
  el.status.textContent = `Added assignment #${id}`;
}

function addTable() {
  cancelBoardTools();
  const id = uniqueId("table");
  const width = 560;
  const height = 230;
  const placement = placementForNewNode(width, height);
  appendBlock(`:::table #${id} ${placement} size(${width},${height}) rows=4 cols=3
${serializeTableData(defaultTableData())}
:::`); 
  selectNode(id);
  el.status.textContent = `Added #${id}`;
}

function addVisualization(options = {}) {
  cancelBoardTools();
  const id = uniqueId("viz");
  const width = 560;
  const height = 360;
  const point = options.point ? { x: roundCoord(options.point.x), y: roundCoord(options.point.y) } : undefined;
  const placement = placementForNewNode(width, height, point);
  appendBlock(`:::viz #${id} ${placement} size(${width},${height}) kind=chart mode=bar title="Revenue"
Quarter,Revenue,Costs
Q1,45,18
Q2,62,26
Q3,78,34
Q4,91,39
:::`); 
  selectNode(id);
  el.status.textContent = `Added #${id}`;
}

function addVisualizationFromTableSelection(target = {}, recommendationIndex = 0) {
  const dataset = tableVisualizationDatasetForContext(target);
  const recommendation = dataset?.recommendations?.[recommendationIndex];
  if (!dataset || !recommendation) {
    el.status.textContent = "Select table cells to visualize";
    return;
  }
  cancelBoardTools();
  const id = uniqueId("viz");
  const width = 560;
  const height = 360;
  const point = {
    x: roundCoord(Number(dataset.node.x || 0) + Number(dataset.node.width || width) + 48),
    y: roundCoord(Number(dataset.node.y || 0)),
  };
  const placement = placementForNewNode(width, height, point);
  const kind = recommendation.kind || "chart";
  const modeValue = recommendation.mode || "bar";
  const mode = kind === "chart" ? ` mode=${escapeHeaderValue(modeValue)}` : "";
  const title = visualizationKindLabel(recommendation);
  if (kind === "chart" && modeValue === "function") {
    const expr = recommendation.expr || "y=x";
    const domain = recommendation.domain ? ` domain="${escapeHeaderValue(recommendation.domain)}"` : "";
    const range = recommendation.range ? ` range="${escapeHeaderValue(recommendation.range)}"` : "";
    appendBlock(`:::viz #${id} ${placement} size(${width},${height}) kind=chart mode=function title="${escapeHeaderValue(title)}" expr="${escapeHeaderValue(expr)}"${domain}${range}
:::`);
    selectNode(id);
    el.status.textContent = `Added #${id}`;
    maybePostHomeTutorialVisualizationAction({ kind: "function", source: "table-visualization" });
    return;
  }
  const sourceTable = ` sourceTable=${escapeHeaderValue(dataset.node.id)}`;
  const sourceRange = dataset.sourceRange ? ` sourceRange="${escapeHeaderValue(dataset.sourceRange)}"` : "";
  appendBlock(`:::viz #${id} ${placement} size(${width},${height}) kind=${escapeHeaderValue(kind)}${mode} title="${escapeHeaderValue(title)}"${sourceTable}${sourceRange}
${dataset.content}
:::`);
  selectNode(id);
  el.status.textContent = `Added ${title} from table ${dataset.sourceLabel}`;
  maybePostHomeTutorialVisualizationAction({ kind, source: "table-visualization" });
}

function addFrame(options = {}) {
  cancelBoardTools();
  const id = uniqueId("frame");
  const width = 640;
  const height = 420;
  const point = options.point ? { x: roundCoord(options.point.x), y: roundCoord(options.point.y) } : undefined;
  const placement = placementForNewNode(width, height, point);
  appendBlock(`:::frame #${id} ${placement} size(${width},${height})
Frame
:::`);
  selectNode(id, { focusBoard: true });
  el.status.textContent = `Added #${id}`;
}

function selectShapeTool(kind = "rect") {
  deactivateObjectTool();
  deactivateNoteTool();
  deactivateTextTool();
  deactivateCommentTool();
  deactivateInkTool();
  const { shapeTool } = setToolMode("shape", { kind });
  cancelShapeDraw();
  clearSelection();
  el.viewport.classList.add("drawing-shape");
  updateToolButtons();
  el.addShapeBtn.classList.add("active");
  el.addShapeBtn.setAttribute("aria-pressed", "true");
  el.shapeMenu.querySelectorAll("[data-shape-kind]").forEach((button) => {
    button.classList.toggle("active", button.dataset.shapeKind === shapeTool);
  });
  el.status.textContent = `${shapeLabel(shapeTool)} tool: drag on the board`;
}

function cancelShapeTool() {
  if (!currentToolModeState().shapeTool && !drawSessionState.current("shape")) return;
  deactivateShapeTool();
  clearSelection();
  el.status.textContent = "Selection tool";
}

function deactivateShapeTool() {
  deactivateToolMode("shape");
  cancelShapeDraw();
  el.viewport.classList.remove("drawing-shape");
  el.addShapeBtn.classList.remove("active");
  el.addShapeBtn.removeAttribute("aria-pressed");
  el.shapeMenu.querySelectorAll("[data-shape-kind]").forEach((button) => button.classList.remove("active"));
  updateToolButtons();
}

function cancelShapeDraw() {
  const { session } = drawSessionState.clear("shape");
  session?.preview?.remove();
}

function shapeLabel(kind) {
  const labels = {
    rect: "Rectangle",
    ellipse: "Ellipse",
    diamond: "Diamond",
    line: "Line",
    arrow: "Arrow",
  };
  return labels[kind] || "Shape";
}

function textFontStack(value) {
  const fonts = {
    inter: "Inter, system-ui, sans-serif",
    serif: "Georgia, Cambria, serif",
    mono: "\"Cascadia Code\", Consolas, monospace",
    display: "\"Trebuchet MS\", Arial, sans-serif",
    marker: "\"Segoe Print\", \"Comic Sans MS\", cursive",
  };
  return fonts[value] || fonts.inter;
}

function pointsToSvgPath(points) {
  if (!points.length) return "";
  return points.map((point, index) => `${index ? "L" : "M"} ${roundCoord(point.x)} ${roundCoord(point.y)}`).join(" ");
}

function shapeDefaultSize(kind) {
  if (kind === "line" || kind === "arrow") return { width: 220, height: 36 };
  return { width: 170, height: 92 };
}

function toggleShapeMenu(event) {
  event?.stopPropagation();
  el.shapeMenu.hidden = !el.shapeMenu.hidden;
}

function startDeckDealDrag(event, deck) {
  if (!scene || event.button !== 0) return;
  event.preventDefault();
  event.stopPropagation();
  closeDeckMenu();
  selectNode(deck.id, { focusBoard: true });
  const preview = document.createElement("div");
  preview.className = "card-drag-preview";
  preview.innerHTML = renderPlayingCardSvg(null, { back: true });
  el.viewport.appendChild(preview);
  let deal = deckDealState.startDrag({
    deck,
    pointerId: event.pointerId,
    clientX: event.clientX,
    clientY: event.clientY,
    privateDeal: event.ctrlKey || event.metaKey,
    preview,
  });
  if (deal.privateDeal) {
    const target = startAssignmentSun(deck, event.clientX, event.clientY);
    deal = deckDealState.moveDrag({ clientX: event.clientX, clientY: event.clientY, privateDeal: true, target });
  }
  updateDeckDealPreview(event, deal);
  try {
    event.currentTarget.setPointerCapture(event.pointerId);
  } catch {
    el.viewport.setPointerCapture?.(event.pointerId);
  }
}

function moveDeckDealDrag(event) {
  const activeDeal = deckDealState.activeDrag();
  if (!activeDeal) return;
  event.preventDefault();
  const wantsPrivateDeal = activeDeal.privateDeal || event.ctrlKey || event.metaKey;
  let target = null;
  if (wantsPrivateDeal) {
    target = ensureAssignmentSun(activeDeal.deck, event.clientX, event.clientY);
  } else {
    removeAssignmentSun();
  }
  const deal = deckDealState.moveDrag({ clientX: event.clientX, clientY: event.clientY, privateDeal: event.ctrlKey || event.metaKey, target });
  updateDeckDealPreview(event, deal);
}

function endDeckDealDrag(event) {
  const deal = deckDealState.finishDrag({
    clientX: event?.clientX,
    clientY: event?.clientY,
    privateDeal: event?.ctrlKey || event?.metaKey,
  });
  if (!deal) return;
  event?.preventDefault?.();
  deal.preview?.remove();
  removeAssignmentSun();
  const endX = deal.endClientX;
  const endY = deal.endClientY;
  if (deal.distance < 8) {
    openDeckMenu(deal.deck);
    return;
  }
  dealCardFromDeck(deal.deck, endX, endY, deal.privateDeal, deal.target);
}

function updateDeckDealPreview(event, deal = deckDealState.activeDrag()) {
  if (!deal?.preview) return;
  const rect = el.viewport.getBoundingClientRect();
  deal.preview.style.left = `${event.clientX - rect.left}px`;
  deal.preview.style.top = `${event.clientY - rect.top}px`;
  deal.preview.classList.toggle("private", Boolean(deal.privateDeal || event.ctrlKey || event.metaKey));
}

function dealCardFromDeck(deck, clientX, clientY, privateDeal = false, targetOverride = null) {
  const remaining = remainingCardsForDeck(deck.id);
  if (!remaining.length) {
    el.status.textContent = "Deck is empty";
    return;
  }
  const card = remaining[Math.floor(Math.random() * remaining.length)];
  const width = Math.max(42, Number(deck.cardWidth || 98));
  const height = Math.max(60, Number(deck.cardHeight || 140));
  const point = worldPointAtClient(clientX, clientY);
  const topLeft = { x: point.x - width / 2, y: point.y - height / 2 };
  const placement = placementForNewNode(width, height, topLeft);
  const id = uniqueId("card");
  const ownerName = client.name || "Guest";
  let privacy = `visibility=public owner=${client.id} ownerName="${escapeHeaderValue(ownerName)}"`;
  if (privateDeal) {
    const target = targetOverride || dealTargetForDeck(deck.id);
    if (target?.clientId) deckDealState.rememberTarget(deck.id, target);
    privacy = `visibility=private target=${target.clientId} targetName="${escapeHeaderValue(target.name || "Guest")}" owner=${client.id} ownerName="${escapeHeaderValue(ownerName)}"`;
  }
  appendBlock(`${sourceBlockHeaderForObjectType("card", id, `card=${card.code} deck=${deck.id} ${privacy} ${placement} size(${width},${height})`)}
:::`);
  selectNode(id);
  el.status.textContent = privateDeal ? "Dealt private card" : "Dealt card";
}

function escapeHeaderValue(value) {
  return String(value || "").replace(/"/g, "&quot;");
}

const HOME_TUTORIAL_ASSIGN_TARGETS = [
  { clientId: "home-tutorial-tomi", name: "TOMI", avatar: "T", color: "#e85d75" },
];

function selfAssignmentTarget() {
  return {
    clientId: client.id,
    name: client.name || "Me",
    avatar: client.avatar,
    color: client.color,
  };
}

function dealTargets() {
  const people = [selfAssignmentTarget()];
  collaboratorRosterState.people()
    .filter((person) => person.clientId && person.name && person.name !== "Guest")
    .forEach((person) => people.push(person));
  return people;
}

function dealTargetForDeck(deckId) {
  const targets = dealTargets();
  return deckDealState.targetForDeck(deckId, targets);
}

function homeTutorialAssignmentTargets() {
  const seen = new Set();
  return [...HOME_TUTORIAL_ASSIGN_TARGETS, selfAssignmentTarget()].filter((person) => {
    const id = person.clientId || person.name;
    if (!id || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

function activeAssignmentTargets() {
  if (isHomeTutorialMode) return homeTutorialAssignmentTargets();
  const seen = new Set();
  return dealTargets().filter((person) => {
    const id = person.clientId || person.name;
    if (!id || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

function assignmentSunCenterForNode(node) {
  return screenPointForWorld({
    x: Number(node.x || 0) + Math.max(1, Number(node.width || 1)) / 2,
    y: Number(node.y || 0) + Math.max(1, Number(node.height || 1)) / 2,
  });
}

function startAssignmentSun(sourceNode, clientX, clientY) {
  removeAssignmentSun();
  const overlay = document.createElement("div");
  overlay.className = "sun-sector-overlay";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.classList.add("sun-sector-svg");
  overlay.appendChild(svg);
  el.viewport.appendChild(overlay);
  assignmentWheelState.start({
    sourceNode,
    center: assignmentSunCenterForNode(sourceNode),
    targets: activeAssignmentTargets(),
    overlay,
    svg,
  });
  renderAssignmentSunSectors();
  return updateAssignmentSun(clientX, clientY);
}

function ensureAssignmentSun(sourceNode, clientX, clientY) {
  if (!assignmentWheelState.matchesSource(sourceNode)) {
    return startAssignmentSun(sourceNode, clientX, clientY);
  }
  assignmentWheelState.refresh({
    sourceNode,
    center: assignmentSunCenterForNode(sourceNode),
    targets: activeAssignmentTargets(),
  });
  renderAssignmentSunSectors();
  return updateAssignmentSun(clientX, clientY);
}

function renderAssignmentSunSectors() {
  const assignmentSun = assignmentWheelState.current();
  if (!assignmentSun?.overlay || !assignmentSun.svg) return;
  const viewportRect = el.viewport.getBoundingClientRect();
  const width = Math.max(1, viewportRect.width);
  const height = Math.max(1, viewportRect.height);
  const center = assignmentSun.center;
  const targets = assignmentSun.targets.length ? assignmentSun.targets : dealTargets();
  const radius = Math.ceil(Math.hypot(Math.max(center.x, width - center.x), Math.max(center.y, height - center.y)) + 90);
  const span = (Math.PI * 2) / Math.max(1, targets.length);
  const startOffset = -Math.PI / 2;
  assignmentSun.svg.setAttribute("width", width);
  assignmentSun.svg.setAttribute("height", height);
  assignmentSun.svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  assignmentSun.svg.innerHTML = "";
  assignmentSun.overlay.querySelectorAll(".sun-sector-label").forEach((label) => label.remove());
  targets.forEach((target, index) => {
    const start = startOffset + index * span;
    const end = start + span;
    const color = formulaLinkColor(index);
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.classList.add("sun-sector");
    path.dataset.sectorIndex = String(index);
    path.style.setProperty("--sector-color", color);
    path.setAttribute("d", sunSectorPath(center, radius, start, end));
    assignmentSun.svg.appendChild(path);

    const label = document.createElement("div");
    label.className = "sun-sector-label";
    label.dataset.sectorIndex = String(index);
    label.style.setProperty("--sector-color", color);
    const labelRadius = Math.min(radius * 0.42, 240);
    const mid = start + span / 2;
    label.style.left = `${roundCoord(center.x + Math.cos(mid) * labelRadius)}px`;
    label.style.top = `${roundCoord(center.y + Math.sin(mid) * labelRadius)}px`;
    label.innerHTML = `${avatarHtml(target.avatar)}<span>${escapeHtml(target.clientId === client.id ? "Me" : target.name || "Guest")}</span>`;
    assignmentSun.overlay.appendChild(label);
  });
}

function sunSectorPath(center, radius, start, end) {
  const startX = center.x + Math.cos(start) * radius;
  const startY = center.y + Math.sin(start) * radius;
  const endX = center.x + Math.cos(end) * radius;
  const endY = center.y + Math.sin(end) * radius;
  const largeArc = end - start > Math.PI ? 1 : 0;
  return `M ${roundCoord(center.x)} ${roundCoord(center.y)} L ${roundCoord(startX)} ${roundCoord(startY)} A ${radius} ${radius} 0 ${largeArc} 1 ${roundCoord(endX)} ${roundCoord(endY)} Z`;
}

function updateAssignmentSun(clientX, clientY) {
  const assignmentSun = assignmentWheelState.current();
  if (!assignmentSun) return null;
  const viewportRect = el.viewport.getBoundingClientRect();
  const localX = clientX - viewportRect.left;
  const localY = clientY - viewportRect.top;
  const update = assignmentWheelState.update({ localX, localY });
  const nextSession = update.session;
  const index = nextSession?.activeIndex;
  nextSession?.overlay?.querySelectorAll("[data-sector-index]").forEach((item) => {
    item.classList.toggle("active", Number(item.dataset.sectorIndex) === index);
  });
  return update.activeTarget;
}

function removeAssignmentSun() {
  assignmentWheelState.clear().session?.overlay?.remove();
}

function openDeckMenu(deck) {
  if (!el.deckMenu || !scene) return;
  const targets = dealTargets();
  const currentTarget = dealTargetForDeck(deck.id);
  const targetButtons = targets
    .map((person) => {
      const active = person.clientId === currentTarget.clientId ? " active" : "";
      return `<button type="button" class="deck-target-option${active}" data-target="${escapeAttr(person.clientId)}">${avatarHtml(person.avatar)}${escapeHtml(person.clientId === client.id ? "Me" : person.name || "Guest")}</button>`;
    })
    .join("");
  el.deckMenu.innerHTML = `
    <div class="deck-menu-title">Private deal</div>
    <div class="deck-menu-options">${targetButtons}</div>
  `;
  el.deckMenu.querySelectorAll("[data-target]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      deckDealState.rememberTarget(deck.id, button.dataset.target);
      closeDeckMenu();
      render({ fit: false });
      selectNode(deck.id, { focusBoard: true });
    });
  });
  positionDeckMenu(deck);
  el.deckMenu.hidden = false;
}

function positionDeckMenu(deck) {
  if (!el.deckMenu) return;
  const paneRect = document.querySelector(".board-pane").getBoundingClientRect();
  const viewportRect = el.viewport.getBoundingClientRect();
  const left = viewportRect.left - paneRect.left + (deck.x + deck.width + 12) * view.scale + view.x;
  const top = viewportRect.top - paneRect.top + deck.y * view.scale + view.y;
  el.deckMenu.style.left = `${Math.max(12, Math.min(left, paneRect.width - 230))}px`;
  el.deckMenu.style.top = `${Math.max(12, Math.min(top, paneRect.height - 170))}px`;
}

function closeDeckMenu() {
  if (el.deckMenu) el.deckMenu.hidden = true;
}

async function persistMediaFile(file, previewSrc = URL.createObjectURL(file), options = {}) {
  const safeName = sanitizeFilename(file.name || `media-${Date.now()}`);
  const onProgress = typeof options.onProgress === "function" ? options.onProgress : () => {};
  const allowTemporary = options.allowTemporary !== false;
  try {
    onProgress({ state: "uploading", progress: 0 });
    const asset = await uploadAssetFileRequest(file, safeName, (progress) => {
      onProgress({ state: "uploading", progress: Math.max(0, Math.min(100, progress)) });
    });
    onProgress({ state: "uploading", progress: 100 });
    const storedName = basename(asset.src || asset.name || safeName);
    droppedAssetState.remember(storedName, previewSrc, asset.type || file.type || "");
    if (asset.quota) {
      uploadQuotaState = asset.quota;
      updateUploadQuotaUi(asset.quota);
    } else {
      refreshUploadQuota({ silent: true });
    }
    return {
      src: asset.src || `./assets/uploads/${storedName}`,
      previewSrc,
      type: asset.type || file.type || "",
    };
  } catch (error) {
    if (!allowTemporary) throw error;
    droppedAssetState.remember(safeName, previewSrc, file.type || "");
    return {
      src: `./assets/${safeName}`,
      previewSrc,
      type: file.type || "",
      temporary: true,
    };
  }
}

async function uploadAssetFileRequest(file, safeName, onProgress = () => {}) {
  if (typeof XMLHttpRequest === "undefined" || typeof FormData === "undefined") {
    const data = await fileToBase64(file);
    return uploadAssetRequest({
      name: safeName,
      type: file.type || "",
      data,
    }, onProgress);
  }
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("name", safeName);
    formData.append("type", file.type || "");
    formData.append("file", file, safeName);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/assets", true);
    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      onProgress(Math.round((event.loaded / Math.max(1, event.total)) * 100));
    };
    xhr.onload = () => {
      let data = null;
      try {
        data = JSON.parse(xhr.responseText || "null");
      } catch {
        data = null;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data || {});
        return;
      }
      const error = new Error(data?.error || `Asset upload failed with ${xhr.status}`);
      error.status = xhr.status;
      error.payload = data;
      reject(error);
    };
    xhr.onerror = () => reject(new Error("Asset upload failed"));
    xhr.send(formData);
  });
}

async function uploadAssetRequest(payload, onProgress = () => {}) {
  if (typeof XMLHttpRequest === "undefined") {
    return apiJson("/api/assets", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/assets", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      onProgress(Math.round((event.loaded / Math.max(1, event.total)) * 100));
    };
    xhr.onload = () => {
      let data = null;
      try {
        data = JSON.parse(xhr.responseText || "null");
      } catch {
        data = null;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data || {});
        return;
      }
      const error = new Error(data?.error || `Asset upload failed with ${xhr.status}`);
      error.status = xhr.status;
      error.payload = data;
      reject(error);
    };
    xhr.onerror = () => reject(new Error("Asset upload failed"));
    xhr.send(JSON.stringify(payload));
  });
}

async function fileToBase64(file, onProgress = () => {}) {
  if (typeof FileReader !== "undefined") {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onprogress = (event) => {
        if (!event.lengthComputable) return;
        onProgress(Math.round((event.loaded / Math.max(1, event.total)) * 100));
      };
      reader.onerror = () => reject(reader.error || new Error("Could not read file"));
      reader.onload = () => {
        const result = String(reader.result || "");
        const comma = result.indexOf(",");
        onProgress(100);
        resolve(comma >= 0 ? result.slice(comma + 1) : result);
      };
      reader.readAsDataURL(file);
    });
  }
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
    onProgress(Math.round((Math.min(bytes.length, index + chunkSize) / Math.max(1, bytes.length)) * 100));
  }
  return btoa(binary);
}

async function handleMediaFiles(files) {
  const mediaFiles = mediaFilesFromList(files);
  if (!mediaFiles.length) {
    el.status.textContent = "No supported media in that drop";
    return false;
  }
  const anchor = clientPointForInsertion();
  const items = [];
  for (const [index, file] of mediaFiles.entries()) {
    const previewSrc = URL.createObjectURL(file);
    const facts = await getMediaFacts(file, previewSrc);
    const policy = mediaPlaybackState.filePolicy({
      name: file.name,
      type: file.type,
      size: file.size,
      hasAudio: facts.hasAudio,
      audioInspected: facts.audioInspected,
    });
    if (!policy.accepted) {
      el.status.textContent = "MP4 with audio is too large for synchronized playback";
      continue;
    }
    items.push({
      file,
      previewSrc,
      policy,
      kind: isPdfFile(file) ? "pdf" : "media",
      size: isPdfFile(file) ? defaultPdfBox : mediaInsertSize(facts),
      mediaProps: mediaImportProps(policy),
    });
  }
  if (!items.length) return false;
  const positions = mediaGridPositions(items.map((item) => item.size), anchor);
  const uploadTasks = [];
  for (const [index, item] of items.entries()) {
    if (item.kind === "pdf") {
      const asset = await persistMediaFile(item.file, item.previewSrc);
      addAssetBlockAtWorld({ ...item, src: asset.src }, positions[index]);
    } else {
      const nodeId = addUploadingMediaBlockAtWorld(item.file, item.previewSrc, positions[index], item.size, item.mediaProps);
      uploadTasks.push(finalizeUploadingMediaBlock(nodeId, item.file, item.previewSrc, item.policy));
    }
  }
  render({ fit: false });
  if (selectedId) selectNode(selectedId);
  el.status.textContent = uploadTasks.length ? "Uploading media" : "Added media";
  await Promise.all(uploadTasks);
  return true;
}

async function handleBoardFileDrop(files) {
  const boardFiles = boardFilesFromList(files);
  if (!boardFiles.length) return false;
  let openedProject = null;
  if (projectApiIsAvailable()) await saveProjectNow();
  for (const file of boardFiles) {
    const source = await file.text();
    const name = boardNameFromFile(file);
    if (projectApiIsAvailable()) {
      const project = await apiJson("/api/projects", {
        method: "POST",
        body: JSON.stringify({ name, source, folderId: currentTargetFolderId() }),
      });
      upsertProject(project);
      openedProject = project;
    } else {
      initialSource = source || sampleSource;
      projectSaveState.markSaved(initialSource, 0);
      setSourceValue(initialSource, { history: false });
      openedProject = { id: "", name };
    }
  }
  if (openedProject?.id) {
    await loadProject(openedProject.id, { saveCurrent: false });
  } else {
    clearHistory();
    syncBoardSelectionGlobals(boardSelectionState.clear());
    renderProjectSelect();
    render();
  }
  el.status.textContent = boardFiles.length > 1 ? `Imported ${boardFiles.length} boards` : `Imported ${boardNameFromFile(boardFiles[0])}`;
  return true;
}

function boardFilesFromList(files) {
  return uniqueFiles([...(files || [])]).filter(isSupportedBoardFile);
}

function isSupportedBoardFile(file) {
  return TomcFileFormatModule.isSupportedSourceFileName(file?.name || "");
}

function boardNameFromFile(file) {
  return TomcFileFormatModule.boardTitleFromFileName(file?.name || "Imported board");
}

async function handleMediaDrop(event) {
  event.preventDefault();
  el.viewport.classList.remove("drag-over");

  const targetMedia = event.target.closest?.(".media-node")?.dataset.nodeId || null;
  const allFiles = allFilesFromDataTransfer(event.dataTransfer);
  if (await handleBoardFileDrop(allFiles)) return;
  const files = mediaFilesFromList(allFiles);
  const urlText = event.dataTransfer?.getData("text/uri-list") || event.dataTransfer?.getData("text/plain") || "";

  if (files.length) {
    const items = [];
    const uploadTasks = [];
    for (const [index, file] of files.entries()) {
      const previewSrc = URL.createObjectURL(file);
      const facts = await getMediaFacts(file, previewSrc);
      const policy = mediaPlaybackState.filePolicy({
        name: file.name,
        type: file.type,
        size: file.size,
        hasAudio: facts.hasAudio,
        audioInspected: facts.audioInspected,
      });
      if (!policy.accepted) {
        el.status.textContent = "MP4 with audio is too large for synchronized playback";
        continue;
      }
      if (targetMedia && index === 0 && !isPdfFile(file)) {
        const previousNode = scene?.nodes.find((item) => item.id === targetMedia);
        const safeName = sanitizeFilename(file.name || `media-${Date.now()}`);
        const pendingSrc = `pending://${safeName}`;
        droppedAssetState.remember(safeName, previewSrc, file.type || "");
        applyBoardOperation({
          type: "media.attach",
          objectId: targetMedia,
          previous: { src: previousNode?.src || "" },
          src: pendingSrc,
        });
        const props = {
          ...mediaImportProps(policy),
          uploadState: "reading",
          uploadProgress: 0,
          uploadName: file.name || safeName,
          uploadType: file.type || "",
          uploadMessage: "Preparing file",
        };
        if (Object.keys(props).length) {
          applyBoardOperation({
            type: "object.update",
            objectId: targetMedia,
            previous: mediaPreviousProps(previousNode, props),
            props,
            quoted: ["uploadName", "uploadMessage", "uploadType"],
          });
        }
        syncBoardSelectionGlobals(boardSelectionState.selectNode(targetMedia));
        render({ fit: false });
        uploadTasks.push(finalizeUploadingMediaBlock(targetMedia, file, previewSrc, policy));
      } else {
        items.push({
          file,
          previewSrc,
          policy,
          kind: isPdfFile(file) ? "pdf" : "media",
          size: isPdfFile(file) ? defaultPdfBox : mediaInsertSize(facts),
          mediaProps: mediaImportProps(policy),
        });
      }
    }
    const positions = mediaGridPositions(items.map((item) => item.size), { x: event.clientX, y: event.clientY });
    for (const [index, item] of items.entries()) {
      if (item.kind === "pdf") {
        const asset = await persistMediaFile(item.file, item.previewSrc);
        addAssetBlockAtWorld({ ...item, src: asset.src }, positions[index]);
      } else {
        const nodeId = addUploadingMediaBlockAtWorld(item.file, item.previewSrc, positions[index], item.size, item.mediaProps);
        uploadTasks.push(finalizeUploadingMediaBlock(nodeId, item.file, item.previewSrc, item.policy));
      }
    }
    render({ fit: false });
    if (selectedId) selectNode(selectedId);
    el.status.textContent = uploadTasks.length ? "Uploading media" : "Dropped media";
    await Promise.all(uploadTasks);
    return;
  }

  if (urlText.trim()) {
    addMediaBlockFromDrop(urlText.trim(), event.clientX, event.clientY);
    render({ fit: false });
    if (selectedId) selectNode(selectedId);
    el.status.textContent = "Added media URL";
  }
}

function filesFromDataTransfer(dataTransfer) {
  return allFilesFromDataTransfer(dataTransfer).filter(isSupportedMediaFile);
}

function allFilesFromDataTransfer(dataTransfer) {
  const directFiles = [...(dataTransfer?.files || [])];
  const itemFiles = filesFromTransferItems(dataTransfer?.items);
  return uniqueFiles([...directFiles, ...itemFiles]);
}

function filesFromClipboardEvent(event) {
  const directFiles = [...(event.clipboardData?.files || [])];
  const itemFiles = filesFromTransferItems(event.clipboardData?.items);
  return uniqueFiles([...directFiles, ...itemFiles]).filter(isSupportedMediaFile);
}

function filesFromTransferItems(items) {
  return [...(items || [])]
    .filter((item) => item.kind === "file")
    .map((item) => item.getAsFile())
    .filter(Boolean);
}

function mediaFilesFromList(files) {
  return uniqueFiles([...(files || [])]).filter(isSupportedMediaFile);
}

function uniqueFiles(files) {
  const seen = new Set();
  return files.filter((file) => {
    const key = `${file.name || ""}:${file.size || 0}:${file.type || ""}:${file.lastModified || 0}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function isSupportedMediaFile(file) {
  const type = String(file?.type || "");
  const name = String(file?.name || "");
  return type.startsWith("image/") || type.startsWith("video/") || isPdfFile(file) || /\.(svg|gif|png|jpe?g|webp|mp4|webm)$/i.test(name);
}

function isPdfFile(file) {
  const type = String(file?.type || "");
  const name = String(file?.name || "");
  return type === "application/pdf" || /\.pdf$/i.test(name);
}

function isPdfSrc(src) {
  return /\.pdf(?:$|[?#])/i.test(String(src || ""));
}

function mediaExtensionForType(type) {
  const clean = String(type || "").toLowerCase();
  if (clean.includes("pdf")) return "pdf";
  if (clean.includes("svg")) return "svg";
  if (clean.includes("jpeg")) return "jpg";
  if (clean.includes("webp")) return "webp";
  if (clean.includes("gif")) return "gif";
  if (clean.includes("png")) return "png";
  if (clean.includes("webm")) return "webm";
  if (clean.includes("mp4")) return "mp4";
  return "png";
}

function addMediaBlockFromDrop(src, clientX, clientY, dimensions = {}) {
  const size = mediaInsertSize(dimensions);
  const point = worldPointAtClient(clientX, clientY);
  if (isPdfSrc(src)) addPdfBlockAtWorld(src, { x: point.x - defaultPdfBox.width / 2, y: point.y - defaultPdfBox.height / 2 }, defaultPdfBox);
  else addMediaBlockAtWorld(src, { x: point.x - size.width / 2, y: point.y - size.height / 2 }, size);
}

function addAssetBlockAtWorld(item, topLeft) {
  if (item?.kind === "pdf") addPdfBlockAtWorld(item.src, topLeft, item.size);
  else addMediaBlockAtWorld(item.src, topLeft, item?.size, item?.mediaProps);
}

function addMediaBlockAtWorld(src, topLeft, size, mediaProps = {}) {
  const width = Math.max(1, Math.round(Number(size?.width) || defaultMediaBox.width));
  const height = Math.max(1, Math.round(Number(size?.height) || defaultMediaBox.height));
  const id = uniqueId("media");
  const placement = placementForNewNode(width, height, topLeft);
  const mediaHeader = mediaHeaderProps(mediaProps);
  applyBoardOperation({
    type: "media.attach",
    objectId: id,
    src,
    block: `:::media #${id} src="${src}"${mediaHeader} ${placement} size(${width},${height})
:::`,
  });
  syncBoardSelectionGlobals(boardSelectionState.selectNode(id));
}

function addUploadingMediaBlockAtWorld(file, previewSrc, topLeft, size, mediaProps = {}) {
  const width = Math.max(1, Math.round(Number(size?.width) || defaultMediaBox.width));
  const height = Math.max(1, Math.round(Number(size?.height) || defaultMediaBox.height));
  const id = uniqueId("media");
  const safeName = sanitizeFilename(file?.name || `media-${Date.now()}`);
  const pendingSrc = `pending://${safeName}`;
  droppedAssetState.remember(safeName, previewSrc, file?.type || "");
  const placement = placementForNewNode(width, height, topLeft);
  const mediaHeader = mediaHeaderProps({
    ...mediaProps,
    uploadState: "reading",
    uploadProgress: 0,
    uploadName: safeName,
    uploadType: file?.type || "",
  });
  applyBoardOperation({
    type: "media.attach",
    objectId: id,
    src: pendingSrc,
    block: `:::media #${id} src="${pendingSrc}"${mediaHeader} ${placement} size(${width},${height})
:::`,
  });
  syncBoardSelectionGlobals(boardSelectionState.selectNode(id));
  return id;
}

function mediaUploadPreviousProps(node = {}, props = {}) {
  const previous = mediaPreviousProps(node, props);
  Object.entries(previous).forEach(([key, value]) => {
    if (value === undefined || value === null) previous[key] = "";
  });
  return previous;
}

function setMediaUploadState(nodeId, props = {}) {
  if (!nodeId) return false;
  const node = scene?.nodes.find((item) => item.id === nodeId) || {};
  const op = applyBoardOperation({
    type: "object.update",
    objectId: nodeId,
    previous: mediaUploadPreviousProps(node, props),
    props,
    quoted: ["uploadName", "uploadMessage", "uploadType"],
  });
  renderAfterBoardOperation(op);
  return true;
}

const mediaUploadProgressMemory = new Map();

function rememberMediaUploadProgress(nodeId, state, progress) {
  const previous = mediaUploadProgressMemory.get(nodeId) || { state: "", progress: -1 };
  const normalizedProgress = Math.max(0, Math.min(100, Math.round(Number(progress) || 0)));
  if (previous.state === state && Math.abs(previous.progress - normalizedProgress) < 5 && normalizedProgress < 100) {
    return false;
  }
  mediaUploadProgressMemory.set(nodeId, { state, progress: normalizedProgress });
  return true;
}

async function finalizeUploadingMediaBlock(nodeId, file, previewSrc, policy) {
  const uploadName = file?.name || "media";
  try {
    const asset = await persistMediaFile(file, previewSrc, {
      allowTemporary: false,
      onProgress({ state, progress }) {
        if (!rememberMediaUploadProgress(nodeId, state, progress)) return;
        setMediaUploadState(nodeId, {
          uploadState: state,
          uploadProgress: progress,
          uploadName,
          uploadType: file?.type || "",
          uploadMessage: state === "reading" ? "Preparing file" : "Uploading",
        });
      },
    });
    const node = scene?.nodes.find((item) => item.id === nodeId);
    const props = {
      ...mediaImportProps(policy),
      uploadState: null,
      uploadProgress: null,
      uploadName: null,
      uploadType: null,
      uploadMessage: null,
    };
    const attachOp = applyBoardOperation({
      type: "media.attach",
      objectId: nodeId,
      previous: { src: node?.src || "" },
      src: asset.src,
    });
    const updateOp = applyBoardOperation({
      type: "object.update",
      objectId: nodeId,
      previous: mediaUploadPreviousProps(node, props),
      props,
      quoted: ["src"],
    });
    mediaUploadProgressMemory.delete(nodeId);
    renderAfterBoardOperation(updateOp || attachOp);
    syncBoardSelectionGlobals(boardSelectionState.selectNode(nodeId));
    el.status.textContent = `Uploaded ${uploadName}`;
    return true;
  } catch (error) {
    mediaUploadProgressMemory.delete(nodeId);
    const quotaMessage = uploadQuotaErrorMessage(error);
    setMediaUploadState(nodeId, {
      uploadState: "error",
      uploadProgress: 0,
      uploadName,
      uploadType: file?.type || "",
      uploadMessage: quotaMessage || "Upload failed",
    });
    if (quotaMessage) refreshUploadQuota({ silent: true });
    el.status.textContent = quotaMessage || `Could not upload ${uploadName}`;
    return false;
  }
}

function mediaImportProps(policy = {}) {
  const props = MediaPlaybackStateModule.createImportProps(policy);
  if (props.mediaMode === "video") {
    return {
      ...props,
      playback: "paused",
      playhead: 0,
      playbackAt: 0,
      volume: 1,
      muted: false,
    };
  }
  return Object.fromEntries(Object.entries(props).filter(([, value]) => value !== ""));
}

function mediaHeaderProps(props = {}) {
  const entries = Object.entries(props).filter(([, value]) => value !== undefined && value !== null && value !== "");
  return entries.length ? ` ${entries.map(([key, value]) => `${key}=${formatHeaderScalar(value)}`).join(" ")}` : "";
}

function formatHeaderScalar(value) {
  return String(value).replace(/"/g, "&quot;");
}

function mediaPreviousProps(node = {}, props = {}) {
  const previous = {};
  Object.keys(props).forEach((key) => {
    previous[key] = node?.[key] ?? "";
  });
  return previous;
}

function addPdfBlockAtWorld(src, topLeft, size = defaultPdfBox) {
  const width = Math.max(1, Math.round(Number(size?.width) || defaultPdfBox.width));
  const height = Math.max(1, Math.round(Number(size?.height) || defaultPdfBox.height));
  const id = uniqueId("pdf");
  const placement = placementForNewNode(width, height, topLeft);
  applyBoardOperation({
    type: "media.attach",
    objectId: id,
    src,
    block: `:::pdf #${id} src="${src}" ${placement} size(${width},${height}) mode=scroll page=1
:::`,
  });
  syncBoardSelectionGlobals(boardSelectionState.selectNode(id));
}

function mediaGridPositions(sizes, anchorClient) {
  if (!sizes.length) return [];
  const anchor = worldPointAtClient(anchorClient.x, anchorClient.y);
  if (sizes.length === 1) {
    const size = sizes[0];
    return [{ x: anchor.x - size.width / 2, y: anchor.y - size.height / 2 }];
  }
  const columns = Math.ceil(Math.sqrt(sizes.length));
  const rows = Math.ceil(sizes.length / columns);
  const gap = Math.round(28 / Math.max(0.25, view.scale || 1));
  const colWidths = Array.from({ length: columns }, () => 0);
  const rowHeights = Array.from({ length: rows }, () => 0);
  sizes.forEach((size, index) => {
    const col = index % columns;
    const row = Math.floor(index / columns);
    colWidths[col] = Math.max(colWidths[col], size.width);
    rowHeights[row] = Math.max(rowHeights[row], size.height);
  });
  const totalWidth = colWidths.reduce((sum, width) => sum + width, 0) + gap * (columns - 1);
  const totalHeight = rowHeights.reduce((sum, height) => sum + height, 0) + gap * (rows - 1);
  const colOffsets = cumulativeOffsets(colWidths, gap);
  const rowOffsets = cumulativeOffsets(rowHeights, gap);
  const startX = anchor.x - totalWidth / 2;
  const startY = anchor.y - totalHeight / 2;
  return sizes.map((size, index) => {
    const col = index % columns;
    const row = Math.floor(index / columns);
    return {
      x: startX + colOffsets[col] + (colWidths[col] - size.width) / 2,
      y: startY + rowOffsets[row] + (rowHeights[row] - size.height) / 2,
    };
  });
}

function cumulativeOffsets(sizes, gap) {
  let offset = 0;
  return sizes.map((size, index) => {
    if (index > 0) offset += sizes[index - 1] + gap;
    return offset;
  });
}

function mediaInsertSize(dimensions = {}) {
  const rawWidth = Math.max(1, Number(dimensions.width || defaultMediaBox.width));
  const rawHeight = Math.max(1, Number(dimensions.height || defaultMediaBox.height));
  const tiny = rawWidth < 120 || rawHeight < 90;
  const tooLarge = rawWidth > defaultMediaBox.width || rawHeight > defaultMediaBox.height;
  if (!tiny && !tooLarge) {
    return { width: Math.round(rawWidth), height: Math.round(rawHeight) };
  }
  const scale = Math.min(defaultMediaBox.width / rawWidth, defaultMediaBox.height / rawHeight);
  return {
    width: Math.max(24, Math.round(rawWidth * scale)),
    height: Math.max(24, Math.round(rawHeight * scale)),
  };
}

async function getMediaFacts(file, objectUrl) {
  if (isPdfFile(file)) return defaultPdfBox;

  if (file.type.startsWith("image/") || /\.(svg|gif|png|jpe?g|webp)$/i.test(file.name)) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ width: img.naturalWidth || 360, height: img.naturalHeight || 220, hasAudio: false });
      img.onerror = () => resolve({ width: 360, height: 220, hasAudio: false });
      img.src = objectUrl;
    });
  }

  if (file.type.startsWith("video/") || /\.(mp4|webm)$/i.test(file.name)) {
    const containerFacts = await mediaFileInspector.inspectFile(file);
    return new Promise((resolve) => {
      const video = document.createElement("video");
      video.preload = "metadata";
      video.muted = true;
      video.onloadedmetadata = () => resolve({
        width: video.videoWidth || 360,
        height: video.videoHeight || 220,
        duration: Number.isFinite(video.duration) ? video.duration : 0,
        hasAudio: Boolean(containerFacts.hasAudio || mediaElementHasAudio(video)),
        audioInspected: Boolean(containerFacts.inspected),
      });
      video.onerror = () => resolve({
        width: 360,
        height: 220,
        hasAudio: Boolean(containerFacts.hasAudio),
        audioInspected: Boolean(containerFacts.inspected),
      });
      video.src = objectUrl;
    });
  }

  return { width: 360, height: 220, hasAudio: false };
}

function mediaElementHasAudio(video) {
  return Boolean(
    video?.mozHasAudio ||
    video?.webkitAudioDecodedByteCount > 0 ||
    video?.audioTracks?.length > 0,
  );
}

function sanitizeFilename(name) {
  return String(name)
    .trim()
    .replace(/[^\w.\-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "") || `media-${Date.now()}`;
}

function placementForNewNode(width, height, point = worldPointForInsertion(width, height)) {
  return `at(${roundCoord(point.x)},${roundCoord(point.y)})`;
}

function worldPointAtViewportCenter(width = 0, height = 0) {
  const centerClient = clientPointForViewportCenter();
  const center = worldPointAtClient(centerClient.x, centerClient.y);
  return { x: roundCoord(center.x - width / 2), y: roundCoord(center.y - height / 2) };
}

function worldPointForInsertion(width = 0, height = 0) {
  const client = clientPointForInsertion();
  const point = worldPointAtClient(client.x, client.y);
  return { x: roundCoord(point.x - width / 2), y: roundCoord(point.y - height / 2) };
}

function clientPointForInsertion() {
  return boardPointerState.clientPointForInsertion(() => clientPointForViewportCenter());
}

function clientPointForViewportCenter() {
  const rect = el.viewport.getBoundingClientRect();
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  };
}

function worldPointAtClient(clientX, clientY) {
  const rect = el.viewport.getBoundingClientRect();
  return {
    x: roundCoord((clientX - rect.left - view.x) / view.scale),
    y: roundCoord((clientY - rect.top - view.y) / view.scale),
  };
}

function preciseWorldPointAtClient(clientX, clientY, extra = {}) {
  const rect = el.viewport.getBoundingClientRect();
  return {
    x: roundFloat((clientX - rect.left - view.x) / view.scale, 3),
    y: roundFloat((clientY - rect.top - view.y) / view.scale, 3),
    ...extra,
  };
}

function getBlockRangeById(id) {
  return BoardDocumentModule.getBlockRangeById(el.source.value, id);
}

function scanBlockRanges(source) {
  return BoardDocumentModule.scanBlockRanges(source);
}

function syncSourceSelectionForObject(id, options = {}) {
  const sourceAvailable = Boolean(el.source && el.editorPane);
  const paneCollapsed = !el.editorPane || el.editorPane.classList.contains("collapsed");
  if (!sourceEditorState.canSyncSelection({
    id,
    skipSourceSync: options.skipSourceSync,
    sourceAvailable,
    paneCollapsed,
  })) return;
  const block = getBlockRangeById(id);
  if (!block) return;
  sourceEditorState.selectionAttempts(block, { focusEditor: options.focusEditor === true }).forEach(scheduleSourceSelectionAttempt);
}

function scheduleSourceSelectionAttempt(attempt) {
  if (attempt.timing === "animation-frame") {
    requestAnimationFrame(() => {
      applySourceBlockSelection(attempt.block, attempt.focusEditor);
    });
    return;
  }
  if (attempt.timing === "timeout") {
    window.setTimeout(() => {
      applySourceBlockSelection(attempt.block, attempt.focusEditor);
    }, attempt.delayMs);
    return;
  }
  applySourceBlockSelection(attempt.block, attempt.focusEditor);
}

function applySourceBlockSelection(block, focusSource = false) {
  if (!block || !el.source || !el.editorPane || el.editorPane.classList.contains("collapsed")) return;
  if (focusSource) el.source.focus({ preventScroll: true });
  el.source.setSelectionRange(block.headerStart, block.blockEnd, "forward");
  const computed = window.getComputedStyle(el.source);
  const lineHeight = Number.parseFloat(computed.lineHeight) || Number.parseFloat(computed.fontSize) * 1.55 || 20;
  el.source.scrollTop = sourceEditorState.scrollTopForOffset(block.headerStart, {
    lineHeight,
    clientHeight: el.source.clientHeight,
    anchorRatio: 0.28,
  });
  updateSourceBlockHighlight(block);
}

function syncSourceSelectionForCurrent() {
  const id = selectedArrowId || selectedId || (selectedIds.size === 1 && !selectedArrowIds.size ? [...selectedIds][0] : null);
  if (id) syncSourceSelectionForObject(id);
  else clearSourceBlockHighlight();
}

function currentSourceSelectionBlock() {
  const id = selectedArrowId || selectedId || (selectedIds.size === 1 && !selectedArrowIds.size ? [...selectedIds][0] : null);
  return id ? getBlockRangeById(id) : null;
}

function refreshSourceBlockHighlightForCurrent() {
  const block = currentSourceSelectionBlock();
  if (block) updateSourceBlockHighlight(block);
  else clearSourceBlockHighlight();
}

function updateSourceBlockHighlight(block = sourceEditorState.highlight()) {
  const retainedBlock = block ? sourceEditorState.retainHighlight(block) : null;
  if (!el.sourceBlockHighlight || !el.source || !retainedBlock || !el.editorPane || el.editorPane.classList.contains("collapsed")) {
    clearSourceBlockHighlight();
    return;
  }
  inspectorState.setSourceHighlight(retainedBlock);
  const computed = window.getComputedStyle(el.source);
  const lineHeight = Number.parseFloat(computed.lineHeight) || Number.parseFloat(computed.fontSize) * 1.55 || 20;
  const metrics = sourceEditorState.blockLineMetrics(retainedBlock, el.source.value, {
    lineHeight,
    paddingTop: Number.parseFloat(computed.paddingTop) || 0,
    scrollTop: el.source.scrollTop,
  });
  const marker = el.sourceBlockHighlight.firstElementChild || document.createElement("div");
  marker.className = "source-block-highlight-marker";
  marker.style.top = `${Math.round(metrics.top)}px`;
  marker.style.height = `${Math.max(lineHeight, Math.round(metrics.height))}px`;
  if (!marker.parentElement) el.sourceBlockHighlight.appendChild(marker);
}

function clearSourceBlockHighlight() {
  sourceEditorState.clearHighlight();
  inspectorState.clearSourceHighlight();
  el.sourceBlockHighlight?.replaceChildren();
}

function replaceBlockHeader(id, updater) {
  const result = BoardDocumentModule.replaceBlockHeader(el.source.value, id, updater);
  if (!result.changed) return;
  recordHistory();
  setSourceValue(result.source);
}

function replaceBlockContent(id, content) {
  const result = BoardDocumentModule.replaceBlockContent(el.source.value, id, content);
  if (!result.changed) return;
  recordHistory();
  setSourceValue(result.source);
}

function ensureBlockHeaderId(header, id) {
  return BoardDocumentModule.ensureBlockHeaderId(header, id);
}

function setHeaderCall(id, key, value) {
  replaceBlockHeader(id, (header) => {
    const token = `${key}(${value})`;
    const re = new RegExp(`${key}\\([^)]*\\)`);
    return re.test(header) ? header.replace(re, token) : `${header} ${token}`;
  });
}

function setHeaderKey(id, key, value, quoted = false) {
  replaceBlockHeader(id, (header) => setHeaderKeyInLine(header, key, value, quoted));
}

function setHeaderKeyInLine(header, key, value, quoted = false) {
  return BoardDocumentModule.setHeaderKeyInLine(header, key, value, quoted);
}

function rewritePlacementFromInput(node, input) {
  if (!input) return;
  replaceBlockHeader(node.id, (header) => {
    const clean = input.replace(/^anchor\((.*)\)$/i, "anchor($1)").replace(/^at\((.*)\)$/i, "at($1)");
    if (/^anchor\([^)]*\)$/i.test(clean)) {
      if (/anchor\([^)]*\)/.test(header)) return header.replace(/anchor\([^)]*\)/, clean);
      if (/at\([^)]*\)/.test(header)) return header.replace(/at\([^)]*\)/, clean);
      return `${header} ${clean}`;
    }
    if (/^at\([^)]*\)$/i.test(clean)) {
      if (/at\([^)]*\)/.test(header)) return header.replace(/at\([^)]*\)/, clean);
      if (/anchor\([^)]*\)/.test(header)) return header.replace(/anchor\([^)]*\)/, clean);
      return `${header} ${clean}`;
    }
    return header;
  });
}

function removeBlock(id) {
  const result = BoardDocumentModule.removeBlock(el.source.value, id);
  if (!result.changed) return;
  recordHistory();
  setSourceValue(result.source);
}

function deleteSelection() {
  const removedNodes = [...selectedIds];
  const removedArrows = new Set(selectedArrowIds);
  if (selectedArrowId) removedArrows.add(selectedArrowId);
  findArrowsConnectedTo(removedNodes).forEach((id) => removedArrows.add(id));
  const ids = [...removedArrows, ...removedNodes];
  const removedSources = ids.map((id) => {
    const range = getBlockRangeById(id);
    return {
      id,
      source: range ? el.source.value.slice(range.headerStart, range.blockEnd).trim() : "",
    };
  });

  const op = applyBoardOperation({
    type: "object.delete",
    ids,
    removedSources,
  });

  syncBoardSelectionGlobals(boardSelectionState.clear());
  renderAfterBoardOperation(op);

  const total = removedNodes.length + removedArrows.size;
  if (removedNodes.length && removedArrows.size) {
    el.status.textContent = `Deleted ${removedNodes.length} objects and ${removedArrows.size} arrows`;
  } else if (removedArrows.size) {
    el.status.textContent = removedArrows.size > 1 ? `Deleted ${removedArrows.size} arrows` : `Deleted #${[...removedArrows][0]}`;
  } else {
    el.status.textContent = total > 1 ? `Deleted ${total} objects` : `Deleted #${removedNodes[0]}`;
  }
}

function findArrowsConnectedTo(nodeIds) {
  if (!nodeIds.length) return [];
  const removed = new Set(nodeIds);
  try {
    return parseBoard(el.source.value).blocks
      .filter((block) => block.type === "arrow")
      .filter((arrow) => removed.has(pointRefId(arrow.from)) || removed.has(pointRefId(arrow.to)))
      .map((arrow) => arrow.id);
  } catch {
    return [];
  }
}

function pointRefId(value) {
  return String(value || "").match(/^([A-Za-z][\w-]*)\./)?.[1] || "";
}

function createSelectionFragment() {
  if (!scene) return null;
  const parsed = parseBoard(el.source.value);
  const nodeIds = new Set([...selectedIds]);
  const arrowIds = new Set(selectedArrowIds);
  if (selectedArrowId) arrowIds.add(selectedArrowId);

  if (nodeIds.size > 1) {
    parsed.blocks
      .filter((block) => block.type === "arrow")
      .filter((arrow) => nodeIds.has(pointRefId(arrow.from)) && nodeIds.has(pointRefId(arrow.to)))
      .forEach((arrow) => arrowIds.add(arrow.id));
  }

  const ids = new Set([...nodeIds, ...arrowIds]);
  if (!ids.size) return null;

  const items = parsed.blocks
    .filter((block) => ids.has(block.id))
    .map((block) => {
      const range = getBlockRangeById(block.id);
      const node = scene.nodes.find((item) => item.id === block.id);
      return {
        ...block,
        source: range ? el.source.value.slice(range.headerStart, range.blockEnd).trim() : "",
        node: node ? { x: node.x, y: node.y, width: node.width, height: node.height } : null,
      };
    })
    .filter((item) => item.source);

  if (!items.length) return null;
  const bounds = fragmentBounds(items);

  return {
    items,
    nodeIds: [...nodeIds],
    arrowIds: [...arrowIds],
    ...bounds,
  };
}

function fragmentBounds(items) {
  const nodeItems = (items || []).filter((item) => item.type !== "arrow" && item.node);
  if (!nodeItems.length) return { minX: 0, minY: 0, width: 0, height: 0 };
  const minX = Math.min(...nodeItems.map((item) => item.node.x));
  const minY = Math.min(...nodeItems.map((item) => item.node.y));
  const maxX = Math.max(...nodeItems.map((item) => item.node.x + item.node.width));
  const maxY = Math.max(...nodeItems.map((item) => item.node.y + item.node.height));
  return {
    minX,
    minY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
  };
}

function copySelection() {
  if (copySelectedTableCells()) return true;
  const fragment = createSelectionFragment();
  if (!fragment) {
    el.status.textContent = "Nothing selected";
    return false;
  }
  boardClipboardState.store(fragment);
  writeSystemClipboard(fragment.items.map((item) => item.source).join("\n\n"));
  const count = fragment.items.length;
  el.status.textContent = count > 1 ? `Copied ${count} objects` : `Copied #${fragment.items[0].id}`;
  return true;
}

function cutSelection() {
  if (!copySelection()) return;
  deleteSelection();
  el.status.textContent = "Cut selection";
}

async function pasteSelection() {
  if (await pasteFromSystemClipboard()) return;
  const fragment = boardClipboardState.read();
  if (fragment) {
    const result = pasteFragment(fragment, { atCursor: true, select: true, renderAfter: true });
    const count = result.nodeIds.length + result.arrowIds.length;
    el.status.textContent = count > 1 ? `Pasted ${count} objects` : "Pasted object";
    return;
  }
  el.status.textContent = "Clipboard is empty";
}

function cancelBoardPasteFallback() {
  boardPasteFallbackState.cancel();
}

function markPasteHandled() {
  boardPasteFallbackState.markHandled();
}

function scheduleBoardPasteFallback() {
  boardPasteFallbackState.schedule(() => pasteSelection());
}

async function pasteFromSystemClipboard() {
  let richPayload = null;
  let pendingClipboardImageFile = null;
  try {
    if (navigator.clipboard?.read) {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const imageType = item.types.find((type) => type.startsWith("image/"));
        if (imageType && !pendingClipboardImageFile) {
          const blob = await item.getType(imageType);
          pendingClipboardImageFile = new File([blob], `clipboard-${Date.now()}.${mediaExtensionForType(imageType)}`, { type: imageType });
        }
        const htmlType = item.types.find((type) => type === "text/html");
        const plainType = item.types.find((type) => type === "text/plain");
        if (htmlType || plainType) {
          richPayload = {
            types: [...item.types],
            textByType: await clipboardItemTextByType(item),
          };
          richPayload.html = richPayload.textByType["text/html"] || "";
          richPayload.plainText = richPayload.textByType["text/plain"] || "";
        }
      }
    }
  } catch {}

  if (richPayload && pasteClipboardPayloadAsBoardContent(richPayload)) return true;
  if (pendingClipboardImageFile) {
    await handleMediaFiles([pendingClipboardImageFile]);
    el.status.textContent = "Pasted image";
    return true;
  }

  try {
    const text = await navigator.clipboard?.readText?.();
    if (text && pasteTextAsBoardContent(text)) return true;
  } catch {}
  return false;
}

function pasteTextAsBoardContent(text) {
  return pasteClipboardPayloadAsBoardContent({ plainText: text });
}

function pasteClipboardPayloadAsBoardContent(payload = {}) {
  const raw = String(payload.plainText || "").trim();
  if (pasteClipboardPayloadIntoSelectedTable(payload)) return true;
  if (pasteExternalClipboardPayloadAsBoardContent(payload)) return true;
  if (!raw) return false;
  const fragment = boardFragmentFromSource(raw);
  if (fragment) {
    const result = pasteFragment(fragment, { atCursor: true, select: true, renderAfter: true });
    const count = result.nodeIds.length + result.arrowIds.length;
    el.status.textContent = count > 1 ? `Pasted ${count} board objects` : "Pasted board object";
    return true;
  }
  if (pasteUrlAsSelectedObjectLink(raw)) return true;
  const placement = placementForNewNode(360, 120);
  const id = uniqueId("text");
  appendBlock(`:::text #${id} ${placement} font=inter fontSize=24 weight=400 align=left
${raw}
:::`);
  selectNode(id, { focusBoard: true });
  el.status.textContent = "Pasted text";
  return true;
}

function pasteExternalClipboardPayloadAsBoardContent(payload = {}) {
  const imported = ExternalClipboardImporterModule.importExternalClipboard(payload);
  if (!imported?.sourceText) return false;
  const fragment = boardFragmentFromSource(imported.sourceText);
  if (!fragment) return false;
  const result = pasteFragment(fragment, { atCursor: true, select: true, renderAfter: true });
  const count = result.nodeIds.length + result.arrowIds.length;
  const label = externalClipboardSourceLabel(imported.source);
  el.status.textContent = count > 1 ? `Imported ${count} objects from ${label}` : `Imported from ${label}`;
  return true;
}

function externalClipboardSourceLabel(source) {
  const labels = {
    "google-sheets": "Google Sheets",
    spreadsheet: "spreadsheet",
    miro: "Miro",
    figjam: "FigJam",
    telegram: "Telegram",
  };
  return labels[source] || "external clipboard";
}

async function clipboardItemTextByType(item) {
  const result = {};
  for (const type of item?.types || []) {
    if (!clipboardTextMimeType(type)) continue;
    try {
      result[type] = await (await item.getType(type)).text();
    } catch {}
  }
  return result;
}

function clipboardTextMimeType(type) {
  const raw = String(type || "");
  return raw.startsWith("text/") || raw.startsWith("application/x-vnd.google-");
}

function urlFromSingleClipboardLine(text) {
  const raw = String(text || "").trim();
  if (!raw || /\s/.test(raw)) return "";
  if (!/^(https?:\/\/|mailto:|tel:|www\.|\/|#)/i.test(raw)) return "";
  return safeLinkUrl(raw);
}

function pasteUrlAsSelectedObjectLink(text) {
  const url = urlFromSingleClipboardLine(text);
  const target = url ? currentObjectLinkTarget() : null;
  if (!target) return false;
  applyObjectLink(target, url);
  el.status.textContent = `Linked #${target.nodeId}`;
  return true;
}

function boardFragmentFromSource(source) {
  if (!source.includes(":::")) return null;
  try {
    const parsed = parseBoard(source);
    const blockSources = source.match(/^:::(?:\w+|&[A-Z0-9]{5}&)[^\n]*(?:\n[\s\S]*?)?\n:::/gm) || [];
    const items = parsed.blocks.map((block, index) => {
      const blockSource = blockSources[index] || "";
      const size = parseSize(block.size, block.content, block.type);
      const at = block.at ? splitPair(block.at).map(Number) : [0, 0];
      return {
        ...block,
        source: blockSource,
        node: block.type !== "arrow" ? { x: Number(at[0]) || 0, y: Number(at[1]) || 0, width: size.width, height: size.height } : null,
      };
    }).filter((block) => block.type !== "origin" && block.source);
    if (!items.length) return null;
    const nodeItems = items.filter((item) => item.type !== "arrow" && item.node);
    const bounds = fragmentBounds(items);
    return {
      items,
      nodeIds: nodeItems.map((item) => item.id),
      arrowIds: items.filter((item) => item.type === "arrow").map((item) => item.id),
      ...bounds,
    };
  } catch {
    return null;
  }
}

async function handleDocumentPaste(event) {
  const files = filesFromClipboardEvent(event);
  const boardTarget = isBoardPasteTarget();
  const payload = clipboardPayloadFromDataTransfer(event.clipboardData);
  if (boardTarget && ExternalClipboardImporterModule.detectExternalClipboard(payload)) {
    event.preventDefault();
    markPasteHandled();
    pasteClipboardPayloadAsBoardContent(payload);
    return;
  }

  if (files.length) {
    event.preventDefault();
    markPasteHandled();
    const added = await handleMediaFiles(files);
    if (added) el.status.textContent = files.length > 1 ? `Pasted ${files.length} files` : "Pasted file";
    return;
  }

  if (!boardTarget) return;
  const html = payload.html || "";
  const text = payload.plainText || "";
  if (!files.length && !text.trim() && !html.trim()) return;
  event.preventDefault();
  markPasteHandled();
  pasteClipboardPayloadAsBoardContent(payload);
}

function clipboardPayloadFromDataTransfer(dataTransfer) {
  const types = [...(dataTransfer?.types || [])].map((type) => String(type || ""));
  const textByType = {};
  types.forEach((type) => {
    if (!clipboardTextMimeType(type)) return;
    try {
      textByType[type] = dataTransfer.getData(type) || "";
    } catch {}
  });
  return {
    types,
    textByType,
    html: textByType["text/html"] || "",
    plainText: textByType["text/plain"] || "",
  };
}

function isBoardPasteTarget() {
  const activeElement = document.activeElement;
  return !(
    activeElement === el.source ||
    el.inspector.contains(activeElement) ||
    activeElement?.isContentEditable ||
    activeElement?.matches?.("input, textarea, select") ||
    document.querySelector(".arrow-inline-editor")
  );
}

function duplicateSelection() {
  const fragment = createSelectionFragment();
  if (!fragment) {
    el.status.textContent = "Nothing selected";
    return null;
  }
  const offset = duplicateOffsetState.duplicateOffset();
  const result = pasteFragment(fragment, {
    offsetX: offset.x,
    offsetY: offset.y,
    select: true,
    renderAfter: true,
  });
  const count = result.nodeIds.length + result.arrowIds.length;
  el.status.textContent = count > 1 ? `Duplicated ${count} objects` : "Duplicated object";
  return result;
}

function pasteFragment(fragment, options = {}) {
  const usedIds = collectUsedIds();
  const idMap = new Map();
  fragment.items.forEach((item) => {
    const id = nextAvailableId(prefixForBlock(item), usedIds);
    usedIds.add(id);
    idMap.set(item.id, id);
  });

  let offsetX = Number(options.offsetX || 0);
  let offsetY = Number(options.offsetY || 0);
  if (options.atCursor && fragment.nodeIds.length) {
    const client = clientPointForInsertion();
    const insertion = worldPointAtClient(client.x, client.y);
    offsetX = insertion.x - (fragment.minX + fragment.width / 2);
    offsetY = insertion.y - (fragment.minY + fragment.height / 2);
  }

  const blocks = fragment.items.map((item) => rewriteBlockForPaste(item, idMap, offsetX, offsetY));
  recordHistory();
  setSourceValue(`${el.source.value.trimEnd()}\n\n${blocks.join("\n\n")}\n`);
  if (options.renderAfter !== false) render({ fit: false });

  const nodeIds = fragment.nodeIds.map((id) => idMap.get(id)).filter(Boolean);
  const arrowIds = fragment.arrowIds.map((id) => idMap.get(id)).filter(Boolean);
  if (options.select !== false) {
    selectMixedSelection(nodeIds, arrowIds, { focusBoard: true });
  }
  return { nodeIds, arrowIds, idMap };
}

function rewriteBlockForPaste(item, idMap, offsetX, offsetY) {
  const newId = idMap.get(item.id) || item.id;
  return rewriteHeaderInBlock(item.source, (header) => {
    let next = ensureBlockHeaderId(header, newId);
    if (item.type === "arrow") {
      next = next.replace(/from\([^)]*\)/, `from(${rewritePointRefForPaste(item.from, idMap)})`);
      next = next.replace(/to\([^)]*\)/, `to(${rewritePointRefForPaste(item.to, idMap)})`);
      return next;
    }
    const position = fragmentNodePosition(item);
    return rewritePosition(next, { ...item, id: newId }, position.x + offsetX, position.y + offsetY);
  });
}

function rewriteHeaderInBlock(source, updater) {
  const lineBreak = source.indexOf("\n");
  if (lineBreak === -1) return updater(source);
  return `${updater(source.slice(0, lineBreak))}${source.slice(lineBreak)}`;
}

function fragmentNodePosition(item) {
  if (item.node) return { x: item.node.x, y: item.node.y };
  if (item.at) {
    const [x, y] = splitPair(item.at).map(Number);
    if (Number.isFinite(x) && Number.isFinite(y)) return { x, y };
  }
  return { x: 0, y: 0 };
}

function rewritePointRefForPaste(ref, idMap) {
  const match = String(ref || "").match(/^([A-Za-z][\w-]*)(\.[A-Za-z]+)$/);
  if (!match) return ref;
  return `${idMap.get(match[1]) || match[1]}${match[2]}`;
}

function collectUsedIds() {
  const usedIds = new Set();
  try {
    parseBoard(el.source.value).blocks.forEach((block) => usedIds.add(block.id));
  } catch {
    scene?.nodes.forEach((node) => usedIds.add(node.id));
    scene?.arrows.forEach((arrow) => usedIds.add(arrow.id));
  }
  return usedIds;
}

function prefixForBlock(block) {
  if (block.type === "arrow") return "arrow";
  if (block.type === "media") return "media";
  if (block.type === "pdf") return "pdf";
  if (block.type === "shape") return "shape";
  if (block.type === "note") return "note";
  if (block.type === "frame") return "frame";
  if (block.type === "math") return "math";
  return block.type || "item";
}

function nextAvailableId(prefix, usedIds) {
  let index = 1;
  while (usedIds.has(`${prefix}${index}`)) index += 1;
  return `${prefix}${index}`;
}

function writeSystemClipboard(text) {
  try {
    navigator.clipboard?.writeText(text).catch(() => {});
  } catch {}
}

function selectAllNodes() {
  if (!scene) return;
  const ids = scene.nodes.filter((node) => node.type !== "origin").map((node) => node.id);
  selectNodes(ids);
  el.status.textContent = ids.length ? `Selected ${ids.length} objects` : "No objects";
}

function nudgeSelection(dx, dy) {
  if (!scene || !selectedIds.size) return false;
  const ids = [...selectedIds];
  const preserved = scene.nodes
    .filter((item) => item.type !== "origin" && !selectedIds.has(item.id))
    .map((item) => ({ id: item.id, x: item.x, y: item.y }));
  const moves = ids
    .map((id) => {
      const node = scene.nodes.find((item) => item.id === id);
      return node
        ? {
            objectId: node.id,
            previousX: node.x,
            previousY: node.y,
            x: roundCoord(node.x + dx),
            y: roundCoord(node.y + dy),
          }
        : null;
    })
    .filter(Boolean);
  if (!moves.length) return false;
  const committedOp = applyBoardOperation({
    type: "object.move",
    moves,
    preserved,
  });
  renderAfterBoardOperation(committedOp);
  selectNodes(ids);
  el.status.textContent = ids.length > 1 ? `Moved ${ids.length} objects` : `Moved #${ids[0]}`;
  return true;
}

function editArrowLabel(arrow, event) {
  document.querySelector(".arrow-inline-editor")?.remove();
  const input = document.createElement("input");
  input.className = "arrow-inline-editor";
  input.dataset.arrowEditor = "true";
  input.dataset.arrowId = arrow.id;
  input.value = arrow.label || "";

  const viewportRect = el.viewport.getBoundingClientRect();
  const midWorld = {
    x: (arrow.fromPoint.x + arrow.toPoint.x) / 2,
    y: (arrow.fromPoint.y + arrow.toPoint.y) / 2,
  };
  const fallbackX = view.x + midWorld.x * view.scale;
  const fallbackY = view.y + midWorld.y * view.scale;
  const x = event ? event.clientX - viewportRect.left : fallbackX;
  const y = event ? event.clientY - viewportRect.top : fallbackY;
  input.style.left = `${Math.max(8, x - 90)}px`;
  input.style.top = `${Math.max(8, y - 16)}px`;

  input.addEventListener("pointerdown", (e) => e.stopPropagation());
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") commitArrowInput(input);
    if (e.key === "Escape") {
      input.dataset.cancelled = "true";
      input.remove();
    }
  });
  input.addEventListener("blur", () => {
    window.setTimeout(() => {
      if (!input.isConnected || input.dataset.committing === "true" || input.dataset.cancelled === "true") return;
      input.focus({ preventScroll: true });
    }, 0);
  });
  el.viewport.appendChild(input);
  input.focus();
  input.select();
}

function commitArrowEditor() {
  const input = document.querySelector(".arrow-inline-editor");
  if (!input) return;
  commitArrowInput(input);
}

function commitArrowInput(input) {
  if (!input || input.dataset.committing === "true" || input.dataset.cancelled === "true") return;
  input.dataset.committing = "true";
  const arrowId = input.dataset.arrowId;
  const value = input.value.trim();
  input.remove();
  if (!arrowId) return;
  const arrow = scene?.arrows.find((item) => item.id === arrowId);
  const op = applyBoardOperation({
    type: "object.update",
    objectId: arrowId,
    previous: { label: arrow?.label || "" },
    props: { label: value },
    quoted: ["label"],
  });
  renderAfterBoardOperation(op);
  selectArrow(arrowId);
  el.status.textContent = value ? `Labeled #${arrowId}` : `Cleared label for #${arrowId}`;
}

function resolveMediaSrc(src) {
  const name = basename(src);
  return droppedAssetState.resolve(name, src);
}

function mediaPlaybackView(node, options = {}) {
  return mediaPlaybackState.mediaView(node, {
    ...options,
    comments: timecodeCommentsForNode(node),
  });
}

function timecodeCommentsForNode(node) {
  return mediaPlaybackState.timecodeMarkersForNode(node, scene?.nodes || []);
}

function basename(src) {
  return String(src).split(/[\\/]/).pop().split("?")[0].split("#")[0];
}

function colorWithOpacity(hex, opacity) {
  const clean = normalizeHex(hex).slice(1);
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${clamp01(opacity)})`;
}

function parseCrop(value) {
  if (!value) return { x: 0, y: 0, w: 1, h: 1 };
  const parts = String(value)
    .split(",")
    .map((item) => Number(item.trim()));
  if (parts.length !== 4 || parts.some((item) => !Number.isFinite(item))) return { x: 0, y: 0, w: 1, h: 1 };
  return normalizeCrop({ x: parts[0], y: parts[1], w: parts[2], h: parts[3] });
}

function normalizeCrop(crop) {
  const minSize = 0.05;
  const x = Math.min(1 - minSize, Math.max(0, crop.x));
  const y = Math.min(1 - minSize, Math.max(0, crop.y));
  const w = Math.min(1 - x, Math.max(minSize, crop.w));
  const h = Math.min(1 - y, Math.max(minSize, crop.h));
  return { x, y, w, h };
}

function isCroppedMediaCrop(crop) {
  const next = normalizeCrop(crop || { x: 0, y: 0, w: 1, h: 1 });
  return next.x > 0.001 || next.y > 0.001 || next.w < 0.999 || next.h < 0.999;
}

function composeCrop(baseCrop, localCrop) {
  const base = normalizeCrop(baseCrop || { x: 0, y: 0, w: 1, h: 1 });
  const local = normalizeCrop(localCrop || { x: 0, y: 0, w: 1, h: 1 });
  return normalizeCrop({
    x: base.x + local.x * base.w,
    y: base.y + local.y * base.h,
    w: base.w * local.w,
    h: base.h * local.h,
  });
}

function cropVisualRect(node, localCrop) {
  const crop = normalizeCrop(localCrop || { x: 0, y: 0, w: 1, h: 1 });
  return {
    x: roundCoord(node.x + node.width * crop.x),
    y: roundCoord(node.y + node.height * crop.y),
    width: Math.max(24, roundCoord(node.width * crop.w)),
    height: Math.max(24, roundCoord(node.height * crop.h)),
  };
}

function originalMediaRectForCrop(node, cropValue = parseCrop(node.crop)) {
  const crop = normalizeCrop(cropValue);
  const width = Math.max(24, roundCoord(Number(node.width || 0) / crop.w));
  const height = Math.max(24, roundCoord(Number(node.height || 0) / crop.h));
  return {
    x: roundCoord(Number(node.x || 0) - width * crop.x),
    y: roundCoord(Number(node.y || 0) - height * crop.y),
    width,
    height,
  };
}

function cropVisualRectFromOriginal(original, cropValue) {
  const crop = normalizeCrop(cropValue || { x: 0, y: 0, w: 1, h: 1 });
  return {
    x: roundCoord(original.x + original.width * crop.x),
    y: roundCoord(original.y + original.height * crop.y),
    width: Math.max(24, roundCoord(original.width * crop.w)),
    height: Math.max(24, roundCoord(original.height * crop.h)),
  };
}

function viewportRectFromWorldRect(rect) {
  return {
    left: rect.x * view.scale + view.x,
    top: rect.y * view.scale + view.y,
    width: rect.width * view.scale,
    height: rect.height * view.scale,
  };
}

function formatCrop(crop) {
  const normalized = normalizeCrop(crop);
  return [normalized.x, normalized.y, normalized.w, normalized.h].map((item) => Number(item.toFixed(3))).join(",");
}

function cropToMediaStyle(crop) {
  const normalized = normalizeCrop(crop);
  const width = 100 / normalized.w;
  const height = 100 / normalized.h;
  const left = (-normalized.x / normalized.w) * 100;
  const top = (-normalized.y / normalized.h) * 100;
  return `left:${left}%;top:${top}%;width:${width}%;height:${height}%;`;
}

function normalizeHex(value) {
  const raw = String(value || "").trim();
  if (/^#[0-9a-f]{6}$/i.test(raw)) return raw;
  if (/^#[0-9a-f]{3}$/i.test(raw)) {
    return `#${raw[1]}${raw[1]}${raw[2]}${raw[2]}${raw[3]}${raw[3]}`;
  }
  return "#2F3542";
}

function normalizeOptionalHex(value) {
  const raw = String(value || "").trim();
  if (/^#[0-9a-f]{6}$/i.test(raw)) return raw;
  if (/^#[0-9a-f]{3}$/i.test(raw)) return `#${raw[1]}${raw[1]}${raw[2]}${raw[2]}${raw[3]}${raw[3]}`;
  return "";
}

function hexToRgb(hex) {
  const clean = normalizeHex(hex).slice(1);
  return {
    r: Number.parseInt(clean.slice(0, 2), 16),
    g: Number.parseInt(clean.slice(2, 4), 16),
    b: Number.parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHex(r, g, b) {
  return `#${[r, g, b]
    .map((item) => Math.max(0, Math.min(255, Math.round(Number(item) || 0))).toString(16).padStart(2, "0"))
    .join("")}`;
}

function hexToHsl(hex) {
  const { r, g, b } = hexToRgb(hex);
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const lightness = (max + min) / 2;
  let hue = 0;
  let saturation = 0;
  if (max !== min) {
    const delta = max - min;
    saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    if (max === rn) hue = (gn - bn) / delta + (gn < bn ? 6 : 0);
    else if (max === gn) hue = (bn - rn) / delta + 2;
    else hue = (rn - gn) / delta + 4;
    hue *= 60;
  }
  return {
    h: Math.round(hue),
    s: Math.round(saturation * 100),
    l: Math.round(lightness * 100),
  };
}

function hslToHex(h, s, l) {
  const hue = (((Number(h) || 0) % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, Number(s) || 0)) / 100;
  const light = Math.max(0, Math.min(100, Number(l) || 0)) / 100;
  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - c / 2;
  let rn = 0;
  let gn = 0;
  let bn = 0;
  if (hue < 60) [rn, gn, bn] = [c, x, 0];
  else if (hue < 120) [rn, gn, bn] = [x, c, 0];
  else if (hue < 180) [rn, gn, bn] = [0, c, x];
  else if (hue < 240) [rn, gn, bn] = [0, x, c];
  else if (hue < 300) [rn, gn, bn] = [x, 0, c];
  else [rn, gn, bn] = [c, 0, x];
  return rgbToHex((rn + m) * 255, (gn + m) * 255, (bn + m) * 255);
}

function colorValueForMode(hex, mode) {
  const normalized = normalizeHex(hex).toUpperCase();
  if (mode === "rgb") {
    const { r, g, b } = hexToRgb(normalized);
    return `${r}, ${g}, ${b}`;
  }
  if (mode === "hsl") {
    const { h, s, l } = hexToHsl(normalized);
    return `${h}, ${s}%, ${l}%`;
  }
  return normalized;
}

function parseColorValueForMode(value, mode) {
  const raw = String(value || "").trim();
  const hex = normalizeOptionalHex(raw);
  if (hex) return hex;
  const nums = raw.match(/-?\d+(?:\.\d+)?/g)?.map(Number) || [];
  if (mode === "rgb" && nums.length >= 3) return rgbToHex(nums[0], nums[1], nums[2]);
  if (mode === "hsl" && nums.length >= 3) return hslToHex(nums[0], nums[1], nums[2]);
  return "";
}

function syncShapeColorTextInputs() {
  const mode = el.shapeColorModeInput?.value || "hex";
  if (el.fillColorValueInput) el.fillColorValueInput.value = colorValueForMode(el.fillInput?.value || "#DCE3EA", mode);
  if (el.strokeColorValueInput) el.strokeColorValueInput.value = colorValueForMode(el.strokeInput?.value || "#2F3542", mode);
}

function commitShapeColorTextInput(input, colorInput) {
  const parsed = parseColorValueForMode(input?.value, el.shapeColorModeInput?.value || "hex");
  if (!parsed || !colorInput) {
    if (input) input.classList.add("invalid");
    return;
  }
  input.classList.remove("invalid");
  colorInput.value = normalizeHex(parsed);
  syncShapeColorTextInputs();
  updateSelectedFromInspector("shape");
}

function clamp01(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 1;
  return Math.min(1, Math.max(0, n));
}

function uniqueId(prefix) {
  const ids = new Set();
  try {
    parseBoard(el.source.value).blocks.forEach((block) => ids.add(block.id));
  } catch {
    if (scene) scene.nodes.forEach((node) => ids.add(node.id));
  }
  let index = 1;
  while (ids.has(`${prefix}${index}`)) index += 1;
  return `${prefix}${index}`;
}

function stickyTilt(id) {
  const total = [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return ((total % 5) - 2) * 0.7;
}

function roundCoord(value) {
  return Math.round(Number(value));
}

function roundFloat(value, decimals = 2) {
  const factor = 10 ** decimals;
  return Math.round(Number(value) * factor) / factor;
}

function formatScreenCoord(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(2) : "0";
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/'/g, "&#39;");
}

hydrateOfficialPluginMenu();

el.renderBtn.addEventListener("click", render);
el.resetBtn.addEventListener("click", () => {
  recordHistory();
  setSourceValue(initialSource);
  render();
});
el.fitBtn.addEventListener("click", fitToView);
el.brandLogoBtn?.addEventListener("click", toggleTomcMenu);
el.tomcSourceBtn?.addEventListener("click", () => {
  el.editorPane.classList.toggle("collapsed");
  syncSourceSelectionForCurrent();
  closeTomcMenu();
});
el.tomcExportBtn?.addEventListener("click", () => {
  exportCurrentProjectTomc().catch(() => {
    el.status.textContent = "Export failed";
  });
  closeTomcMenu();
});
el.tomcMenu?.querySelectorAll("[data-tomc-theme]").forEach((button) => {
  button.addEventListener("click", () => {
    applyBoardTheme(button.dataset.tomcTheme);
    syncTomcMenu();
  });
});
el.tomcBasicGridBtn?.addEventListener("click", () => setEditorialGridEnabled(false));
el.tomcEditorialGridBtn?.addEventListener("click", () => setEditorialGridEnabled(true));
el.tomcSnapBtn?.addEventListener("click", toggleObjectSnapping);
el.tomcShowLinksBtn?.addEventListener("click", () => {
  showAllFormulaLinks();
  syncTomcMenu();
});
el.tomcHideLinksBtn?.addEventListener("click", () => {
  setFormulaLinksVisible(false);
  syncTomcMenu();
});
el.tomcMenu?.querySelectorAll("[data-tomi-animation]").forEach((button) => {
  button.addEventListener("click", () => {
    playTomiAnimation(button.dataset.tomiAnimation);
    syncTomcMenu();
  });
});
el.closeTomiStageBtn?.addEventListener("click", closeTomiStage);
el.themeMenuBtn?.addEventListener("click", toggleThemeMenu);
el.editorialGridBtn?.addEventListener("click", toggleEditorialGrid);
el.themeMenu?.querySelectorAll("[data-theme-choice]").forEach((button) => {
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    applyBoardTheme(button.dataset.themeChoice);
    if (el.themeMenu) el.themeMenu.hidden = true;
  });
});
el.zoomInBtn.addEventListener("click", () => {
  zoomAtViewportCenter(1.15);
});
el.zoomOutBtn.addEventListener("click", () => {
  zoomAtViewportCenter(1 / 1.15);
});
el.copySceneBtn.addEventListener("click", async () => {
  if (!scene) render();
  await navigator.clipboard.writeText(JSON.stringify(scene, null, 2));
  el.status.textContent = "Compiled JSON copied";
});
el.shareInviteBtn?.addEventListener("click", () => openShareDialog(currentProjectId, "view"));
el.closeShareDialogBtn?.addEventListener("click", closeShareDialog);
el.shareDialog?.addEventListener("pointerdown", (event) => {
  if (event.target?.matches?.("[data-share-close]")) closeShareDialog();
});
el.shareCanViewBtn?.addEventListener("click", () => setShareMode("view"));
el.shareCanEditBtn?.addEventListener("click", () => setShareMode("edit"));
el.copyShareLinkBtn?.addEventListener("click", () => {
  copyShareDialogLink();
});
el.shareLinkInput?.addEventListener("focus", () => el.shareLinkInput?.select());
el.projectBrowserBtn?.addEventListener("click", openProjectBrowser);
el.closeProjectBrowserBtn?.addEventListener("click", closeProjectBrowser);
el.projectBrowser?.addEventListener("pointerdown", (event) => {
  if (event.target?.matches?.("[data-project-browser-close]")) closeProjectBrowser();
});
el.projectSearchInput?.addEventListener("input", () => {
  projectBrowserState.setQuery(el.projectSearchInput.value || "");
  renderProjectBrowser();
});
el.projectBrowserList?.addEventListener("click", (event) => {
  const emptyAction = event.target.closest?.("[data-project-empty-action]")?.dataset.projectEmptyAction;
  if (emptyAction === "clear-search") {
    projectBrowserState.clearQuery();
    if (el.projectSearchInput) el.projectSearchInput.value = "";
    renderProjectBrowser();
    return;
  }
  if (emptyAction === "new-board") {
    openProjectBrowserForm({ mode: "new-project", folderId: projectBrowserNewProjectFolderId() });
    return;
  }
  const item = event.target.closest?.("[data-project-id]");
  if (!item) return;
  const action = event.target.closest?.("[data-project-action]")?.dataset.projectAction || "open";
  const projectId = item.dataset.projectId;
  const project = projects.find((candidate) => candidate.id === projectId);
  if (!projectBrowserPolicy.canRunAction({
    action,
    projectApiAvailable: projectApiIsAvailable(),
    projects,
    project,
    boardReadOnly,
    currentShareId,
    accountAuthenticated: accessSessionState.isAuthenticated(),
  })) return;
  const tasks = {
    open: () => openProjectFromBrowser(projectId),
    rename: () => openProjectBrowserForm({ mode: "rename-project", projectId }),
    copy: () => openProjectBrowserForm({ mode: "duplicate-project", projectId }),
    "copy-view-link": () => openShareDialog(projectId, "view"),
    "copy-edit-link": () => openShareDialog(projectId, "edit"),
    move: () => openProjectBrowserForm({ mode: "move-project", projectId }),
    delete: () => openProjectBrowserForm({ mode: "delete-project", projectId }),
  };
  const task = tasks[action];
  if (!task) return;
  const result = task();
  if (result?.catch) result.catch(() => setSaveStatus("Action failed"));
});
el.projectBrowserList?.addEventListener("dragstart", (event) => {
  const item = event.target.closest?.("[data-project-id]");
  if (!item || item.getAttribute("draggable") === "false") return;
  const project = projects.find((candidate) => candidate.id === item.dataset.projectId);
  if (!projectBrowserPolicy.rowState({
    projectApiAvailable: projectApiIsAvailable(),
    projects,
    project,
    boardReadOnly,
    currentShareId,
    accountAuthenticated: accessSessionState.isAuthenticated(),
  }).draggable) return;
  const dragState = projectBrowserState.beginDrag(item.dataset.projectId);
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("text/plain", dragState.draggedProjectId);
  item.classList.add("dragging");
});
el.projectBrowserList?.addEventListener("dragend", () => {
  projectBrowserState.finishDrag();
  document.querySelectorAll(".project-browser-item.dragging, .project-folder-row.drop-target").forEach((item) => item.classList.remove("dragging", "drop-target"));
});
el.projectFolderList?.addEventListener("click", (event) => {
  const row = event.target.closest?.("[data-folder-id]");
  if (!row) return;
  const action = event.target.closest?.("[data-folder-action]")?.dataset.folderAction || "filter";
  const folderId = row.dataset.folderId;
  if (action === "rename") {
    openProjectBrowserForm({ mode: "rename-folder", folderId });
    return;
  }
  if (action === "delete") {
    openProjectBrowserForm({ mode: "delete-folder", folderId });
    return;
  }
  projectBrowserState.setActiveFolder(folderId || "all");
  renderProjectBrowser();
});
el.projectFolderList?.addEventListener("dragover", (event) => {
  const row = event.target.closest?.("[data-folder-id]");
  if (!row || !projectBrowserState.read().draggedProjectId || row.dataset.folderId === "all" || row.dataset.folderDrop !== "true") return;
  event.preventDefault();
  event.dataTransfer.dropEffect = "move";
  row.classList.add("drop-target");
});
el.projectFolderList?.addEventListener("dragleave", (event) => {
  const row = event.target.closest?.("[data-folder-id]");
  if (row) row.classList.remove("drop-target");
});
el.projectFolderList?.addEventListener("drop", (event) => {
  const row = event.target.closest?.("[data-folder-id]");
  const dragState = projectBrowserState.read();
  if (!row || !dragState.draggedProjectId || row.dataset.folderId === "all" || row.dataset.folderDrop !== "true") return;
  event.preventDefault();
  const projectId = event.dataTransfer.getData("text/plain") || dragState.draggedProjectId;
  const folderId = row.dataset.folderId;
  row.classList.remove("drop-target");
  moveProjectToFolder(projectId, folderId).catch(() => setSaveStatus("Move failed"));
});
el.browserNewProjectBtn?.addEventListener("click", () => {
  openProjectBrowserForm({ mode: "new-project", folderId: projectBrowserNewProjectFolderId() });
});
el.browserNewFolderBtn?.addEventListener("click", () => {
  openProjectBrowserForm({ mode: "new-folder" });
});
el.browserRenameProjectBtn?.addEventListener("click", () => {
  openProjectBrowserForm({ mode: "rename-project", projectId: currentProjectId });
});
el.browserMoveProjectBtn?.addEventListener("click", () => {
  openProjectBrowserForm({ mode: "move-project", projectId: currentProjectId });
});
el.browserDuplicateProjectBtn?.addEventListener("click", () => {
  openProjectBrowserForm({ mode: "duplicate-project", projectId: currentProjectId });
});
el.browserCopyViewLinkBtn?.addEventListener("click", () => {
  openShareDialog(currentProjectId, "view");
});
el.browserCopyEditLinkBtn?.addEventListener("click", () => {
  openShareDialog(currentProjectId, "edit");
});
el.browserDeleteProjectBtn?.addEventListener("click", () => {
  openProjectBrowserForm({ mode: "delete-project", projectId: currentProjectId });
});
el.projectBrowserCancelBtn?.addEventListener("click", closeProjectBrowserForm);
el.projectBrowserSubmitBtn?.addEventListener("click", () => {
  submitProjectBrowserForm().catch(() => {
    if (el.projectBrowserFormMessage) el.projectBrowserFormMessage.textContent = "Action failed.";
    setSaveStatus("Action failed");
  });
});
el.projectBrowserNameInput?.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    submitProjectBrowserForm().catch(() => setSaveStatus("Action failed"));
  }
  if (event.key === "Escape") closeProjectBrowserForm();
});
el.projectBrowserFolderInput?.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    submitProjectBrowserForm().catch(() => setSaveStatus("Action failed"));
  }
  if (event.key === "Escape") closeProjectBrowserForm();
});
el.introduceBtn.addEventListener("click", openIdentityModal);
el.randomAvatarBtn.addEventListener("click", chooseRandomAvatar);
el.saveIdentityBtn.addEventListener("click", saveIdentity);
el.identityNameInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") saveIdentity();
  if (event.key === "Escape") closeIdentityModal();
});
el.identityModal.addEventListener("pointerdown", (event) => {
  if (event.target === el.identityModal) closeIdentityModal();
});
el.selectToolBtn?.addEventListener("click", selectPointerTool);
el.addNoteBtn.addEventListener("click", selectNoteTool);
el.addTextBtn.addEventListener("click", selectTextTool);
el.addShapeBtn.addEventListener("click", toggleShapeMenu);
el.addInkBtn.addEventListener("click", selectInkTool);
el.addTableBtn.addEventListener("click", selectTableTool);
el.addVizBtn?.addEventListener("click", addVisualization);
el.addFrameBtn.addEventListener("click", selectFrameTool);
el.addMediaBtn.addEventListener("click", addMedia);
el.addAssignBtn?.addEventListener("click", () => {
  if (!openAssignDialog()) addAssignment();
});
el.addCommentBtn?.addEventListener("click", selectCommentTool);
el.addDeckBtn?.addEventListener("click", addDeck);
el.addPokerTableBtn?.addEventListener("click", addPokerTable);
el.addChipStackBtn?.addEventListener("click", addChipStack);
el.openPluginBrowserBtn?.addEventListener("click", (event) => {
  event.preventDefault();
  event.stopPropagation();
  openPluginBrowser();
});
el.pokerPluginMenuBtn?.addEventListener("click", togglePokerPluginSubmenu);
el.closePluginBrowserBtn?.addEventListener("click", closePluginBrowser);
el.pluginBrowser?.addEventListener("pointerdown", (event) => {
  if (event.target?.matches?.("[data-plugin-browser-close]")) closePluginBrowser();
});
el.pluginBrowser?.addEventListener("click", (event) => {
  const categoryButton = event.target.closest?.("[data-plugin-category]");
  if (categoryButton?.tagName === "BUTTON") {
    event.preventDefault();
    setPluginBrowserCategory(categoryButton.dataset.pluginCategory || "all");
    return;
  }
  const filterButton = event.target.closest?.("[data-plugin-filter]");
  if (filterButton) {
    event.preventDefault();
    setPluginBrowserFilter(filterButton.dataset.pluginFilter || "featured");
    return;
  }
  const developerOpenButton = event.target.closest?.("[data-plugin-developer-open]");
  if (developerOpenButton) {
    event.preventDefault();
    showPluginDeveloperTools();
    return;
  }
  const detailButton = event.target.closest?.("[data-plugin-detail-code]");
  if (detailButton) {
    event.preventDefault();
    setPluginBrowserSelected(detailButton.dataset.pluginDetailCode || "");
    return;
  }
  const createObjectButton = event.target.closest?.("[data-plugin-create-object]");
  if (createObjectButton) {
    event.preventDefault();
    addPluginObjectFromCatalog(createObjectButton.dataset.pluginCreateCode || "", createObjectButton.dataset.pluginCreateObject || "");
    renderPluginBrowser();
    return;
  }
  const commandButton = event.target.closest?.("[data-plugin-command]");
  if (commandButton) {
    event.preventDefault();
    executePluginCommand(commandButton.dataset.pluginCommandCode || "", commandButton.dataset.pluginCommand || "");
    return;
  }
  const permissionActionButton = event.target.closest?.("[data-plugin-permission-action]");
  if (permissionActionButton) {
    event.preventDefault();
    changePluginPermissionReview(
      permissionActionButton.dataset.pluginPermissionCode || "",
      permissionActionButton.dataset.pluginPermission || "",
      permissionActionButton.dataset.pluginPermissionAction || ""
    );
    return;
  }
  const installActionButton = event.target.closest?.("[data-plugin-install-action]");
  if (installActionButton) {
    event.preventDefault();
    changePluginInstallState(
      installActionButton.dataset.pluginInstallCode || installActionButton.dataset.pluginInstall || "",
      installActionButton.dataset.pluginInstallAction || "install",
      installActionButton.dataset.pluginInstallVersion || ""
    );
    return;
  }
  const installButton = event.target.closest?.("[data-plugin-install]");
  if (installButton) {
    event.preventDefault();
    installPluginListing(installButton.dataset.pluginInstall || "");
    return;
  }
});
el.pluginSearchInput?.addEventListener("input", filterPluginBrowser);
el.pluginCreateBtn?.addEventListener("click", showPluginDeveloperTools);
el.pluginCreateCancelBtn?.addEventListener("click", closePluginCreateForm);
el.pluginCreateSubmitBtn?.addEventListener("click", submitPluginCreateForm);
el.pluginCreateForm?.addEventListener("pointerdown", (event) => {
  if (event.target === el.pluginCreateForm) closePluginCreateForm();
});
el.pluginNameInput?.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    submitPluginCreateForm();
  }
  if (event.key === "Escape") closePluginCreateForm();
});
el.toggleFormulaLinksBtn?.addEventListener("click", toggleFormulaLinks);
el.voteModeBtn?.addEventListener("click", toggleVotingMode);
el.opLogBtn?.addEventListener("click", toggleOperationLog);
el.closeOpLogBtn?.addEventListener("click", () => {
  if (el.opLogPanel) el.opLogPanel.hidden = true;
});
el.opLogFilterInput?.addEventListener("input", renderOperationLog);
el.opLogOpsBtn?.addEventListener("click", () => setOperationLogMode("ops"));
el.opLogErrorsBtn?.addEventListener("click", () => setOperationLogMode("errors"));
el.copyOpLogBtn?.addEventListener("click", copyOperationLog);
el.clearOpLogBtn?.addEventListener("click", clearOperationLog);
el.opLogList?.addEventListener("click", (event) => {
  const errorButton = event.target.closest?.("[data-error-id]");
  if (errorButton) {
    showClientErrorDetails(errorButton.dataset.errorId);
    return;
  }
  const button = event.target.closest?.("[data-op-id]");
  if (button) showOperationDetails(button.dataset.opId);
});
el.gameMenuBtn?.addEventListener("click", (event) => {
  event.stopPropagation();
  el.gameMenu.hidden = !el.gameMenu.hidden;
});
el.timerMenuBtn?.addEventListener("click", (event) => {
  event.preventDefault();
  event.stopPropagation();
  el.gameMenu.hidden = true;
  openTimerPanel();
});
el.latexDrawBtn?.addEventListener("click", (event) => {
  event.preventDefault();
  event.stopPropagation();
  if (currentToolModeState().latexDrawTool) selectPointerTool();
  else selectLatexDrawTool();
});
el.closeTimerBtn?.addEventListener("click", closeTimerPanel);
el.pinTimerBtn?.addEventListener("click", toggleTimerPinned);
el.timerPanel?.addEventListener("pointerdown", (event) => {
  event.stopPropagation();
});
el.closeLatexDrawBtn?.addEventListener("click", closeLatexDrawPanel);
el.latexDrawPanel?.addEventListener("pointerdown", (event) => {
  event.stopPropagation();
});
el.recognizeLatexDrawBtn?.addEventListener("click", recognizeLatexDraw);
el.clearLatexDrawBtn?.addEventListener("click", resetLatexDrawCanvas);
el.insertLatexDrawBtn?.addEventListener("click", insertLatexDrawFormula);
el.timerDisplay?.addEventListener("pointerdown", (event) => {
  if (!facilitationTimerState.snapshot().completionPending) return;
  event.preventDefault();
  event.stopPropagation();
  stopFacilitationTimer();
});
el.timerDisplay?.addEventListener("focus", () => {
  selectElementText(el.timerDisplay);
});
el.timerDisplay?.addEventListener("input", () => {
  el.timerDisplay.classList.toggle("invalid", timerSecondsFromText(el.timerDisplay.textContent) === null);
});
el.timerDisplay?.addEventListener("keydown", (event) => {
  event.stopPropagation();
  if (event.key === "Enter") {
    event.preventDefault();
    startFacilitationTimer(commitTimerDisplayInput({ restart: true }));
    el.timerDisplay.blur();
  } else if (event.key === "Escape") {
    event.preventDefault();
    updateTimerDisplay();
    el.timerDisplay.blur();
  }
});
el.timerDisplay?.addEventListener("blur", () => {
  commitTimerDisplayInput();
});
el.timerMinutesInput?.addEventListener("input", () => {
  updateTimerMinutesInputValidity();
  if (!facilitationTimerState.isRunning()) updateTimerDisplay();
});
el.timerMinutesInput?.addEventListener("change", commitTimerMinutesInput);
el.timerMinutesInput?.addEventListener("keydown", (event) => {
  event.stopPropagation();
  if (event.key === "Enter") {
    event.preventDefault();
    startFacilitationTimer(commitTimerMinutesInput());
  } else if (event.key === "Escape") {
    event.preventDefault();
    closeTimerPanel();
  }
}, true);
el.startTimerBtn?.addEventListener("click", () => startFacilitationTimer(commitTimerDisplayInput({ restart: true })));
el.stopTimerBtn?.addEventListener("click", stopFacilitationTimer);
el.timerPanel?.querySelectorAll("[data-timer-minutes]").forEach((button) => {
  button.addEventListener("click", () => {
    const minutes = Number(button.dataset.timerMinutes || 5);
    if (el.timerMinutesInput) el.timerMinutesInput.value = String(minutes);
    el.timerMinutesInput?.classList.remove("invalid");
    if (el.timerDisplay) el.timerDisplay.textContent = timerLabelFromSeconds(minutes * 60);
    startFacilitationTimer(minutes);
  });
});
el.shapeMenu.querySelectorAll("[data-shape-kind]").forEach((button) => {
  button.addEventListener("click", () => {
    selectShapeTool(button.dataset.shapeKind);
    el.shapeMenu.hidden = true;
  });
});
el.formulaHelp?.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  event.stopPropagation();
});
el.formulaHelp?.addEventListener("click", (event) => {
  if (event.target.closest?.("[data-formula-close]")) {
    event.preventDefault();
    closeFormulaHelp(true);
    currentActiveTableCellEdit()?.cell?.focus({ preventScroll: true });
    return;
  }
  const button = event.target.closest?.("[data-formula-tip]");
  if (!button) return;
  event.preventDefault();
  chooseFormulaHelpButton(button);
});
el.formulaHelp?.addEventListener("keydown", handleFormulaHelpKeydown);
el.formulaArgHelp?.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  event.stopPropagation();
});
document.addEventListener("selectionchange", () => {
  if (document.activeElement?.matches?.(activeInlineRichEditSelector)) syncRangeValuePopover();
});
document.addEventListener("input", (event) => {
  if (event.target?.closest?.(activeInlineRichEditSelector)) syncRangeValuePopover();
}, true);
document.addEventListener("keyup", (event) => {
  if (event.target?.closest?.(activeInlineRichEditSelector)) syncRangeValuePopover();
}, true);
el.contextMenu?.addEventListener("pointerdown", (event) => {
  event.stopPropagation();
});
el.contextMenu?.addEventListener("click", (event) => {
  const button = event.target.closest?.("[data-context-action]");
  if (!button) return;
  event.preventDefault();
  handleContextMenuAction(button.dataset.contextAction);
});
el.linkDialog?.addEventListener("pointerdown", (event) => {
  event.stopPropagation();
  if (event.target?.matches?.("[data-link-close]")) closeLinkDialog({ restoreFocus: true });
});
el.assignDialog?.addEventListener("pointerdown", (event) => {
  event.stopPropagation();
});
el.assignNameInput?.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    saveAssignDialog();
  } else if (event.key === "Escape") {
    event.preventDefault();
    closeAssignDialog({ restoreFocus: true });
  }
});
el.closeAssignDialogBtn?.addEventListener("click", () => closeAssignDialog({ restoreFocus: true }));
el.cancelAssignBtn?.addEventListener("click", () => closeAssignDialog({ restoreFocus: true }));
el.saveAssignBtn?.addEventListener("click", saveAssignDialog);
el.linkUrlInput?.addEventListener("input", renderLinkPreview);
el.linkUrlInput?.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    saveLinkDialog();
  } else if (event.key === "Escape") {
    event.preventDefault();
    closeLinkDialog({ restoreFocus: true });
  }
});
el.linkTextInput?.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    saveLinkDialog();
  } else if (event.key === "Escape") {
    event.preventDefault();
    closeLinkDialog({ restoreFocus: true });
  }
});
el.closeLinkDialogBtn?.addEventListener("click", () => closeLinkDialog({ restoreFocus: true }));
el.cancelLinkBtn?.addEventListener("click", () => closeLinkDialog({ restoreFocus: true }));
el.saveLinkBtn?.addEventListener("click", saveLinkDialog);
el.removeLinkBtn?.addEventListener("click", removeLinkDialog);
el.mediaFileInput.addEventListener("change", async () => {
  const files = [...(el.mediaFileInput.files || [])];
  el.mediaFileInput.value = "";
  await handleMediaFiles(files);
});
el.sourceToggleBtn?.addEventListener("click", () => {
  el.editorPane.classList.toggle("collapsed");
  syncSourceSelectionForCurrent();
});
el.closeSourceBtn.addEventListener("click", () => {
  el.editorPane.classList.add("collapsed");
  clearSourceBlockHighlight();
});
el.shapeOverlayFill.addEventListener("input", updateSelectedShapeFromOverlay);
el.shapeOverlayStroke.addEventListener("input", updateSelectedShapeFromOverlay);
el.shapeOverlayStrokeWidth.addEventListener("change", updateSelectedShapeFromOverlay);
el.shapeOverlayOpacity.addEventListener("input", updateSelectedShapeFromOverlay);
el.shapeOverlayStrokeOpacity.addEventListener("input", updateSelectedShapeFromOverlay);
el.inkColorInput?.addEventListener("input", () => {
  inkBrushState.setColor(el.inkColorInput.value);
  syncInkControls();
});
el.inkWidthInput?.addEventListener("input", () => {
  inkBrushState.setWidth(roundCoord(el.inkWidthInput.value));
  syncInkControls();
});
el.noteMiniToolbar.querySelectorAll("[data-note-color]").forEach((button) => {
  button.addEventListener("pointerdown", (event) => event.stopPropagation());
  button.addEventListener("click", () => updateSelectedNoteColor(button.dataset.noteColor));
});
el.shapeOverlay.querySelectorAll(".resize-handle").forEach((handle) => {
  handle.addEventListener("pointerdown", startShapeResize);
});
el.shapeOverlay.querySelector(".rotate-handle").addEventListener("pointerdown", startRotateDrag);
mediaCropCommandAdapter.bindCommands({
  onStartResize: startCropResize,
  onResetCrop: () => resetMediaCrop(),
  onMoveResize: moveCropResize,
  onMoveCropPan: moveMediaCropPan,
  onEndResize: endCropResize,
  onEndCropPan: endMediaCropPan,
});
el.connectorOverlay.querySelectorAll(".connector-handle").forEach((handle) => {
  handle.addEventListener("pointerdown", startConnectorDrag);
});
el.inspector?.addEventListener("click", (event) => {
  const panelTab = event.target.closest?.("[data-inspector-panel-mode]");
  if (!panelTab) return;
  event.preventDefault();
  setInspectorPanelMode(panelTab.dataset.inspectorPanelMode);
});
el.communicationPanel?.addEventListener("click", (event) => {
  const tab = event.target.closest?.("[data-communication-mode]");
  if (tab) {
    event.preventDefault();
    setCommunicationPanelMode(tab.dataset.communicationMode);
    return;
  }
  const action = event.target.closest?.("[data-communication-comment-action]");
  if (action) {
    event.preventDefault();
    event.stopPropagation();
    if (action.dataset.communicationCommentAction === "ready") toggleCommentReady(action.dataset.commentId);
    else if (action.dataset.communicationCommentAction === "close") toggleCommentClosed(action.dataset.commentId);
    return;
  }
  const focusTarget = event.target.closest?.("[data-communication-focus]");
  if (focusTarget) {
    event.preventDefault();
    event.stopPropagation();
    focusBoardReference(parseCommunicationFocus(focusTarget.dataset.communicationFocus));
  }
});
el.communicationTargetBtn?.addEventListener("click", () => {
  const reference = boardReferenceForCurrentSelection();
  setCommunicationDraftTarget(reference);
  if (!reference) el.status.textContent = "Select an object or table cells first";
});
el.communicationPickTargetBtn?.addEventListener("click", () => {
  communicationPickMode = !communicationPickMode;
  syncCommunicationTargetUi();
});
el.communicationClearTargetBtn?.addEventListener("click", () => setCommunicationDraftTarget(null));
el.communicationSendBtn?.addEventListener("click", appendBoardChatMessage);
el.communicationInput?.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    appendBoardChatMessage();
  }
});
el.communicationInput?.addEventListener("focus", () => setCommunicationInputReferenceCapture(true));
el.communicationInput?.addEventListener("pointerdown", () => setCommunicationInputReferenceCapture(true));
el.communicationInput?.addEventListener("blur", scheduleCommunicationInputReferenceCaptureClear);
el.communicationCommentSearch?.addEventListener("input", renderCommunicationPanel);
el.closeInspectorBtn.addEventListener("click", toggleInspectorCollapsed);
el.posXInput.addEventListener("change", () => updateSelectedFromInspector("position"));
el.posYInput.addEventListener("change", () => updateSelectedFromInspector("position"));
el.widthInput.addEventListener("change", () => updateSelectedFromInspector("size"));
el.heightInput.addEventListener("change", () => updateSelectedFromInspector("size"));
el.rotateInput.addEventListener("change", () => updateSelectedFromInspector("rotate"));
el.placementInput.addEventListener("change", () => updateSelectedFromInspector("placement"));
el.contentInput.addEventListener("focus", beginInspectorContentEdit);
el.contentInput.addEventListener("input", () => {
  if (inspectorState.isUpdating() || !selectedId) return;
  replaceBlockContent(selectedId, el.contentInput.value);
  syncInspectorContentPreview(selectedId, el.contentInput.value);
  el.status.textContent = `Editing #${selectedId}`;
});
el.contentInput.addEventListener("blur", endInspectorContentEdit);
el.contentInput.addEventListener("change", () => updateSelectedFromInspector("content"));
el.srcInput.addEventListener("change", () => updateSelectedFromInspector("src"));
el.shapeLabelInput.addEventListener("input", () => updateSelectedFromInspector("shape"));
el.shapeKindInput.addEventListener("change", () => updateSelectedFromInspector("shape"));
el.fillInput.addEventListener("input", () => {
  syncShapeColorTextInputs();
  updateSelectedFromInspector("shape");
});
el.strokeInput.addEventListener("input", () => {
  syncShapeColorTextInputs();
  updateSelectedFromInspector("shape");
});
el.shapeColorModeInput?.addEventListener("change", syncShapeColorTextInputs);
el.fillColorValueInput?.addEventListener("change", () => commitShapeColorTextInput(el.fillColorValueInput, el.fillInput));
el.strokeColorValueInput?.addEventListener("change", () => commitShapeColorTextInput(el.strokeColorValueInput, el.strokeInput));
[el.fillColorValueInput, el.strokeColorValueInput].forEach((input) => {
  input?.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      commitShapeColorTextInput(input, input === el.fillColorValueInput ? el.fillInput : el.strokeInput);
    }
  });
  input?.addEventListener("input", () => input.classList.remove("invalid"));
});
el.fillOpacityInput.addEventListener("input", () => updateSelectedFromInspector("shape"));
el.radiusInput.addEventListener("input", () => updateSelectedFromInspector("shape"));
el.strokeWidthInput.addEventListener("change", () => updateSelectedFromInspector("shape"));
el.strokeOpacityInput.addEventListener("input", () => updateSelectedFromInspector("shape"));
el.textFontInput.addEventListener("change", () => updateSelectedFromInspector("text"));
el.textSizeInput.addEventListener("change", () => updateSelectedFromInspector("text"));
el.textColorInput.addEventListener("input", () => updateSelectedFromInspector("text"));
el.textWeightInput.addEventListener("change", () => updateSelectedFromInspector("text"));
el.textAlignInput.addEventListener("change", () => updateSelectedFromInspector("text"));
document.addEventListener("keydown", trackPressedKey, true);
document.addEventListener("keyup", releasePressedKey, true);
window.addEventListener("blur", () => {
  modifierKeyState.clear();
  syncModifierClasses();
});
document.addEventListener("pointerdown", rememberLinkPointerDown, true);
document.addEventListener("pointerdown", (event) => {
  if (event.target?.closest?.("#linkDialog, .link-hover-preview")) return;
  if (!boardLinkFromEvent(event)) hideLinkHoverPreview();
}, true);
document.addEventListener("pointerdown", startInlineAssignDrag, true);
document.addEventListener("click", (event) => {
  const link = boardLinkFromEvent(event);
  if (link) openBoardLink(link, event);
  else hideLinkHoverPreview();
  linkPreviewState.clearPointerDown();
}, true);
document.addEventListener("pointerover", (event) => {
  const link = boardLinkFromEvent(event);
  if (link) showLinkHoverPreview(link, event);
}, true);
document.addEventListener("mouseover", (event) => {
  const link = boardLinkFromEvent(event);
  if (link) showLinkHoverPreview(link, event);
}, true);
document.addEventListener("pointermove", (event) => {
  if (!el.linkHoverPreview?.hidden) positionLinkHoverPreview(event);
});
document.addEventListener("mousemove", (event) => {
  if (!el.linkHoverPreview?.hidden) positionLinkHoverPreview(event);
});
document.addEventListener("pointerout", (event) => {
  const link = boardLinkFromEvent(event);
  if (link && !link.contains(event.relatedTarget)) hideLinkHoverPreview();
}, true);
document.addEventListener("mouseout", (event) => {
  const link = boardLinkFromEvent(event);
  if (link && !link.contains(event.relatedTarget)) hideLinkHoverPreview();
}, true);
document.addEventListener("keydown", handleShortcuts);
document.addEventListener("paste", (event) => {
  handleDocumentPaste(event);
});
document.addEventListener("pointerdown", startNumberScrub, true);
document.addEventListener(
  "pointerdown",
  (event) => {
    if (event.target.closest?.("#linkDialog, #assignDialog, #rangeValuePopover, #boardLinkSuggestions")) return;
    if (!event.target.closest?.(activeInlineRichEditSelector)) hideRangeValuePopover();
    if (!event.target.closest?.(activeInlineRichEditSelector)) closeBoardLinkSuggestions();
    if (!boardLinkFromEvent(event)) hideLinkHoverPreview();
    if (!event.target.closest?.(".object-link-badge, .media-link-badge, .note-content a, .frame-content a, .text-content a, .comment-body a, .assign-card-body a, .table-cell a")) {
      closeLinkDialog();
    }
    const createWheel = createWheelState.current();
    if (createWheel && !event.target.closest?.(".create-wheel") && createWheel.mode === "menu") cancelCreateWheel();
    if (handleShiftMultiSelectCapture(event)) return;
    finishInlineTextEditOnOutside(event);
    if (!event.target.closest?.("#shapeMenu") && !event.target.closest?.("#addShapeBtn")) {
      el.shapeMenu.hidden = true;
    }
    if (!event.target.closest?.("#gameMenu") && !event.target.closest?.("#gameMenuBtn")) {
      el.gameMenu.hidden = true;
    }
    if (el.themeMenu && !event.target.closest?.("#themeMenu") && !event.target.closest?.("#themeMenuBtn")) {
      el.themeMenu.hidden = true;
    }
    if (!event.target.closest?.("#tomcMenu") && !event.target.closest?.("#brandLogoBtn")) {
      closeTomcMenu();
    }
    if (!event.target.closest?.("#contextMenu")) {
      closeContextMenu();
    }
    if (
      isInlineContentEditable(currentActiveTableCellEdit()?.cell) &&
      !event.target.closest?.("#formulaHelp") &&
      !event.target.closest?.("#formulaArgHelp") &&
      !event.target.closest?.("#rangeValuePopover") &&
      !event.target.closest?.(".table-cell") &&
      !event.target.closest?.(".node")
    ) {
      closeFormulaHelp(true);
      closeFormulaArgumentHelp();
    }
    if (!event.target.closest?.("#deckMenu") && !event.target.closest?.(".deck-node")) {
      closeDeckMenu();
    }
    const editor = document.querySelector(".arrow-inline-editor");
    if (editor && event.target !== editor) commitArrowEditor();
    if (mediaCropCommandAdapter.shouldExitCropMode(event, mediaCropState.readCropMode())) {
      exitCropMode();
    }
  },
  true,
);

el.viewport.addEventListener("pointerdown", handleLatexBoardPointerDown, true);

el.viewport.addEventListener("pointerdown", (event) => {
  rememberBoardPointer(event);
  if (nodeDragState.snapshot().active || shapeResizeState.snapshot().active || tableTrackResizeState.snapshot().active) return;
  if (event.button === 0 && event.altKey && (event.target === el.viewport || event.target === el.world)) {
    startCreateWheel(event);
    return;
  }
  if (event.target !== el.viewport && event.target !== el.world) return;
  focusViewportForShortcuts();
  if (handleActiveCanvasToolPointerDown(event)) return;
  if (event.button === 0) {
    startMarquee(event);
    return;
  }
  startViewportPan(event);
});

el.viewport.addEventListener("pointermove", (event) => {
  rememberBoardPointer(event);
  if (!viewportPanState.snapshot().active) updatePresenceSoon();
  switch (BoardInteractionRoutingPolicyModule.pointerMoveOwner(currentBoardInteractionRoutingFacts())) {
    case "shape-draw":
      moveShapeDraw(event);
      return;
    case "object-draw":
      moveObjectDraw(event);
      return;
    case "ink":
      moveInkDraw(event);
      return;
    case "marquee":
      updateMarquee(event);
      return;
    default:
      updateViewportPan(event);
  }
});

el.viewport.addEventListener("pointerup", (event) => {
  switch (BoardInteractionRoutingPolicyModule.pointerUpOwner(currentBoardInteractionRoutingFacts())) {
    case "shape-draw":
      endShapeDraw(event);
      return;
    case "object-draw":
      endObjectDraw(event);
      return;
    case "ink":
      endInkDraw(event);
      return;
    case "marquee":
      endMarquee(event);
      break;
    default:
      break;
  }
  const panFinish = endViewportPan(event);
  if (panFinish.suppressContextMenu) clickSuppressionState.suppressContextMenu();
  if (panFinish.hadPan) updatePresenceSoon();
});

el.viewport.addEventListener("contextmenu", (event) => {
  if (clickSuppressionState.consumeContextMenu()) {
    event.preventDefault();
    return;
  }
  if (event.target === el.viewport || event.target === el.world) openBoardContextMenu(event, { kind: "viewport" });
});

el.viewport.addEventListener("click", (event) => {
  if (clickSuppressionState.consumeViewportClick()) return;
  if (event.target === el.viewport || event.target === el.world) clearSelection();
});

el.viewport.addEventListener("dragover", (event) => {
  event.preventDefault();
  el.viewport.classList.add("drag-over");
});

el.viewport.addEventListener("dragleave", (event) => {
  if (!el.viewport.contains(event.relatedTarget)) el.viewport.classList.remove("drag-over");
});

el.viewport.addEventListener("drop", handleMediaDrop);
el.viewport.addEventListener("dragstart", (event) => {
  if (event.target.closest?.(".node, img, video, svg")) event.preventDefault();
});

window.addEventListener("pointermove", moveNodeDrag);
window.addEventListener("pointermove", moveShapeResize);
window.addEventListener("pointermove", moveTableTrackResize);
window.addEventListener("pointermove", moveTableFillDrag);
window.addEventListener("pointermove", moveTableCellSelection);
window.addEventListener("pointermove", moveRotateDrag);
window.addEventListener("pointermove", moveConnectorDrag);
window.addEventListener("pointermove", moveNumberScrub);
window.addEventListener("pointermove", moveDeckDealDrag);
window.addEventListener("pointermove", moveInlineAssignDrag);
window.addEventListener("pointermove", moveCreateWheel);
window.addEventListener("pointermove", moveLatexBoardStroke);
window.addEventListener("pointermove", updateConnectorProximity);
window.addEventListener("pointerup", endNodeDrag);
window.addEventListener("pointerup", endShapeResize);
window.addEventListener("pointerup", endTableTrackResize);
window.addEventListener("pointerup", endTableFillDrag);
window.addEventListener("pointerup", endTableCellSelection);
window.addEventListener("pointerup", endRotateDrag);
window.addEventListener("pointerup", endConnectorDrag);
window.addEventListener("pointerup", endNumberScrub);
window.addEventListener("pointerup", endDeckDealDrag);
window.addEventListener("pointerup", endInlineAssignDrag);
window.addEventListener("pointerup", endCreateWheel);
window.addEventListener("pointerup", endLatexBoardStroke);
window.addEventListener("pointercancel", endNodeDrag);
window.addEventListener("pointercancel", endShapeResize);
window.addEventListener("pointercancel", endTableTrackResize);
window.addEventListener("pointercancel", endTableFillDrag);
window.addEventListener("pointercancel", endTableCellSelection);
window.addEventListener("pointercancel", cancelRotateDrag);
window.addEventListener("pointercancel", endConnectorDrag);
window.addEventListener("pointercancel", endNumberScrub);
window.addEventListener("pointercancel", endDeckDealDrag);
window.addEventListener("pointercancel", endInlineAssignDrag);
window.addEventListener("pointercancel", cancelCreateWheel);
window.addEventListener("pointercancel", cancelMarquee);
window.addEventListener("pointercancel", cancelViewportPan);
window.addEventListener("pointercancel", cancelShapeDraw);
window.addEventListener("pointercancel", cancelLatexBoardDraw);
el.source.addEventListener("beforeinput", () => recordHistory());
el.source.addEventListener("input", () => {
  sourceEditorState.setValue(el.source.value);
  scheduleProjectSave();
  refreshSourceBlockHighlightForCurrent();
});
el.source.addEventListener("scroll", () => updateSourceBlockHighlight());

el.viewport.addEventListener(
  "wheel",
  (event) => {
    if (handleCommentScrollableWheel(event)) return;
    const owner = viewportWheelOwnerForEvent(event);
    if (owner === "pdf-page") {
      handlePdfWheel(event);
      return;
    }
    if (owner === "pdf-scroll") return;
    if (owner === "table-grid") {
      handleTableGridWheel(event);
      return;
    }
    event.preventDefault();
    const intent = owner === "viewport-pan" ? "pan" : "zoom";
    viewportState.recordWheelIntent(intent);
    if (intent === "pan") {
      panViewportByWheel(event);
      return;
    }
    zoomAtClient(event.clientX, event.clientY, zoomFactorForWheel(event));
  },
  { passive: false },
);

window.addEventListener("resize", () => {
  fitToView();
  updateSourceBlockHighlight();
});

function trackPressedKey(event) {
  modifierKeyState.press(event);
  syncModifierClasses();
}

function releasePressedKey(event) {
  modifierKeyState.release(event);
  syncModifierClasses();
}

function isPressedKey(key) {
  return modifierKeyState.isPressed(key);
}

function syncModifierClasses() {
  const classState = modifierKeyState.classState();
  document.body.classList.toggle("alt-modifier", classState.altModifier);
  document.body.classList.toggle("crop-pan-modifier", classState.cropPanModifier);
}

function boardToolShortcutFromEvent(event) {
  return interactionController.boardToolShortcutFromEvent(event);
}

function togglePluginsMenuFromShortcut() {
  cancelBoardTools();
  if (!el.pluginBrowser) return;
  if (el.pluginBrowser.hidden) openPluginBrowser();
  else closePluginBrowser();
  focusViewportForShortcuts();
  el.status.textContent = el.pluginBrowser.hidden ? "Plugin browser closed" : "Plugin browser";
}

function handleBoardToolShortcut(event, boardEditingAllowed) {
  if (!boardEditingAllowed) return false;
  const tool = boardToolShortcutFromEvent(event);
  if (!tool) return false;
  event.preventDefault();
  if (tool === "select") selectPointerTool();
  else if (tool === "note") selectNoteTool();
  else if (tool === "text") selectTextTool();
  else if (tool === "ink") selectInkTool();
  else if (tool === "math") selectLatexDrawTool();
  else if (tool === "comment") selectCommentTool();
  else if (tool === "media") addMedia();
  else if (tool === "plugins") togglePluginsMenuFromShortcut();
  else if (tool === "table") selectTableTool();
  else if (tool === "frame") selectFrameTool();
  else if (tool === "connections") toggleFormulaLinks();
  return true;
}

function handleShortcuts(event) {
  const mod = event.ctrlKey || event.metaKey;
  const key = modifierKeyState.keyFromEvent(event);
  if (event.key === "Escape" && el.linkDialog && !el.linkDialog.hidden) {
    event.preventDefault();
    closeLinkDialog({ restoreFocus: true });
    return;
  }
  if (event.key === "Escape" && el.assignDialog && !el.assignDialog.hidden) {
    event.preventDefault();
    closeAssignDialog({ restoreFocus: true });
    return;
  }
  if (event.key === "Escape" && createWheelState.hasOpen()) {
    event.preventDefault();
    cancelCreateWheel();
    return;
  }
  if (event.key === "Escape" && el.shareDialog && !el.shareDialog.hidden) {
    event.preventDefault();
    closeShareDialog();
    return;
  }
  if (event.key === "Escape" && el.projectBrowserForm && !el.projectBrowserForm.hidden) {
    event.preventDefault();
    closeProjectBrowserForm();
    return;
  }
  if (event.key === "Escape" && el.projectBrowser && !el.projectBrowser.hidden) {
    event.preventDefault();
    closeProjectBrowser();
    return;
  }
  if (event.key === "Escape" && el.pluginBrowser && !el.pluginBrowser.hidden) {
    event.preventDefault();
    closePluginBrowser();
    return;
  }
  const sourceFocused = document.activeElement === el.source;
  const editingInspector = el.inspector.contains(document.activeElement);
  const activeElement = document.activeElement;
  const shortcutPermissions = ShortcutFocusPolicyModule.permissions({
    sourceFocused,
    inspectorFocused: editingInspector,
    contentEditable: activeElement?.isContentEditable,
    formControl: activeElement?.matches?.("input, textarea, select"),
    arrowEditorOpen: Boolean(document.querySelector(".arrow-inline-editor")),
  });
  const { boardUndoAllowed, boardEditingAllowed } = shortcutPermissions;

  if (consumePendingQuickTableCell(event, boardEditingAllowed)) return;

  if (mod && !event.altKey && key === "k") {
    const target = currentLinkTarget();
    if (target) {
      event.preventDefault();
      openLinkDialog(target);
      return;
    }
    if (!sourceFocused && !editingInspector) {
      event.preventDefault();
      el.status.textContent = "Select text while editing or select an object to add a link";
      return;
    }
  }

  if (mod && event.altKey && key === "a") {
    const target = currentEditableAssignTarget();
    if (target) {
      event.preventDefault();
      openAssignDialog(target);
      return;
    }
  }

  if (mod && !event.altKey && boardUndoAllowed && key === "z") {
    event.preventDefault();
    if (event.shiftKey) redo();
    else undo();
    return;
  }

  if (mod && !event.altKey && boardUndoAllowed && key === "y") {
    event.preventDefault();
    redo();
    return;
  }

  if (mod && !event.altKey && boardEditingAllowed && key === "c") {
    event.preventDefault();
    copySelection();
    return;
  }

  if (mod && !event.altKey && boardEditingAllowed && key === "x") {
    event.preventDefault();
    cutSelection();
    return;
  }

  if (mod && !event.altKey && boardEditingAllowed && key === "v") {
    scheduleBoardPasteFallback();
    return;
  }

  if (mod && !event.altKey && boardEditingAllowed && key === "d") {
    event.preventDefault();
    duplicateSelection();
    return;
  }

  if (mod && event.altKey && boardEditingAllowed && key === "a") {
    event.preventDefault();
    addAssignment();
    return;
  }

  if (mod && event.altKey && boardEditingAllowed && key === "p") {
    event.preventDefault();
    triggerAttentionPing();
    return;
  }

  if (mod && event.altKey && boardEditingAllowed && key === "b") {
    event.preventDefault();
    openProjectBrowser();
    return;
  }

  if (mod && !event.altKey && boardEditingAllowed && key === "a") {
    event.preventDefault();
    selectAllNodes();
    return;
  }

  if (event.key === "Escape") {
    if (BoardInteractionRoutingPolicyModule.escapeCancelActive(currentBoardInteractionRoutingFacts())) {
      event.preventDefault();
      cancelBoardTools();
      return;
    }
    clearSelection();
    return;
  }

  if (
    boardEditingAllowed &&
    (selectedIds.size || selectedArrowId || selectedArrowIds.size) &&
    (event.key === "Delete" || event.key === "Backspace")
  ) {
    event.preventDefault();
    deleteSelection();
    return;
  }

  if (handleBoardToolShortcut(event, boardEditingAllowed)) return;

  if (mod && key === "enter") {
    event.preventDefault();
    render({ fit: false });
    return;
  }

  if (mod && key === "0") {
    event.preventDefault();
    fitToView();
    return;
  }

  if (!mod && !event.altKey && boardEditingAllowed && key === "c") {
    event.preventDefault();
    selectCommentTool();
    return;
  }

  if (mod && !event.altKey && (event.key === "+" || event.key === "=" || event.code === "NumpadAdd")) {
    event.preventDefault();
    zoomAtViewportCenter(1.12);
    return;
  }

  if (mod && !event.altKey && (event.key === "-" || event.code === "NumpadSubtract")) {
    event.preventDefault();
    zoomAtViewportCenter(1 / 1.12);
    return;
  }

  if (mod && event.shiftKey && key === "n") {
    event.preventDefault();
    addNote();
    return;
  }

  if (mod && event.shiftKey && key === "s") {
    event.preventDefault();
    addShape();
    return;
  }

  if (mod && event.shiftKey && key === "m") {
    event.preventDefault();
    addMedia();
    return;
  }

  if (mod && event.shiftKey && key === "p") {
    event.preventDefault();
    addDeck();
    return;
  }

  if (mod && event.shiftKey && key === "t") {
    event.preventDefault();
    addTable();
    return;
  }

  if (boardEditingAllowed && event.key.startsWith("Arrow") && selectedIds.size) {
    const step = event.shiftKey ? 10 : 1;
    const direction = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }[event.key];
    if (direction) {
      event.preventDefault();
      nudgeSelection(direction[0], direction[1]);
      return;
    }
  }

  if (!sourceFocused) return;

  if (mod && !event.shiftKey && !event.altKey && key === "b") {
    event.preventDefault();
    wrapSelection("**", "**", "bold text", "Bold");
    return;
  }

  if (mod && !event.shiftKey && !event.altKey && key === "i") {
    event.preventDefault();
    wrapSelection("*", "*", "italic text", "Italic");
    return;
  }

  if (mod && !event.shiftKey && !event.altKey && event.key === "`") {
    event.preventDefault();
    wrapSelection("`", "`", "code", "Inline code");
    return;
  }

  if (mod && !event.shiftKey && !event.altKey && key === "k") {
    event.preventDefault();
    wrapSelection("[", "](https://example.com)", "link text", "Link");
    return;
  }

  if (mod && event.altKey && ["Digit1", "Digit2", "Digit3"].includes(event.code)) {
    event.preventDefault();
    setHeading(Number(event.code.replace("Digit", "")));
    return;
  }

  if (mod && event.shiftKey && event.code === "Digit7") {
    event.preventDefault();
    toggleOrderedList();
    return;
  }

  if (mod && event.shiftKey && event.code === "Digit8") {
    event.preventDefault();
    toggleLinePrefix("- ", "Bullet list");
    return;
  }

  if (mod && event.shiftKey && event.code === "Digit9") {
    event.preventDefault();
    toggleLinePrefix("> ", "Quote");
    return;
  }

  if (mod && event.shiftKey && key === "c") {
    event.preventDefault();
    wrapBlock("```\n", "\n```", "code", "Code block");
    return;
  }

  if (mod && event.altKey && key === "t") {
    event.preventDefault();
    insertSnippet("| Column | Value |\n| --- | --- |\n| Item | Notes |", "Table");
    return;
  }

  if (mod && event.altKey && key === "i") {
    event.preventDefault();
    insertSnippet("![alt](./assets/image.png)", "Image");
  }
}

function wrapSelection(prefix, suffix, placeholder, label) {
  const start = el.source.selectionStart;
  const end = el.source.selectionEnd;
  const value = el.source.value;
  const selected = value.slice(start, end) || placeholder;
  const next = `${prefix}${selected}${suffix}`;
  replaceRange(start, end, next, start + prefix.length, start + prefix.length + selected.length);
  el.status.textContent = `${label} shortcut`;
}

function wrapBlock(prefix, suffix, placeholder, label) {
  const start = el.source.selectionStart;
  const end = el.source.selectionEnd;
  const value = el.source.value;
  const selected = value.slice(start, end) || placeholder;
  const next = `${prefix}${selected}${suffix}`;
  replaceRange(start, end, next, start + prefix.length, start + prefix.length + selected.length);
  el.status.textContent = `${label} shortcut`;
}

function insertSnippet(snippet, label) {
  const start = el.source.selectionStart;
  const end = el.source.selectionEnd;
  replaceRange(start, end, snippet, start, start + snippet.length);
  el.status.textContent = `${label} shortcut`;
}

function setHeading(level) {
  editSelectedLines((lines) =>
    lines.map((line) => {
      if (!line.trim()) return line;
      const content = line.replace(/^\s*#{1,6}\s+/, "").trimStart();
      return `${"#".repeat(level)} ${content}`;
    }),
  );
  el.status.textContent = `Heading ${level} shortcut`;
}

function toggleLinePrefix(prefix, label) {
  editSelectedLines((lines) => {
    const active = lines.filter((line) => line.trim()).every((line) => line.trimStart().startsWith(prefix));
    return lines.map((line) => {
      if (!line.trim()) return line;
      if (!active) return `${prefix}${line.replace(/^\s*/, "")}`;
      return line.replace(new RegExp(`^\\s*${escapeRegExp(prefix)}`), "");
    });
  });
  el.status.textContent = `${label} shortcut`;
}

function toggleOrderedList() {
  editSelectedLines((lines) => {
    const filled = lines.filter((line) => line.trim());
    const active = filled.length > 0 && filled.every((line) => /^\s*\d+\.\s+/.test(line));
    let index = 1;
    return lines.map((line) => {
      if (!line.trim()) return line;
      if (active) return line.replace(/^\s*\d+\.\s+/, "");
      return `${index++}. ${line.replace(/^\s*/, "")}`;
    });
  });
  el.status.textContent = "Ordered list shortcut";
}

function editSelectedLines(transform) {
  const value = el.source.value;
  const start = el.source.selectionStart;
  const end = el.source.selectionEnd;
  const lineStart = value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
  const nextBreak = value.indexOf("\n", end);
  const lineEnd = nextBreak === -1 ? value.length : nextBreak;
  const selected = value.slice(lineStart, lineEnd);
  const next = transform(selected.split("\n")).join("\n");
  replaceRange(lineStart, lineEnd, next, lineStart, lineStart + next.length);
}

function replaceRange(start, end, text, selectionStart, selectionEnd) {
  const value = el.source.value;
  recordHistory();
  setSourceValue(value.slice(0, start) + text + value.slice(end));
  el.source.focus();
  el.source.selectionStart = selectionStart;
  el.source.selectionEnd = selectionEnd;
}

const HOME_TUTORIAL_FORMULA_LATEX = "?Hid=?Loss*4.3";
let homeTutorialCurrentCommand = {};

function setHomeTutorialAllowedTools() {}

function postHomeTutorialAction(action, payload = {}) {
  if (!isHomeTutorialMode) return;
  window.parent?.postMessage({ type: "tomc-home-tutorial-action", action, payload }, window.location.origin);
}

function applyHomeTutorialStep(command = {}) {
  if (!isHomeTutorialMode) return;
  homeTutorialCurrentCommand = { ...command };
  setSaveStatus("Tutorial unavailable in self-host build");
  hideBoardLoaderSoon();
}

function initHomeTutorialBridge() {
  if (!isHomeTutorialMode) return;
  window.parent?.postMessage({ type: "tomc-home-tutorial-unavailable" }, window.location.origin);
}

async function loadInitialBoard() {
  showBoardLoader();
  projectAvailabilityState.beginLoading();
  if (isHomeTutorialMode) {
    projectAvailabilityState.setProjectApiAvailable(false);
    applyHomeTutorialStep({ stage: "empty", tools: [] });
    projectAvailabilityState.finishLoading();
    window.parent?.postMessage({ type: "tomc-home-tutorial-ready" }, window.location.origin);
    return;
  }
  try {
    await loadProjectList();
    return;
  } catch {
    if (shareIdFromUrl()) {
      projectAvailabilityState.setProjectApiAvailable(true);
      setBoardReadOnly(true);
      initialSource = "---\ntomc: 0.1\nkind: board\ntitle: \"Main board\"\ncreatedWith: TOMC\nsourceEncoding: utf-8\nboard: 0.1\nassets: ./assets\norigin: center\n---\n\n:::origin #center at(0,0)\n:::\n";
      projectSaveState.markSaved(initialSource, 0);
      setSourceValue(initialSource, { history: false });
      setSaveStatus("Link unavailable");
      render();
      return;
    }
    projectAvailabilityState.setProjectApiAvailable(false);
    const localDraft = localStorage.getItem("board-markdown-draft");
    if (localDraft) {
      initialSource = localDraft;
    } else {
      const examplePaths = ["./example.tomc"];
      for (const examplePath of examplePaths) {
        try {
          const response = await fetch(examplePath, { cache: "no-store" });
          if (response.ok) {
            initialSource = await response.text();
            break;
          }
        } catch {
          // Try the next packaged example before falling back to the inline sample.
        }
      }
      if (!initialSource) initialSource = sampleSource;
    }
    setSaveStatus("Local");
  } finally {
    projectAvailabilityState.finishLoading();
    if (projectApiIsAvailable()) hideBoardLoaderSoon();
  }
  projectSaveState.markSaved(initialSource, 0);
  setSourceValue(initialSource, { history: false });
  render();
  hideBoardLoaderSoon();
}

function markStartupReady() {
  window.TOMC_APP_READY = true;
  if (window.TOMC_STARTUP_TRACE) window.TOMC_STARTUP_TRACE.phase = "ready";
  document.documentElement.removeAttribute("data-startup-hung");
  document.documentElement.removeAttribute("data-startup-fatal");
}

function markStartupFailed(error) {
  window.TOMC_APP_READY = false;
  if (window.TOMC_STARTUP_TRACE) window.TOMC_STARTUP_TRACE.phase = "failed";
  document.documentElement.dataset.startupFatal = "true";
  reportClientError({
    kind: "startup",
    message: error?.message || "Startup failed",
    stack: error?.stack || "",
    source: "loadInitialBoard",
  });
}

updateIdentityButton();
renderAvatarChoices();
syncFormulaLinkButton();
updateToolButtons();
syncTimerPinUi();
if (facilitationTimerState.isPinned() && el.timerPanel) el.timerPanel.hidden = false;
applyBoardTheme(storedBoardTheme(), { persist: false });
initLogoLottie();
initMobileBoardPlaceholder();
showEmptyInspector();
window.addEventListener("beforeunload", () => {
  releaseActiveLock();
  if (currentProjectId) {
    navigator.sendBeacon?.(
      "/api/realtime/leave",
      new Blob([JSON.stringify(realtimeRequestBody({ projectId: currentProjectId, clientId: client.id }))], { type: "application/json" }),
    );
  }
});
installClientErrorLogging();
initHomeTutorialBridge();

loadInitialBoard()
  .then(() => {
    markStartupReady();
    refreshUploadQuota({ silent: true });
  })
  .catch((error) => {
    markStartupFailed(error);
    throw error;
  })
  .finally(() => {
    schedulePostReadyLazyPreloads();
    scheduleStartupAssetLoadReport();
  });
