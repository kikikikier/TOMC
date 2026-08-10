(function initTomcVisualizationRenderer(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TomcVisualizationRenderer = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createTomcVisualizationRenderer() {
  const VIZ_PALETTE = [
    "#AECBE6",
    "#B7D59B",
    "#E79A89",
    "#C7ACE6",
    "#E8B1C6",
    "#D8DAD6",
    "#B8DAD6",
    "#8EC7E8",
    "#A6DCD2",
    "#9DB8E8",
    "#D1B7E8",
    "#E8AFC8",
    "#EAA889",
    "#C9D98A",
    "#91C9A7",
    "#8FCBC7",
    "#A7B6D8",
    "#D0A6D8",
    "#E5B59D",
    "#B7C7A6",
    "#A9D4EB",
    "#C2B7EA",
    "#E6C2A8",
    "#91B7D9",
    "#AAD1B5",
    "#D9A8B9",
    "#BFC6D1",
    "#8AA9C8",
    "#A0C08A",
    "#D98F80",
  ];

  const SVG_W = 640;
  const SVG_H = 360;
  const PLOT = { x: 54, y: 54, width: 532, height: 236 };

  function parseVisualizationNode(node = {}) {
    const kind = normalizeKind(node.kind || (node.type === "chart" ? "chart" : node.type === "viz" ? "chart" : node.type));
    const mode = kind === "chart" ? normalizeMode(node.mode || "bar") : "";
    const table = parseDelimitedTable(node.content || "");
    const colorOverrides = parseColorOverrides(node.colors || node.palette || "");
    const title = String(node.title || defaultTitle(kind, mode));
    const spec = {
      id: node.id || "",
      kind,
      mode,
      title,
      headers: table.headers,
      rawRows: table.rows,
      rows: [],
      series: [],
      values: [],
      expression: "",
      expressionError: "",
      domain: parseNumberPair(node.domain, [-10, 10]),
      range: parseNumberPair(node.range, null),
      samples: [],
      links: [],
      items: [],
      bins: Math.max(2, Math.min(40, Number(node.bins || 8) || 8)),
      colorOverrides,
    };

    if (kind === "chart" && mode === "function") {
      return fillFunctionSpec(spec, node);
    }
    if (kind === "chart" && mode === "histogram") {
      spec.values = numericValuesFromRows(table.rows);
      return spec;
    }
    if (kind === "chart") {
      return fillChartSpec(spec, table.rows, table.headers);
    }
    if (kind === "waterfall") {
      spec.rows = table.rows.map((row, index) => rowToLabelValue(row, index)).filter((row) => row && Number.isFinite(row.value));
      return spec;
    }
    if (kind === "sankey") {
      spec.links = table.rows.map((row, index) => rowToSankeyLink(row, index)).filter((row) => row && Number.isFinite(row.value));
      return spec;
    }
    if (kind === "treemap") {
      spec.items = table.rows.map((row, index) => rowToTreemapItem(row, index)).filter((row) => row && row.value > 0);
      return spec;
    }
    return spec;
  }

  function renderVisualizationHtml(node = {}, options = {}) {
    const spec = parseVisualizationNode(node);
    const body = renderVisualizationSvg(spec, options);
    const legend = renderLegend(spec);
    return `<div class="viz-card" data-viz-kind="${escapeAttr(spec.kind)}" data-viz-mode="${escapeAttr(spec.mode)}">
      <div class="viz-title">${escapeHtml(spec.title)}</div>
      ${body}
      ${legend}
    </div>`;
  }

  function renderVisualizationSvg(spec, options = {}) {
    if (spec.kind === "chart" && spec.mode === "function") return renderFunctionGraph(spec, options);
    if (spec.kind === "chart" && spec.mode === "line") return renderLineChart(spec, options);
    if (spec.kind === "chart" && spec.mode === "histogram") return renderHistogram(spec, options);
    if (spec.kind === "waterfall") return renderWaterfall(spec, options);
    if (spec.kind === "sankey") return renderSankey(spec, options);
    if (spec.kind === "treemap") return renderTreemap(spec, options);
    return renderBarChart(spec, options);
  }

  function fillChartSpec(spec, rows, headers) {
    const numericIndexes = [];
    const labelIndex = 0;
    const usableHeaders = headers.length ? headers : rows[0]?.map((_cell, index) => (index === 0 ? "Label" : `Series ${index}`)) || [];
    rows.forEach((row) => {
      row.forEach((cell, index) => {
        if (index !== labelIndex && parseNumber(cell) !== null && !numericIndexes.includes(index)) numericIndexes.push(index);
      });
    });
    const indexes = numericIndexes.length ? numericIndexes : [1];
    spec.series = indexes.map((index, seriesIndex) => ({
      key: slug(usableHeaders[index] || `series-${seriesIndex + 1}`),
      label: usableHeaders[index] || `Series ${seriesIndex + 1}`,
      col: index,
    }));
    spec.rows = rows
      .map((row, index) => {
        const label = String(row[labelIndex] || `Item ${index + 1}`).trim();
        const values = indexes.map((col) => parseNumber(row[col]) ?? 0);
        return { label, key: uniqueKey(slug(label || `item-${index + 1}`), index), values };
      })
      .filter((row) => row.values.some((value) => Number.isFinite(value)));
    return spec;
  }

  function renderBarChart(spec, options = {}) {
    if (!spec.rows.length) return renderEmptySvg("No chart data");
    const max = Math.max(1, ...spec.rows.flatMap((row) => row.values));
    const seriesCount = Math.max(1, spec.series.length);
    const groupWidth = PLOT.width / Math.max(1, spec.rows.length);
    const barWidth = Math.max(8, Math.min(34, groupWidth / (seriesCount + 1.35)));
    let svg = svgScaffoldStart(spec);
    svg += axisAndGrid(max, 0);
    spec.rows.forEach((row, rowIndex) => {
      const groupX = PLOT.x + groupWidth * rowIndex;
      row.values.forEach((value, seriesIndex) => {
        const height = Math.max(1, (value / max) * PLOT.height);
        const x = groupX + (groupWidth - barWidth * seriesCount) / 2 + barWidth * seriesIndex;
        const y = PLOT.y + PLOT.height - height;
        const key = row.key;
        const color = partColor(spec, key, rowIndex + seriesIndex);
        svg += partRect({
          key,
          label: `${row.label}: ${formatNumber(value)}`,
          x,
          y,
          width: barWidth * 0.84,
          height,
          color,
          className: "viz-bar",
          selected: options.selectedPartKey === key,
        });
      });
      if (rowIndex % Math.ceil(spec.rows.length / 8 || 1) === 0) {
        svg += axisLabel(PLOT.x + groupWidth * rowIndex + groupWidth / 2, PLOT.y + PLOT.height + 24, row.label);
      }
    });
    svg += `</svg>`;
    return svg;
  }

  function renderLineChart(spec, options = {}) {
    if (!spec.rows.length || !spec.series.length) return renderEmptySvg("No line data");
    const values = spec.rows.flatMap((row) => row.values);
    const min = Math.min(0, ...values);
    const max = Math.max(1, ...values);
    let svg = svgScaffoldStart(spec);
    svg += axisAndGrid(max, min);
    const count = Math.max(1, spec.rows.length - 1);
    spec.series.forEach((series, seriesIndex) => {
      const points = spec.rows.map((row, rowIndex) => {
        const value = row.values[seriesIndex] || 0;
        return [
          PLOT.x + (PLOT.width * rowIndex) / count,
          valueToY(value, min, max),
          value,
        ];
      });
      const key = series.key;
      const color = partColor(spec, key, seriesIndex);
      const d = points.map((point, index) => `${index ? "L" : "M"} ${round(point[0])} ${round(point[1])}`).join(" ");
      svg += `<path class="viz-part viz-line-path${options.selectedPartKey === key ? " selected" : ""}" data-viz-part="${escapeAttr(key)}" data-viz-label="${escapeAttr(series.label)}" d="${d}" fill="none" stroke="${escapeAttr(color)}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"></path>`;
      points.forEach((point) => {
        svg += `<circle class="viz-part viz-line-point" data-viz-part="${escapeAttr(key)}" data-viz-label="${escapeAttr(`${series.label}: ${formatNumber(point[2])}`)}" cx="${round(point[0])}" cy="${round(point[1])}" r="5.5" fill="${escapeAttr(color)}"></circle>`;
      });
    });
    spec.rows.forEach((row, rowIndex) => {
      if (rowIndex % Math.ceil(spec.rows.length / 6 || 1) === 0) {
        svg += axisLabel(PLOT.x + (PLOT.width * rowIndex) / Math.max(1, spec.rows.length - 1), PLOT.y + PLOT.height + 24, row.label);
      }
    });
    svg += `</svg>`;
    return svg;
  }

  function renderHistogram(spec, options = {}) {
    if (!spec.values.length) return renderEmptySvg("No histogram data");
    const min = Math.min(...spec.values);
    const max = Math.max(...spec.values);
    const bins = histogramBins(spec.values, spec.bins, min, max);
    const maxCount = Math.max(1, ...bins.map((bin) => bin.count));
    const barWidth = PLOT.width / bins.length;
    let svg = svgScaffoldStart({ ...spec, title: spec.title || "Histogram" });
    svg += axisAndGrid(maxCount, 0);
    bins.forEach((bin, index) => {
      const key = `bin-${index + 1}`;
      const height = Math.max(1, (bin.count / maxCount) * PLOT.height);
      const x = PLOT.x + index * barWidth + 4;
      const y = PLOT.y + PLOT.height - height;
      svg += partRect({
        key,
        label: `${formatNumber(bin.start)}-${formatNumber(bin.end)}: ${bin.count}`,
        x,
        y,
        width: Math.max(5, barWidth - 8),
        height,
        color: partColor(spec, key, index),
        className: "viz-histogram-bin",
        selected: options.selectedPartKey === key,
      });
    });
    svg += `</svg>`;
    return svg;
  }

  function fillFunctionSpec(spec, node = {}) {
    const raw = String(node.expr || node.expression || firstContentLine(node.content) || "y=x").trim();
    spec.expression = normalizeFunctionExpression(raw);
    const compiled = compileFunctionExpression(spec.expression);
    if (!compiled) {
      spec.expressionError = "Invalid expression";
      return spec;
    }
    spec.samples = sampleFunction(compiled, spec.domain[0], spec.domain[1], 121);
    if (!spec.range) spec.range = autoFunctionRange(spec.samples);
    return spec;
  }

  function renderFunctionGraph(spec, options = {}) {
    if (spec.expressionError) return renderEmptySvg(spec.expressionError);
    if (!spec.samples.length) return renderEmptySvg("No function data");
    const minX = spec.domain[0];
    const maxX = spec.domain[1];
    const minY = spec.range[0];
    const maxY = spec.range[1];
    let svg = svgScaffoldStart(spec);
    svg += functionGrid(minX, maxX, minY, maxY);
    const points = spec.samples
      .filter((sample) => Number.isFinite(sample.y) && sample.y >= minY && sample.y <= maxY)
      .map((sample) => ({
        ...sample,
        px: xToPlot(sample.x, minX, maxX),
        py: yToPlot(sample.y, minY, maxY),
      }));
    const d = points.map((point, index) => `${index ? "L" : "M"} ${round(point.px)} ${round(point.py)}`).join(" ");
    const key = "function";
    const color = partColor(spec, key, 0);
    svg += `<path class="viz-part viz-function-path${options.selectedPartKey === key ? " selected" : ""}" data-viz-part="${escapeAttr(key)}" data-viz-label="${escapeAttr(spec.expression)}" d="${d}" fill="none" stroke="${escapeAttr(color)}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"></path>`;
    const stride = Math.max(1, Math.floor(points.length / 28));
    points.forEach((point, index) => {
      if (index % stride !== 0 && index !== points.length - 1) return;
      const label = `x=${formatNumber(point.x)}, y=${formatNumber(point.y)}`;
      svg += `<circle class="viz-part viz-function-sample" data-viz-part="${escapeAttr(key)}" data-viz-label="${escapeAttr(label)}" cx="${round(point.px)}" cy="${round(point.py)}" r="7" fill="${escapeAttr(color)}" fill-opacity="0.08" stroke="${escapeAttr(color)}" stroke-opacity="0.18"><title>${escapeHtml(label)}</title></circle>`;
    });
    svg += `</svg>`;
    return svg;
  }

  function renderWaterfall(spec, options = {}) {
    if (!spec.rows.length) return renderEmptySvg("No waterfall data");
    let running = 0;
    const steps = spec.rows.map((row) => {
      const start = running;
      running += row.value;
      return { ...row, start, end: running };
    });
    const min = Math.min(0, ...steps.flatMap((step) => [step.start, step.end]));
    const max = Math.max(1, ...steps.flatMap((step) => [step.start, step.end]));
    const groupWidth = PLOT.width / Math.max(1, steps.length);
    let svg = svgScaffoldStart(spec);
    svg += axisAndGrid(max, min);
    steps.forEach((step, index) => {
      const y1 = valueToY(step.start, min, max);
      const y2 = valueToY(step.end, min, max);
      const y = Math.min(y1, y2);
      const height = Math.max(2, Math.abs(y2 - y1));
      const x = PLOT.x + groupWidth * index + groupWidth * 0.18;
      const key = step.key;
      const color = spec.colorOverrides[key] || (step.value < 0 ? "#E79A89" : step.value > 0 ? "#B7D59B" : "#D8DAD6");
      svg += partRect({
        key,
        label: `${step.label}: ${formatNumber(step.value)}`,
        x,
        y,
        width: groupWidth * 0.56,
        height,
        color,
        className: "viz-waterfall-bar",
        selected: options.selectedPartKey === key,
      });
      if (index < steps.length - 1) {
        const connectorY = valueToY(step.end, min, max);
        svg += `<path class="viz-waterfall-connector" d="M ${round(x + groupWidth * 0.56)} ${round(connectorY)} L ${round(x + groupWidth)} ${round(connectorY)}"></path>`;
      }
      const valueLabelY = clamp(step.value >= 0 ? y - 8 : y + height + 15, PLOT.y + 12, PLOT.y + PLOT.height - 4);
      svg += text(x + groupWidth * 0.28, valueLabelY, formatSignedNumber(step.value), "viz-value-label", "middle");
      svg += axisLabel(PLOT.x + groupWidth * index + groupWidth / 2, PLOT.y + PLOT.height + 24, step.label);
    });
    svg += `</svg>`;
    return svg;
  }

  function renderSankey(spec, options = {}) {
    if (!spec.links.length) return renderEmptySvg("No flow data");
    const layout = sankeyLayout(spec.links);
    let svg = svgScaffoldStart(spec, { axes: false });
    layout.links.forEach((link) => {
      const color = partColor(spec, link.source.key, link.index);
      const width = Math.max(3, link.width);
      const d = `M ${round(link.x1)} ${round(link.y1)} C ${round((link.x1 + link.x2) / 2)} ${round(link.y1)}, ${round((link.x1 + link.x2) / 2)} ${round(link.y2)}, ${round(link.x2)} ${round(link.y2)}`;
      svg += `<path class="viz-part viz-sankey-link${options.selectedPartKey === link.key ? " selected" : ""}" data-viz-part="${escapeAttr(link.key)}" data-viz-label="${escapeAttr(`${link.source.label} -> ${link.target.label}: ${formatNumber(link.value)}`)}" d="${d}" fill="none" stroke="${escapeAttr(color)}" stroke-width="${round(width)}" stroke-opacity="0.42" stroke-linecap="round"></path>`;
    });
    layout.nodes.forEach((node, index) => {
      const color = partColor(spec, node.key, index);
      svg += partRect({
        key: node.key,
        label: `${node.label}: ${formatNumber(node.value)}`,
        x: node.x,
        y: node.y,
        width: node.width,
        height: node.height,
        color,
        className: "viz-sankey-node",
        selected: options.selectedPartKey === node.key,
        rx: 6,
      });
      svg += text(node.x + node.width + 10, node.y + node.height / 2 + 4, node.label, "viz-sankey-label", "start");
    });
    svg += `</svg>`;
    return svg;
  }

  function renderTreemap(spec, options = {}) {
    if (!spec.items.length) return renderEmptySvg("No treemap data");
    const rects = binaryTreemap(spec.items, 28, 56, SVG_W - 56, SVG_H - 92);
    let svg = svgScaffoldStart(spec, { axes: false });
    rects.forEach((rect, index) => {
      const color = partColor(spec, rect.item.key, index);
      svg += partRect({
        key: rect.item.key,
        label: `${rect.item.label}: ${formatNumber(rect.item.value)}`,
        x: rect.x,
        y: rect.y,
        width: Math.max(1, rect.width - 4),
        height: Math.max(1, rect.height - 4),
        color,
        className: "viz-treemap-tile",
        selected: options.selectedPartKey === rect.item.key,
        rx: 5,
      });
      if (rect.width > 92 && rect.height > 58) {
        svg += text(rect.x + rect.width / 2, rect.y + rect.height / 2 - 4, rect.item.label, "viz-treemap-label", "middle");
        svg += text(rect.x + rect.width / 2, rect.y + rect.height / 2 + 17, formatNumber(rect.item.value), "viz-treemap-value", "middle");
      }
    });
    svg += `</svg>`;
    return svg;
  }

  function renderLegend(spec) {
    const items = legendItems(spec).slice(0, 10);
    if (!items.length) return "";
    return `<div class="viz-legend">${items.map((item, index) => `<span class="viz-legend-item"><i style="background:${escapeAttr(partColor(spec, item.key, index))}"></i>${escapeHtml(item.label)}</span>`).join("")}</div>`;
  }

  function legendItems(spec) {
    if (spec.kind === "chart" && spec.mode === "line") return spec.series;
    if (spec.kind === "chart" && spec.series.length > 1) return spec.series;
    if (spec.kind === "sankey") return uniqueBy(spec.links.map((link) => ({ key: link.sourceKey, label: link.source })), "key");
    if (spec.kind === "treemap") return spec.items;
    return [];
  }

  function recommendVisualizations(content) {
    const table = parseDelimitedTable(content || "");
    const profile = profileTable(table.rows, table.headers);
    const candidates = [];
    const headerNames = table.headers.map((header) => slug(header));
    const firstString = profile.columnKinds[0] === "string";
    const secondString = profile.columnKinds[1] === "string";
    const numericCount = profile.columnKinds.filter((kind) => kind === "number").length;
    const rows = table.rows.length;

    if (firstString && numericCount >= 1 && numericCount <= 3 && rows <= 20) {
      candidates.push({ kind: "chart", mode: "bar", score: 88 - Math.max(0, rows - 8), reason: "category/value shape" });
    }
    if ((profile.columnKinds[0] === "date" || looksOrdered(table.rows.map((row) => row[0]))) && numericCount >= 1) {
      candidates.push({ kind: "chart", mode: "line", score: 90, reason: "ordered dimension" });
    }
    if (profile.columns === 1 && numericCount === 1 && rows >= 6) {
      candidates.push({ kind: "chart", mode: "histogram", score: 86, reason: "single numeric distribution" });
    }
    if (firstString && numericCount === 1 && rows <= 14) {
      const values = numericValuesFromRows(table.rows);
      const hasNegative = values.some((value) => value < 0);
      candidates.push({ kind: "waterfall", score: hasNegative ? 84 : 63, reason: hasNegative ? "positive and negative cumulative values" : "short ordered value bridge" });
    }
    if (firstString && secondString && numericCount >= 1) {
      const explicitFlow = headerNames[0] === "source" || headerNames[1] === "target";
      const graphScore = explicitFlow ? 92 : profile.graphScore;
      if (graphScore > 52) candidates.push({ kind: "sankey", score: graphScore, reason: "source/target/value flow" });
      const explicitHierarchy = ["category", "parent", "group"].includes(headerNames[0]) || ["subcategory", "child", "item"].includes(headerNames[1]);
      const hierarchyScore = explicitHierarchy ? 93 : profile.hierarchyScore;
      if (hierarchyScore > 52) candidates.push({ kind: "treemap", score: hierarchyScore, reason: "hierarchical category/value shape" });
    }
    return candidates.sort((a, b) => b.score - a.score).slice(0, 5);
  }

  function profileTable(rows, headers = []) {
    const columns = Math.max(headers.length, ...rows.map((row) => row.length), 0);
    const columnKinds = [];
    for (let col = 0; col < columns; col += 1) {
      const values = rows.map((row) => row[col]).filter((value) => String(value ?? "").trim() !== "");
      const numeric = values.filter((value) => parseNumber(value) !== null).length;
      const date = values.filter((value) => isDateLike(value)).length;
      columnKinds[col] = values.length && numeric / values.length >= 0.8
        ? "number"
        : values.length && date / values.length >= 0.8
          ? "date"
          : "string";
    }
    const parents = rows.map((row) => String(row[0] || ""));
    const targets = rows.map((row) => String(row[1] || ""));
    const repeatedParents = parents.length - new Set(parents).size;
    const intersectingDomains = parents.filter((value) => value && targets.includes(value)).length;
    return {
      rows: rows.length,
      columns,
      columnKinds,
      hierarchyScore: repeatedParents > 0 && columnKinds[0] === "string" && columnKinds[1] === "string" ? 70 + repeatedParents * 4 : 0,
      graphScore: intersectingDomains > 0 ? 74 + Math.min(18, intersectingDomains * 3) : 0,
    };
  }

  function parseDelimitedTable(content) {
    const lines = String(content || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    const parsed = lines.map(parseDelimitedLine).filter((row) => row.some((cell) => String(cell).trim() !== ""));
    if (!parsed.length) return { headers: [], rows: [] };
    const hasHeader = detectHeader(parsed);
    return hasHeader ? { headers: parsed[0].map(String), rows: parsed.slice(1) } : { headers: [], rows: parsed };
  }

  function parseDelimitedLine(line) {
    const text = String(line || "");
    if (text.includes("\t")) return text.split("\t").map((cell) => cell.trim());
    if (text.includes("|") && !text.includes(",")) return text.split("|").map((cell) => cell.trim()).filter(Boolean);
    const cells = [];
    let current = "";
    let quoted = false;
    for (let i = 0; i < text.length; i += 1) {
      const char = text[i];
      if (char === '"' && text[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (char === '"') {
        quoted = !quoted;
      } else if (char === "," && !quoted) {
        cells.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    cells.push(current.trim());
    return cells;
  }

  function detectHeader(rows) {
    if (rows.length < 2) return false;
    const firstNumeric = rows[0].filter((cell) => parseNumber(cell) !== null).length;
    const secondNumeric = rows[1].filter((cell) => parseNumber(cell) !== null).length;
    const explicit = rows[0].some((cell) => /^(label|name|category|subcategory|source|target|value|date|month|quarter|year|step)$/i.test(String(cell || "")));
    return explicit || secondNumeric > firstNumeric;
  }

  function rowToLabelValue(row, index) {
    const label = String(row[0] || `Step ${index + 1}`).trim();
    const value = parseNumber(row.find((cell, cellIndex) => cellIndex > 0 && parseNumber(cell) !== null));
    return { label, key: uniqueKey(slug(label || `step-${index + 1}`), index), value: value ?? 0 };
  }

  function rowToSankeyLink(row, index) {
    const source = String(row[0] || "").trim();
    const target = String(row[1] || "").trim();
    const value = parseNumber(row.find((cell, cellIndex) => cellIndex > 1 && parseNumber(cell) !== null));
    if (!source || !target || value === null) return null;
    return {
      source,
      target,
      sourceKey: slug(source),
      targetKey: slug(target),
      key: uniqueKey(`${slug(source)}-${slug(target)}`, index),
      value,
    };
  }

  function rowToTreemapItem(row, index) {
    let parent = "";
    let label = "";
    let value = null;
    if (row.length >= 3 && parseNumber(row[2]) !== null) {
      parent = String(row[0] || "").trim();
      label = String(row[1] || "").trim();
      value = parseNumber(row[2]);
    } else {
      label = String(row[0] || `Item ${index + 1}`).trim();
      value = parseNumber(row.find((cell, cellIndex) => cellIndex > 0 && parseNumber(cell) !== null));
    }
    const fullLabel = parent ? `${parent} ${label}` : label;
    return { parent, label: fullLabel || `Item ${index + 1}`, key: uniqueKey(slug(fullLabel || `item-${index + 1}`), index), value: value ?? 0 };
  }

  function numericValuesFromRows(rows) {
    return rows.flatMap((row) => row.map(parseNumber).filter((value) => value !== null));
  }

  function histogramBins(values, count, min, max) {
    const span = max === min ? 1 : max - min;
    const bins = Array.from({ length: count }, (_item, index) => ({
      start: min + (span * index) / count,
      end: min + (span * (index + 1)) / count,
      count: 0,
    }));
    values.forEach((value) => {
      const index = Math.min(count - 1, Math.max(0, Math.floor(((value - min) / span) * count)));
      bins[index].count += 1;
    });
    return bins;
  }

  function sankeyLayout(links) {
    const nodesByKey = new Map();
    function getNode(label, key) {
      if (!nodesByKey.has(key)) nodesByKey.set(key, { key, label, in: 0, out: 0, depth: 0, linksIn: [], linksOut: [] });
      return nodesByKey.get(key);
    }
    links.forEach((link) => {
      const source = getNode(link.source, link.sourceKey);
      const target = getNode(link.target, link.targetKey);
      source.out += link.value;
      target.in += link.value;
      source.linksOut.push(target.key);
      target.linksIn.push(source.key);
    });
    const nodes = [...nodesByKey.values()];
    for (let pass = 0; pass < nodes.length; pass += 1) {
      links.forEach((link) => {
        const source = nodesByKey.get(link.sourceKey);
        const target = nodesByKey.get(link.targetKey);
        if (source && target) target.depth = Math.max(target.depth, source.depth + 1);
      });
    }
    const maxDepth = Math.max(1, ...nodes.map((node) => node.depth));
    const columns = new Map();
    nodes.forEach((node) => {
      node.value = Math.max(node.in, node.out, 1);
      if (!columns.has(node.depth)) columns.set(node.depth, []);
      columns.get(node.depth).push(node);
    });
    columns.forEach((column, depth) => {
      const total = column.reduce((sum, node) => sum + node.value, 0);
      const available = SVG_H - 116 - Math.max(0, column.length - 1) * 12;
      let y = 62;
      column.forEach((node) => {
        node.width = 70;
        node.height = Math.max(34, (node.value / total) * available);
        node.x = 40 + ((SVG_W - 150) * depth) / maxDepth;
        node.y = y;
        y += node.height + 12;
      });
    });
    const laidOutLinks = links.map((link, index) => {
      const source = nodesByKey.get(link.sourceKey);
      const target = nodesByKey.get(link.targetKey);
      const sourceSlot = source.linksOut.indexOf(target.key);
      const targetSlot = target.linksIn.indexOf(source.key);
      return {
        ...link,
        index,
        source,
        target,
        x1: source.x + source.width,
        y1: source.y + source.height * (sourceSlot + 1) / Math.max(2, source.linksOut.length + 1),
        x2: target.x,
        y2: target.y + target.height * (targetSlot + 1) / Math.max(2, target.linksIn.length + 1),
        width: Math.min(26, Math.max(3, link.value / Math.max(1, source.value) * source.height * 0.42)),
      };
    });
    return { nodes, links: laidOutLinks };
  }

  function binaryTreemap(items, x, y, width, height) {
    const list = [...items].sort((a, b) => b.value - a.value);
    const rects = [];
    split(list, x, y, width, height);
    return rects;

    function split(slice, rx, ry, rw, rh) {
      if (!slice.length) return;
      if (slice.length === 1) {
        rects.push({ item: slice[0], x: rx, y: ry, width: rw, height: rh });
        return;
      }
      const total = slice.reduce((sum, item) => sum + item.value, 0);
      let acc = 0;
      let splitIndex = 1;
      for (let i = 0; i < slice.length; i += 1) {
        acc += slice[i].value;
        if (acc >= total / 2) {
          splitIndex = i + 1;
          break;
        }
      }
      splitIndex = Math.min(slice.length - 1, Math.max(1, splitIndex));
      const left = slice.slice(0, splitIndex);
      const right = slice.slice(splitIndex);
      const leftTotal = left.reduce((sum, item) => sum + item.value, 0);
      if (rw >= rh) {
        const leftWidth = rw * (leftTotal / total);
        split(left, rx, ry, leftWidth, rh);
        split(right, rx + leftWidth, ry, rw - leftWidth, rh);
      } else {
        const topHeight = rh * (leftTotal / total);
        split(left, rx, ry, rw, topHeight);
        split(right, rx, ry + topHeight, rw, rh - topHeight);
      }
    }
  }

  function svgScaffoldStart(spec, options = {}) {
    const grid = options.axes === false ? "" : "";
    return `<svg class="viz-svg" viewBox="0 0 ${SVG_W} ${SVG_H}" role="img" aria-label="${escapeAttr(spec.title)}">${grid}`;
  }

  function axisAndGrid(max, min = 0) {
    let svg = "";
    for (let i = 0; i <= 4; i += 1) {
      const value = min + ((max - min) * i) / 4;
      const y = valueToY(value, min, max);
      svg += `<path class="viz-grid-line" d="M ${PLOT.x} ${round(y)} L ${PLOT.x + PLOT.width} ${round(y)}"></path>`;
      svg += text(PLOT.x - 12, y + 4, formatNumber(value), "viz-axis-label", "end");
    }
    svg += `<path class="viz-axis-line" d="M ${PLOT.x} ${PLOT.y} L ${PLOT.x} ${PLOT.y + PLOT.height} L ${PLOT.x + PLOT.width} ${PLOT.y + PLOT.height}"></path>`;
    return svg;
  }

  function valueToY(value, min, max) {
    const range = max === min ? 1 : max - min;
    return PLOT.y + PLOT.height - ((value - min) / range) * PLOT.height;
  }

  function partRect({ key, label, x, y, width, height, color, className, selected, rx = 4 }) {
    return `<rect class="viz-part ${escapeAttr(className || "")}${selected ? " selected" : ""}" data-viz-part="${escapeAttr(key)}" data-viz-label="${escapeAttr(label)}" x="${round(x)}" y="${round(y)}" width="${round(width)}" height="${round(height)}" rx="${round(rx)}" fill="${escapeAttr(color)}"></rect>`;
  }

  function text(x, y, value, className, anchor = "start") {
    return `<text class="${escapeAttr(className)}" x="${round(x)}" y="${round(y)}" text-anchor="${escapeAttr(anchor)}">${escapeHtml(String(value || ""))}</text>`;
  }

  function axisLabel(x, y, value, className = "viz-axis-label", anchor = "middle") {
    const full = String(value || "");
    const lines = compactAxisLabelLines(full);
    const firstY = y - (lines.length > 1 ? 4 : 0);
    return `<text class="${escapeAttr(`${className} compact`)}" data-viz-full-label="${escapeAttr(full)}" x="${round(x)}" y="${round(firstY)}" text-anchor="${escapeAttr(anchor)}"><title>${escapeHtml(full)}</title>${lines.map((line, index) => `<tspan class="viz-axis-line-label" x="${round(x)}" dy="${index ? 13 : 0}">${escapeHtml(line)}</tspan>`).join("")}</text>`;
  }

  function compactAxisLabelLines(value, maxLineLength = 13, maxLines = 2) {
    const label = compactAxisLabel(value, maxLineLength * maxLines + 2);
    const words = label.split(/\s+/).filter(Boolean);
    if (!words.length) return [""];
    const lines = [];
    let current = "";
    words.forEach((word) => {
      if (!current) {
        current = word;
      } else if (`${current} ${word}`.length <= maxLineLength) {
        current = `${current} ${word}`;
      } else {
        lines.push(current);
        current = word;
      }
    });
    if (current) lines.push(current);
    if (lines.length <= maxLines) return lines;
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = `${kept[maxLines - 1].replace(/…$/, "")}…`;
    return kept;
  }

  function compactAxisLabel(value, maxLength = 28) {
    const textValue = String(value || "").replace(/\s+/g, " ").trim();
    if (textValue.length <= maxLength) return textValue;
    const semanticBreak = textValue.search(/\s[—–-]\s|[:/()]/);
    const head = semanticBreak > 6 ? textValue.slice(0, semanticBreak).trim() : textValue;
    const words = head.split(/\s+/).filter(Boolean);
    let result = "";
    for (const word of words) {
      const next = result ? `${result} ${word}` : word;
      if (next.length > maxLength - 1) break;
      result = next;
    }
    if (!result) result = textValue.slice(0, maxLength - 1).trim();
    return `${result.replace(/[.,;:]+$/, "")}…`;
  }

  function renderEmptySvg(message) {
    return `<svg class="viz-svg viz-empty" viewBox="0 0 ${SVG_W} ${SVG_H}" role="img"><text x="${SVG_W / 2}" y="${SVG_H / 2}" text-anchor="middle">${escapeHtml(message)}</text></svg>`;
  }

  function firstContentLine(content) {
    return String(content || "").split(/\r?\n/).map((line) => line.trim()).find(Boolean) || "";
  }

  function normalizeFunctionExpression(value) {
    let text = String(value || "x").trim();
    text = text.replace(/^f\s*\(\s*x\s*\)\s*=/i, "");
    text = text.replace(/^y\s*=/i, "");
    return text.trim() || "x";
  }

  function compileFunctionExpression(expression) {
    const text = String(expression || "").trim().toLowerCase();
    if (!text || /[^0-9a-z_+\-*/^().,\s]/.test(text)) return null;
    const allowedNames = new Set(["x", "pi", "e", "sin", "cos", "tan", "asin", "acos", "atan", "sqrt", "abs", "log", "ln", "exp", "floor", "ceil", "round", "min", "max", "pow"]);
    const names = text.match(/[a-z_]+/g) || [];
    if (names.some((name) => !allowedNames.has(name))) return null;
    let js = text
      .replace(/\^/g, "**")
      .replace(/\bpi\b/g, "Math.PI")
      .replace(/\be\b/g, "Math.E")
      .replace(/\bln\s*\(/g, "Math.log(")
      .replace(/\blog\s*\(/g, "Math.log(");
    ["sin", "cos", "tan", "asin", "acos", "atan", "sqrt", "abs", "exp", "floor", "ceil", "round", "min", "max", "pow"].forEach((name) => {
      js = js.replace(new RegExp(`\\b${name}\\s*\\(`, "g"), `Math.${name}(`);
    });
    js = js.replace(/(\d|\))\s*x\b/g, "$1*x");
    js = js.replace(/\bx\s*(\d|\()/g, "x*$1");
    js = js.replace(/\)\s*\(/g, ")*(");
    try {
      const fn = new Function("x", `"use strict"; return (${js});`);
      return (x) => {
        const value = Number(fn(x));
        return Number.isFinite(value) ? value : NaN;
      };
    } catch {
      return null;
    }
  }

  function sampleFunction(fn, minX, maxX, count = 121) {
    const start = Number(minX);
    const end = Number(maxX);
    const steps = Math.max(2, count);
    return Array.from({ length: steps }, (_item, index) => {
      const x = roundSample(start + ((end - start) * index) / (steps - 1));
      return { x, y: roundSample(fn(x)) };
    }).filter((sample) => Number.isFinite(sample.y));
  }

  function autoFunctionRange(samples) {
    const values = samples.map((sample) => sample.y).filter(Number.isFinite);
    if (!values.length) return [-1, 1];
    let min = Math.min(...values);
    let max = Math.max(...values);
    if (min === max) {
      min -= 1;
      max += 1;
    }
    const pad = Math.max(0.5, (max - min) * 0.12);
    return [roundSample(min - pad), roundSample(max + pad)];
  }

  function parseNumberPair(value, fallback) {
    if (value == null || value === "") return fallback;
    const parts = (String(value).match(/-?\d+(?:\.\d+)?/g) || [])
      .map((item) => Number(item))
      .filter(Number.isFinite);
    if (parts.length < 2 || parts[0] === parts[1]) return fallback;
    return [Math.min(parts[0], parts[1]), Math.max(parts[0], parts[1])];
  }

  function functionGrid(minX, maxX, minY, maxY) {
    let svg = "";
    for (let i = 0; i <= 4; i += 1) {
      const xValue = minX + ((maxX - minX) * i) / 4;
      const x = xToPlot(xValue, minX, maxX);
      svg += `<path class="viz-grid-line" d="M ${round(x)} ${PLOT.y} L ${round(x)} ${PLOT.y + PLOT.height}"></path>`;
      svg += text(x, PLOT.y + PLOT.height + 24, formatNumber(xValue), "viz-axis-label", "middle");
      const yValue = minY + ((maxY - minY) * i) / 4;
      const y = yToPlot(yValue, minY, maxY);
      svg += `<path class="viz-grid-line" d="M ${PLOT.x} ${round(y)} L ${PLOT.x + PLOT.width} ${round(y)}"></path>`;
      svg += text(PLOT.x - 12, y + 4, formatNumber(yValue), "viz-axis-label", "end");
    }
    const zeroY = yToPlot(0, minY, maxY);
    const zeroX = xToPlot(0, minX, maxX);
    if (zeroY >= PLOT.y && zeroY <= PLOT.y + PLOT.height) svg += `<path class="viz-axis-line" d="M ${PLOT.x} ${round(zeroY)} L ${PLOT.x + PLOT.width} ${round(zeroY)}"></path>`;
    if (zeroX >= PLOT.x && zeroX <= PLOT.x + PLOT.width) svg += `<path class="viz-axis-line" d="M ${round(zeroX)} ${PLOT.y} L ${round(zeroX)} ${PLOT.y + PLOT.height}"></path>`;
    return svg;
  }

  function xToPlot(value, min, max) {
    const range = max === min ? 1 : max - min;
    return PLOT.x + ((value - min) / range) * PLOT.width;
  }

  function yToPlot(value, min, max) {
    const range = max === min ? 1 : max - min;
    return PLOT.y + PLOT.height - ((value - min) / range) * PLOT.height;
  }

  function roundSample(value) {
    return Math.round(Number(value) * 1000000) / 1000000;
  }

  function partColor(spec, key, index = 0) {
    const normalized = slug(key);
    return spec.colorOverrides[normalized] || spec.colorOverrides[key] || VIZ_PALETTE[Math.abs(index) % VIZ_PALETTE.length];
  }

  function parseColorOverrides(value) {
    const result = {};
    String(value || "")
      .replace(/&quot;/g, '"')
      .split(/[;,]/)
      .map((part) => part.trim())
      .filter(Boolean)
      .forEach((part) => {
        const match = part.match(/^([^:#=]+)[:=](#[0-9a-f]{3,8})$/i);
        if (!match) return;
        result[slug(match[1].trim())] = normalizeHex(match[2]);
      });
    return result;
  }

  function serializeColorOverrides(overrides = {}) {
    return Object.entries(overrides)
      .filter((entry) => normalizeHex(entry[1]))
      .map(([key, value]) => `${slug(key)}:${normalizeHex(value)}`)
      .join(";");
  }

  function normalizeKind(value) {
    const kind = String(value || "chart").trim().toLowerCase();
    return ["chart", "waterfall", "sankey", "treemap"].includes(kind) ? kind : "chart";
  }

  function normalizeMode(value) {
    const mode = String(value || "bar").trim().toLowerCase();
    return ["bar", "line", "histogram", "function"].includes(mode) ? mode : "bar";
  }

  function defaultTitle(kind, mode) {
    if (kind === "chart" && mode === "function") return "Function graph";
    if (kind === "chart" && mode === "histogram") return "Histogram";
    if (kind === "chart" && mode === "line") return "Line chart";
    if (kind === "chart") return "Bar chart";
    return kind.charAt(0).toUpperCase() + kind.slice(1);
  }

  function parseNumber(value) {
    const text = String(value ?? "").trim().replace(/\s+/g, "").replace(/%$/, "").replace(",", ".");
    if (!text) return null;
    const number = Number(text);
    return Number.isFinite(number) ? number : null;
  }

  function isDateLike(value) {
    const text = String(value || "").trim();
    return /^\d{4}-\d{1,2}-\d{1,2}$/.test(text) || /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.test(text) || /^q[1-4]$/i.test(text);
  }

  function looksOrdered(values) {
    const cleaned = values.map((value) => String(value || "").trim()).filter(Boolean);
    if (cleaned.length < 3) return false;
    if (cleaned.every(isDateLike)) return true;
    const numeric = cleaned.map(parseNumber);
    return numeric.every((value) => value !== null) && numeric.every((value, index) => index === 0 || value >= numeric[index - 1]);
  }

  function slug(value) {
    const raw = String(value || "").trim().toLowerCase();
    const ascii = raw.normalize ? raw.normalize("NFKD").replace(/[\u0300-\u036f]/g, "") : raw;
    const readable = ascii.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    if (readable) return readable;
    let hash = 0;
    for (const char of raw) hash = (Math.imul(hash, 31) + char.codePointAt(0)) >>> 0;
    return `u-${hash.toString(36)}`;
  }

  function uniqueKey(base, index) {
    return index > 0 ? base : base;
  }

  function uniqueBy(items, key) {
    const seen = new Set();
    return items.filter((item) => {
      const value = item[key];
      if (seen.has(value)) return false;
      seen.add(value);
      return true;
    });
  }

  function normalizeHex(value) {
    const text = String(value || "").trim();
    if (/^#[0-9a-f]{3}$/i.test(text)) {
      return `#${text[1]}${text[1]}${text[2]}${text[2]}${text[3]}${text[3]}`.toUpperCase();
    }
    if (/^#[0-9a-f]{6}$/i.test(text)) return text.toUpperCase();
    return "";
  }

  function formatNumber(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return "";
    if (Math.abs(number) >= 1000) return number.toLocaleString("en-US", { maximumFractionDigits: 0 });
    return Number.isInteger(number) ? String(number) : number.toFixed(2).replace(/\.?0+$/, "");
  }

  function formatSignedNumber(value) {
    const number = Number(value);
    if (!Number.isFinite(number) || number === 0) return formatNumber(number);
    return `${number > 0 ? "+" : ""}${formatNumber(number)}`;
  }

  function round(value) {
    return Math.round(Number(value) * 100) / 100;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, Number(value)));
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function escapeAttr(value) {
    return escapeHtml(value).replace(/'/g, "&#39;");
  }

  return {
    VIZ_PALETTE,
    parseVisualizationNode,
    renderVisualizationHtml,
    recommendVisualizations,
    parseDelimitedTable,
    parseColorOverrides,
    serializeColorOverrides,
    profileTable,
  };
});
