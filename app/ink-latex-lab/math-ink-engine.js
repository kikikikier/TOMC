(function attachMathInkEngine(root) {
  "use strict";

  const TEMPLATE_POINT_COUNT = 48;
  const EPSILON = 0.000001;

  function getNow() {
    if (typeof performance !== "undefined" && performance.now) {
      return performance.now();
    }
    return Date.now();
  }

  function normalizeStrokes(strokes) {
    if (!Array.isArray(strokes)) return [];
    return strokes
      .map((stroke, sourceIndex) => {
        if (!Array.isArray(stroke)) return [];
        const cleanStroke = stroke
          .filter((point) => point && Number.isFinite(point.x) && Number.isFinite(point.y))
          .map((point) => ({
            x: Number(point.x),
            y: Number(point.y),
            t: Number.isFinite(point.t) ? Number(point.t) : undefined,
          }));
        cleanStroke.sourceIndex = sourceIndex;
        return cleanStroke;
      })
      .filter((stroke) => stroke.length > 0);
  }

  function pointsBounds(points) {
    if (!points.length) {
      return {
        minX: 0,
        minY: 0,
        maxX: 0,
        maxY: 0,
        width: 0,
        height: 0,
        centerX: 0,
        centerY: 0,
      };
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    points.forEach((point) => {
      minX = Math.min(minX, point.x);
      minY = Math.min(minY, point.y);
      maxX = Math.max(maxX, point.x);
      maxY = Math.max(maxY, point.y);
    });

    return {
      minX,
      minY,
      maxX,
      maxY,
      width: maxX - minX,
      height: maxY - minY,
      centerX: (minX + maxX) / 2,
      centerY: (minY + maxY) / 2,
    };
  }

  function boundsForStrokes(strokes) {
    return pointsBounds(strokes.flat());
  }

  function distance(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.hypot(dx, dy);
  }

  function pathLength(points) {
    let length = 0;
    for (let index = 1; index < points.length; index += 1) {
      length += distance(points[index - 1], points[index]);
    }
    return length;
  }

  function strokeFeature(stroke, index) {
    const bounds = pointsBounds(stroke);
    const length = pathLength(stroke);
    const first = stroke[0];
    const last = stroke[stroke.length - 1];
    const chord = distance(first, last);
    const angle = Math.atan2(last.y - first.y, last.x - first.x);

    return {
      index,
      stroke,
      bounds,
      length,
      first,
      last,
      chord,
      angle,
      lineRatio: chord / Math.max(length, EPSILON),
      pointCount: stroke.length,
      sourceIndex: Number.isFinite(stroke.sourceIndex) ? stroke.sourceIndex : index,
    };
  }

  function isDot(feature) {
    return (
      feature.bounds.width <= 7 &&
      feature.bounds.height <= 7 &&
      feature.length <= 12 &&
      feature.pointCount <= 5
    );
  }

  function isHorizontalLine(feature) {
    const nearHorizontalAngle = Math.abs(Math.sin(feature.angle)) <= 0.42;
    return (
      feature.bounds.width >= 12 &&
      feature.bounds.width >= feature.bounds.height * 1.75 &&
      (feature.lineRatio >= 0.64 || nearHorizontalAngle)
    );
  }

  function isVerticalLine(feature) {
    return (
      feature.bounds.height >= 12 &&
      feature.bounds.height >= feature.bounds.width * 2.2 &&
      feature.lineRatio >= 0.75
    );
  }

  function isDiagonalLine(feature) {
    return (
      feature.bounds.width >= 8 &&
      feature.bounds.height >= 8 &&
      feature.lineRatio >= 0.78 &&
      !isHorizontalLine(feature) &&
      !isVerticalLine(feature)
    );
  }

  function slopeSign(feature) {
    return Math.sign(feature.last.y - feature.first.y) * Math.sign(feature.last.x - feature.first.x);
  }

  function overlapLength(aMin, aMax, bMin, bMax) {
    return Math.max(0, Math.min(aMax, bMax) - Math.max(aMin, bMin));
  }

  function overlapRatio(a, b, axis) {
    if (axis === "x") {
      const overlap = overlapLength(a.minX, a.maxX, b.minX, b.maxX);
      return overlap / Math.max(Math.min(a.width, b.width), EPSILON);
    }
    const overlap = overlapLength(a.minY, a.maxY, b.minY, b.maxY);
    return overlap / Math.max(Math.min(a.height, b.height), EPSILON);
  }

  function endpoints(feature) {
    return [feature.first, feature.last];
  }

  function closestEndpointDistance(a, b) {
    let best = Infinity;
    let pair = null;
    endpoints(a).forEach((aPoint) => {
      endpoints(b).forEach((bPoint) => {
        const value = distance(aPoint, bPoint);
        if (value < best) {
          best = value;
          pair = [aPoint, bPoint];
        }
      });
    });
    return { value: best, pair };
  }

  function isQuestionPair(a, b) {
    const dot = isDot(a) ? a : isDot(b) ? b : null;
    const body = dot === a ? b : dot === b ? a : null;
    if (!dot || !body) return false;
    if (body.bounds.width > body.bounds.height * 1.35) return false;
    const xPad = Math.max(6, body.bounds.width * 0.32);
    const dotIsBelow = dot.bounds.centerY > body.bounds.maxY + 4;
    const dotIsCloseBelow = dot.bounds.centerY <= body.bounds.maxY + Math.max(24, body.bounds.height * 0.5);
    const dotIsNearBody = (
      dot.bounds.centerX >= body.bounds.minX - xPad &&
      dot.bounds.centerX <= body.bounds.maxX + xPad
    );
    return dotIsBelow && dotIsCloseBelow && dotIsNearBody && body.bounds.height >= 24;
  }

  function isRadicalFeature(feature) {
    const stroke = feature.stroke;
    const bounds = feature.bounds;
    if (stroke.length < 4 || bounds.width < 58 || bounds.height < 20) return false;
    if (bounds.width < bounds.height * 1.45) return false;
    const first = stroke[0];
    const last = stroke[stroke.length - 1];
    const lowest = stroke.reduce((best, point) => (point.y > best.y ? point : best), stroke[0]);
    const highestAfterLowest = stroke
      .filter((point) => point.x > lowest.x + bounds.width * 0.08)
      .reduce((best, point) => (point.y < best.y ? point : best), stroke[stroke.length - 1]);
    const endsOnBar = last.y <= bounds.minY + bounds.height * 0.32;
    const hasCheckHook = first.y >= bounds.minY + bounds.height * 0.35 && lowest.y >= bounds.maxY - bounds.height * 0.18;
    const climbsToBar = highestAfterLowest.y <= bounds.minY + bounds.height * 0.25;
    return endsOnBar && hasCheckHook && climbsToBar;
  }

  function isOneStrokeFour(feature) {
    const { bounds, stroke } = feature;
    if (!stroke || stroke.length < 4) return false;
    if (bounds.height < 34 || bounds.width < 18) return false;
    if (bounds.width > bounds.height * 1.05) return false;

    const rightX = bounds.minX + bounds.width * 0.62;
    const leftX = bounds.minX + bounds.width * 0.32;
    const rightPoints = stroke.filter((point) => point.x >= rightX);
    if (rightPoints.length < 2) return false;

    const rightBounds = pointsBounds(rightPoints);
    const hasRightStem = rightBounds.height >= bounds.height * 0.62;
    const rightStemIsNarrow = rightBounds.width <= Math.max(8, bounds.width * 0.18);
    const hasLeftArm = stroke.some((point) => (
      point.x <= leftX &&
      point.y >= bounds.minY + bounds.height * 0.34 &&
      point.y <= bounds.maxY + 2
    ));
    const hasLeftBottomEndpoint = endpoints(feature).some((point) => (
      point.x <= leftX &&
      point.y >= bounds.maxY - bounds.height * 0.22
    ));
    return hasRightStem && rightStemIsNarrow && hasLeftArm && hasLeftBottomEndpoint;
  }

  function isEqualsPair(a, b) {
    if (!isHorizontalLine(a) || !isHorizontalLine(b)) return false;
    const gap = Math.abs(a.bounds.centerY - b.bounds.centerY);
    const widthDelta = Math.abs(a.bounds.width - b.bounds.width);
    const maxWidth = Math.max(a.bounds.width, b.bounds.width);
    return (
      overlapRatio(a.bounds, b.bounds, "x") >= 0.42 &&
      gap >= 5 &&
      gap <= 32 &&
      Math.abs(a.bounds.centerX - b.bounds.centerX) <= Math.max(18, maxWidth * 0.28) &&
      widthDelta <= Math.max(18, maxWidth * 0.55)
    );
  }

  function isPlusPair(a, b) {
    const horizontal = isHorizontalLine(a) ? a : isHorizontalLine(b) ? b : null;
    const vertical = isVerticalLine(a) ? a : isVerticalLine(b) ? b : null;
    if (!horizontal || !vertical) return false;
    const xCross = vertical.bounds.centerX >= horizontal.bounds.minX - 3 && vertical.bounds.centerX <= horizontal.bounds.maxX + 3;
    const yCross = horizontal.bounds.centerY >= vertical.bounds.minY + vertical.bounds.height * 0.22 &&
      horizontal.bounds.centerY <= vertical.bounds.maxY - vertical.bounds.height * 0.18;
    return xCross && yCross;
  }

  function isTPair(a, b) {
    const horizontal = isHorizontalLine(a) ? a : isHorizontalLine(b) ? b : null;
    const vertical = isVerticalLine(a) ? a : isVerticalLine(b) ? b : null;
    if (!horizontal || !vertical) return false;
    const combined = pointsBounds([...endpoints(horizontal), ...endpoints(vertical)]);
    const topBar = horizontal.bounds.centerY <= combined.minY + combined.height * 0.18 + 3;
    const crosses = vertical.bounds.centerX >= horizontal.bounds.minX - 4 && vertical.bounds.centerX <= horizontal.bounds.maxX + 4;
    return topBar && crosses && combined.height >= 28;
  }

  function isLowerTPair(a, b) {
    const horizontal = isHorizontalLine(a) ? a : isHorizontalLine(b) ? b : null;
    const vertical = isVerticalLine(a) ? a : isVerticalLine(b) ? b : null;
    if (!horizontal || !vertical) return false;
    const yRatio = (horizontal.bounds.centerY - vertical.bounds.minY) / Math.max(vertical.bounds.height, EPSILON);
    const crosses = vertical.bounds.centerX >= horizontal.bounds.minX - 4 && vertical.bounds.centerX <= horizontal.bounds.maxX + 4;
    return crosses && yRatio > 0.18 && yRatio < 0.54 && vertical.bounds.width <= 8;
  }

  function isLowerFPair(a, b) {
    const horizontal = isHorizontalLine(a) ? a : isHorizontalLine(b) ? b : null;
    const verticalish = horizontal === a ? b : horizontal === b ? a : null;
    if (!horizontal || !verticalish) return false;
    const vertical = isVerticalLine(verticalish) || verticalish.bounds.height >= verticalish.bounds.width * 1.7;
    if (!vertical) return false;
    const yRatio = (horizontal.bounds.centerY - verticalish.bounds.minY) / Math.max(verticalish.bounds.height, EPSILON);
    const crosses = horizontal.bounds.maxX >= verticalish.bounds.minX - 3 && horizontal.bounds.minX <= verticalish.bounds.maxX + 12;
    return crosses && yRatio > 0.22 && yRatio < 0.62 && verticalish.bounds.width > 8;
  }

  function isFourPair(a, b) {
    const vertical = isVerticalLine(a) ? a : isVerticalLine(b) ? b : null;
    const arm = vertical === a ? b : vertical === b ? a : null;
    if (!vertical || !arm) return false;
    const combined = pointsBounds([...endpoints(vertical), ...endpoints(arm)]);
    const closeX = Math.max(0, Math.max(vertical.bounds.minX, arm.bounds.minX) - Math.min(vertical.bounds.maxX, arm.bounds.maxX));
    const verticalOnRight = vertical.bounds.centerX >= combined.centerX;
    const armReachesMiddle = arm.bounds.maxY >= combined.minY + combined.height * 0.38;
    const armStartsHigh = arm.bounds.minY <= combined.minY + combined.height * 0.18;
    return (
      closeX <= 8 &&
      verticalOnRight &&
      armReachesMiddle &&
      armStartsHigh &&
      combined.width >= 28 &&
      combined.height >= 36
    );
  }

  function isIPair(a, b) {
    const dot = isDot(a) ? a : isDot(b) ? b : null;
    const body = dot === a ? b : dot === b ? a : null;
    if (!dot || !body || !isVerticalLine(body)) return false;
    const closeX = Math.abs(dot.bounds.centerX - body.bounds.centerX) <= Math.max(8, body.bounds.width + 6);
    const above = dot.bounds.centerY < body.bounds.minY - 4;
    const closeY = body.bounds.minY - dot.bounds.centerY <= Math.max(24, body.bounds.height * 0.45);
    return closeX && above && closeY;
  }

  function isCaretPair(a, b) {
    if (!isDiagonalLine(a) || !isDiagonalLine(b)) return false;
    if (slopeSign(a) === slopeSign(b)) return false;
    const closest = closestEndpointDistance(a, b);
    const combined = pointsBounds([...endpoints(a), ...endpoints(b)]);
    const meetsNearTop = closest.pair && closest.pair.every((point) => point.y <= combined.minY + combined.height * 0.25 + 3);
    return closest.value <= 8 && meetsNearTop && combined.width >= 16 && combined.height >= 12;
  }

  function isXPair(a, b) {
    if (!isDiagonalLine(a) || !isDiagonalLine(b)) return false;
    if (slopeSign(a) === slopeSign(b)) return false;
    return overlapRatio(a.bounds, b.bounds, "x") >= 0.65 && overlapRatio(a.bounds, b.bounds, "y") >= 0.65;
  }

  function pairHint(a, b) {
    if (isRadicalFeature(a) || isRadicalFeature(b)) return "";
    if (isIPair(a, b)) return "i";
    if (isTPair(a, b)) return "T";
    if (isLowerFPair(a, b)) return "f";
    if (isFourPair(a, b)) return "4";
    if (isQuestionPair(a, b)) return "?";
    if (isEqualsPair(a, b)) return "=";
    if (isPlusPair(a, b)) return "+";
    if (isCaretPair(a, b)) return "^";
    if (isXPair(a, b)) return "x";
    return "";
  }

  function mergedGroup(a, b) {
    return {
      hint: "",
      strokes: [...a.strokes, ...b.strokes],
      strokeIndices: [...(a.strokeIndices || []), ...(b.strokeIndices || [])],
      bounds: boundsForStrokes([...a.strokes, ...b.strokes]),
    };
  }

  function shouldMergeLooseGlyphs(a, b) {
    if (a.hint || b.hint) return false;
    const aBounds = a.bounds;
    const bBounds = b.bounds;
    const combined = pointsBounds([
      { x: aBounds.minX, y: aBounds.minY },
      { x: aBounds.maxX, y: aBounds.maxY },
      { x: bBounds.minX, y: bBounds.minY },
      { x: bBounds.maxX, y: bBounds.maxY },
    ]);
    const xOverlap = overlapRatio(aBounds, bBounds, "x");
    const yOverlap = overlapRatio(aBounds, bBounds, "y");
    const xGap = Math.max(0, Math.max(aBounds.minX, bBounds.minX) - Math.min(aBounds.maxX, bBounds.maxX));
    const yGap = Math.max(0, Math.max(aBounds.minY, bBounds.minY) - Math.min(aBounds.maxY, bBounds.maxY));
    const sameGlyphScale = combined.width <= Math.max(48, combined.height * 1.15);
    const stackedParts = xOverlap >= 0.35 && yGap <= Math.max(16, combined.height * 0.35);
    return sameGlyphScale && stackedParts;
  }

  function mergeLooseGlyphGroups(groups) {
    const merged = [];
    groups.forEach((group) => {
      const previous = merged[merged.length - 1];
      if (previous && shouldMergeLooseGlyphs(previous, group)) {
        merged[merged.length - 1] = mergedGroup(previous, group);
      } else {
        merged.push(group);
      }
    });
    return merged;
  }

  function sortGroupsReadingOrder(groups) {
    const rows = [];
    groups
      .slice()
      .sort((a, b) => a.bounds.centerY - b.bounds.centerY)
      .forEach((group) => {
        let bestRow = null;
        rows.forEach((row) => {
          const threshold = Math.max(32, Math.min(54, Math.max(row.height, group.bounds.height) * 0.72));
          if (Math.abs(group.bounds.centerY - row.centerY) <= threshold) {
            bestRow = row;
          }
        });
        if (!bestRow) {
          bestRow = { centerY: group.bounds.centerY, height: group.bounds.height, groups: [] };
          rows.push(bestRow);
        }
        bestRow.groups.push(group);
        const total = bestRow.groups.length;
        bestRow.centerY = (bestRow.centerY * (total - 1) + group.bounds.centerY) / total;
        bestRow.height = Math.max(bestRow.height, group.bounds.height);
      });

    return rows
      .sort((a, b) => a.centerY - b.centerY)
      .flatMap((row) => row.groups.sort((a, b) => {
        if (Math.abs(a.bounds.minX - b.bounds.minX) > 3) return a.bounds.minX - b.bounds.minX;
        return a.bounds.minY - b.bounds.minY;
      }));
  }

  function segmentGlyphs(strokes) {
    const features = strokes.map(strokeFeature).sort((a, b) => {
      if (Math.abs(a.bounds.minX - b.bounds.minX) > 2) return a.bounds.minX - b.bounds.minX;
      return a.bounds.minY - b.bounds.minY;
    });
    const used = new Set();
    const groups = [];

    features.forEach((feature) => {
      if (used.has(feature.index)) return;

      let best = null;
      features.forEach((candidate) => {
        if (candidate.index === feature.index || used.has(candidate.index)) return;
        const xGap = Math.max(0, Math.max(feature.bounds.minX, candidate.bounds.minX) - Math.min(feature.bounds.maxX, candidate.bounds.maxX));
        if (xGap > Math.max(36, Math.max(feature.bounds.width, candidate.bounds.width) * 1.1)) return;
        const yGap = Math.max(0, Math.max(feature.bounds.minY, candidate.bounds.minY) - Math.min(feature.bounds.maxY, candidate.bounds.maxY));
        if (yGap > Math.max(34, Math.max(feature.bounds.height, candidate.bounds.height) * 0.72)) return;
        const hint = pairHint(feature, candidate);
        if (!hint) return;
        const priority = { "?": 6, i: 6, T: 5, f: 5, t: 5, "=": 4, "+": 4, "^": 3, x: 2 }[hint] || 1;
        if (!best || priority > best.priority) {
          best = { candidate, hint, priority };
        }
      });

      if (best) {
        used.add(feature.index);
        used.add(best.candidate.index);
        groups.push({
          hint: best.hint,
          strokes: [feature.stroke, best.candidate.stroke],
          strokeIndices: [feature.sourceIndex, best.candidate.sourceIndex],
          bounds: boundsForStrokes([feature.stroke, best.candidate.stroke]),
        });
        return;
      }

      used.add(feature.index);
      groups.push({
        hint: "",
        strokes: [feature.stroke],
        strokeIndices: [feature.sourceIndex],
        bounds: feature.bounds,
      });
    });

    const sorted = sortGroupsReadingOrder(groups);
    return mergeLooseGlyphGroups(sorted);
  }

  function resamplePoints(points, targetCount = TEMPLATE_POINT_COUNT) {
    if (points.length <= 1) {
      return Array.from({ length: targetCount }, () => points[0] || { x: 0, y: 0 });
    }

    const totalLength = pathLength(points);
    if (totalLength <= EPSILON) {
      return Array.from({ length: targetCount }, () => points[0]);
    }

    const interval = totalLength / (targetCount - 1);
    const result = [points[0]];
    let distanceSinceLast = 0;
    let previous = points[0];
    let index = 1;

    while (index < points.length) {
      const current = points[index];
      const segmentLength = distance(previous, current);
      if (distanceSinceLast + segmentLength >= interval) {
        const remaining = interval - distanceSinceLast;
        const ratio = remaining / Math.max(segmentLength, EPSILON);
        const inserted = {
          x: previous.x + (current.x - previous.x) * ratio,
          y: previous.y + (current.y - previous.y) * ratio,
        };
        result.push(inserted);
        previous = inserted;
        distanceSinceLast = 0;
      } else {
        distanceSinceLast += segmentLength;
        previous = current;
        index += 1;
      }
    }

    while (result.length < targetCount) {
      result.push(points[points.length - 1]);
    }
    return result.slice(0, targetCount);
  }

  function normalizeTemplatePoints(points) {
    const sampled = resamplePoints(points, TEMPLATE_POINT_COUNT);
    const bounds = pointsBounds(sampled);
    const scale = Math.max(bounds.width, bounds.height, 1);
    return sampled.map((point) => ({
      x: (point.x - bounds.centerX) / scale,
      y: (point.y - bounds.centerY) / scale,
    }));
  }

  function template(label, rawPoints) {
    return { label, points: normalizeTemplatePoints(rawPoints.map(([x, y]) => ({ x, y }))) };
  }

  function rawPointsFromTemplateSpec(spec) {
    if (!spec) return [];
    if (Array.isArray(spec.points)) {
      return spec.points
        .map((point) => {
          if (Array.isArray(point)) return { x: Number(point[0]), y: Number(point[1]) };
          return { x: Number(point.x), y: Number(point.y) };
        })
        .filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
    }
    if (Array.isArray(spec.strokes)) {
      return flattenGlyphStrokes(spec.strokes);
    }
    return [];
  }

  function externalTemplate(spec) {
    const points = rawPointsFromTemplateSpec(spec);
    if (!spec || typeof spec.label !== "string" || !points.length) return null;
    return {
      label: spec.label,
      source: spec.source || "external",
      points: normalizeTemplatePoints(points),
    };
  }

  function flattenGlyphStrokes(strokes) {
    return strokes.flatMap((stroke, strokeIndex) => {
      if (strokeIndex === 0) return stroke;
      return stroke.slice();
    });
  }

  const TEMPLATES = [
    template("1", [[10, 0], [16, 4], [16, 36]]),
    template("2", [[2, 5], [14, 0], [27, 4], [25, 15], [4, 35], [30, 35]]),
    template("3", [[4, 3], [22, 0], [28, 11], [16, 18], [29, 25], [19, 36], [3, 33]]),
    template("3", [[4, 2], [28, 0], [38, 12], [26, 23], [38, 36], [21, 50], [2, 48]]),
    template("4", [[25, 0], [5, 22], [32, 22], [26, 0], [26, 38]]),
    template("5", [[30, 0], [7, 0], [5, 17], [23, 17], [31, 27], [22, 38], [5, 35]]),
    template("6", [[28, 4], [12, 2], [3, 20], [6, 36], [23, 39], [33, 29], [25, 18], [9, 22]]),
    template("7", [[3, 0], [32, 0], [17, 38]]),
    template("8", [[17, 0], [5, 8], [14, 18], [27, 10], [18, 0], [9, 22], [5, 34], [18, 40], [31, 31], [22, 20]]),
    template("9", [[27, 18], [15, 24], [3, 15], [8, 2], [24, 1], [34, 12], [30, 34], [14, 39]]),
    template("0", [[17, 0], [5, 7], [2, 22], [8, 36], [24, 38], [34, 27], [31, 8], [17, 0]]),
    template("L", [[0, 0], [0, 54], [32, 54]]),
    template("V", [[0, 0], [18, 56], [38, 0]]),
    template("A", [[0, 58], [20, 0], [42, 58], [10, 35], [31, 35]]),
    template("R", [[0, 58], [0, 0], [30, 4], [35, 22], [3, 31], [38, 58]]),
    template("P", [[0, 58], [0, 0], [30, 4], [34, 23], [4, 31]]),
    template("U", [[0, 0], [0, 38], [14, 56], [32, 38], [32, 0]]),
    template("O", [[20, 2], [7, 8], [2, 28], [9, 48], [26, 54], [38, 40], [34, 15], [20, 2]]),
    template("I", [[2, 0], [32, 0], [17, 0], [17, 56], [2, 56], [32, 56]]),
    template("Q", [[20, 2], [7, 8], [2, 28], [9, 48], [26, 54], [38, 40], [34, 15], [20, 2], [25, 37], [42, 58]]),
    template("N", [[3, 56], [3, 0], [36, 56], [36, 0]]),
    template("l", [[12, 0], [12, 40]]),
    template("a", [[26, 18], [13, 8], [2, 22], [6, 40], [24, 39], [30, 22], [28, 48]]),
    template("b", [[4, 0], [4, 54], [24, 47], [31, 33], [18, 25], [5, 29], [24, 20], [28, 7], [6, 2]]),
    template("c", [[32, 7], [16, 1], [3, 18], [5, 40], [22, 53], [36, 45]]),
    template("d", [[4, 0], [4, 54], [24, 48], [35, 30], [28, 10], [5, 0]]),
    template("o", [[15, 0], [4, 7], [1, 22], [10, 35], [25, 33], [33, 18], [25, 3], [15, 0]]),
    template("g", [[24, 8], [12, 3], [3, 13], [8, 28], [23, 28], [31, 17], [24, 8], [26, 31], [23, 45], [10, 48]]),
    template("p", [[4, 56], [4, 2], [27, 5], [34, 22], [8, 29]]),
    template("q", [[22, 11], [8, 9], [2, 23], [8, 39], [24, 38], [31, 21], [30, 55]]),
    template("r", [[4, 50], [4, 18], [18, 8], [31, 17]]),
    template("s", [[28, 4], [13, 1], [4, 10], [13, 20], [27, 23], [31, 34], [16, 40], [3, 35]]),
    template("e", [[32, 18], [18, 7], [3, 19], [8, 35], [33, 34], [28, 51], [6, 51]]),
    template("m", [[2, 55], [2, 18], [15, 7], [25, 20], [38, 7], [50, 18], [50, 55]]),
    template("f", [[28, 2], [13, 1], [10, 58], [2, 26], [30, 26]]),
    template("t", [[15, 3], [15, 55], [2, 21], [30, 21]]),
    template("i", [[12, 12], [12, 40], [12, 0], [13, 1]]),
    template("n", [[4, 38], [4, 12], [17, 4], [29, 13], [29, 39]]),
    template("u", [[2, 14], [2, 40], [15, 51], [29, 39], [29, 14]]),
    template("v", [[2, 12], [15, 50], [31, 12]]),
    template(",", [[4, 42], [2, 52], [0, 60]]),
    template("int", [[28, 0], [16, 2], [12, 24], [17, 54], [12, 84], [0, 88]]),
    template("(", [[20, 0], [8, 10], [5, 25], [8, 40], [20, 50]]),
    template(")", [[8, 0], [20, 10], [23, 25], [20, 40], [8, 50]]),
    template("sqrt", [[4, 34], [14, 48], [28, 18], [52, 18], [82, 18]]),
    template("sum", [[42, 0], [8, 0], [34, 24], [8, 48], [44, 48]]),
    template("Σ", [[42, 0], [8, 0], [34, 24], [8, 48], [44, 48]]),
    template("y", [[0, 0], [12, 18], [24, 0], [12, 18], [7, 38]]),
  ];

  let EXTERNAL_TEMPLATES = [];
  let DETEXIFY_SYMBOLS = [];
  const ALLOWED_DETEXIFY_COMMANDS = new Set([
    // Dictionary-checked against the decompiled MyScript Calculator resources:
    // assets/pack/reco_pref.xml loads equation-grm-calculator.res/equation-ak.res.
    "/",
    "[",
    "]",
    "|",
    "\\alpha",
    "\\angle",
    "\\approx",
    "\\beta",
    "\\cap",
    "\\cdot",
    "\\chi",
    "\\circ",
    "\\cong",
    "\\cup",
    "\\delta",
    "\\div",
    "\\emptyset",
    "\\epsilon",
    "\\equiv",
    "\\eta",
    "\\exists",
    "\\forall",
    "\\gamma",
    "\\geq",
    "\\gg",
    "\\in",
    "\\infty",
    "\\int",
    "\\iota",
    "\\kappa",
    "\\lambda",
    "\\leq",
    "\\ll",
    "\\mu",
    "\\nabla",
    "\\neq",
    "\\notin",
    "\\nu",
    "\\odot",
    "\\oplus",
    "\\otimes",
    "\\parallel",
    "\\partial",
    "\\perp",
    "\\phi",
    "\\pi",
    "\\pm",
    "\\prod",
    "\\propto",
    "\\psi",
    "\\rho",
    "\\sigma",
    "\\simeq",
    "\\sim",
    "\\sqrt{}",
    "\\subset",
    "\\subseteq",
    "\\sum",
    "\\supset",
    "\\supseteq",
    "\\tau",
    "\\theta",
    "\\times",
    "\\upsilon",
    "\\varphi",
    "\\varpi",
    "\\vartheta",
    "\\vee",
    "\\wedge",
    "\\xi",
    "\\zeta",
    "\\Delta",
    "\\Gamma",
    "\\Lambda",
    "\\Omega",
    "\\Phi",
    "\\Pi",
    "\\Psi",
    "\\Sigma",
    "\\Theta",
    "\\Upsilon",
    "\\Xi",
  ]);

  function isAllowedDetexifyCommand(label) {
    const text = String(label || "");
    return ALLOWED_DETEXIFY_COMMANDS.has(text);
  }

  function setExternalTemplates(templateSpecs = []) {
    EXTERNAL_TEMPLATES = Array.isArray(templateSpecs)
      ? templateSpecs.map(externalTemplate).filter(Boolean)
      : [];
    return EXTERNAL_TEMPLATES.length;
  }

  function detexifySamplesFromSpec(spec) {
    if (!spec) return [];
    const samples = Array.isArray(spec.samples) ? spec.samples : [];
    return samples
      .map((sample) => {
        const strokes = Array.isArray(sample?.strokes) ? sample.strokes : Array.isArray(sample) ? sample : [];
        const prepared = preprocessDetexifyStrokes(strokes);
        return prepared.length ? flattenGlyphStrokes(prepared) : null;
      })
      .filter(Boolean);
  }

  function detexifySymbol(spec) {
    if (!spec || typeof spec !== "object") return null;
    const id = String(spec.id || spec.symbolId || "");
    const label = String(spec.command || spec.label || "");
    if (!id || !label) return null;
    if (!isAllowedDetexifyCommand(label)) return null;
    const samples = detexifySamplesFromSpec(spec);
    if (!samples.length) return null;
    return {
      id,
      label,
      package: spec.package || "",
      fontenc: spec.fontenc || "",
      mode: spec.mode || "",
      samples,
    };
  }

  function setDetexifySymbols(payload = []) {
    const symbolSpecs = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.symbols)
        ? payload.symbols
        : [];
    DETEXIFY_SYMBOLS = symbolSpecs.map(detexifySymbol).filter(Boolean);
    return DETEXIFY_SYMBOLS.length;
  }

  function samePoint(a, b) {
    return a && b && a.x === b.x && a.y === b.y;
  }

  function unduplicatePoints(points) {
    if (points.length < 2) return points.slice();
    const result = [points[0]];
    points.slice(1).forEach((point) => {
      if (distance(point, result[result.length - 1]) > EPSILON) result.push(point);
    });
    return result;
  }

  function smoothPoints(points) {
    if (points.length < 3) return points.slice();
    const result = [points[0]];
    for (let index = 0; index + 2 < points.length; index += 1) {
      result.push({
        x: (points[index].x + points[index + 1].x + points[index + 2].x) / 3,
        y: (points[index].y + points[index + 1].y + points[index + 2].y) / 3,
      });
    }
    result.push(points[points.length - 1]);
    return result;
  }

  function aspectRefitStroke(stroke) {
    if (!stroke.length) return [];
    const bounds = pointsBounds(stroke);
    if (bounds.width <= EPSILON && bounds.height <= EPSILON) return stroke.map(() => ({ x: 0.5, y: 0.5 }));
    const scale = Math.min(1 / Math.max(bounds.width, EPSILON), 1 / Math.max(bounds.height, EPSILON));
    const fittedWidth = bounds.width * scale;
    const fittedHeight = bounds.height * scale;
    const offsetX = (1 - fittedWidth) / 2;
    const offsetY = (1 - fittedHeight) / 2;
    return stroke.map((point) => ({
      x: (point.x - bounds.minX) * scale + offsetX,
      y: (point.y - bounds.minY) * scale + offsetY,
    }));
  }

  function redistributeStroke(stroke, count) {
    return resamplePoints(stroke, count);
  }

  function turnAngle(a, b, c) {
    const vx = b.x - a.x;
    const vy = b.y - a.y;
    const wx = c.x - b.x;
    const wy = c.y - b.y;
    const denominator = Math.hypot(vx, vy) * Math.hypot(wx, wy);
    if (denominator <= EPSILON) return 0;
    const value = Math.max(-1, Math.min(1, (vx * wx + vy * wy) / denominator));
    return Math.acos(value);
  }

  function dominantPoints(angle, points) {
    if (points.length < 3) return points.slice();
    const result = [points[0]];
    let current = points[0];
    let middle = points[1];
    for (let index = 2; index < points.length; index += 1) {
      const next = points[index];
      if (turnAngle(current, middle, next) >= angle) {
        result.push(middle);
        current = middle;
      }
      middle = next;
    }
    result.push(middle);
    return result;
  }

  function preprocessDetexifyStrokes(strokes) {
    const clean = normalizeStrokes(strokes).slice(0, 10);
    const dominantAngle = (2 * Math.PI * 15) / 360;
    return clean
      .map((stroke) => dominantPoints(
        dominantAngle,
        unduplicatePoints(redistributeStroke(aspectRefitStroke(smoothPoints(unduplicatePoints(stroke))), 10)),
      ))
      .filter((stroke) => stroke.length > 0);
  }

  function manhattanDistance(a, b) {
    return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  }

  function greedyDtw(first, second) {
    if (!first.length && !second.length) return Infinity;
    if (!first.length) return greedyDtw(second, first);
    if (!second.length) return Infinity;
    let s = first;
    let o = second;
    let sIndex = 0;
    let oIndex = 0;
    let result = manhattanDistance(s[sIndex], o[oIndex]);
    let pathCount = 1;

    while (s.length - sIndex > 1 && o.length - oIndex > 1) {
      const left = manhattanDistance(s[sIndex + 1], o[oIndex]);
      const middle = manhattanDistance(s[sIndex + 1], o[oIndex + 1]);
      const right = manhattanDistance(s[sIndex], o[oIndex + 1]);
      const best = Math.min(left, middle, right);
      if (left === best) {
        sIndex += 1;
        result += left;
      } else if (middle === best) {
        sIndex += 1;
        oIndex += 1;
        result += middle;
      } else {
        oIndex += 1;
        result += right;
      }
      pathCount += 1;
    }

    if (o.length - oIndex === 1) {
      const tmp = o;
      const tmpIndex = oIndex;
      o = s;
      oIndex = sIndex;
      s = tmp;
      sIndex = tmpIndex;
    }

    for (let index = oIndex + 1; index < o.length; index += 1) {
      result += manhattanDistance(s[sIndex], o[index]);
      pathCount += 1;
    }

    return result / Math.max(1, pathCount);
  }

  function detexifyMatch(strokes, options = {}) {
    if (!DETEXIFY_SYMBOLS.length || options.disableDetexify) return [];
    const unknown = flattenGlyphStrokes(preprocessDetexifyStrokes(strokes));
    if (!unknown.length) return [];
    const limit = Math.max(1, Math.min(12, Number(options.detexifyLimit || 6) || 6));
    const meanNearest = Math.max(1, Math.min(4, Number(options.detexifyMeanNearest || 2) || 2));
    return DETEXIFY_SYMBOLS.map((symbol) => {
      const distances = symbol.samples
        .map((sample) => greedyDtw(unknown, sample))
        .sort((a, b) => a - b);
      const nearest = distances.slice(0, meanNearest);
      const score = nearest.reduce((sum, value) => sum + value, 0) / Math.max(1, nearest.length);
      return {
        label: symbol.label,
        source: "detexify-next",
        score,
        confidence: Math.max(0.1, Math.min(0.98, 1 - score * 2.2)),
        detexifyId: symbol.id,
        package: symbol.package,
        fontenc: symbol.fontenc,
      };
    }).sort((a, b) => a.score - b.score).slice(0, limit);
  }

  function mergeCandidateAlternatives(templateAlternatives, detexifyAlternatives) {
    const byLabel = new Map();
    [...detexifyAlternatives, ...templateAlternatives].forEach((candidate) => {
      if (!candidate?.label) return;
      const existing = byLabel.get(candidate.label);
      if (!existing || Number(candidate.score || 0) < Number(existing.score || Infinity)) {
        byLabel.set(candidate.label, candidate);
      }
    });
    return [...byLabel.values()].sort((a, b) => Number(a.score || 0) - Number(b.score || 0)).slice(0, 6);
  }

  function templateSet(options = {}) {
    const optionTemplates = Array.isArray(options.externalTemplates)
      ? options.externalTemplates.map(externalTemplate).filter(Boolean)
      : [];
    return [...EXTERNAL_TEMPLATES, ...optionTemplates, ...TEMPLATES];
  }

  function templateMatch(points, options = {}, strokes = []) {
    const normalized = normalizeTemplatePoints(points);
    const scored = templateSet(options).map((candidate) => {
      let forwardScore = 0;
      let reverseScore = 0;
      for (let index = 0; index < TEMPLATE_POINT_COUNT; index += 1) {
        forwardScore += distance(normalized[index], candidate.points[index]);
        reverseScore += distance(normalized[index], candidate.points[TEMPLATE_POINT_COUNT - 1 - index]);
      }
      const score = Math.min(forwardScore, reverseScore) / TEMPLATE_POINT_COUNT;
      return { label: candidate.label, source: candidate.source, score };
    }).sort((a, b) => a.score - b.score);

    const best = scored[0];
    const confidence = Math.max(0.1, Math.min(0.98, 1 - best.score * 2.4));
    const alternatives = scored.slice(0, 4).map((candidate) => ({
      label: candidate.label,
      source: candidate.source,
      score: candidate.score,
      confidence: Math.max(0.1, Math.min(0.98, 1 - candidate.score * 2.4)),
    }));
    const detexifyAlternatives = detexifyMatch(strokes, options);
    const detexifyBest = detexifyAlternatives[0];
    const shouldPreferDetexify = Boolean(detexifyBest && (
      detexifyBest.score <= 0.16 ||
      detexifyBest.score <= best.score * 0.82
    ));
    const combinedAlternatives = mergeCandidateAlternatives(alternatives, detexifyAlternatives);
    const chosen = shouldPreferDetexify ? detexifyBest : best;
    return {
      label: chosen.label,
      source: chosen.source,
      confidence: shouldPreferDetexify ? detexifyBest.confidence : confidence,
      score: chosen.score,
      detexifyId: chosen.detexifyId || "",
      package: chosen.package || "",
      fontenc: chosen.fontenc || "",
      alternatives: combinedAlternatives,
      ambiguous: combinedAlternatives[1] ? combinedAlternatives[1].score - combinedAlternatives[0].score < 0.012 : false,
    };
  }

  function glyphResult(label, confidence, group, alternatives = []) {
    return {
      label,
      confidence,
      strokes: group.strokes,
      strokeIndices: group.strokeIndices || [],
      bounds: group.bounds,
      alternatives,
    };
  }

  function classifySpecialGlyph(group) {
    const features = group.strokes.map((stroke, index) => strokeFeature(stroke, index));
    const bounds = group.bounds;

    if (group.strokes.length === 1) {
      const feature = features[0];
      const returnsToSameSide = Math.abs(feature.first.x - feature.last.x) <= Math.max(5, bounds.width * 0.35);
      if (isOneStrokeFour(feature)) {
        return glyphResult("4", 0.82, group);
      }
      if (bounds.height >= 30 && bounds.width <= Math.max(18, bounds.height * 0.24) && !returnsToSameSide) {
        return glyphResult("1", 0.88, group);
      }
    }

    if (group.strokes.length >= 2) {
      const horizontals = features.filter(isHorizontalLine);
      if (horizontals.length >= 2 && horizontals.length === features.length) {
        return glyphResult("=", 0.88, group);
      }

      const topHorizontal = horizontals.find((feature) => feature.bounds.centerY <= bounds.minY + bounds.height * 0.34);
      const body = features.find((feature) => feature !== topHorizontal);
      if (topHorizontal && body && overlapRatio(topHorizontal.bounds, body.bounds, "x") >= 0.28) {
        return glyphResult("5", 0.78, group);
      }
    }

    return null;
  }

  function classifyGlyph(group, options = {}) {
    if (group.hint) {
      return {
        label: group.hint,
        confidence: group.hint === "?" ? 0.86 : 0.9,
        strokes: group.strokes,
        strokeIndices: group.strokeIndices || [],
        bounds: group.bounds,
        alternatives: [],
      };
    }

    const stroke = group.strokes[0];
    const feature = strokeFeature(stroke, 0);
    const special = classifySpecialGlyph(group);
    if (special) return special;

    if (group.strokes.length === 1 && isDot(feature)) {
      return glyphResult(".", 0.9, group);
    }
    if (isRadicalFeature(feature)) {
      return glyphResult("sqrt", 0.86, group);
    }
    if (group.strokes.length === 1 && isDiagonalLine(feature)) {
      return glyphResult("/", 0.82, group);
    }
    if (group.strokes.length === 1 && isHorizontalLine(feature)) {
      return glyphResult("-", 0.7, group);
    }

    const match = templateMatch(flattenGlyphStrokes(group.strokes), options, group.strokes);
    if (match.label === "0") {
      const sixAlternative = match.alternatives.find((item) => item.label === "6");
      const startsAtUpperRight = feature.first.x >= group.bounds.centerX && feature.first.y <= group.bounds.minY + group.bounds.height * 0.3;
      if (sixAlternative && sixAlternative.score - match.score < 0.055 && startsAtUpperRight) {
        return glyphResult("6", Math.max(0.68, sixAlternative.confidence), group, match.alternatives);
      }
    }
    return {
      label: match.label,
      source: match.source,
      detexifyId: match.detexifyId,
      confidence: match.confidence,
      strokes: group.strokes,
      strokeIndices: group.strokeIndices || [],
      bounds: group.bounds,
      alternatives: match.alternatives,
      ambiguous: match.ambiguous,
    };
  }

  function isVariableLabel(label) {
    return /^[a-zA-Z]$/.test(label);
  }

  function matchesWord(labels, index, word) {
    const chars = word.split("");
    if (index + chars.length > labels.length) return false;
    return chars.every((char, offset) => {
      const label = labels[index + offset];
      if (char === "l") return label === "l" || label === "1" || label === "6";
      if (char === "o") return label === "o" || label === "0";
      if (char === "g") return label === "g" || label === "9" || label === "y" || label === "4";
      return label === char;
    });
  }

  function findClosingParen(labels, startIndex) {
    let depth = 0;
    for (let index = startIndex; index < labels.length; index += 1) {
      if (labels[index] === "(") depth += 1;
      if (labels[index] === ")") {
        depth -= 1;
        if (depth === 0) return index;
      }
    }
    return -1;
  }

  const TOMC_VARIABLE_TERMINATOR_LABELS = new Set([
    "+",
    "-",
    "=",
    "/",
    "*",
    "\u00d7",
    "\u00f7",
    "^",
    "%",
    "!",
    "sqrt",
    "\\sqrt{}",
    "sum",
    "int",
    "(",
    ")",
    ".",
    ",",
    "|",
    "[",
    "]",
    "\\times",
    "\\div",
    "\\cdot",
    "\\pm",
    "\\mp",
    "\\leq",
    "\\geq",
    "\\neq",
    "\\approx",
    "\\simeq",
  ]);

  function isTomcVariableTerminator(label) {
    return !label || label === "?" || TOMC_VARIABLE_TERMINATOR_LABELS.has(label);
  }

  const TOMC_LAYOUT_OPERATOR_LABELS = new Set(
    [...TOMC_VARIABLE_TERMINATOR_LABELS].filter((label) => label !== "int"),
  );

  function formatLabels(labels) {
    let output = "";
    for (let index = 0; index < labels.length; index += 1) {
      const label = labels[index];
      const next = labels[index + 1];

      if (label === "sum") {
        output += "\\sum";
        continue;
      }

      if (label === "int") {
        output += "\\int";
        continue;
      }

      if (matchesWord(labels, index, "log")) {
        const afterWord = index + 3;
        if (labels[afterWord] === "(") {
          const closeIndex = findClosingParen(labels, afterWord);
          if (closeIndex > afterWord) {
            output += `\\log(${formatLabels(labels.slice(afterWord + 1, closeIndex))})`;
            index = closeIndex;
            continue;
          }
        }
        output += "\\log";
        index += 2;
        continue;
      }

      if (matchesWord(labels, index, "sin")) {
        output += "\\sin";
        index += 2;
        continue;
      }

      if (label === "sqrt") {
        if (next === "(") {
          const closeIndex = findClosingParen(labels, index + 1);
          if (closeIndex > index + 1) {
            output += `\\sqrt{${formatLabels(labels.slice(index + 2, closeIndex))}}`;
            index = closeIndex;
            continue;
          }
        }
        output += `\\sqrt{${formatLabels(labels.slice(index + 1))}}`;
        break;
      }

      if (label === "Σ") {
        output += "\\sum";
        continue;
      }

      if (label === "?" && next && isVariableLabel(next)) {
        output += `?${next}`;
        index += 1;
        continue;
      }
      if (label === "^" && next) {
        output += `^{${next}}`;
        index += 1;
        continue;
      }
      output += label;
    }
    return output;
  }

  function formatTomcLabels(labels) {
    let output = "";
    const readLetters = (startIndex) => {
      let index = startIndex;
      let text = "";
      while (index < labels.length && isVariableLabel(labels[index])) {
        text += labels[index];
        index += 1;
      }
      return { text, endIndex: index };
    };
    const isVariableCandidateLabel = (label) => (
      isVariableLabel(label) ||
      isDigitLabel(label) ||
      label === "x"
    );
    const variableWords = ["Quantity", "Lifetime", "Revenue", "Price", "ARPU", "LTV", "ROI"];
    const variableLabelMatchesChar = (label, char) => {
      const lower = char.toLowerCase();
      if (label === char || label.toLowerCase() === lower) return true;
      if (lower === "a") return label === "4" || label === "q" || label === "6";
      if (lower === "c") return label === "2" || label === "(" || label === "C";
      if (lower === "e") return label === "4" || label === "5" || label === "l";
      if (lower === "i") return label === "1" || label === "l" || label === "I";
      if (lower === "l") return label === "1" || label === "I" || label === "(";
      if (lower === "n") return label === "u" || label === "4" || label === "e";
      if (lower === "o") return label === "0" || label === "O" || label === "Q" || label === "d";
      if (lower === "r") return label === "4" || label === "R" || label === "a";
      if (lower === "s") return label === "5";
      if (lower === "t") return label === "+" || label === "T";
      if (lower === "u") return label === "U" || label === "v" || label === "0";
      if (lower === "v") return label === "V" || label === "7" || label === "y";
      if (lower === "y") return label === "4" || label === "7";
      if (lower === "p") return label === "P" || label === "1";
      return false;
    };
    const readExplicitVariableWord = (startIndex) => {
      const candidates = variableWords.filter((word) => {
        if (startIndex + word.length > labels.length) return false;
        return word.split("").every((char, offset) => variableLabelMatchesChar(labels[startIndex + offset], char));
      });
      if (!candidates.length) return null;
      const best = candidates.sort((a, b) => b.length - a.length)[0];
      return { text: best, endIndex: startIndex + best.length };
    };
    const explicitVariableChar = (label, index, text) => {
      const nextLabel = labels[index + 1] || "";
      const previousChar = text[text.length - 1] || "";

      if (isVariableLabel(label)) return label;
      if (label === "0") return "O";
      if (label === "1") return previousChar ? "i" : "l";
      if (label === "2") return "c";
      if (label === "3") return "E";
      if (label === "4") {
        if (previousChar === "A" && (nextLabel === "P" || nextLabel === "U" || isVariableLabel(nextLabel))) return "R";
        if (/[a-z]$/.test(text) || nextLabel === "+" || nextLabel === "1") return "e";
        return "a";
      }
      if (label === "5") return "s";
      if (label === "6") return "b";
      if (label === "7") return "V";
      if (label === "8") return "B";
      if (label === "9") return "g";
      if (label === "x") return text && labels[index + 1] === "?" ? "" : "x";
      return "";
    };
    const isExplicitVariableTerminator = (label, index, text) => {
      if (isTomcVariableTerminator(label)) return true;
      if (label === "x" && text && labels[index + 1] === "?") return true;
      return false;
    };
    const readExplicitVariable = (startIndex) => {
      const word = readExplicitVariableWord(startIndex);
      if (word) return word;
      let index = startIndex;
      let text = "";
      while (index < labels.length && !isExplicitVariableTerminator(labels[index], index, text)) {
        const char = explicitVariableChar(labels[index], index, text);
        if (char) text += char;
        index += 1;
      }
      return { text, endIndex: index };
    };
    const bareMathFallback = (label) => {
      if (label === "o" || label === "O" || label === "Q" || label === "d") return "0";
      if (label === "l" || label === "i" || label === "I" || label === "R") return "1";
      if (label === "L" || label === "c") return "2";
      if (label === "A" || label === "a") return "4";
      if (label === "s" || label === "S") return "5";
      if (label === "b" || label === "U") return "6";
      if (label === "V" || label === "v" || label === "f") return "7";
      if (label === "g" || label === "q") return "9";
      if (label === "T" || label === "t") return "+";
      if (label === "x") return "*";
      return "?";
    };
    const explicitVariableFallback = (label) => {
      if (label === "0") return "O";
      if (label === "2") return "c";
      if (label === "4") return "a";
      if (label === "6") return "b";
      if (label === "7") return "V";
      if (label === "9") return "g";
      return "";
    };

    for (let index = 0; index < labels.length; index += 1) {
      const label = labels[index];
      const next = labels[index + 1];

      if (label === "sum") {
        output += "\\sum";
        continue;
      }

      if (label === "int") {
        output += "\\int";
        continue;
      }

      if (matchesWord(labels, index, "log")) {
        const afterWord = index + 3;
        if (labels[afterWord] === "(") {
          const closeIndex = findClosingParen(labels, afterWord);
          if (closeIndex > afterWord) {
            output += `\\log(${formatTomcLabels(labels.slice(afterWord + 1, closeIndex))})`;
            index = closeIndex;
            continue;
          }
        }
        output += "\\log";
        index += 2;
        continue;
      }

      if (matchesWord(labels, index, "sin")) {
        output += "\\sin";
        index += 2;
        continue;
      }

      if (label === "sqrt") {
        if (next === "(") {
          const closeIndex = findClosingParen(labels, index + 1);
          if (closeIndex > index + 1) {
            output += `\\sqrt{${formatTomcLabels(labels.slice(index + 2, closeIndex))}}`;
            index = closeIndex;
            continue;
          }
        }
        output += `\\sqrt{${formatTomcLabels(labels.slice(index + 1))}}`;
        break;
      }

      if (label === "?" && next) {
        const variable = readExplicitVariable(index + 1);
        if (variable.text || variable.endIndex > index + 1) {
          output += variable.text ? `?${variable.text}` : "?";
          index = variable.endIndex - 1;
          continue;
        }
      }

      if (label === "?" && next && isVariableLabel(next)) {
        const variable = readLetters(index + 1);
        output += `?${variable.text}`;
        index = variable.endIndex - 1;
        continue;
      }

      if (label === "?" && next) {
        const variable = explicitVariableFallback(next);
        if (variable) {
          output += `?${variable}`;
          index += 1;
          continue;
        }
      }

      if (isVariableLabel(label)) {
        const variable = readLetters(index);
        output += variable.text.split("").map(bareMathFallback).join("");
        index = variable.endIndex - 1;
        continue;
      }

      if (label === "^" && next) {
        output += `^{${next}}`;
        index += 1;
        continue;
      }

      output += label;
    }
    return output;
  }

  function hasAlternative(glyph, label) {
    return Boolean((glyph.alternatives || []).some((item) => item.label === label));
  }

  function median(values) {
    if (!values.length) return 0;
    const sorted = values.slice().sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  }

  function formatPositionedTokens(tokens) {
    if (!tokens.length) return "";
    const usefulTokens = tokens.filter((token) => token.bounds.height > 4 && token.bounds.width > 2);
    const medianHeight = median(usefulTokens.map((token) => token.bounds.height));
    const baselineCandidates = usefulTokens.filter((token) => (
      token.bounds.height >= medianHeight * 0.78 &&
      token.label !== "." &&
      token.label !== ","
    ));
    const baselineY = median((baselineCandidates.length ? baselineCandidates : usefulTokens).map((token) => token.bounds.centerY));
    const baselineHeight = Math.max(18, median((baselineCandidates.length ? baselineCandidates : usefulTokens).map((token) => token.bounds.height)));
    const sorted = tokens.slice().sort((a, b) => {
      if (Math.abs(a.bounds.minX - b.bounds.minX) > 2) return a.bounds.minX - b.bounds.minX;
      return a.bounds.minY - b.bounds.minY;
    });

    const kindFor = (token) => {
      if (token.label === "." || token.label === "," || token.label === "?") return "";
      if (isOperatorLabel(token.label)) return "";
      const scriptLikeHeight = isDigitLabel(token.label)
        ? baselineHeight * 0.9
        : baselineHeight * 0.72;
      const previousBase = sorted
        .filter((candidate) => (
          candidate !== token &&
          candidate.bounds.centerX < token.bounds.centerX &&
          candidate.label !== "." &&
          candidate.label !== "," &&
          (!isOperatorLabel(candidate.label) || candidate.label === ")")
        ))
        .sort((a, b) => b.bounds.centerX - a.bounds.centerX)[0];
      if (previousBase &&
        token.bounds.height <= (isDigitLabel(token.label) ? previousBase.bounds.height * 0.96 : previousBase.bounds.height * 0.72) &&
        token.bounds.minY < previousBase.bounds.minY - 6 &&
        token.bounds.centerY < previousBase.bounds.centerY - previousBase.bounds.height * 0.16
      ) {
        return "sup";
      }
      const smaller = token.bounds.height <= scriptLikeHeight;
      const above = token.bounds.maxY < baselineY - baselineHeight * 0.05 ||
        token.bounds.centerY < baselineY - baselineHeight * 0.35;
      const below = token.bounds.minY > baselineY + baselineHeight * 0.1;
      if (smaller && above) return "sup";
      if (smaller && below) return "sub";
      return "";
    };

    const tokenKinds = new Map();
    sorted.forEach((token) => tokenKinds.set(token, kindFor(token)));
    const baseTokens = sorted.filter((token) => !tokenKinds.get(token));
    const attachments = new Map();

    sorted.forEach((token) => {
      const kind = tokenKinds.get(token);
      if (!kind) return;
      const candidates = baseTokens
        .filter((base) => (
          (!isOperatorLabel(base.label) || base.label === ")") &&
          base.bounds.centerX <= token.bounds.centerX + Math.max(22, base.bounds.width * 0.55) &&
          token.bounds.minX <= base.bounds.maxX + Math.max(46, base.bounds.width * 1.25)
        ))
        .sort((a, b) => Math.abs(token.bounds.centerX - a.bounds.centerX) - Math.abs(token.bounds.centerX - b.bounds.centerX));
      const base = candidates[0];
      if (!base) {
        tokenKinds.set(token, "");
        baseTokens.push(token);
        return;
      }
      if (!attachments.has(base)) attachments.set(base, { sup: [], sub: [] });
      attachments.get(base)[kind].push(token);
    });

    let output = "";
    let pending = [];
    const takePendingExplicitVariableLabels = () => {
      let questionIndex = -1;
      for (let index = pending.length - 1; index >= 0; index -= 1) {
        if (pending[index].label === "?") {
          questionIndex = index;
          break;
        }
      }
      if (questionIndex < 0) return [];
      const tail = pending.slice(questionIndex);
      pending = pending.slice(0, questionIndex);
      return tail.map((token) => token.label);
    };
    const flushPending = () => {
      if (!pending.length) return;
      output += formatTomcLabels(pending.map((token) => token.label));
      pending = [];
    };

    sorted.forEach((token) => {
      if (tokenKinds.get(token)) return;
      const tokenAttachments = attachments.get(token);
      if (!tokenAttachments) {
        pending.push(token);
        return;
      }
      const baseLabels = [...takePendingExplicitVariableLabels(), token.label];
      flushPending();
      output += formatTomcLabels(baseLabels);
      if (tokenAttachments.sub.length) {
        output += `_{${formatPositionedTokens(tokenAttachments.sub)}}`;
      }
      if (tokenAttachments.sup.length) {
        output += `^{${formatPositionedTokens(tokenAttachments.sup)}}`;
      }
    });
    flushPending();
    return output;
  }

  function isDigitLabel(label) {
    return /^[0-9]$/.test(label);
  }

  function isOperatorLabel(label) {
    return TOMC_LAYOUT_OPERATOR_LABELS.has(label);
  }

  function isNumberishLabel(label) {
    return isDigitLabel(label) || label === "o" || label === "O" || label === "l" || label === "i" || label === "y";
  }

  function isHorizontalGlyph(glyph) {
    if (!glyph) return false;
    const bounds = glyph.bounds || {};
    return (
      glyph.label === "-" ||
      hasAlternative(glyph, "-") ||
      (
        Number.isFinite(bounds.width) &&
        Number.isFinite(bounds.height) &&
        bounds.width >= 12 &&
        bounds.width >= Math.max(1, bounds.height) * 1.65
      )
    );
  }

  function areStackedMinusGlyphs(a, b) {
    if (!a || !b || !isHorizontalGlyph(a) || !isHorizontalGlyph(b)) return false;
    const gap = Math.abs(a.bounds.centerY - b.bounds.centerY);
    const maxWidth = Math.max(a.bounds.width, b.bounds.width);
    return (
      gap >= 4 &&
      gap <= 40 &&
      overlapRatio(a.bounds, b.bounds, "x") >= 0.28 &&
      Math.abs(a.bounds.centerX - b.bounds.centerX) <= Math.max(28, maxWidth * 0.38)
    );
  }

  function isLogSequence(glyphs, index) {
    const first = glyphs[index]?.label;
    const second = glyphs[index + 1]?.label;
    const third = glyphs[index + 2]?.label;
    return (
      ["l", "1", "6"].includes(first) &&
      ["o", "0", "O"].includes(second) &&
      ["g", "9", "y"].includes(third)
    );
  }

  function coerceBusinessLetter(label, glyph, previousLabel, nextLabel) {
    const inLetterRun = (
      previousLabel === "?" ||
      (previousLabel && isVariableLabel(previousLabel)) ||
      (nextLabel && isVariableLabel(nextLabel))
    );
    if (!inLetterRun) return label;
    if (previousLabel === "?") {
      if (label === "0") return hasAlternative(glyph, "u") ? "u" : "O";
      if (label === "1") return hasAlternative(glyph, "L") ? "L" : "l";
      if (label === "2") return "c";
      if (label === "3") return hasAlternative(glyph, "E") ? "E" : "B";
      if (label === "4") return hasAlternative(glyph, "u") ? "u" : "a";
      if (label === "5") return "s";
      if (label === "6") return "b";
      if (label === "7") return "V";
      if (label === "8") return "B";
      if (label === "9") return "g";
      if (label === "y" && hasAlternative(glyph, "u")) return "u";
    }
    if (label === "(" && hasAlternative(glyph, "L")) return "L";
    if (label === "2" && hasAlternative(glyph, "c")) return "c";
    if (label === "4" && hasAlternative(glyph, "a")) return "a";
    if (label === "6" && hasAlternative(glyph, "b")) return "b";
    if (label === "7" && hasAlternative(glyph, "V")) return "V";
    if (label === "9" && hasAlternative(glyph, "g")) return "g";
    if ((label === "0" || label === "o") && hasAlternative(glyph, "V")) return "V";
    if (label === "1" && hasAlternative(glyph, "P")) return "P";
    if ((label === "5" || label === "s") && hasAlternative(glyph, "e")) return "e";
    if (label === "+" && hasAlternative(glyph, "t")) return "t";
    return label;
  }

  function normalizeGlyphLabels(glyphs) {
    const normalized = [];
    for (let index = 0; index < glyphs.length; index += 1) {
      const glyph = glyphs[index];
      const next = glyphs[index + 1];
      const previousLabel = normalized[normalized.length - 1] || "";
      let label = glyph.label;

      if (isLogSequence(glyphs, index)) {
        normalized.push("l", "o", "g");
        index += 2;
        continue;
      }

      if (areStackedMinusGlyphs(glyph, next)) {
        normalized.push("=");
        index += 1;
        continue;
      }

      const nextLabel = next ? next.label : "";
      const previousRawLabel = glyphs[index - 1] ? glyphs[index - 1].label : "";
      label = coerceBusinessLetter(label, glyph, previousRawLabel, nextLabel);
      if (previousLabel === "?") {
        if (label === "1") label = "l";
        if (label === "2") label = "c";
        if (label === "3") label = "E";
        if (label === "4") label = "a";
        if (label === "5") label = "s";
        if (label === "6") label = "b";
        if (label === "7") label = "V";
        if (label === "8") label = "B";
        if (label === "9") label = "g";
        if (label === "0") label = "O";
      }
      const nextIsZeroLike = nextLabel === "0" || nextLabel === "o" || nextLabel === "O";
      const startsNumber = !previousLabel || isOperatorLabel(previousLabel);
      if ((label === "7" || label === "6" || label === "l" || label === "i") && nextIsZeroLike && startsNumber) {
        label = "1";
      }

      if ((label === "1" || label === "l" || label === "i") && previousLabel === "O") {
        label = "I";
      }

      if (label === "l" && previousLabel && isVariableLabel(previousLabel) && hasAlternative(glyph, "e")) {
        label = "e";
      }

      if (label === "1" && previousLabel && isVariableLabel(previousLabel) && hasAlternative(glyph, "y")) {
        label = "y";
      }

      if ((label === "o" || label === "O") && !(
        label === "O" &&
        previousLabel &&
        isVariableLabel(previousLabel)
      ) && (
        isDigitLabel(previousLabel) ||
        isDigitLabel(nextLabel) ||
        isOperatorLabel(previousLabel) ||
        isOperatorLabel(nextLabel)
      )) {
        label = "0";
      }

      const numericSlot = Boolean(previousLabel) && (
        isOperatorLabel(previousLabel) ||
        isDigitLabel(previousLabel) ||
        isDigitLabel(nextLabel)
      );
      if ((label === "y" || label === "9") &&
        numericSlot &&
        !(label === "y" && previousLabel && isVariableLabel(previousLabel)) &&
        (hasAlternative(glyph, "4") || label === "y")
      ) {
        label = "4";
      }

      if (label === "6" && nextLabel === "o" && glyphs[index + 2] && ["g", "9", "y"].includes(glyphs[index + 2].label)) {
        label = "l";
      }

      if (label === "7" && hasAlternative(glyph, "+") && previousLabel && nextLabel && (
        isDigitLabel(previousLabel) ||
        isVariableLabel(previousLabel) ||
        previousLabel === ")" ||
        previousLabel === "?"
      ) && (
        isDigitLabel(nextLabel) ||
        isVariableLabel(nextLabel) ||
        nextLabel === "?" ||
        nextLabel === "("
      )) {
        label = "+";
      }

      if (label === "+" &&
        glyph.bounds.height >= Math.max(40, glyph.bounds.width * 1.2) &&
        previousLabel &&
        isVariableLabel(previousLabel) &&
        nextLabel &&
        isVariableLabel(nextLabel)
      ) {
        normalized.push("t");
      } else if (label === "x" && previousLabel && (
        isVariableLabel(previousLabel) ||
        isDigitLabel(previousLabel) ||
        previousLabel === ")"
      ) && nextLabel && (
        nextLabel === "?" ||
        isVariableLabel(nextLabel) ||
        isDigitLabel(nextLabel) ||
        nextLabel === "("
      )) {
        normalized.push("*");
      } else {
        normalized.push(label);
      }
    }

    return normalized;
  }

  function variableDisplayWords() {
    return ["Quantity", "Lifetime", "Revenue", "Price", "ARPU", "LTV", "ROI"];
  }

  function variableDisplayMatchesChar(label, char) {
    const lower = char.toLowerCase();
    if (label === char || label.toLowerCase() === lower) return true;
    if (lower === "a") return label === "4" || label === "q" || label === "6";
    if (lower === "c") return label === "2" || label === "(" || label === "C";
    if (lower === "e") return label === "4" || label === "5" || label === "l";
    if (lower === "i") return label === "1" || label === "l" || label === "I";
    if (lower === "l") return label === "1" || label === "I" || label === "(";
    if (lower === "n") return label === "u" || label === "4" || label === "e";
    if (lower === "o") return label === "0" || label === "O" || label === "Q" || label === "d";
    if (lower === "p") return label === "P" || label === "1";
    if (lower === "r") return label === "4" || label === "R" || label === "a";
    if (lower === "s") return label === "5";
    if (lower === "t") return label === "+" || label === "T";
    if (lower === "u") return label === "U" || label === "v" || label === "0";
    if (lower === "v") return label === "V" || label === "7" || label === "y";
    if (lower === "y") return label === "4" || label === "7";
    return false;
  }

  function readVariableDisplayWord(labels, startIndex) {
    const candidates = variableDisplayWords().filter((word) => {
      if (startIndex + word.length > labels.length) return false;
      return word.split("").every((char, offset) => variableDisplayMatchesChar(labels[startIndex + offset], char));
    });
    if (!candidates.length) return null;
    const text = candidates.sort((a, b) => b.length - a.length)[0];
    return { text, endIndex: startIndex + text.length };
  }

  function bestLetterAlternative(glyph) {
    return (glyph.alternatives || []).find((item) => /^[a-zA-Z]$/.test(item.label));
  }

  function variableDisplayFallback(label, glyph, labels, index, text) {
    const nextLabel = labels[index + 1] || "";
    const previousChar = text[text.length - 1] || "";
    if (isVariableLabel(label)) return label;

    const canUseLetterAlternative = /^[a-zA-Z0-9]$/.test(label);
    const alternative = canUseLetterAlternative ? bestLetterAlternative(glyph) : null;
    if (alternative && alternative.confidence >= 0.32) return alternative.label;
    if (!canUseLetterAlternative) return "";

    if (label === "0") return "O";
    if (label === "1") return text ? "i" : "I";
    if (label === "2") return "c";
    if (label === "3") return "e";
    if (label === "4") {
      if (previousChar === "A") return "R";
      if (previousChar === "c") return "d";
      if (previousChar === "e" || nextLabel === "9") return "f";
      if (/[a-z]$/.test(text) || nextLabel === "+" || nextLabel === "1") return "e";
      return "a";
    }
    if (label === "5") return "s";
    if (label === "6") return "b";
    if (label === "7") return "V";
    if (label === "8") return "d";
    if (label === "9") return "g";
    if (label === "+") {
      if (!text) return "";
      if (nextLabel === "1") return "";
      if (nextLabel === "4" || nextLabel === "9") return "e";
      return "t";
    }
    if (label === "x") return "x";
    return "";
  }

  function contextualDisplayLabels(glyphs) {
    const labels = glyphs.map((glyph) => glyph.label);
    const display = labels.slice();
    for (let index = 0; index < labels.length; index += 1) {
      if (labels[index] !== "?") continue;

      const word = readVariableDisplayWord(labels, index + 1);
      if (word) {
        word.text.split("").forEach((char, offset) => {
          display[index + 1 + offset] = char;
        });
        index = word.endIndex - 1;
        continue;
      }

      let text = "";
      for (let cursor = index + 1; cursor < labels.length; cursor += 1) {
        const label = labels[cursor];
        if (isTomcVariableTerminator(label)) {
          break;
        }
        const char = variableDisplayFallback(label, glyphs[cursor], labels, cursor, text);
        if (!char) {
          display[cursor] = "";
          continue;
        }
        display[cursor] = char;
        text += char;
      }
    }
    return display;
  }

  function formatGlyphs(glyphs) {
    const labels = normalizeGlyphLabels(glyphs);
    if (labels.length !== glyphs.length || labels.includes("^")) {
      return formatTomcLabels(labels);
    }
    return formatPositionedTokens(glyphs.map((glyph, index) => ({
      label: labels[index],
      bounds: glyph.bounds,
    })));
  }

  function horizontalFractionBars(features) {
    return features
      .filter((feature) => isHorizontalLine(feature) && feature.bounds.width >= 45)
      .sort((a, b) => b.bounds.width - a.bounds.width);
  }

  function hasNearbyEqualsMate(features, barFeature) {
    return features.some((feature) => (
      feature.index !== barFeature.index &&
      isHorizontalLine(feature) &&
      isEqualsPair(barFeature, feature)
    ));
  }

  function strokesAroundBar(strokes, barFeature) {
    const numerator = [];
    const denominator = [];
    const numeratorIndices = [];
    const denominatorIndices = [];
    strokes.forEach((stroke, index) => {
      if (index === barFeature.index) return;
      const bounds = pointsBounds(stroke);
      const overlap = overlapLength(bounds.minX, bounds.maxX, barFeature.bounds.minX - 8, barFeature.bounds.maxX + 8);
      const hasXRelation = overlap > 0 || (
        bounds.centerX >= barFeature.bounds.minX - 12 &&
        bounds.centerX <= barFeature.bounds.maxX + 12
      );
      if (!hasXRelation) return;
      if (bounds.maxY < barFeature.bounds.centerY - 6) {
        numerator.push(stroke);
        numeratorIndices.push(index);
      }
      if (bounds.minY > barFeature.bounds.centerY + 6) {
        denominator.push(stroke);
        denominatorIndices.push(index);
      }
    });
    return { numerator, denominator, numeratorIndices, denominatorIndices };
  }

  function detectFraction(strokes) {
    const features = strokes.map(strokeFeature);
    const bars = horizontalFractionBars(features);
    for (const bar of bars) {
      if (hasNearbyEqualsMate(features, bar)) continue;
      const parts = strokesAroundBar(strokes, bar);
      if (parts.numerator.length && parts.denominator.length) {
        return {
          bar,
          numerator: parts.numerator,
          denominator: parts.denominator,
          numeratorIndices: parts.numeratorIndices,
          denominatorIndices: parts.denominatorIndices,
        };
      }
    }
    return null;
  }

  function averageConfidence(items) {
    if (!items.length) return 0;
    return items.reduce((sum, item) => sum + (item.confidence || 0), 0) / items.length;
  }

  function buildFeedback(result) {
    const glyphs = result.glyphs || [];
    const stats = result.stats || {};
    const rawLabels = result.latex || glyphs.map((glyph) => glyph.label).join("");
    const lowConfidenceGlyphs = glyphs.filter((glyph) => glyph.confidence < 0.58);
    const ambiguousGlyphs = glyphs.filter((glyph) => glyph.ambiguous);
    const hasStructure = (result.structure || []).some((item) => item.type && item.type !== "baseline");
    const hasLatexCommand = /\\[a-zA-Z]+/.test(result.latex || "");
    const hasMathOperators = /[+\-=^/*]/.test(result.latex || "");
    let status = "recognized";
    let message = "LaTeX formula assembled";

    if (!stats.strokeCount) {
      status = "empty";
      message = "Waiting for ink";
    } else if (!glyphs.length || !result.latex) {
      status = "partial";
      message = "Ink captured, not enough structure yet";
    } else if (lowConfidenceGlyphs.length || result.confidence < 0.58) {
      status = "low-confidence";
      message = "Low confidence, check glyph boxes";
    } else if (ambiguousGlyphs.length) {
      status = "ambiguous";
      message = "Formula assembled, but some glyphs are ambiguous";
    } else if (!hasStructure && !hasLatexCommand && !hasMathOperators && glyphs.length <= 2) {
      status = "partial";
      message = "Glyphs recognized, formula still looks incomplete";
    }

    return {
      status,
      message,
      rawLabels,
      lowConfidenceLabels: lowConfidenceGlyphs.map((glyph) => glyph.displayLabel ?? glyph.label),
      ambiguousLabels: ambiguousGlyphs.map((glyph) => glyph.displayLabel ?? glyph.label),
      glyphCount: glyphs.length,
    };
  }

  function attachFeedback(result) {
    return {
      ...result,
      feedback: buildFeedback(result),
    };
  }

  function estimateInkCost(strokes) {
    const clean = normalizeStrokes(strokes);
    const pointCount = clean.reduce((sum, stroke) => sum + stroke.length, 0);
    return {
      strokeCount: clean.length,
      pointCount,
      estimatedBytes: clean.length * 24 + pointCount * 24,
    };
  }

  function expandedBounds(bounds, padding) {
    return {
      minX: bounds.minX - padding,
      minY: bounds.minY - padding,
      maxX: bounds.maxX + padding,
      maxY: bounds.maxY + padding,
      width: bounds.width + padding * 2,
      height: bounds.height + padding * 2,
    };
  }

  function pointInBounds(point, bounds) {
    return point.x >= bounds.minX && point.x <= bounds.maxX && point.y >= bounds.minY && point.y <= bounds.maxY;
  }

  function orientation(a, b, c) {
    return (b.y - a.y) * (c.x - b.x) - (b.x - a.x) * (c.y - b.y);
  }

  function segmentsIntersect(a, b, c, d) {
    const o1 = orientation(a, b, c);
    const o2 = orientation(a, b, d);
    const o3 = orientation(c, d, a);
    const o4 = orientation(c, d, b);
    return o1 * o2 <= 0 && o3 * o4 <= 0;
  }

  function segmentIntersectsBounds(a, b, bounds) {
    if (pointInBounds(a, bounds) || pointInBounds(b, bounds)) return true;
    const corners = [
      { x: bounds.minX, y: bounds.minY },
      { x: bounds.maxX, y: bounds.minY },
      { x: bounds.maxX, y: bounds.maxY },
      { x: bounds.minX, y: bounds.maxY },
    ];
    return (
      segmentsIntersect(a, b, corners[0], corners[1]) ||
      segmentsIntersect(a, b, corners[1], corners[2]) ||
      segmentsIntersect(a, b, corners[2], corners[3]) ||
      segmentsIntersect(a, b, corners[3], corners[0])
    );
  }

  function isStrikeGesture(stroke) {
    if (!stroke || stroke.length < 2) return false;
    const feature = strokeFeature(stroke, 0);
    return feature.length >= 34 && feature.lineRatio >= 0.62 && Math.max(feature.bounds.width, feature.bounds.height) >= 28;
  }

  function strokeIntersectsBounds(stroke, bounds, padding = 7) {
    const padded = expandedBounds(bounds, padding);
    for (let index = 1; index < stroke.length; index += 1) {
      if (segmentIntersectsBounds(stroke[index - 1], stroke[index], padded)) return true;
    }
    return false;
  }

  function isCompletingPlusGesture(glyph, strikeStroke) {
    if (!glyph || glyph.label !== "-" || glyph.strokes.length !== 1) return false;
    const horizontal = strokeFeature(glyph.strokes[0], 0);
    const vertical = strokeFeature(strikeStroke, 1);
    return isPlusPair(horizontal, vertical);
  }

  function detectStrikeDeletion(strokes, strikeStroke) {
    const cleanStrike = normalizeStrokes([strikeStroke])[0] || [];
    if (!isStrikeGesture(cleanStrike)) {
      return { isStrike: false, glyphs: [], strokeIndices: [] };
    }

    const result = recognizeInkFormula(strokes);
    const glyphs = result.glyphs.filter((glyph) => strokeIntersectsBounds(cleanStrike, glyph.bounds));
    if (glyphs.length === 1 && isCompletingPlusGesture(glyphs[0], cleanStrike)) {
      return { isStrike: false, glyphs: [], strokeIndices: [], rawLabels: glyphs[0].label };
    }
    const strokeIndices = [...new Set(glyphs.flatMap((glyph) => glyph.strokeIndices || []))].sort((a, b) => a - b);
    return {
      isStrike: glyphs.length > 0,
      glyphs,
      strokeIndices,
      rawLabels: glyphs.map((glyph) => glyph.label).join(""),
    };
  }

  function applyStrikeDeletion(strokes, strikeStroke) {
    const deletion = detectStrikeDeletion(strokes, strikeStroke);
    if (!deletion.strokeIndices.length) {
      return { strokes: strokes.slice(), deletion };
    }
    const deleteSet = new Set(deletion.strokeIndices);
    return {
      strokes: strokes.filter((_stroke, index) => !deleteSet.has(index)),
      deletion,
    };
  }

  function recognizeInkFormula(strokes, options = {}) {
    const start = getNow();
    const clean = normalizeStrokes(strokes);
    const cost = estimateInkCost(clean);

    if (!clean.length) {
      return attachFeedback({
        latex: "",
        confidence: 0,
        glyphs: [],
        structure: [],
        candidates: [],
        stats: { ...cost, elapsedMs: getNow() - start },
      });
    }

    if (!options.disableFractions) {
      const fraction = detectFraction(clean);
      if (fraction) {
        const numerator = recognizeInkFormula(fraction.numerator, { ...options, disableFractions: true });
        const denominator = recognizeInkFormula(fraction.denominator, { ...options, disableFractions: true });
        const fractionLatex = `\\frac{${numerator.latex}}{${denominator.latex}}`;
        const usedIndices = new Set([fraction.bar.index, ...fraction.numeratorIndices, ...fraction.denominatorIndices]);
        const beforeStrokes = [];
        const afterStrokes = [];
        clean.forEach((stroke, index) => {
          if (usedIndices.has(index)) return;
          const bounds = pointsBounds(stroke);
          if (bounds.centerX < fraction.bar.bounds.minX) beforeStrokes.push(stroke);
          if (bounds.centerX > fraction.bar.bounds.maxX) afterStrokes.push(stroke);
        });
        const before = beforeStrokes.length
          ? recognizeInkFormula(beforeStrokes, { ...options, disableFractions: true })
          : null;
        const after = afterStrokes.length
          ? recognizeInkFormula(afterStrokes, { ...options, disableFractions: true })
          : null;
        const afterLatex = after?.latex && after.latex.startsWith("x")
          ? `*${after.latex.slice(1)}`
          : after?.latex || "";
        const latex = `${before?.latex || ""}${fractionLatex}${afterLatex}`;
        const glyphs = [...numerator.glyphs, ...denominator.glyphs].sort((a, b) => a.bounds.minX - b.bounds.minX);
        const outerGlyphs = [...(before?.glyphs || []), ...(after?.glyphs || [])];
        const confidence = Math.min(
          numerator.confidence,
          denominator.confidence,
          before?.confidence || 1,
          after?.confidence || 1,
          0.82,
        );
        return attachFeedback({
          latex,
          confidence,
          glyphs: [...outerGlyphs, ...glyphs].sort((a, b) => a.bounds.minX - b.bounds.minX),
          structure: [{
            type: "fraction",
            bar: fraction.bar.bounds,
            numerator: numerator.latex,
            denominator: denominator.latex,
            before: before?.latex || "",
            after: afterLatex,
          }],
          candidates: [{ latex, confidence }],
          stats: { ...cost, glyphCount: glyphs.length + outerGlyphs.length, detexifySymbolCount: DETEXIFY_SYMBOLS.length, elapsedMs: getNow() - start },
        });
      }
    }

    const groups = segmentGlyphs(clean);
    const classifiedGlyphs = groups.map((group) => classifyGlyph(group, options));
    const displayLabels = contextualDisplayLabels(classifiedGlyphs);
    const glyphs = classifiedGlyphs.map((glyph, index) => ({
      ...glyph,
      displayLabel: displayLabels[index],
    }));
    const latex = formatGlyphs(classifiedGlyphs);
    const confidence = averageConfidence(glyphs);

    return attachFeedback({
      latex,
      confidence,
      glyphs,
      structure: [{ type: "baseline", glyphCount: glyphs.length }],
      candidates: [{ latex, confidence }],
      stats: { ...cost, glyphCount: glyphs.length, detexifySymbolCount: DETEXIFY_SYMBOLS.length, elapsedMs: getNow() - start },
    });
  }

  function line(x1, y1, x2, y2, steps = 9) {
    return Array.from({ length: steps }, (_item, index) => {
      const t = steps === 1 ? 0 : index / (steps - 1);
      return { x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t };
    });
  }

  function stroke(points) {
    return points.map(([x, y]) => ({ x, y }));
  }

  function demoStrokes(name) {
    const samples = {
      "?x+2=6": [
        stroke([[16, 12], [28, 10], [38, 18], [34, 29], [27, 37], [27, 47]]),
        stroke([[27, 59], [28, 60], [29, 59]]),
        line(55, 32, 83, 62),
        line(83, 32, 55, 62),
        line(96, 49, 126, 49),
        line(111, 37, 111, 63),
        stroke([[138, 22], [150, 17], [163, 21], [161, 32], [140, 52], [166, 52]]),
        line(182, 35, 216, 35),
        line(182, 49, 216, 49),
        stroke([[244, 20], [228, 18], [219, 36], [222, 52], [239, 55], [249, 45], [241, 34], [225, 38]]),
      ],
      "?y=?x^2": [
        stroke([[16, 12], [28, 10], [38, 18], [34, 29], [27, 37], [27, 47]]),
        stroke([[27, 59], [28, 60], [29, 59]]),
        stroke([[55, 18], [67, 36], [79, 18], [67, 36], [62, 56]]),
        line(98, 35, 132, 35),
        line(98, 49, 132, 49),
        stroke([[150, 12], [162, 10], [172, 18], [168, 29], [161, 37], [161, 47]]),
        stroke([[161, 59], [162, 60], [163, 59]]),
        line(188, 30, 216, 60),
        line(216, 30, 188, 60),
        line(232, 39, 244, 17),
        line(244, 17, 256, 39),
        stroke([[272, 8], [284, 3], [297, 7], [295, 18], [274, 38], [300, 38]]),
      ],
      "1/2": [
        stroke([[50, 10], [56, 14], [56, 46]]),
        line(30, 62, 102, 62),
        stroke([[52, 84], [64, 79], [77, 83], [75, 94], [54, 114], [80, 114]]),
      ],
      "log(?x)": [
        stroke([[15, 12], [15, 58]]),
        stroke([[44, 19], [32, 26], [29, 42], [39, 55], [55, 52], [62, 36], [56, 22], [44, 19]]),
        stroke([[91, 26], [78, 20], [67, 31], [72, 48], [89, 48], [98, 34], [91, 26], [93, 50], [88, 66], [74, 68]]),
        stroke([[124, 10], [111, 25], [108, 45], [113, 64], [126, 78]]),
        stroke([[146, 19], [158, 17], [168, 25], [164, 36], [157, 44], [157, 54]]),
        stroke([[157, 66], [158, 67], [159, 66]]),
        line(181, 33, 209, 63),
        line(209, 33, 181, 63),
        stroke([[232, 10], [245, 25], [248, 45], [243, 64], [230, 78]]),
      ],
      "sqrt(?x)": [
        stroke([[14, 54], [28, 70], [45, 28], [92, 28], [132, 28]]),
        stroke([[58, 38], [70, 36], [80, 44], [76, 55], [69, 63], [69, 73]]),
        stroke([[69, 85], [70, 86], [71, 85]]),
        line(92, 49, 120, 79),
        line(120, 49, 92, 79),
      ],
      sum: [
        stroke([[80, 18], [36, 18], [67, 54], [36, 90], [84, 90]]),
      ],
      "hand-digits": [
        stroke([[18, 78], [30, 60], [36, 22], [35, 104]]),
        stroke([[70, 28], [92, 28], [100, 44], [84, 66], [68, 94], [108, 94]]),
        stroke([[140, 24], [180, 28], [190, 44], [166, 58], [193, 72], [178, 96], [134, 100]]),
        stroke([[234, 24], [220, 66], [268, 66]]),
        stroke([[270, 22], [270, 104]]),
        stroke([[314, 26], [360, 26]]),
        stroke([[312, 30], [308, 58], [350, 60], [366, 80], [344, 102], [305, 98]]),
        stroke([[392, 50], [452, 54]]),
        stroke([[394, 76], [454, 78]]),
        stroke([[510, 30], [476, 34], [462, 66], [472, 98], [514, 102], [540, 78], [522, 56], [472, 66]]),
      ],
      "hand-log": [
        stroke([[20, 16], [16, 42], [16, 88]]),
        stroke([[58, 34], [40, 46], [42, 76], [64, 92], [92, 78], [92, 48], [68, 34]]),
        stroke([[140, 42], [116, 36], [96, 54], [104, 88], [132, 94], [154, 72], [144, 46], [144, 96], [132, 126], [96, 132]]),
        stroke([[184, 20], [170, 42], [168, 78], [184, 102]]),
        stroke([[218, 34], [234, 30], [252, 42], [246, 60], [236, 74], [236, 90]]),
        stroke([[236, 106], [237, 107], [238, 106]]),
        line(270, 50, 304, 88),
        line(304, 50, 270, 88),
        stroke([[334, 20], [350, 42], [352, 78], [334, 102]]),
      ],
    };
    return samples[name] ? samples[name].map((item) => item.map((point) => ({ ...point }))) : [];
  }

  const api = {
    recognizeInkFormula,
    estimateInkCost,
    demoStrokes,
    detectStrikeDeletion,
    applyStrikeDeletion,
    setExternalTemplates,
    setDetexifySymbols,
    internals: {
      normalizeStrokes,
      segmentGlyphs,
      detectFraction,
      templateMatch,
      externalTemplate,
      detexifyMatch,
      formatTomcLabels,
      formatPositionedTokens,
    },
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.MathInkEngine = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
