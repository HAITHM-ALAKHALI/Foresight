import { isPlainObject } from "../../../domain/validation.js";

// Monthly baseline = total observed units / total observed duration in months.
// Units and duration are aggregated first, so every record is weighted by the
// time it actually covers and never by how many records exist. Three daily
// records cannot outweigh one monthly record.
//
// Duration conventions:
// - A record aligned to whole calendar months counts exactly that many months.
//   One calendar month is one monthly observation whether it has 28 or 31 days.
//   Only records declared as `month` can be calendar-aligned.
// - Every other record is normalized by its actual observed duration in days
//   divided by AVG_DAYS_PER_MONTH. This covers daily and weekly records, partial
//   months, and records whose declared granularity contradicts their span. Such
//   records are flagged; they are never silently dropped or re-labeled.
// - Missing periods are never imputed as zero. They only lower coverage.
// - Overlapping or duplicate periods invalidate the automatic baseline.
//
// This module prepares the quantity handed to simulatePriceChange. It does not
// calculate, round, or interpret simulation results.

/** Mean Gregorian year (365.2425 days) divided by twelve. */
export const AVG_DAYS_PER_MONTH = 365.2425 / 12;

/**
 * Confidence is derived from observed time coverage and data consistency, never
 * from record count (three daily records are not three months of history).
 *
 * - `none`: no automatic estimate (monthlyUnits is null). Triggers: no records,
 *   any overlapping or duplicate period, or fewer than MIN_OBSERVED_DAYS
 *   observed.
 * - `low`: an estimate is returned and must be disclosed. Triggers: fewer than
 *   ADEQUATE_DAYS observed, coverage below MIN_COVERAGE_RATIO, or any record
 *   whose declared granularity contradicts its actual span.
 * - `adequate`: ADEQUATE_DAYS or more observed, coverage at or above
 *   MIN_COVERAGE_RATIO, and no consistency issues.
 *
 * MIN_OBSERVED_DAYS is the shortest calendar month. Less observed time than one
 * month cannot be scaled to a monthly estimate without extrapolating beyond the
 * observation itself, so a user-provided baseline is required instead.
 *
 * ADEQUATE_DAYS is the shortest run of three consecutive calendar months
 * (February to April in a non-leap year). A quarter is the conventional minimum
 * trading history for day-to-day noise to average out. Annual seasonality stays
 * outside what a quarter can establish, and the pricing model assumes none.
 *
 * MIN_COVERAGE_RATIO requires three quarters of the span from the first to the
 * last record to be actually observed, because unobserved time may hide demand
 * that the average cannot represent.
 */
export const MIN_OBSERVED_DAYS = 28;
export const ADEQUATE_DAYS = 89;
export const MIN_COVERAGE_RATIO = 0.75;

/** Baselines use gross units sold. Returns are reported but never deducted. */
export const BASELINE_UNITS_BASIS = "gross";

const MS_PER_DAY = 86400000;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const GRANULARITIES = ["day", "week", "month"];
const WEEK_MIN_DAYS = 6;
const WEEK_MAX_DAYS = 8;

function assertArray(value, label) {
  if (!Array.isArray(value)) {
    throw new TypeError(`${label} must be provided as an array.`);
  }
}

function parseDate(value, label) {
  const match = typeof value === "string" ? DATE_PATTERN.exec(value) : null;

  if (!match) {
    throw new TypeError(`${label} must be a YYYY-MM-DD date.`);
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dayNumber = Date.UTC(year, month - 1, day) / MS_PER_DAY;
  const check = new Date(dayNumber * MS_PER_DAY);

  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    throw new RangeError(`${label} must be a real calendar date.`);
  }

  return { year, month, day, dayNumber };
}

function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Whole calendar months a period covers, or null when it is not aligned to
 * calendar-month boundaries.
 */
function countCalendarMonths(start, end) {
  if (start.day !== 1 || end.day !== daysInMonth(end.year, end.month)) {
    return null;
  }

  return (end.year - start.year) * 12 + (end.month - start.month) + 1;
}

