# Asma ul Husna content review

[UmmahApi’s Asma ul Husna module](https://github.com/hooriyakazmi/UmmahApi/blob/main/asma-ul-husna.js) is the identified upstream for the bundled Ummah snapshot. The [upstream MIT notice](LICENSE-UmmahApi.txt) accompanies the dataset. All 99 numbers, transliterations, and short English glosses match the upstream checked on 2026-12-29. The local snapshot differs from that revision in the Arabic for 61, 67, and 91, and the longer English wording for 45, 55, 75, 76, 93, and 98. Keep those snapshot differences on the editorial review list when confirming the exact version and provenance of the local wording.

## Compare the bundled references

Run `npm run names:compare` for counts and Arabic letter differences, or `npm run names:compare -- --all` to list every marked difference. The Arabic comparison first checks NFC, then removes combining marks, tatweel, and spaces for a separate comparison of letter forms. English and transliteration differences are literal comparisons and include acceptable variants.

| Name | Ummah snapshot | Comparison variant |
|---|---|---|
| 59 | المُعِيدُ | المُمعِيدُ in `names_of_allah.json` |
| 67 | الأَحَدُ | اَلاَحَدُ in `asmaAlHusna.json` |
| 78 | المُتَعَالِي | المُتَعَالِ in `names_of_allah.json` |

The other datasets are cross-references for editorial review. The app bundles only the Ummah snapshot plus any reviewed corrections. A qualified reviewer should check the Arabic, transliteration, English phrasing, and rendered lettering before public release. Record an approved correction here with its name number, field, original and revised text, source, reviewer, and date. Add the approved fields to [reviewed-corrections.json](reviewed-corrections.json) under the corresponding name number, then regenerate and inspect the artwork. The correction list is currently empty.
