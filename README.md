# Wide to long: one row per value

> Part of a set of small tools for spreadsheet files: https://mr-noor-aldeen.github.io/csv-tools/

A table with a column for every month, or every product, or every answer on a survey. Charts, pivots and databases want it the other way round: one row per value, with the month as a column of its own.

https://mr-noor-aldeen.github.io/unpivot/

## What it does

- Keeps the columns you tick on every row (region, customer, date) and turns each remaining column into a row of its own.
- Puts the old header into a new column (`field`) and the value into another (`value`), both of which you can rename.
- Skips a blank value instead of writing an empty row, and counts how many it skipped.
- Keeps values exactly as written, so `0123` does not become `123`.
- Says how many rows went in, how many came out, and which columns were melted.

## What it does not do

It does not summarise: three value columns always give three rows per input row, blank or not, unless you ask it to skip blanks. It does not reorder the output beyond the order of the file.

## Runs offline

One page, two scripts, no dependencies, no network calls. Open `index.html` from disk and it works.

## Checks

```
node test.js
```

Twenty-three checks: each value column becoming a row, the header, the key column holding the old headers, the id repeated, the row-by-row order, two id columns, a blank skipped and counted, blanks kept on request, every column melted when no id is chosen, the new columns named, an id that is also a value treated as an id, nothing left to melt refused, an empty file refused, the rows counted, a quoted comma on the way out, a leading zero kept, Arabic text, three value columns, the input not modified, a semicolon file, and only chosen value columns melted.
