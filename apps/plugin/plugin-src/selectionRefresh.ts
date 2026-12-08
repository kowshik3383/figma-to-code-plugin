import { run } from "backend";
import type { PluginSettings } from "types";

export function createSelectionRefresh(
  getSettings: () => PluginSettings,
  canRefresh: () => boolean,
) {
  let isLoading = false;
  let revision = 0;
  let completedRevision = 0;
  let observedLayerIds = new Set<string>();

  async function refreshSelection() {
    if (isLoading || !canRefresh() || revision === completedRevision) return;

    isLoading = true;
    const roots = [...figma.currentPage.selection];
    const seen = new Set<string>();
    const stack = [...roots];
    while (stack.length && seen.size < 4000) {
      const layer = stack.pop()!;
      if (seen.has(layer.id)) continue;
      seen.add(layer.id);
      if ("children" in layer)
        for (const child of layer.children) stack.push(child);
    }
    for (const root of roots) {
      for (
        let node = root.parent;
        node && node.type !== "PAGE";
        node = node.parent
      )
        seen.add(node.id);
    }
    observedLayerIds = seen;

    const current = revision;
    const isCurrent = () => current === revision;
    try {
      await run({ ...getSettings() }, isCurrent);
    } catch (error) {
      if (isCurrent()) {
        figma.ui.postMessage({
          type: "error",
          error: error instanceof Error ? error.message : String(error),
        });
      }
    } finally {
      completedRevision = current;
      isLoading = false;
      void refreshSelection();
    }
  }

  function queueSelectionRefresh() {
    revision += 1;
    void refreshSelection();
  }

  function listen() {
    figma.on("selectionchange", queueSelectionRefresh);
    figma.on("currentpagechange", queueSelectionRefresh);
    // Current-page node events avoid loading unrelated pages solely to refresh the preview.
    let observedPage = figma.currentPage;
    const onEdit = ({ nodeChanges }: NodeChangeEvent) => {
      const selected = new Set(figma.currentPage.selection.map(({ id }) => id));
      if (!selected.size) return;
      const affectsSelection = nodeChanges.some(({ node }) => {
        if (observedLayerIds.has(node.id)) return true;
        if (node.removed) return false;
        for (
          let current: BaseNode | null = node;
          current;
          current = current.parent
        ) {
          if (selected.has(current.id)) return true;
        }
        return false;
      });
      if (affectsSelection) queueSelectionRefresh();
    };
    observedPage.on("nodechange", onEdit);
    figma.on("currentpagechange", () => {
      observedPage.off("nodechange", onEdit);
      observedPage = figma.currentPage;
      observedPage.on("nodechange", onEdit);
    });
  }

  return {
    listen,
    refresh: refreshSelection,
    queue: queueSelectionRefresh,
    get isLoading() {
      return isLoading;
    },
  };
}
