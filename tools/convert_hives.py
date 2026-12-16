import json
from pathlib import Path
from typing import TypedDict

from Registry import Registry

# Screw it, Registrys Key and Value don't have what we need.
class RegistryValue(TypedDict):
    name: str
    type: str
    data: str | int | list[str]

class RegistryKey(TypedDict):
    name: str
    lastWrite: str
    values: list[RegistryValue]
    subkeys: list["RegistryKey"]


# Source file, output file, irrelevant paths that are kept as empty keys
HIVES: list[tuple[str, str, list[str]]] = [
    ("Windows/System32/config/SYSTEM", "system.json", [r"\DriverDatabase"]),
    ("Windows/System32/config/SOFTWARE", "software.json", [
        r"\Classes",
        r"\WOW6432Node",
        r"\Microsoft\Office",
        r"\Microsoft\Windows\CurrentVersion\SideBySide",
        r"\Microsoft\Windows\CurrentVersion\Component Based Servicing",
    ]),
    ("Users/CFReDS/NTUSER.DAT", "ntuser.json", []),
]

TYPE_NAMES = {
    0: "REG_NONE", 
    1: "REG_SZ", 
    2: "REG_EXPAND_SZ", 
    3: "REG_BINARY", 
    4: "REG_DWORD",
    5: "REG_DWORD_BIG_ENDIAN", 
    6: "REG_LINK", 
    7: "REG_MULTI_SZ", 
    8: "REG_RESOURCE_LIST",
    9: "REG_FULL_RESOURCE_DESCRIPTOR", 
    10: "REG_RESOURCE_REQUIREMENTS_LIST", 
    11: "REG_QWORD",
    # device properties under \Properties\{guid}\ store their type as 0xFFFF0000 + DEVPROP type
    0xFFFF0010: "REG_FILETIME", 
    0xFFFF0012: "REG_SZ", 
    0xFFFF2012: "REG_MULTI_SZ",
}

# Apparently FILETIME is bigger than JavaScript can handle
MAX_SAFE_INTEGER = 2**53 - 1


def convert_value(value: Registry.RegistryValue) -> RegistryValue:
    # value_type() butchers the device property types, so we just read the type ourselves
    raw_type: int = value._vkrecord.unpack_dword(0xC)
    type_name = TYPE_NAMES.get(raw_type, f"0x{raw_type:X}")
    raw: bytes = value.raw_data()
    strings: list[str] = raw.decode("utf-16-le", errors="replace").split("\x00")
    data: str | int | list[str]

    match type_name:
        case "REG_SZ" | "REG_EXPAND_SZ":
            data = strings[0]
        case "REG_MULTI_SZ":
            data = [string for string in strings if string]
        case "REG_DWORD" | "REG_DWORD_BIG_ENDIAN" | "REG_QWORD":
            number: int = value.value()
            data = number if number <= MAX_SAFE_INTEGER else str(number)
        case _:
            data = raw.hex(" ").upper()

    name: str = value.name()
    return {"name": "" if name == "(default)" else name, "type": type_name, "data": data}


def convert_key(key: Registry.RegistryKey, path: str, drop: list[str]) -> RegistryKey:
    node: RegistryKey = {
        "name": key.name(), 
        "lastWrite": key.timestamp().isoformat(timespec="milliseconds") + "Z",
        "values": [], 
        "subkeys": []
    }

    if path in drop:
        return node
    
    node["values"] = [convert_value(value) for value in key.values()]
    node["subkeys"] = [convert_key(subkey, path + "\\" + subkey.name(), drop) for subkey in key.subkeys()]
    return node


def main() -> None:
    c_drive = Path("extract/Win10RS1_14393_IE11+Edge_(CFReDS)/0x04_reference_hive/p1")
    if not c_drive.is_dir():
        print("Extract folder not found. Exiting...")
        return
    output = Path("src/data")

    for source, output_file, drop in HIVES:
        hive = Registry.Registry(str(c_drive / source))
        tree = convert_key(hive.root(), "", drop)
        with open(output / output_file, "w", encoding="utf-8", newline="\n") as file:
            json.dump(tree, file, ensure_ascii=False, indent="\t")
        print(f"{source} -> {output / output_file}")


if __name__ == "__main__":
    main()
