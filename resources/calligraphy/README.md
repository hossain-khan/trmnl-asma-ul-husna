# Thuluth Calligraphy Source & Mapping

- **Source file**: `Allah_names_1.svg` from [Wikimedia Commons (`File:Allah_names_1.svg`)](https://commons.wikimedia.org/wiki/File:Allah_names_1.svg)
- **Author**: Aklar1 (2023-09-08)
- **License**: CC0 1.0 Universal (Public Domain Dedication)

## Known Source Discrepancies

Because the 99 `<g>` groups in `Allah_names_1.svg` carry no IDs or Arabic labels, every mapping is tracked explicitly in [mapping.json](mapping.json) with its path SHA-256 digest and verified visually against the HarfBuzz Naskh reference (`ummah-99-names.json`):

1. **Duplicate `#70` (`Al-Muqtadir` / المقتدر)**: `groups[69]` and `groups[70]` are byte-for-byte identical. `groups[70]` is skipped so `#71..#95` align with `groups[71..95]`.
2. **Missing `#96` (`Al-Baaqi` / الباقي)**: Row 6 jumps from `#95 Al-Badee'` (`groups[95]`) to `#97 Al-Waarith` (`groups[96]`). Catalog `#96` falls back gracefully to HarfBuzz `Amiri-Bold` Naskh until a matching CC0 Thuluth glyph is added.

## Regenerating & Validating

```sh
python3 scripts/extract-calligraphy.py --verify
```
