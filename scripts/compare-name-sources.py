#!/usr/bin/env python3
"""Compare the bundled data by name number without changing display content."""
import json
from pathlib import Path
import sys
import unicodedata

ROOT = Path(__file__).resolve().parents[1] / "resources/names-data"


def load(filename):
    return json.loads((ROOT / filename).read_text())


def normalize(text):
    return unicodedata.normalize("NFC", text)


def letters(text):
    return "".join(
        char for char in normalize(text)
        if not unicodedata.category(char).startswith("M") and char != "ـ" and not char.isspace()
    )


def index(entries, id_field):
    result = {entry[id_field]: entry for entry in entries}
    if len(entries) != 99 or sorted(result) != list(range(1, 100)):
        raise ValueError(f"Expected each index 1–99 once, using {id_field}")
    return result


def compare(primary, reference, source, source_fields):
    stats = {"arabic_letters": 0, "arabic_marks_or_spacing": 0, "transliteration": 0, "english": 0}
    for number, entry in primary.items():
        other = reference[number]
        fields = {key: other[field] for key, field in source_fields.items() if key != "english"}
        fields["english"] = source_fields["english"](other)
        for key, candidate in fields.items():
            if normalize(entry[key]) == normalize(candidate):
                continue
            category = key
            if key == "arabic":
                category = "arabic_letters" if letters(entry[key]) != letters(candidate) else "arabic_marks_or_spacing"
            stats[category] += 1
            if "--all" in sys.argv or category == "arabic_letters":
                print(f"  {number} {category}: {entry[key]} | {candidate}")
    print(f"{source}: " + ", ".join(f"{count} {key}" for key, count in stats.items()))


def main():
    primary = index(load("ummah-99-names.json")["data"]["names"], "number")
    compare(primary, index(load("asmaAlHusna.json")["data"], "number"), "asmaAlHusna.json",
            {"arabic": "name", "transliteration": "transliteration", "english": lambda row: row["en"]["meaning"]})
    compare(primary, index(load("names_of_allah.json"), "id"), "names_of_allah.json",
            {"arabic": "name", "transliteration": "transliteration", "english": lambda row: row["meaning_en"]})


if __name__ == "__main__":
    main()
