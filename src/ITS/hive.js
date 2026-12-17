/**
 * This HAS to match the output of the hive converter.
 * @typedef {Object} RegistryValue
 * @property {string} name ""
 * @property {string} type
 * @property {string | number | string[]} data Binary data as hex bytes, integers above the JS MAX as a string.
 */

/**
 * @typedef {Object} RegistryKey
 * @property {string} name
 * @property {string} lastWrite
 * @property {RegistryValue[]} values
 * @property {RegistryKey[]} subkeys
 */

/**
 * @typedef {Object} HiveInfo
 * @property {string} name 
 * @property {string} diskPath
 * @property {string} file
 */

// Yes, not optimal to hardcode it. Eventually if I find the time I'll get the converter to add an index.json and loop over it.
/** @type {readonly HiveInfo[]} */
export const HIVES = Object.freeze([
	{ name: "SYSTEM", diskPath: "C:\\Windows\\System32\\config\\SYSTEM", file: "src/data/system.json" },
	{ name: "SOFTWARE", diskPath: "C:\\Windows\\System32\\config\\SOFTWARE", file: "src/data/software.json" },
	{ name: "NTUSER", diskPath: "C:\\Users\\CFReDS\\NTUSER.DAT", file: "src/data/ntuser.json" },
]);
