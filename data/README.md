# Data

One folder per source, each with a `SOURCE.json` (licence, where it came from, which revision). Corrections to a
source go in `corrections.json` with a link; never edit the source files.

| Folder          | What                                                                       | Licence                          |
| --------------- | -------------------------------------------------------------------------- | -------------------------------- |
| `openfootball/` | League from 2012-13, Copa from 2020-21, Europe from 2021-22                | CC0                              |
| `schochastics/` | Primera before 2012-13 (whole league) and Europe before 2021-22 (Betis)    | ODC-By 1.0, credit required      |
| `wikipedia/`    | Segunda before 2014-15 (whole group) and the final order of every old table | CC BY-SA, credit required        |
| `rsssf/`        | Copa 1925-26 to 2019-20, Copa de la Liga and the 2005 Supercopa (Betis)    | Free to copy, naming the authors |

Only results were taken from schochastics. Its goalscorers and cards were left out because their origin is unclear.

## CSV columns

`competition,season,phase,date,home,away,score,status,neutral,note`

- `season` is the year it starts. `home` and `away` are ids from `teams.json`.
- `date` is empty when the source gives none, or only a range of days.
- `score` uses the openfootball notation: `8-7 pen. 2-2 a.e.t. (1-1)`.
- Cells cannot contain commas. `note` is for people and is not imported.

## Known gaps

- The seasons in Tercera (1947-48 to 1953-54), the Copa before 1925-26, the regional championships and the
  promotion play-offs between divisions.
- Segunda before 2014-15 has no dates. No match before 2012-13 has a matchday, scorers, line-ups or attendance.
- Seven ties decided on penalties have no shoot-out score. The winner is in `note`, and in
  `penaltis.json` for the website.
- 1931-32 Segunda leaves out CE Europa, who withdrew and had their results annulled.
- 1979-80 Primera has two odd games: CD Málaga–AD Almería was awarded without being played, and both clubs lost
  points over CD Málaga–Salamanca (0-3).

## Checks made

- Every old Primera result was compared with the results grid on Wikipedia. Five scores differed: one was wrong in
  schochastics (see `corrections.json`) and the other four were right, going by a third source or the final table.
- Betis's points, goals and position match the published table in every season.
- For some other clubs in Segunda the results on Wikipedia do not add up to its own table, by a goal or a point:
  1944-45, 1945-46, 1954-55, 1978-79 and 1992-93.
