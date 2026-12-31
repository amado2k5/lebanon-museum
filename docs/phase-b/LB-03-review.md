# Lebanon · Existing museum records

The preliminary comparison covers the 2,840 discovery leads in `existing-museum/records.jsonl`. Its SHA-256 matches the kickoff digest. All 2,840 IDs are unique. Each resolves to a YAML file with the same Git blob ID in the [source snapshot](https://github.com/amado2k5/islam-museum/tree/d6b0b9dc67fd5ae6838f5240d97c9681e5884f07/data) and [main at review](https://github.com/amado2k5/islam-museum/tree/d22bbd380f348514faba89bfbcaaa24d066dc2f0/data). The comparison used the ID as the path under `data/` and appended `.yaml`.

| Discovery flag | English and Arabic prose | Arabic only | Neither | Total |
|---|---:|---:|---:|---:|
| Strong | 416 | 68 | 266 | 750 |
| Other | 1,982 | 0 | 108 | 2,090 |

The SHA-256 of the [Al-Omari Grand Mosque record](https://github.com/amado2k5/islam-museum/blob/d22bbd380f348514faba89bfbcaaa24d066dc2f0/data/building/al-omari-mosque-beirut.yaml) matches the kickoff digest. Its summary explicitly marks the source review as unfinished. The [Dearborn Mosque record](https://github.com/amado2k5/islam-museum/blob/d22bbd380f348514faba89bfbcaaa24d066dc2f0/data/building/dearborn-mosque.yaml) carries a strong discovery flag but describes a mosque in Michigan. Hold it outside the Lebanon building list.

The [26 December snapshot](https://github.com/amado2k5/islam-museum/tree/dd36d8908e15967c3c6641aad2968990a322bd81/data) is a version recognised by the engine's E-02 importer. All 2,840 files have identical blob IDs there too. Of the leads, 1,036 are in the importer's eight record classes. The 353 source rows can supply references. The remaining 1,451 leads fall outside these classes.

The three discovery flags describe search strength and available prose. Before selection, verify each location and source, preserve the original protections and apply the engine’s exclusion rules. No records were imported. Formal selection depends on the [place review](LB-02-review.md) and the E-02 importer.
