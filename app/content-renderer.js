(function initContentRendererModule(root, factory) {
  const moduleValue = factory(root);
  if (typeof module !== "undefined" && module.exports) module.exports = moduleValue;
  root.TOMCContentRenderer = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createContentRendererModule(root) {
  function defaultEscapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function defaultEscapeAttr(value) {
    return defaultEscapeHtml(value).replace(/'/g, "&#39;");
  }

  function defaultSafeLinkUrl(value) {
    const text = String(value || "").trim();
    if (!text) return "";
    const url = /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(text) ? text : `https://${text}`;
    return /^(javascript|data|vbscript):/i.test(url) ? "" : url;
  }

  function createContentRenderer(options = {}) {
    const contentMath = options.contentMath || root.TOMCContentMath || null;
    const rangeValueState = options.rangeValueState || root.TOMCRangeValueState || null;
    const boardLinkState = options.boardLinkState || root.TOMCBoardLinkState || null;
    const boardLinkCatalog = typeof options.boardLinkCatalog === "function" ? options.boardLinkCatalog : () => ({});
    const escapeHtml = options.escapeHtml || defaultEscapeHtml;
    const escapeAttr = options.escapeAttr || ((value) => escapeHtml(value).replace(/'/g, "&#39;"));
    const safeLinkUrl = options.safeLinkUrl || defaultSafeLinkUrl;
    const showTaskActions = options.taskActions !== false;

    function parseTaskMarkdownLine(line) {
      const match = String(line || "").trim().match(/^(?:[-*]\s*)?\[( |x|X|~|-)?\]\s*(.*)$/);
      if (!match) return null;
      const marker = String(match[1] || " ").toLowerCase();
      const state = marker === "x" ? "done" : marker === "~" || marker === "-" ? "partial" : "open";
      return { state, text: match[2] || "" };
    }

    function taskStateMarker(state) {
      if (state === "done") return "x";
      if (state === "partial") return "~";
      return " ";
    }

    function taskItemHtml(task, tag = "li", index = null) {
      const state = task?.state || "open";
      const text = inlineMarkdown(escapeHtml(task?.text || ""));
      const indexAttr = index === null ? "" : ` data-task-index="${escapeAttr(index)}"`;
      const ariaChecked = state === "partial" ? "mixed" : state === "done" ? "true" : "false";
      const actions = showTaskActions
        ? `<span class="task-actions"><button class="task-action" type="button" data-task-action="add-after" title="Add task below" aria-label="Add task below">+</button><button class="task-action" type="button" data-task-action="remove" title="Remove task" aria-label="Remove task">x</button></span>`
        : "";
      return `<${tag} class="task-item" data-task-state="${escapeAttr(state)}"${indexAttr}><span class="task-box" role="checkbox" tabindex="0" aria-checked="${ariaChecked}" aria-label="Toggle checklist item"></span><span class="task-text" tabindex="0" aria-label="Edit task text">${text}</span>${actions}</${tag}>`;
    }

    function displayMarkdownToHtml(value) {
      const task = parseTaskMarkdownLine(value);
      if (task) return taskItemHtml(task, "span");
      return inlineMarkdown(escapeHtml(value));
    }

    function markdownToHtml(markdown) {
      const html = [];
      const paragraph = [];
      const list = [];
      const quote = [];
      let listType = "ul";
      let mathBlock = null;
      let taskIndex = 0;

      const flushParagraph = () => {
        if (!paragraph.length) return;
        html.push(`<p>${inlineMarkdown(escapeHtml(paragraph.join(" ")))}</p>`);
        paragraph.length = 0;
      };

      const flushList = () => {
        if (!list.length) return;
        const hasTasks = list.some((item) => item.task);
        const items = list
          .map((item) => item.task
            ? taskItemHtml(item.task, "li", item.taskIndex)
            : `<li>${inlineMarkdown(escapeHtml(item.text || ""))}</li>`)
          .join("");
        html.push(`<${listType}${hasTasks ? ` class="task-list"` : ""}>${items}</${listType}>`);
        list.length = 0;
        listType = "ul";
      };

      const flushQuote = () => {
        if (!quote.length) return;
        const lines = quote.map((line) => inlineMarkdown(escapeHtml(line || ""))).join("<br>");
        html.push(`<blockquote>${lines}</blockquote>`);
        quote.length = 0;
      };

      String(markdown || "").split("\n").forEach((line) => {
        const trimmed = line.trim();
        if (mathBlock) {
          if (trimmed === "$$") {
            html.push(mathBlockHtml(mathBlock.join("\n")));
            mathBlock = null;
            return;
          }
          if (trimmed.endsWith("$$") && trimmed.length > 2) {
            mathBlock.push(line.replace(/\s*\$\$\s*$/, ""));
            html.push(mathBlockHtml(mathBlock.join("\n")));
            mathBlock = null;
            return;
          }
          mathBlock.push(line);
          return;
        }

        if (!trimmed) {
          flushParagraph();
          flushList();
          flushQuote();
          return;
        }

        if (trimmed.startsWith("$$")) {
          flushParagraph();
          flushList();
          flushQuote();
          const inline = trimmed.slice(2).trim();
          if (inline.endsWith("$$") && inline.length > 2) {
            html.push(mathBlockHtml(inline.slice(0, -2).trim()));
          } else {
            mathBlock = inline ? [inline] : [];
          }
          return;
        }

        const heading = trimmed.match(/^(#{1,6})\s+(.*)$/);
        if (heading) {
          flushParagraph();
          flushList();
          flushQuote();
          const level = heading[1].length;
          html.push(`<h${level}>${inlineMarkdown(escapeHtml(heading[2] || ""))}</h${level}>`);
          return;
        }

        const quoteLine = trimmed.match(/^>\s?(.*)$/);
        if (quoteLine) {
          flushParagraph();
          flushList();
          quote.push(quoteLine[1] || "");
          return;
        }

        const task = parseTaskMarkdownLine(trimmed);
        if (task) {
          flushParagraph();
          flushQuote();
          if (list.length && listType !== "ul") flushList();
          listType = "ul";
          list.push({ task, taskIndex: taskIndex++ });
          return;
        }

        if (/^[-*]\s+/.test(trimmed)) {
          flushParagraph();
          flushQuote();
          if (list.length && listType !== "ul") flushList();
          listType = "ul";
          list.push({ text: trimmed.replace(/^[-*]\s+/, "") });
          return;
        }

        if (/^\d+[.)]\s+/.test(trimmed)) {
          flushParagraph();
          flushQuote();
          if (list.length && listType !== "ol") flushList();
          listType = "ol";
          list.push({ text: trimmed.replace(/^\d+[.)]\s+/, "") });
          return;
        }

        flushList();
        flushQuote();
        paragraph.push(trimmed);
      });

      flushParagraph();
      flushList();
      flushQuote();
      if (mathBlock) html.push(`<p>${inlineMarkdown(escapeHtml(`$$ ${mathBlock.join(" ")}`))}</p>`);
      return html.join("");
    }

    function mathBlockHtml(latex) {
      return contentMath?.renderBlock?.(latex) || `<div class="math-block" data-latex="${escapeAttr(latex)}">${escapeHtml(latex)}</div>`;
    }

    function textMarkdownToHtml(markdown) {
      const content = String(markdown || "Text").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
      return content
        .split("\n")
        .map((line) => `<div class="text-line">${line ? inlineMarkdown(escapeHtml(line)) : "<br>"}</div>`)
        .join("");
    }

    function textElementToMarkdown(rootElement) {
      const lines = [...(rootElement?.querySelectorAll?.(".text-line") || [])];
      const text = lines.length
        ? lines.map((line) => inlineHtmlToMarkdown(line).replace(/\n/g, "")).join("\n")
        : inlineHtmlToMarkdown(rootElement || { childNodes: [] });
      return text
        .replace(/\r\n/g, "\n")
        .replace(/\r/g, "\n")
        .replace(/\u00a0/g, " ")
        .trimEnd();
    }

    function htmlToMarkdown(rootElement) {
      return [...(rootElement?.childNodes || [])]
        .map((node) => nodeToMarkdown(node))
        .filter((line) => line.trim())
        .join("\n\n");
    }

    function nodeToMarkdown(node) {
      if (node.nodeType === 3) return node.textContent.trim();
      if (node.nodeType !== 1) return "";

      const tag = String(node.tagName || "").toLowerCase();
      if (node.classList?.contains("math-block")) return contentMath?.htmlElementToMarkdown?.(node, true) || `$$\n${String(node.textContent || "").trim()}\n$$`;
      if (/^h[1-6]$/.test(tag)) return `${"#".repeat(Number(tag.slice(1)))} ${inlineHtmlToMarkdown(node)}`;
      if (node.classList?.contains("task-item")) return taskElementToMarkdown(node);
      if (tag === "ul") {
        return [...(node.children || [])].map((child) => child.classList?.contains("task-item")
          ? taskElementToMarkdown(child, true)
          : `- ${inlineHtmlToMarkdown(child)}`).join("\n");
      }
      if (tag === "ol") {
        return [...(node.children || [])].map((child, index) => `${index + 1}. ${inlineHtmlToMarkdown(child)}`).join("\n");
      }
      if (tag === "blockquote") {
        return inlineHtmlToMarkdown(node)
          .split("\n")
          .map((line) => `> ${line}`)
          .join("\n");
      }
      if (tag === "div" || tag === "p") return inlineHtmlToMarkdown(node);
      if (tag === "br") return "\n";
      return inlineHtmlToMarkdown(node);
    }

    function taskElementToMarkdown(element, listPrefix = false) {
      const state = element.dataset?.taskState || "open";
      const textElement = element.querySelector?.(".task-text") || element;
      const text = inlineHtmlToMarkdown(textElement);
      return `${listPrefix ? "- " : ""}[${taskStateMarker(state)}] ${text}`.trimEnd();
    }

    function inlineHtmlToMarkdown(rootElement) {
      return [...(rootElement?.childNodes || [])]
        .map((node) => {
          if (node.nodeType === 3) return node.textContent;
          if (node.nodeType !== 1) return "";
          const tag = String(node.tagName || "").toLowerCase();
          if (node.classList?.contains("inline-assign-chip")) {
            return `@{${String(node.textContent || "").replace(/^@/, "").trim()}}`;
          }
          if (node.classList?.contains("inline-range-value")) {
            return node.getAttribute?.("data-range-token") || String(node.textContent || "").trim();
          }
          if (node.classList?.contains("board-link")) {
            const target = boardLinkState?.normalizeBoardLinkTarget?.(node.getAttribute?.("data-board-link-target") || "");
            return target ? boardLinkState.boardLinkToken(target) : String(node.textContent || "").trim();
          }
          if (node.classList?.contains("math-inline")) {
            return contentMath?.htmlElementToMarkdown?.(node, false) || `\\(${String(node.textContent || "").trim()}\\)`;
          }
          const text = inlineHtmlToMarkdown(node);
          if (tag === "a") {
            const href = safeLinkUrl(node.getAttribute?.("href") || "");
            return href ? `[${text || href}](${href})` : text;
          }
          if (tag === "strong" || tag === "b") return `**${text}**`;
          if (tag === "em" || tag === "i") return `*${text}*`;
          if (tag === "code") return `\`${text}\``;
          if (tag === "br") return "\n";
          return text;
        })
        .join("")
        .replace(/\u00a0/g, " ")
        .trim();
    }

    function inlineMarkdown(text) {
      const protectedInline = [];
      const protect = (html) => {
        const token = `\uE100${protectedInline.length}\uE101`;
        protectedInline.push(html);
        return token;
      };
      const restore = (value) => value.replace(/\uE100(\d+)\uE101/g, (_match, index) => protectedInline[Number(index)] || "");
      const boardCatalog = boardLinkCatalog() || {};
      const boardLinkedText = boardLinkState?.renderBoardLinksInlineHtml
        ? boardLinkState.renderBoardLinksInlineHtml(String(text || ""), {
          projects: boardCatalog.projects || [],
          folders: boardCatalog.folders || [],
          escapeHtml,
          escapeAttr,
          sourceEscaped: true,
        })
        : String(text || "");
      const protectedBoardLinkedText = String(boardLinkedText).replace(
        /<(a|span)\b(?=[^>]*\bclass="[^"]*\bboard-link\b)[^>]*>[\s\S]*?<\/\1>/g,
        (match) => protect(match),
      );
      const rendered = protectedBoardLinkedText
        .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_match, label, url) => {
          const href = safeLinkUrl(String(url || "").replace(/&amp;/g, "&"));
          const html = href
            ? `<a href="${escapeAttr(href)}" target="_blank" rel="noopener noreferrer">${label}</a>`
            : label;
          return protect(html);
        })
        .replace(/`([^`]+)`/g, (_match, code) => protect(`<code>${code}</code>`))
        .replace(/\[\s*[-+]?\d+(?:[.,]\d+)?\s*;\s*[-+]?\d+(?:[.,]\d+)?\s*(?:\|\s*[-+]?\d+(?:[.,]\d+)?)?\s*(?:=\s*[-+]?\d+(?:[.,]\d+)?)?\s*\]/g, (match) => {
          const token = rangeValueState?.parseRangeToken?.(match);
          if (!token?.ok) return match;
          const value = rangeValueState.formatDisplayValue?.(token) || match;
          return protect(`<span class="inline-range-value" data-range-token="${escapeAttr(rangeValueState.formatRangeToken(token))}" title="${escapeAttr(rangeValueState.rangeSummary?.(token) || match)}">${escapeHtml(value)}</span>`);
        })
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
        .replace(/@\{([^}\n]{1,80})\}/g, (_match, assignee) => {
          const name = String(assignee || "").trim();
          return name ? `<span class="inline-assign-chip" data-assignee="${escapeAttr(name)}">@${escapeHtml(name)}</span>` : "";
        });
      return restore(contentMath?.renderInlineEscapedText?.(rendered) || rendered);
    }

    return {
      parseTaskMarkdownLine,
      taskStateMarker,
      taskItemHtml,
      displayMarkdownToHtml,
      markdownToHtml,
      mathBlockHtml,
      textMarkdownToHtml,
      textElementToMarkdown,
      htmlToMarkdown,
      nodeToMarkdown,
      taskElementToMarkdown,
      inlineHtmlToMarkdown,
      inlineMarkdown,
    };
  }

  const defaultRenderer = createContentRenderer();
  return {
    createContentRenderer,
    defaultEscapeHtml,
    defaultEscapeAttr,
    defaultSafeLinkUrl,
    parseTaskMarkdownLine: (...args) => defaultRenderer.parseTaskMarkdownLine(...args),
    taskStateMarker: (...args) => defaultRenderer.taskStateMarker(...args),
    taskItemHtml: (...args) => defaultRenderer.taskItemHtml(...args),
    displayMarkdownToHtml: (...args) => defaultRenderer.displayMarkdownToHtml(...args),
    markdownToHtml: (...args) => defaultRenderer.markdownToHtml(...args),
    mathBlockHtml: (...args) => defaultRenderer.mathBlockHtml(...args),
    textMarkdownToHtml: (...args) => defaultRenderer.textMarkdownToHtml(...args),
    textElementToMarkdown: (...args) => defaultRenderer.textElementToMarkdown(...args),
    htmlToMarkdown: (...args) => defaultRenderer.htmlToMarkdown(...args),
    nodeToMarkdown: (...args) => defaultRenderer.nodeToMarkdown(...args),
    taskElementToMarkdown: (...args) => defaultRenderer.taskElementToMarkdown(...args),
    inlineHtmlToMarkdown: (...args) => defaultRenderer.inlineHtmlToMarkdown(...args),
    inlineMarkdown: (...args) => defaultRenderer.inlineMarkdown(...args),
  };
});
