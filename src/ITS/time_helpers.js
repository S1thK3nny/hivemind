import { pick } from "./variants.js";

/** @type {bigint} */
const FILETIME_AT_UNIX_EPOCH = 116444736000000000n;

/** @type {number} */
const TICKS_PER_MILLISECOND = 10000;

/** @type {number} */
const GENERATE_FROM = Date.UTC(2015, 0, 1);

/** @type {number} */
const GENERATE_TO = Date.UTC(2029, 0, 1);

/** @type {number} */
const MS_PER_MINUTE = 60000;

/** @type {number} */
const STANDARD_BIAS = 0;

/** @type {number} */
const DAYLIGHT_BIAS = -60;

/**
 * Generates a FILETIME between 2015 and 2028, so it starts with 01 D in reading order.
 *
 * @param {() => number} rng
 * @param {Record<string, string>} params
 * @returns {Record<string, string>}
 */
export function filetime(rng, params) {
	/** @type {number} */
	const milliseconds = getTime(rng, params);
	/** @type {number} */
	const subMillisecondTicks = params.utc ? 0 : Math.floor(rng() * TICKS_PER_MILLISECOND);

	/** @type {bigint} */
	const ticks = BigInt(milliseconds) * BigInt(TICKS_PER_MILLISECOND) + BigInt(subMillisecondTicks);
	/** @type {bigint} */
	const value = FILETIME_AT_UNIX_EPOCH + ticks;

	/** @type {string} */
	const hex = value.toString(16).toUpperCase().padStart(16, "0");
	/** @type {string[]} */
	const readingOrder = /** @type {string[]} */ (hex.match(/../g));
	/** @type {string[]} */
	const stored = [...readingOrder].reverse();
	/** @type {string} */
	const storedText = stored.join(" ");

	return {
		stored: storedText,
		readingOrder: readingOrder.join(" "),
		digitsReversed: [...storedText].reverse().join(""),
		firstByte: stored[0],
		lastByte: stored[stored.length - 1],
		decimal: value.toString(),
		utc: formatUtc(milliseconds),
	};
}

/**
 * Stores a time in the picked values format, so the byte count gives the format away.
 *
 * @param {() => number} rng
 * @param {Record<string, string>} params
 * @param {Record<string, string>[]} list
 * @returns {Record<string, string>}
 */
export function timestamp(rng, params, list) {
	/** @type {Record<string, string>} */
	const value = pick(rng, params, list);

	if (value.format === "FILETIME") {
		/** @type {Record<string, string>} */
		const time = filetime(rng, params);
		return {
			...value,
			stored: time.stored,
			decoded: `${time.utc} UTC`,
			byteCount: "8",
		};
	}

	/** @type {number} */
	const milliseconds = getTime(rng, params);

	if (value.format === "Unix timestamp") {
		/** @type {number} */
		const seconds = Math.floor(milliseconds / 1000);
		return {
			...value,
			stored: littleEndian([seconds], 4),
			decoded: `${formatUtc(seconds * 1000)} UTC`,
			byteCount: "4",
		};
	}

	/** @type {Date} */
	const date = new Date(milliseconds);
	/** @type {number[]} */
	const fields = [
		date.getUTCFullYear(),
		date.getUTCMonth() + 1,
		date.getUTCDay(),
		date.getUTCDate(),
		date.getUTCHours(),
		date.getUTCMinutes(),
		date.getUTCSeconds(),
		date.getUTCMilliseconds(),
	];
	return {
		...value,
		stored: littleEndian(fields, 2),
		decoded: formatUtc(milliseconds),
		byteCount: "16",
	};
}

/**
 * Converts UTC into the picked zones local time, with its real daylight saving time.
 *
 * @param {() => number} rng
 * @param {Record<string, string>} params
 * @param {Record<string, string>[]} list
 * @returns {Record<string, string>}
 */
export function localTime(rng, params, list) {
	/** @type {Record<string, string>} */
	const zone = pick(rng, params, list);
	/** @type {number} */
	const seconds = Math.floor(getTime(rng, params) / 1000);
	/** @type {number} */
	const utc = seconds * 1000;

	/** @type {number} */
	const bias = Number(zone.bias);
	/** @type {number} */
	const standardOffset = bias + STANDARD_BIAS;
	/** @type {number} */
	const daylightOffset = bias + DAYLIGHT_BIAS;

	// Swedish dates look like YYYY-MM-DD HH:MM:SS so parseUtc can read them.
	/** @type {string} */
	const realLocal = new Date(utc).toLocaleString("sv-SE", { timeZone: zone.iana });
	/** @type {number} */
	const realOffset = (utc - parseUtc(realLocal)) / MS_PER_MINUTE;
	/** @type {boolean} */
	const isDaylight = realOffset !== standardOffset;

	/** @type {number} */
	const activeBias = isDaylight ? DAYLIGHT_BIAS : STANDARD_BIAS;
	/** @type {number} */
	const offset = isDaylight ? daylightOffset : standardOffset;

	return {
		keyName: zone.keyName,
		biasDword: dword(bias),
		standardBiasDword: dword(STANDARD_BIAS),
		daylightBiasDword: dword(DAYLIGHT_BIAS),
		utc: formatUtc(utc),
		local: formatUtc(utc - offset * MS_PER_MINUTE),
		was: isDaylight ? "was" : "was not",
		activeName: isDaylight ? "DaylightBias" : "StandardBias",
		bias: String(bias),
		activeBias: String(activeBias),
		offset: String(offset),
		wrongSign: formatUtc(utc + offset * MS_PER_MINUTE),
		ignoredDaylight: formatUtc(utc - standardOffset * MS_PER_MINUTE),
		appliedDaylight: formatUtc(utc - daylightOffset * MS_PER_MINUTE),
	};
}

/**
 * @param {() => number} rng
 * @param {Record<string, string>} params
 * @returns {number}
 */
function getTime(rng, params) {
	if (params.utc) return parseUtc(params.utc);
	return GENERATE_FROM + Math.floor(rng() * (GENERATE_TO - GENERATE_FROM));
}

/**
 * @param {string} text
 * @returns {number}
 */
function parseUtc(text) {
	return Date.parse(text.replace(" ", "T") + "Z");
}

/**
 * @param {number} milliseconds
 * @returns {string}
 */
function formatUtc(milliseconds) {
	return new Date(milliseconds).toISOString().slice(0, 19).replace("T", " ");
}

/**
 * @param {number[]} fields
 * @param {number} size
 * @returns {string}
 */
function littleEndian(fields, size) {
	/** @type {string[]} */
	const bytes = [];
	for (const field of fields) {
		/** @type {string} */
		const hex = field.toString(16).toUpperCase().padStart(size * 2, "0");
		/** @type {string[]} */
		const pairs = /** @type {string[]} */ (hex.match(/../g));
		bytes.push(...pairs.reverse());
	}
	return bytes.join(" ");
}

/**
 * Shows a bias the way regedit does.
 *
 * @param {number} value
 * @returns {string}
 */
function dword(value) {
	/** @type {number} */
	const unsigned = value < 0 ? value + 2 ** 32 : value;
	return `0x${unsigned.toString(16).padStart(8, "0")} (${unsigned})`;
}