function normalizeRecord(record, index, productId) {
  const label = `Sales record at index ${index}`;

  if (!isPlainObject(record)) {
    throw new TypeError(`${label} must be an object.`);
  }

  if (typeof record.id !== "string" || record.id === "") {
    throw new TypeError(`${label} must have a non-empty string id.`);
  }

  if (productId !== undefined && record.productId !== productId) {
    throw new RangeError(
      `Sales record ${record.id} belongs to another product. Pass only records of the measured product.`,
    );
  }

  if (!isPlainObject(record.period)) {
    throw new TypeError(`Sales record ${record.id} must have a period object.`);
  }

  const { start, end, granularity } = record.period;

  if (!GRANULARITIES.includes(granularity)) {
    throw new RangeError(
      `Sales record ${record.id} has an unsupported period granularity.`,
    );
  }

  if (
    typeof record.unitsSold !== "number" ||
    !Number.isFinite(record.unitsSold)
  ) {
    throw new TypeError(
      `Sales record ${record.id} must have a finite numeric unitsSold.`,
    );
  }

  if (record.unitsSold < 0) {
    throw new RangeError(
      `Sales record ${record.id} must have a non-negative unitsSold.`,
    );
  }

  const returnsUnits =
    record.returnsUnits === undefined ? 0 : record.returnsUnits;

  if (typeof returnsUnits !== "number" || !Number.isFinite(returnsUnits)) {
    throw new TypeError(
      `Sales record ${record.id} must have finite numeric returnsUnits.`,
    );
  }

  if (returnsUnits < 0) {
    throw new RangeError(
      `Sales record ${record.id} must have non-negative returnsUnits.`,
    );
  }

  const startParts = parseDate(start, `Sales record ${record.id} period.start`);
  const endParts = parseDate(end, `Sales record ${record.id} period.end`);

  if (endParts.dayNumber < startParts.dayNumber) {
    throw new RangeError(
      `Sales record ${record.id} period.start must not be after period.end.`,
    );
  }

  const spanDays = endParts.dayNumber - startParts.dayNumber + 1;
  const calendarMonths = countCalendarMonths(startParts, endParts);

  let spanMatchesGranularity;

  if (granularity === "month") {
    spanMatchesGranularity = calendarMonths !== null;
  } else if (granularity === "week") {
    spanMatchesGranularity =
      spanDays >= WEEK_MIN_DAYS && spanDays <= WEEK_MAX_DAYS;
  } else {
    spanMatchesGranularity = spanDays === 1;
  }

  return {
    id: record.id,
    start: record.period.start,
    end: record.period.end,
    granularity,
    unitsSold: record.unitsSold,
    returnsUnits,
    startDay: startParts.dayNumber,
    endDay: endParts.dayNumber,
    spanDays,
    observedMonths: calendarMonths ?? spanDays / AVG_DAYS_PER_MONTH,
    spanMatchesGranularity,
  };
}

function compareEntries(a, b) {
  return (
    a.startDay - b.startDay ||
    a.endDay - b.endDay ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  );
}

/**
 * Sorts records chronologically and reports every pair that shares at least one
 * day. Identical ranges are duplicates; any other shared day is an overlap.
 */
function orderAndFindConflicts(entries) {
  const ordered = entries.slice().sort(compareEntries);
  const conflicts = [];

  for (let i = 0; i < ordered.length; i += 1) {
    for (let j = i + 1; j < ordered.length; j += 1) {
      if (ordered[j].startDay > ordered[i].endDay) {
        break;
      }

      const isDuplicate =
        ordered[j].startDay === ordered[i].startDay &&
        ordered[j].endDay === ordered[i].endDay;

      conflicts.push({
        code: isDuplicate ? "duplicate_period" : "overlapping_periods",
        recordIds: [ordered[i].id, ordered[j].id],
      });
    }
  }

  return { ordered, conflicts };
}

function warningCodes(baseline) {
  return baseline.warnings.map((warning) => warning.code);
}

/**
 * Estimates average monthly demand for one product from its sales records.
 *
 * Structural defects (wrong types, impossible dates) throw, because domain
 * records should never carry them. Data-quality problems (overlaps, sparse or
 * short history) never throw: they lower the result to `confidence: 'none'`
 * with `monthlyUnits: null`, and the caller must ask the user for a baseline.
 *
 * @param {Object<string, unknown>[]} salesRecords records of a single product
 * @param {{productId?: string}} [options] rejects records of another product
 */
export function computeSalesBaseline(salesRecords, { productId } = {}) {
  assertArray(salesRecords, "Sales records");

  if (
    productId !== undefined &&
    (typeof productId !== "string" || productId === "")
  ) {
    throw new TypeError("productId must be a non-empty string when provided.");
  }

  const entries = salesRecords.map((record, index) =>
    normalizeRecord(record, index, productId),
  );
  const { ordered, conflicts } = orderAndFindConflicts(entries);

  const totals = ordered.reduce(
    (accumulator, entry) => ({
      recordCount: accumulator.recordCount + 1,
      unitsSold: accumulator.unitsSold + entry.unitsSold,
      returnsUnits: accumulator.returnsUnits + entry.returnsUnits,
      observedDays: accumulator.observedDays + entry.spanDays,
      observedMonths: accumulator.observedMonths + entry.observedMonths,
    }),
    {
      recordCount: 0,
      unitsSold: 0,
      returnsUnits: 0,
      observedDays: 0,
      observedMonths: 0,
    },
  );

  let earliest = null;
  let latest = null;
  let spanDays = 0;

  if (ordered.length > 0) {
    const lastEntry = ordered.reduce((latestEntry, entry) =>
      entry.endDay > latestEntry.endDay ? entry : latestEntry,
    );

    earliest = ordered[0].start;
    latest = lastEntry.end;
    spanDays = lastEntry.endDay - ordered[0].startDay + 1;
  }

  const coverageRatio = spanDays === 0 ? 0 : totals.observedDays / spanDays;
  const spanMismatchIds = ordered
    .filter((entry) => !entry.spanMatchesGranularity)
    .map((entry) => entry.id);
  const granularities = [
    ...new Set(ordered.map((entry) => entry.granularity)),
  ].sort();

  const warnings = [];

  function addWarning(code, recordIds = []) {
    warnings.push({ code, recordIds: [...new Set(recordIds)].sort() });
  }

  function idsForConflict(code) {
    return conflicts
      .filter((conflict) => conflict.code === code)
      .flatMap((conflict) => conflict.recordIds);
  }

  let monthlyUnits = null;
  let confidence = "none";

  if (ordered.length === 0) {
    addWarning("no_sales_history");
  } else {
    const duplicateIds = idsForConflict("duplicate_period");
    const overlappingIds = idsForConflict("overlapping_periods");

    if (duplicateIds.length > 0) {
      addWarning("duplicate_period", duplicateIds);
    }

    if (overlappingIds.length > 0) {
      addWarning("overlapping_periods", overlappingIds);
    }

    if (spanMismatchIds.length > 0) {
      addWarning("period_span_mismatch", spanMismatchIds);
    }

    // Informational: every record is still weighted by its observed duration.
    if (granularities.length > 1) {
      addWarning("mixed_granularity");
    }

    if (conflicts.length === 0) {
      if (totals.observedDays < MIN_OBSERVED_DAYS) {
        addWarning("insufficient_history");
      } else {
        monthlyUnits = totals.unitsSold / totals.observedMonths;
        confidence = "low";

        if (totals.observedDays < ADEQUATE_DAYS) {
          addWarning("limited_history");
        }

        if (coverageRatio < MIN_COVERAGE_RATIO) {
          addWarning("sparse_history");
        }

        if (
          totals.observedDays >= ADEQUATE_DAYS &&
          coverageRatio >= MIN_COVERAGE_RATIO &&
          spanMismatchIds.length === 0
        ) {
          confidence = "adequate";
        }

        if (monthlyUnits === 0) {
          addWarning("zero_observed_demand");
        }
      }
    }
  }

  if (monthlyUnits !== null && !Number.isFinite(monthlyUnits)) {
    throw new RangeError(
      "The sales baseline exceeds the supported numeric range.",
    );
  }

  return {
    productId: productId ?? null,
    monthlyUnits,
    confidence,
    unitsBasis: BASELINE_UNITS_BASIS,
    warnings,
    totals: {
      recordCount: totals.recordCount,
      unitsSold: totals.unitsSold,
      returnsUnits: totals.returnsUnits,
      observedDays: totals.observedDays,
      observedMonths: totals.observedMonths,
    },
    coverage: {
      earliest,
      latest,
      spanDays,
      spanMonths: spanDays / AVG_DAYS_PER_MONTH,
      coverageRatio,
      granularities,
    },
  };
}

export function hasWarning(baseline, code) {
  return warningCodes(baseline).includes(code);
}
